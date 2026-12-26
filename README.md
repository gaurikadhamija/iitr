# DriveEase

DriveEase is a citizen-first UX redesign prototype for driving licence services, built with React, TypeScript, Tailwind CSS, Framer Motion, and Firebase.

## Option 1 — Open immediately (no setup needed)

1. Download and extract the ZIP anywhere on your computer.
2. Double-click **`index.html`** in the root folder.

The complete DriveEase interface opens directly in your browser using a self-contained single-file bundle (CSS, JavaScript, and images are all embedded inside `index.html`). No Node.js, npm commands, or local server are required.

When opened directly via `file://`, DriveEase automatically runs in **Standalone Demonstration Mode**:
- Realistic sample application, documents, receipts, appointments, and milestone timeline load right away.
- All forms, filters, document previews, fee calculator, calendar slots, quiz, and 7-step guided tour work interactively.
- Changes persist locally in your browser storage where supported.
- Simulated submissions, receipts, bookings, and document checks are clearly labelled as demonstrations.
- Google Sign-In and Firestore cloud sync require hosting over `http://` or `https://`.

## Option 2 — Developer / Full-Stack mode (with Firebase Auth & Firestore)

The complete original source code (`src/`, `dev.html`, `firebase-applet-config.json`, `firestore.rules`, `firebase-blueprint.json`) is preserved untouched.

```bash
npm install
npm run dev:source
```

Open **http://localhost:3000/dev.html** to edit with Vite.

To rebuild the standalone double-clickable root `index.html` after making source edits:

```bash
npm run build:standalone
```

To create a standard hosted production build:

```bash
npm run build
```

When hosting on a new domain, add it under **Authentication → Settings → Authorized domains** in your Firebase Console so Google Sign-In pop-ups are allowed.
