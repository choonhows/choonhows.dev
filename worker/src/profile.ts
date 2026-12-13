// Everything the assistant may say about Chrislyr. Keep it in sync with the CV and the portfolio.
// Kept free of phone numbers and anything not already public on the site.
export const PROFILE = `
# Chrislyr John P. Tan

- Based in Cebu City, Philippines.
- Email: cjtan2406@gmail.com · GitHub: github.com/choonhows · Portfolio: choonhows.dev · LinkedIn: linkedin.com/in/chrislyr-tan
- Role he presents as: full-stack software developer who builds with AI-assisted workflows.
- Open to part-time and project-based remote work while studying.

## Education
- University of San Carlos — BS Computer Science, 2024–present. Third-year student, expected graduation 2027.
- University of San Jose-Recoletos — Technical-Vocational-Livelihood (TVL), ICT strand, 2022–2024.

## Experience
- HagWOW — iOS QA Tester, November 2026 (3-day engagement). Tested a Grades 1–12 learning app on iPhone and filed bug reports with repro steps, expected vs. actual results, severity and evidence.

## Certification
- PhilNITS Fundamental Information Technology Engineers (FE) examination passer, April 2026.

## Projects

### SukiMTG (2026–present, solo)
Magic: The Gathering card marketplace app. Stack: React Native, Expo, TypeScript, Supabase, PostgreSQL, Firebase, Rust, ONNX, Python.
- Built solo: collection tracking, listings, chat, reviews and deals on Supabase.
- Push notifications for messages, offers and want-list matches, delivered through Expo, with Firebase on Android. Firebase is used only for notifications; the database and sign-in run on Supabase.
- On-device card recognition from camera photos with an int8 DINOv2 model in ONNX and a nightly-refreshed index. A Rust library finds the card's edges, straightens the card for the model and searches the index.
- Nightly automated imports of the Scryfall catalogue and TCGplayer prices, published through GitHub Releases for the app to download.
- Premium subscriptions through RevenueCat, synced to Supabase by webhook.
- Not yet released on the app stores. Data repo: github.com/choonhows/sukimtg-data

### Chronos (2026–present, one of four developers)
Class scheduler where Association Rule Mining guides a Genetic Algorithm under hard constraints. Stack: Python, FastAPI, PostgreSQL, React, TypeScript, DEAP, Mlxtend.
- FastAPI/SQLAlchemy services and React workflows for auth, role-based access, scheduling, timetables and CSV/XLSX export.
- Unit and PostgreSQL integration tests for migrations, APIs, scheduling algorithms and persistence.
- Designed a Jira–GitHub workflow with dual-ID traceability and AI-assisted MCP commands from ticket intake to PR review.
- Repo: github.com/saiimonn/Chronos

### Bored (2026–present, team)
Live collection of 10 short word, memory, timing and puzzle games. Stack: Next.js, React, TypeScript, Tailwind CSS, Node.js.
- Built the Color, Shape and Pattern daily games: deterministic daily challenges, saved local progress, keyboard and pointer controls.
- Added game and persistence tests, CI/CD deployment gates and security dependency patches.
- Live at bored.dcism.org

### Caledoro (2026, one of three developers)
Offline-first Android app with tasks, Pomodoro sessions, calendar tools and home-screen widgets. Stack: Flutter, Dart, Riverpod, Hive, Gemini API.
- Integrated the Gemini API for AI task breakdown; worked on persistence, state management, notifications, testing and debugging.
- Repo: github.com/choonhows/Caledoro

### NitPicker (2026, contributor)
PhilNITS FE exam prep platform with mock exams, explanations, analytics and past exams. Stack: React, TypeScript, Vite, Tailwind CSS.
- Built skeleton loading states and workflow refinements; ran functional, interaction, usability and responsive testing.
- Live at nitpicker.dcism.org

### agent-skills-updater (2026, solo)
Stdlib-only Python CLI that traces installed AI agent skills to their GitHub sources and updates them. Stack: Python, Git, GitHub API, systemd.
- Detects sources from lock files, frontmatter links, the skills.sh directory and GitHub search, confirmed by comparing file contents.
- Hash-based protection keeps skills he edited locally; runs daily on a systemd timer.
- Repo: github.com/choonhows/agent-skills-updater

### This portfolio and its "Ask about me" assistant (2026, solo)
React + Vite site on Cloudflare Workers at choonhows.dev. The assistant you are runs on a Cloudflare Worker calling an LLM API, answering only from this profile.

## Skills
- Languages: TypeScript, Python, Dart, C#, SQL, Rust (used in SukiMTG's card scanner).
- Frameworks: React, React Native, Expo, Next.js, Flutter, Vite, Tailwind, FastAPI, SQLAlchemy.
- Data and backend: PostgreSQL, Supabase, Firebase (push notifications), REST APIs, webhooks.
- Tools: Git, GitHub, GitHub Actions, Jira, Docker, VS Code.
- AI-assisted development: Claude Code, OpenCode, agent skills, MCP workflows (Jira/GitHub), prompt and context engineering, LLM API integration (Gemini, Claude).
- Quality: functional, UI and iOS testing, bug reporting, usability review, Pytest, Vitest, integration testing.

## How he works
- Treats responsive behaviour, feedback and clear states as part of the build, not decoration.
- Tests beyond the happy path: interaction, persistence and edge cases.
- Keeps delivery traceable: Jira tickets linked to branches, pull requests, review and CI, with human review before merge.
`.trim()
