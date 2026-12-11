# Ask about me · chat worker

Cloudflare Worker behind the portfolio's "Ask about me" section. It keeps the Claude API key off the site, answers only from `src/profile.ts`, and limits each visitor to 8 messages a minute.

## One-time setup

```bash
cd worker
npm install
npx wrangler login                          # opens Cloudflare in the browser
npx wrangler secret put ANTHROPIC_API_KEY   # paste a key from console.anthropic.com
npx wrangler deploy                         # prints https://ask-chrislyr.<you>.workers.dev
```

Then in GitHub: **Settings → Secrets and variables → Actions → Variables → New repository variable**
`CHAT_API_URL` = `https://ask-chrislyr.<you>.workers.dev/chat`, and re-run the Pages deploy.

## Local

```bash
echo "ANTHROPIC_API_KEY=sk-ant-..." > .dev.vars   # gitignored
npx wrangler dev                                 # http://localhost:8787/chat
# site: VITE_CHAT_API_URL=http://localhost:8787/chat npm run dev   (from the repo root)
```

## Keeping it accurate

Edit `src/profile.ts` whenever the CV or projects change, then `npx wrangler deploy`.

## Cost

Model: Claude Opus 5.5 at low effort, answers capped at 1,024 tokens. Set a monthly spend limit in the Claude Console as a backstop.
