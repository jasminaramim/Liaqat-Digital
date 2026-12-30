# Liaqat Digital Agency

A full-stack **Smart Business Management Platform**, digital agency website, curated e-commerce storefront (**Trusted Deals Zone**), customer portal, and Super Admin CMS built with **React 19**, **Vite 8**, **Tailwind CSS v4**, **Framer Motion**, and **Express**.

![Liaqat Digital Agency Studio](src/assets/images/agency_digital_showcase_1798620748695.jpg)

## Highlights

- **Cinematic Agency Home Page & Interactive Showreel** — Ambient twilight studio backdrop, 3D tilt command console, and an auto-playing Ken Burns **Studio Showreel** with play/pause controls, animated progress bars, and interactive thumbnails.
- **Services Catalog** — Filterable digital services (web development, CV design, e-commerce stores, Google & Meta ads) with detailed deliverable pages and pre-filled WhatsApp & inquiry forms.
- **Trusted Deals Zone Storefront** — Product search, category filters, discount badges, editorial photography, full product detail pages, slide-over shopping bag drawer, full cart page, and checkout flow.
- **Customer Portal** — Account registration/login, active project tracking, milestones, order history, and service inquiries.
- **Super Admin & Staff CMS Dashboard** — Reorder & toggle homepage sections live, manage products/services/portfolio/pricing/FAQs/media assets, respond to inquiries, update order & project statuses, and monitor activity logs.
- **Responsive & Animated** — Smooth scroll progress hairline, Framer Motion choreography, reduced-motion support, and branded page loader.
- **Vercel-Ready Full-Stack** — Includes Express API (`server.ts`) and serverless entry (`api/index.ts`) configured via `vercel.json`.

## Visual Gallery

| Digital Studio | Editorial E-Commerce Stage | Curated Marketplace |
| :---: | :---: | :---: |
| ![Studio](src/assets/images/agency_digital_showcase_1798620748695.jpg) | ![Editorial Stage](src/assets/images/ecommerce_editorial_stage.jpg) | ![Marketplace](src/assets/images/marketplace_curated_display_1798620748405.jpg) |

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Framer Motion, Lucide React, Recharts
- **Backend:** Express 4, Node.js, `tsx`, `dotenv`
- **Deployment:** Vercel (Static Vite build + Serverless Express API)

## Project Structure

```text
liaqat-digital-agency/
├── api/
│   └── index.ts              # Vercel serverless entry exporting Express app
├── public/                   # Static public assets & brand logo
├── server/
│   ├── auth.ts               # Auth middleware, hashing & token helpers
│   ├── db.ts                 # JSON persistence (/tmp fallback on Vercel)
│   └── seed.ts               # Initial seeded agency & storefront data
├── src/
│   ├── assets/images/        # High-resolution studio & product imagery
│   ├── components/
│   │   ├── AdminCmsPanel.tsx
│   │   ├── AdminDashboard.tsx
│   │   ├── AuthView.tsx
│   │   ├── CustomerDashboard.tsx
│   │   ├── MediaFrame.tsx
│   │   ├── PageLoader.tsx
│   │   ├── PublicSite.tsx    # Main landing page & CMS sections
│   │   ├── ShowcaseReel.tsx  # Interactive cinematic Studio Showreel
│   │   └── StorePages.tsx    # Product detail, service detail, cart & checkout
│   ├── lib/                  # API client & PKR/WhatsApp formatting helpers
│   ├── App.tsx               # App shell, navigation & cart state
│   ├── index.css             # Tailwind v4 theme & architectural grid styles
│   └── types.ts              # Shared TypeScript models
├── server.ts                 # Express API + Vite dev/static server
├── vercel.json               # Vercel routing & SPA rewrite config
└── vite.config.ts            # Vite config (copies src/assets -> dist/src/assets)
```

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables (optional)

Copy `.env.example` to `.env` if you want to customize environment settings.

### 3. Run locally in development

```bash
npm run dev
```

The app runs on `http://localhost:3000`.

### 4. Build for production

```bash
npm run build
```

## Deployment on Vercel

This repository is pre-configured for Vercel with `vercel.json` and `api/index.ts`.

```bash
npx vercel --prod
```

> **Note:** On serverless environments, `server/db.ts` automatically stores writable JSON data in `/tmp/liaqat-digital-data` and seeds default demo data on cold start. For permanent multi-instance persistence in production, connect an external database such as PostgreSQL, Supabase, or MongoDB.

## Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Express + Vite development server |
| `npm run build` | Build production frontend into `dist/` |
| `npm run start` | Run Express server in production mode |
| `npm run preview` | Preview Vite build locally |
| `npm run lint` | Run TypeScript type check (`tsc --noEmit`) |

## Contact & Credits

- **Brand:** Liaqat Digital Agency (Skardu, Gilgit-Baltistan)
- **Repository:** [github.com/jasminaramim/Liaqat-Digital](https://github.com/jasminaramim/Liaqat-Digital)
