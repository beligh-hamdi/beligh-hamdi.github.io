# Beligh Hamdi — Personal Profile (`beligh-hamdi.github.io`)

Personal profile, portfolio, and technical blog built with **React 19**, **TypeScript**, **Vite**, **Tailwind CSS v4**, and **Material Design 3 (M3 Expressive)**.

## Highlights

- **Pages**:
  - **Home (`/`)** — Expressive hero surface with organic `MaterialShapes` medallion, craft pillars with contrasting hover-morphing icon medallions, selected projects, latest articles, and contact callout.
  - **Blog (`/blog` & `/blog/:slug`)** — Full-pill live search bar, shape-morphing category filter chips, featured essay banner, and a full editorial article reader with reading progress bar and copyable code snippets.
  - **Contact (`/contact`)** — One-click copy email with M3 Snackbar feedback, social links, shape-morphing topic chips, M3 focus-morph inputs with validation, and a morphing loading indicator.
- **Material Design 3 Expressive System**:
  - **4 Dynamic Color Palettes** (`Indigo`, `Emerald`, `Terracotta`, `Ocean`) × **Light & Dark modes** using all 5 tonal surface containers.
  - **Two-Track Spring Physics** separating bouncy **Spatial** transitions from critically damped **Effects** transitions, with full `prefers-reduced-motion` support.
  - **Adaptive Navigation**: Collapsible/expandable Navigation Rail on desktop + Floating Bottom Navigation Pill on mobile/tablet.
  - **Variable Material Symbols Rounded** icons with smooth `FILL` & dark-mode `GRAD` adjustments.

## Getting Started

```bash
npm install
npm run dev
```

## Build for Production

```bash
npm run build
npm run preview
```

## Customizing Content

- Edit profile details, bio, skills, email, projects, and social links in `src/data/profile.json`.
- Add or update blog articles and categories in `src/data/posts.json`.
- Customize M3 Expressive palettes and tokens in `src/index.css`.