# Vignesh Nalla — Personal Developer Portfolio

Personal portfolio website for **Vignesh Nalla** (`vigneshnalla.vercel.app`), built with React 19, TypeScript, Tailwind CSS v4, Motion, Three.js, and Express.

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
│   └── assets/
│       ├── vignesh-portrait-*  # Optimized AVIF/WebP portraits
│       └── aistudio/           # Intro video (WebM, MP4) and poster image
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
        ├── CinematicPreloader.tsx # Smooth VN -> Vignesh Nalla splash intro
        ├── HeroScene3D.tsx     # Lazy Three.js stage behind the portrait
        ├── HeroSection.tsx     # Hero split, typewriter subtitle, floating chips & summary row
        ├── IntroVideo.tsx      # 16:9 WebM/MP4 intro video inside Story section
        ├── StorySection.tsx    # Intro video, About, 4 Pillars, Academic Path & Learning Roadmap
        ├── SkillsSection.tsx   # Python & Java cards, AI Tools & AI Concepts
        ├── HeroBackground.tsx  # 6 switchable Three.js models
        ├── MiddleShowcase3D.tsx# Interactive 3D stage between Skills and Study Hub
        ├── StudyHubSection.tsx # Physics Lab, Python Sandbox & Ask Vignesh card
        ├── PhysicsLabCard.tsx  # Pure <canvas> MPC projectile motion simulator
        ├── PythonPlayground.tsx# Interactive Python snippet runner
        ├── GallerySection.tsx  # 4-item workspace & study visual gallery
        ├── ContactSection.tsx  # Validated contact gateway with honeypot + mailto/copy fallback
        ├── AskVigneshWidget.tsx# Grounded Gemini Q&A assistant backed by POST /api/ask
        ├── CommandPalette.tsx  # Lazy Ctrl+K / Cmd+K quick command palette
        ├── NotFoundView.tsx    # Custom 404 screen
        └── Footer.tsx
```

---

## 2. How to Update Your Website Content

All personal text, links, video paths, and portfolio entries live in **`src/data/portfolioConfig.ts`**.

## 3. Local Development

```bash
npm install
npm run dev
```

Visit `http://localhost:3000`.
