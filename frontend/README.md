# Oltimo E-commerce Frontend

Next.js frontend for Oltimo Lubes & Chemicals — premium industrial & automotive lubricants, tyres and batteries.

## Structure

```
frontend/
├── app/
│   ├── page.tsx                 # Home (composes sections)
│   ├── layout.tsx               # Root layout + AuthProvider
│   ├── login/page.tsx           # Login
│   ├── signup/page.tsx          # Sign up
│   └── dashboard/
│       ├── customer/page.tsx    # Customer dashboard
│       └── admin/page.tsx       # Admin dashboard
├── components/                  # Reusable UI sections
│   ├── Header.tsx
│   ├── Footer.tsx
│   ├── Hero.tsx
│   ├── Stats.tsx
│   ├── CategorySelector.tsx
│   ├── ProductGrid.tsx
│   ├── AboutSection.tsx
│   ├── WhyUs.tsx
│   ├── Certifications.tsx
│   ├── Services.tsx
│   └── CTA.tsx
└── lib/
    ├── data.ts                  # Products, categories, content
    └── auth.tsx                 # Mock auth context (localStorage)
```

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Demo Accounts

| Role     | Email                  | Password     |
|----------|------------------------|--------------|
| Admin    | admin@oltimo.co.in     | admin123     |
| Customer | customer@example.com   | customer123  |

## Features

- Modular, scalable component architecture
- Login / Signup with role-based redirects
- Customer dashboard (orders, stats, quick actions)
- Admin dashboard (overview, orders, products, customers)
- Responsive design with Tailwind CSS v4
- Mock authentication (ready to swap for real backend)
