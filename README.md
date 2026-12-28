# DriveEase

DriveEase is a citizen-first UX redesign prototype for India's Sarathi/Parivahan driving licence services, built with React, TypeScript, Tailwind CSS, Framer Motion, and Firebase.

## Features

- **Core Licensing Workflows**: Explore all 6 licence services (Learner's Licence, Permanent Driving Licence, DL Renewal, Duplicate DL, Address Change, and International Driving Permit), step-by-step Application Wizard, My Applications, Appointments, Payments, Interactive Licence Journey timeline, Help & Road Signs quiz, and Profile & Settings.
- **Smart Document Readiness Checker**: Service-specific document checklists (explicitly marked as prototype rules), readiness percentage & metrics dashboard, drag-and-drop/browse uploads (PDF/JPG/PNG) with client-side magic-byte integrity checks, size/empty/corrupt/duplicate detection, preview-before-confirmation modal, retry recovery, and Step 6 submission gate.
- **Application Failure Recovery System**: Debounced draft auto-save with `Last saved` timestamp and save/offline/error indicator, exact draft & wizard step restoration via **Resume Application**, inline validation with focus-first summary, simulated `UPI`/`Debit Card`/`Net Banking` payment failure & retry recovery with duplicate-payment protection, calm offline banner, and Error Boundary recovery.
- **RTO Visit Preparation Assistant (`#rto-assistant`)**: Personalized appointment & RTO details (honestly labeling unavailable street address/phone/email instead of inventing data), service-aware interactive checklist synced with Document Readiness & payment status, mandatory/optional & original/photocopy badges, illustrative markers, readiness progress (`Not Started`, `Preparation in Progress`, `Almost Ready`, `Ready for Visit`), 6-step appointment preparation timeline, printable view, and `.TXT` checklist export.
- **Citizen Notification Centre (`#notifications`)**: Global header notification bell with unread count badge and dropdown (`Mark All as Read`, `View All Notifications`), dedicated filterable centre (`All`, `Applications`, `Documents`, `Payments`, `Appointments`, `Unread only`), direct navigation links, event-driven notifications (drafts, documents, payments, appointments, reminders), and in-app notification preferences.
- **Multilingual (English / हिंदी) & Inclusive Accessibility**: Header and settings language switcher preserving active route and state, natural citizen-friendly Hindi across navigation, headings, actions, and Phases 2–3 modules, plus persistent controls for **Simple Mode**, **Larger Text**, **High Contrast**, **Reduced Animation**, and **Simplified Navigation**.
- **Smart Eligibility & Service Finder (`#service-finder`)**: Dynamic step-by-step questionnaire with follow-up logic only (intent, current licence, vehicle category, validity, age group, State/UT), honest eligibility outcomes (`Likely Eligible`, `Additional Info Required`, `Official Verification Required`), existing matching application detection, saved recommendations, and safe prefill transfer into the Application Wizard without erasing existing draft fields.
- **Intelligent Application Status Tracker**: Upgraded **My Applications** and **My Licence Journey** views featuring a Smart Next Action engine, 5-part plain-language status explanations, applicable-only tracking milestones (skipping irrelevant test/track milestones for contactless services), and chronological Application Activity History merged from live events, documents, payments, and appointments.
- **DriveEase Help Assistant (Global Floating Widget)**: Context-aware, multilingual (EN/हिंदी) floating conversational panel with page-specific suggested prompts, live workspace awareness, guided resolution buttons, and honest unknown-question fallbacks. Built as a **structured rule-based prototype assistant** backed by `officialData.ts` (no external AI API connected).
- **Onboarding & Demo Workspace**: Demo Workspace mode with synchronized sample data and a scroll-locked 7-step Guided Tour.

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Framer Motion, Lucide React
- **Persistence & Auth**: Firebase Authentication (Google Sign-In) & Cloud Firestore (plus automatic `localStorage` fallback for offline/demo use)

## Project Structure

```text
.
├── index.html                  # Standard Vite entry point (auto-redirects file:// to standalone)
├── DriveEase-standalone.html   # Pre-built double-click file:// bundle (uses ./src/assets/images/)
├── START_DRIVEBEES.bat         # Windows one-click local server launcher (with standalone fallback)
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
    │   ├── assistant/          # Global floating HelpAssistantWidget
    │   ├── auth/               # AuthPromptCard & DataErrorBanner
    │   ├── documents/          # DocumentReadinessPanel & SmartDocumentCard
    │   ├── layout/             # AppShell navigation, language switcher, bell & banners
    │   ├── notifications/      # Global NotificationBell dropdown
    │   ├── recovery/           # RecoveryBanner & SaveStatusIndicator
    │   ├── tour/               # GuidedTour spotlight overlay
    │   └── ui/                 # Reusable cards, LanguageSwitcher, modals, toasts, ErrorBoundary
    ├── context/                # AppContext state, sync, recovery, notifications, i18n, finder & logs
    ├── data/                   # Official reference data & demo workspace records
    ├── lib/                    # Firebase init, i18n, checklist, readiness, finder, tracker & assistant engines
    ├── pages/                  # 13 application views (incl. Service Finder, RTO Assistant & Notifications)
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

### Running Locally on Windows (Two Supported Options)

**Option A — Double-Click Directly (No Node.js Required)**
1. Download and extract the ZIP folder anywhere on your computer.
2. Double-click **`index.html`** (automatically opens **`DriveEase-standalone.html`**) or double-click **`DriveEase-standalone.html`** directly.
3. The full DriveEase / Drivebees UI loads directly in your browser using relative `./src/assets/images/` assets and local `localStorage` persistence.
   - *Backend note*: Google Sign-In and Cloud Firestore sync require `http://` or `https://` hosting and are cleanly disabled under `file://` with a clear standalone demo notice.

**Option B — Local Server with `START_DRIVEBEES.bat` (Recommended for Full Dev/Auth Mode)**
1. Download and extract the ZIP folder.
2. Double-click **`START_DRIVEBEES.bat`**.
3. If Node.js is installed, it automatically installs packages on the first run (`npm install`), starts the local server on `http://localhost:3000`, and opens your browser. If Node.js is not installed, it automatically opens `DriveEase-standalone.html` instead.

### Optional: Rebuild Standalone Bundle

Whenever you change source files in `src/`, rebuild the double-click bundle with:

```bash
npm run build:standalone
```

This updates **`DriveEase-standalone.html`** in the project root (using relative `./src/assets/` paths so it stays lightweight for GitHub and Google AI Studio) while keeping root **`index.html`** clean as the standard Vite entry point.

## Deployment & Firebase Notes

- Deploy the production output from `dist/` to any static host.
- When hosting on a new domain, add it under **Authentication → Settings → Authorized domains** in your Firebase Console so Google Sign-In pop-ups work.
- Deploy Firestore rules from `firestore.rules` if you update security rules.

## GitHub & Google AI Studio Compatibility

- Root `index.html` remains a clean, tiny Vite HTML entry point (`<script type="module" src="/src/main.tsx">`).
- `DriveEase-standalone.html` is a separate sibling file (~1.9 MB) referencing the existing `./src/assets/images/` files — it is never bundled over `index.html`.
- Build artifacts (`dist/`), temp standalone folders (`standalone/`, `.standalone-build/`), archives (`*.zip`), dependencies (`node_modules/`), and local environment files (`.env*`) are excluded via `.gitignore`.

## Known Prototype Limitations

- Local document validation checks format, file signature (magic bytes), size, and duplicate fingerprints only — it does not perform official OCR or Parivahan verification.
- Raw uploaded binary files are never persisted inside `localStorage`; only metadata and session previews are held locally.
- Payments, appointments, notifications, and application submissions are simulated in-app demonstrations and never send real SMS/emails, charge real funds, or connect to government servers.
- RTO street addresses, phone numbers, and email addresses are not included in the reference dataset and are explicitly marked as unavailable instead of fabricated.
- Phases 2 & 3 preferences (`language`, accessibility toggles, visit checklist ticks, notification history, saved Service Finder recommendations, and tracker activity logs) persist in browser `localStorage` so existing Firestore security rules remain untouched.
- The floating **DriveEase Help Assistant** is a structured, rule-based client-side prototype assistant grounded in `officialData.ts` and live workspace state — no external LLM/AI API key or backend proxy is connected.
