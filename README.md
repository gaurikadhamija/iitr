# DriveEase

DriveEase is a citizen-first UX redesign prototype for India's Sarathi/Parivahan driving licence services, built with React, TypeScript, Tailwind CSS, Framer Motion, and Firebase.

## Features

- **Core Licensing Workflows**: Explore all 6 licence services (Learner's Licence, Permanent Driving Licence, DL Renewal, Duplicate DL, Address Change, and International Driving Permit), step-by-step Application Wizard, My Applications, Appointments, Payments, Interactive Licence Journey timeline, Help & Road Signs quiz, and Profile & Settings.
- **Smart Document Readiness Checker**: Service-specific document checklists (explicitly marked as prototype rules), readiness percentage & metrics dashboard, drag-and-drop/browse uploads (PDF/JPG/PNG) with client-side magic-byte integrity checks, size/empty/corrupt/duplicate detection, preview-before-confirmation modal, retry recovery, and Step 6 submission gate.
- **Application Failure Recovery System**: Debounced draft auto-save with `Last saved` timestamp and save/offline/error indicator, exact draft & wizard step restoration via **Resume Application**, inline validation with focus-first summary, simulated `UPI`/`Debit Card`/`Net Banking` payment failure & retry recovery with duplicate-payment protection, calm offline banner, and Error Boundary recovery.
- **Accessibility & Onboarding**: Simple Mode for plain-language guidance, Demo Workspace mode with synchronized sample data, and a scroll-locked 7-step Guided Tour.

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Framer Motion, Lucide React
- **Persistence & Auth**: Firebase Authentication (Google Sign-In) & Cloud Firestore (plus automatic `localStorage` fallback for offline/demo use)

## Project Structure

```text
.
├── index.html                  # Standard Vite entry point
├── package.json                # Scripts and dependencies
├── tsconfig.json               # TypeScript configuration
├── vite.config.ts              # Vite configuration
├── eslint.config.js            # ESLint security rules config
├── metadata.json               # App metadata
├── .env.example                # Environment variable template (no secrets)
├── firebase-applet-config.json # Public Firebase web app config
├── firebase-blueprint.json     # Firestore schema blueprint
├── firestore.rules             # Firestore security rules
├── security_spec.md            # Firestore security invariants
├── scripts/
│   └── build-standalone.mjs    # Optional single-file HTML bundle generator
└── src/
    ├── main.tsx                # React root bootstrap
    ├── App.tsx                 # App shell & route switcher
    ├── index.css               # Tailwind CSS v4 & Vanilla Latte theme tokens
    ├── assets/images/          # Active bundled UI illustrations
    ├── components/
    │   ├── auth/               # AuthPromptCard & DataErrorBanner
    │   ├── documents/          # DocumentReadinessPanel & SmartDocumentCard
    │   ├── layout/             # AppShell navigation & offline/demo banners
    │   ├── recovery/           # RecoveryBanner & SaveStatusIndicator
    │   ├── tour/               # GuidedTour spotlight overlay
    │   └── ui/                 # Reusable cards, modals, toasts, ErrorBoundary
    ├── context/                # AppContext state, sync, recovery & demo logic
    ├── data/                   # Official reference data & demo workspace records
    ├── lib/                    # Firebase init & Smart Document Readiness engine
    ├── pages/                  # 10 application views
    ├── services/               # Firestore data access layer
    └── types/                  # Shared TypeScript definitions
```

## Getting Started

### Prerequisites
- Node.js 20+ and npm (or Bun)

### Installation

```bash
npm install
```

### Environment Variables

Copy `.env.example` to `.env` if you need custom environment values (never commit `.env` files):

```bash
cp .env.example .env
```

See `.env.example` for the available placeholder keys (`GEMINI_API_KEY`, `APP_URL`). DriveEase's core client app runs without requiring private API keys; Firebase uses the public web config in `firebase-applet-config.json`.

### Development

```bash
npm run dev
```

Open `http://localhost:3000`.

### Type Check & Production Build

```bash
npm run lint
npm run build
npm run preview
```

### Optional Standalone Single-File Export

To generate a self-contained double-clickable HTML file (saved inside the gitignored `standalone/` folder without modifying the root Vite `index.html`):

```bash
npm run build:standalone
```

Open `standalone/DriveEase-standalone.html` directly in your browser.

## Deployment & Firebase Notes

- Deploy the production output from `dist/` to any static host.
- When hosting on a new domain, add it under **Authentication → Settings → Authorized domains** in your Firebase Console so Google Sign-In pop-ups work.
- Deploy Firestore rules from `firestore.rules` if you update security rules.

## GitHub & Google AI Studio Compatibility

- Root `index.html` is a clean Vite HTML entry point (`<script type="module" src="/src/main.tsx">`).
- Build artifacts (`dist/`), standalone exports (`standalone/`), archives (`*.zip`), dependencies (`node_modules/`), and local environment files (`.env*`) are excluded via `.gitignore`.
- Exporting to GitHub, downloading as a ZIP, extracting, and re-importing into Google AI Studio preserves the complete source cleanly with no nested archives or oversized inline bundles.

## Known Prototype Limitations

- Local document validation checks format, file signature (magic bytes), size, and duplicate fingerprints only — it does not perform official OCR or Parivahan verification.
- Raw uploaded binary files are never persisted inside `localStorage`; only metadata and session previews are held locally.
- Payments, appointments, and application submissions are simulated demonstrations and never charge real funds or connect to government servers.
