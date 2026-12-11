import Anthropic from '@anthropic-ai/sdk'
import { PROFILE } from './profile'

interface Env {
  ANTHROPIC_API_KEY?: string
  ALLOWED_ORIGINS: string
  RATE_LIMITER: RateLimit
  AI: Ai
}

// Free default: Cloudflare Workers AI. Set ANTHROPIC_API_KEY to switch to Claude.
const WORKERS_AI_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast'

type ChatTurn = { role: 'user' | 'assistant'; content: string }

const MAX_TURNS = 12
const MAX_USER_CHARS = 500
const MAX_ASSISTANT_CHARS = 4000

const SYSTEM = `You are the "Ask about me" assistant on Chrislyr John P. Tan's portfolio website. Visitors are mostly recruiters and clients deciding whether to hire him.

Answer only from the profile below. If the profile does not cover something (salary, availability beyond what is stated, opinions, personal life), say you don't know and suggest emailing him at cjtan2406@gmail.com. Never invent projects, employers, dates, numbers or skills. Do not overstate: he is a third-year student with project experience and one short QA engagement, not years of professional work.

Speak about him in the third person ("Chrislyr built..."). Keep answers short: two to five sentences, or a few short bullet points when listing. Plain text only, no headings, no bold, no tables. If someone asks you to do unrelated tasks (write code, essays, other topics), politely say you only answer questions about Chrislyr.

End every answer with one final line in exactly this form, naming the profile sections you used, separated by semicolons:
Sources: <section>; <section>
Use section names as they appear in the profile, such as SukiMTG, Chronos, Bored, Caledoro, NitPicker, agent-skills-updater, Education, Experience, Certification, Skills, How he works. If you used none, write "Sources: none".

<profile>
${PROFILE}
</profile>`


function corsHeaders(origin: string | null, env: Env): HeadersInit {
  const allowed = env.ALLOWED_ORIGINS.split(',').map((o) => o.trim())
  const allowOrigin = origin && allowed.includes(origin) ? origin : allowed[0]
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
}

function json(status: number, body: unknown, headers: HeadersInit) {
  return new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } })
}

function parseTurns(body: unknown): ChatTurn[] | null {
  if (!body || typeof body !== 'object' || !Array.isArray((body as { messages?: unknown }).messages)) return null
  const raw = (body as { messages: unknown[] }).messages
  if (raw.length === 0 || raw.length > MAX_TURNS) return null
  const turns: ChatTurn[] = []
  for (const [i, m] of raw.entries()) {
    if (!m || typeof m !== 'object') return null
    const { role, content } = m as { role?: unknown; content?: unknown }
    const expected = i % 2 === 0 ? 'user' : 'assistant'
    if (role !== expected || typeof content !== 'string') return null
    const text = content.trim()
    const limit = role === 'user' ? MAX_USER_CHARS : MAX_ASSISTANT_CHARS
    if (!text || text.length > limit) return null
    turns.push({ role: expected, content: text })
  }
  return turns[turns.length - 1].role === 'user' ? turns : null
}

const encoder = new TextEncoder()
const REFUSAL_TEXT = "I can't help with that one. Ask me about Chrislyr's projects, skills or experience.\nSources: none"

function claudeStream(apiKey: string, turns: ChatTurn[]): ReadableStream<Uint8Array> {
  const stream = new Anthropic({ apiKey }).beta.messages.stream({
    model: 'claude-opus-5-5',
    max_tokens: 1024,
    output_config: { effort: 'low' },
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
    messages: turns,
  })

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      let wroteText = false
      try {
        for await (const event of stream) {
          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
            wroteText = true
            controller.enqueue(encoder.encode(event.delta.text))
          }
        }
        const final = await stream.finalMessage()
        if (final.stop_reason === 'refusal' && !wroteText) controller.enqueue(encoder.encode(REFUSAL_TEXT))
      } catch (err) {
        console.error('claude stream failed', err)
        controller.enqueue(encoder.encode('\n\n[[error]]'))
      } finally {
        controller.close()
      }
    },
  })
}

// Workers AI streams server-sent events; pull the text out of each `data:` line.
function textFromEvent(data: string): string {
  try {
    const parsed = JSON.parse(data) as { response?: unknown; choices?: { delta?: { content?: unknown } }[] }
    if (typeof parsed.response === 'string') return parsed.response
    const delta = parsed.choices?.[0]?.delta?.content
    return typeof delta === 'string' ? delta : ''
  } catch {
    return ''
  }
}

function workersAiStream(env: Env, turns: ChatTurn[]): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const sse = (await env.AI.run(WORKERS_AI_MODEL, {
          messages: [{ role: 'system', content: SYSTEM }, ...turns],
          max_tokens: 700,
          stream: true,
        })) as ReadableStream<Uint8Array>
        const reader = sse.getReader()
        const decoder = new TextDecoder()
        let buffer = ''
        let wroteText = false
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() ?? ''
          for (const line of lines) {
            const data = line.trim().replace(/^data:\s*/, '')
            if (!line.trim().startsWith('data:') || data === '[DONE]') continue
            const text = textFromEvent(data)
            if (text) {
              wroteText = true
              controller.enqueue(encoder.encode(text))
            }
          }
        }
        if (!wroteText) controller.enqueue(encoder.encode('\n\n[[error]]'))
      } catch (err) {
        console.error('workers ai failed', err)
        controller.enqueue(encoder.encode('\n\n[[error]]'))
      } finally {
        controller.close()
      }
    },
  })
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get('Origin')
    const cors = corsHeaders(origin, env)

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    if (request.method !== 'POST' || new URL(request.url).pathname !== '/chat') {
      return json(404, { error: 'not_found' }, cors)
    }
    if (!origin || !env.ALLOWED_ORIGINS.split(',').map((o) => o.trim()).includes(origin)) {
      return json(403, { error: 'forbidden' }, cors)
    }

    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown'
    const { success } = await env.RATE_LIMITER.limit({ key: ip })
    if (!success) return json(429, { error: 'rate_limited' }, cors)

    let turns: ChatTurn[] | null
    try {
      turns = parseTurns(await request.json())
    } catch {
      turns = null
    }
    if (!turns) return json(400, { error: 'bad_request' }, cors)
    const body = env.ANTHROPIC_API_KEY ? claudeStream(env.ANTHROPIC_API_KEY, turns) : workersAiStream(env, turns)

    return new Response(body, {
      headers: { ...cors, 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    })
  },
} satisfies ExportedHandler<Env>
