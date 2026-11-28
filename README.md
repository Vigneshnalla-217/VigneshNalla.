# Vignesh Nalla — Personal Developer Portfolio

Personal portfolio website for **Vignesh Nalla** (`vigneshnalla.com`), built with React 19, TypeScript, Tailwind CSS v4, Motion, Three.js, and Express.

---

## 1. Project Structure

```text
├── index.html                  # SEO meta tags, Open Graph, og:image preload, JSON-LD, Fonts
├── server.ts                   # Express server + helmet + compression + rate limits + APIs
├── api/                        # Vercel Web-Standard serverless handlers (/api/contact, /api/ask, /api/github, /api/health)
├── LOAD-TEST.md                # Autocannon & k6 concurrency test guide (200 concurrent users)
├── public/
│   ├── favicon.svg             # VN monogram SVG favicon
│   ├── og-image.png            # 1200x630 Open Graph / Twitter share card
│   ├── robots.txt              # Search crawler rules
│   ├── sitemap.xml             # Sitemap for 5-section anchor architecture
│   └── assets/                 # Optimized AVIF/WebP portraits (optional vignesh-cutout.png support)
└── src/
    ├── data/
    │   └── portfolioConfig.ts  # Single source of truth for all copy, links, snippets & roadmaps
    ├── hooks/
    │   ├── useDeviceCapabilities.ts
    │   └── useTypewriter.ts
    ├── utils/
    │   └── safeBrowser.ts      # Safe storage, matchMedia, WebGL probe & network guards
    └── components/
        ├── Navbar.tsx          # 3-zone sticky navigation & mobile drawer
        ├── ScrollProgressBar.tsx
        ├── CinematicPreloader.tsx # Lightweight ~1.15s skippable intro
        ├── HeroScene3D.tsx     # Lazy Three.js stage (pauses off-screen / hidden tab)
        ├── HeroSection.tsx     # Hero split, live Python/Java card, theme & Quick Menu
        ├── StorySection.tsx    # Consolidated About, MPC Education, Physics Lab, Timeline & 7 Goals
        ├── PhysicsLabCard.tsx  # Pure <canvas> MPC projectile motion simulator
        ├── SkillsSection.tsx   # Python & Java cards, Learning Roadmap, Playground & AI Studio
        ├── PythonPlayground.tsx# On-demand Web Worker Pyodide runner (loads only on Run)
        ├── ProjectsSection.tsx # Live cached /api/github feed + starter blueprint flip cards
        ├── ContactSection.tsx  # Validated contact gateway with honeypot + mailto/copy fallback
        ├── AskVigneshWidget.tsx# Grounded Gemini Q&A assistant backed by POST /api/ask
        ├── CommandPalette.tsx  # Lazy Ctrl+K / Cmd+K quick command palette
        ├── NotFoundView.tsx    # Custom 404 screen
        └── Footer.tsx
```

---

## 2. How to Update Your Website Content

All personal text, links, and portfolio entries live in **`src/data/portfolioConfig.ts`**:

- **Switch Portrait to Transparent Cutout**: Drop a transparent-background PNG named `public/assets/vignesh-cutout.png`. Vite automatically detects it at build/dev time and switches the hero portrait into floating aurora cutout mode. Otherwise, the optimized AVIF/WebP portrait renders seamlessly inside a masked obsidian arch.
- **Enable Download Resume Button**: Set `personal.resumeUrl` to your PDF path (e.g., `'/Vignesh-Nalla-Resume.pdf'`). While `null`, the button remains hidden.
- **Update Bio, Skills, AI Tools & Goals**: Edit `about`, `skills`, `aiInnovation`, `education`, and `goals` in `src/data/portfolioConfig.ts`.
- **Publish Real Projects**: Replace or update `projects.items` with real `liveUrl` and `githubUrl` links and update `stageLabel: 'Completed'`. Live public GitHub repositories also populate automatically via `/api/github`.

---

## 3. Local Development, Testing & Environment Variables

```bash
npm install
npm run dev
```

Visit `http://localhost:3000`.

Production check:
```bash
npm run lint
npm start
```

### Optional Environment Variables (`.env` / Hosting Secrets)
- **Ask Vignesh Multi-Provider AI Chain** (configure at least one; keys live strictly on the server, tried in order with automatic failover):
  - `GEMINI_API_KEY`: Gemini (`gemini-4-hydrogen` with Google Search grounding -> `gemini-3.1-flash-lite`).
  - `GROQ_API_KEY`: Groq (`llama-3.3-70b-versatile`, optional `GROQ_MODEL`).
  - `OPENAI_API_KEY`: OpenAI (`gpt-4o-mini`, optional `OPENAI_MODEL`).
  - `ANTHROPIC_API_KEY`: Claude (`claude-3-5-haiku-latest`, optional `ANTHROPIC_MODEL`).
  - `OPENROUTER_API_KEY`: OpenRouter (`openrouter/free`, optional `OPENROUTER_MODEL`).
  - `MISTRAL_API_KEY`: Mistral (`mistral-small-latest`, optional `MISTRAL_MODEL`).
  - `DEEPSEEK_API_KEY`: DeepSeek (`deepseek-chat`, optional `DEEPSEEK_MODEL`).
  - `ASK_DAILY_LIMIT`: Global daily cap across visitors on `POST /api/ask` (default `10000`; per-IP limit is `40` messages per `10` minutes).
  - Check `GET /api/ask-status` (or `GET /api/ask`) to verify which providers are configured (`true`/`false`, no secrets exposed).
- `RESEND_API_KEY` + `CONTACT_FROM_EMAIL` (or `GMAIL_USER` + `GMAIL_APP_PASSWORD`): Enables direct server-side email delivery on `/api/contact`. Without credentials, the form offers one-click **Open in Email App** and **Copy Message** buttons and never fakes delivery.
- `GITHUB_TOKEN`: Optional higher GitHub API rate limit for `/api/github`.
- `TURNSTILE_SECRET_KEY`: Optional Cloudflare Turnstile verification token check on `/api/contact`.
- `OWNER_ANALYTICS_PASSCODE` + `ANALYTICS_SESSION_SECRET`: Locks the private Owner Analytics modal (`/#owner-analytics`).

See **`LOAD-TEST.md`** for verifying static serving and API rate limits under 200 concurrent users.

---

## 4. Deployment (`vigneshnalla.com`)

### Vercel (Recommended)
1. Push your repository to GitHub (`git push -u origin main`).
2. Import the repository in [Vercel](https://vercel.com) — `vercel.json` builds with Vite (`dist/`) and runs `/api/contact`, `/api/ask`, `/api/github`, and `/api/health` serverless functions automatically.
3. Add any optional environment variables under **Settings → Environment Variables**.
4. Connect `vigneshnalla.com` under **Settings → Domains**; Vercel provisions free HTTPS automatically.
