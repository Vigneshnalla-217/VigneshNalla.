# Vignesh Nalla — Founder Website

Personal website for **Vignesh Nalla**, founder of `[YOUR STUDIO NAME]` (`vigneshnalla.vercel.app`), built with React 19, TypeScript, Tailwind CSS v4, Motion, Three.js (desktop-only lazy stage), and Express.

---

## Project Structure

```text
├── index.html                  # SEO meta tags, Open Graph, portrait preload, JSON-LD, Fonts
├── server.ts                   # Express server + helmet + compression + rate limits + APIs
├── api/                        # Serverless handlers (/api/contact, /api/ask, /api/github, /api/health)
├── public/
│   ├── favicon.svg             # VN monogram SVG favicon
│   ├── og-image.png            # 1200x630 Open Graph / Twitter share card
│   ├── robots.txt              # Search crawler rules
│   ├── sitemap.xml             # Sitemap for Founder · Story · Gallery · Contact
│   └── assets/
│       ├── vignesh-portrait-*  # Optimized AVIF/WebP portraits
│       └── aistudio/           # Intro video (WebM, MP4) and poster image
└── src/
    ├── data/
    │   └── portfolioConfig.ts  # Single source of truth for founder copy, video & social links
    ├── hooks/
    │   └── useDeviceCapabilities.ts
    ├── utils/
    │   └── safeBrowser.ts      # Safe storage, matchMedia, WebGL probe & network guards
    └── components/
        ├── Navbar.tsx          # 3-zone sticky nav (Founder · Story · Gallery · Contact)
        ├── ScrollProgressBar.tsx
        ├── CinematicPreloader.tsx
        ├── HeroScene3D.tsx     # Lazy Three.js stage (large desktop only, >= 1024px)
        ├── HeroSection.tsx     # Founder hero split with portrait & Contact/Gallery CTAs
        ├── IntroVideo.tsx      # 16:9 WebM/MP4 intro video with IntersectionObserver & mute toggle
        ├── StorySection.tsx    # Intro video + heading + 2 sentences + 3 principles
        ├── GallerySection.tsx  # 3-item studio & portrait gallery with lightbox modal
        ├── ContactSection.tsx  # Direct channels + validated contact form
        ├── AskVigneshWidget.tsx# Grounded Ask Vignesh assistant backed by POST /api/ask
        ├── CommandPalette.tsx  # Lazy Ctrl+K / Cmd+K quick command palette
        ├── OwnerAnalyticsModal.tsx # Accessible via #owner-analytics or Command Palette
        ├── NotFoundView.tsx
        └── Footer.tsx
```

---

## Updating Content

All copy, studio name (`[YOUR STUDIO NAME]`), intro video paths, portrait paths, and social links live in **`src/data/portfolioConfig.ts`**.

## Local Development

```bash
npm install
npm run dev
```

Visit `http://localhost:3000`.
