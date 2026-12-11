# Ask about me · chat worker

Cloudflare Worker behind the portfolio's "Ask about me" section. By default it answers with free Cloudflare Workers AI (Llama 3.3 70B, about 300 answers a day on the free plan); add an Anthropic key to switch to Claude. It keeps keys off the site, answers only from `src/profile.ts`, and limits each visitor to 8 messages a minute.

## One-time setup

```bash
cd worker
npm install
npx wrangler login                          # opens Cloudflare in the browser
npx wrangler deploy                         # prints https://ask-chrislyr.<you>.workers.dev
```

Then in GitHub: **Settings → Secrets and variables → Actions → Variables → New repository variable**
`CHAT_API_URL` = `https://ask-chrislyr.<you>.workers.dev/chat`, and re-run the Pages deploy.

## Optional: use Claude instead

```bash
npx wrangler secret put ANTHROPIC_API_KEY   # key from console.anthropic.com
```

## Local

```bash
npx wrangler dev --remote   # Workers AI needs --remote; add .dev.vars with ANTHROPIC_API_KEY for Claude
                                # http://localhost:8787/chat
# site: VITE_CHAT_API_URL=http://localhost:8787/chat npm run dev   (from the repo root)
```

## Keeping it accurate

Edit `src/profile.ts` whenever the CV or projects change, then `npx wrangler deploy`.

## Cost

Free by default (Workers AI free plan, 10,000 neurons a day; extra requests fail until the daily reset). With a Claude key: Claude Opus 5.5 at low effort, answers capped at 1,024 tokens; set a spend limit in the Claude Console.
