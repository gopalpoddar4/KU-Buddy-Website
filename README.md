# KU Buddy Admin Panel

A simple, lightweight, multipage static web CMS for the **KU Buddy** Android application.

Built with **HTML5**, **CSS3**, **Vanilla JavaScript (ES Modules)**, and the official **Firebase Realtime Database Web SDK via CDN**. Zero frameworks, zero build tools, zero npm packages — designed to run on the **Firebase Spark (Free) Plan** and deploy directly to **GitHub Pages**.

## Project Structure

```text
ku-buddy-admin/
├── index.html          # Admin Login page
├── dashboard.html      # Overview dashboard (live RTDB stats)
├── notes.html          # Notes Management (Phase 2)
├── notice.html         # Notice Management (Phase 3)
├── syllabus.html       # Syllabus Management (future placeholder)
├── pyq.html            # PYQ Management (future placeholder)
├── videos.html         # Video Management (future placeholder)
├── settings.html       # Appearance, Firebase status, and session settings
├── css/
│   ├── style.css       # MD3 Light/Dark color tokens, base styles, login, forms, modals
│   ├── dashboard.css   # Shell layout, collapsible sidebar, header, cards, tables
│   └── responsive.css  # Tablet and mobile responsive styles
├── js/
│   ├── theme-init.js       # Pre-paint Light/Dark theme loader
│   ├── firebase-config.js  # Firebase CDN ES Module imports & web config
│   ├── auth.js             # Basic login against existing `admin/` RTDB node
│   ├── layout.js           # Shared sidebar, header, theme toggle & logout
│   ├── utils.js            # Escape helper, toast notifications, confirm dialog
│   ├── login.js            # Login page logic
│   ├── dashboard.js        # Live stats reader for `notes/` and `notice`
│   ├── notes.js            # Phase 2 stub
│   ├── notice.js           # Phase 3 stub
│   └── settings.js         # Settings page logic
└── README.md
```

## Setup (Firebase Configuration)

1. Open [Firebase Console](https://console.firebase.google.com/) and select your KU Buddy project.
2. Go to **Project Settings → General → Your apps** and copy your Web App config (create a Web app if one doesn't exist yet).
3. Open `js/firebase-config.js` and replace the placeholder values (`YOUR_API_KEY`, `YOUR_PROJECT_ID`, etc.) with your public Web App configuration.

> **Important:** Only put public Firebase Web App config values in `js/firebase-config.js`. Never add service account keys or privileged secrets.

## Running Locally

Because ES Modules (`<script type="module">`) require HTTP/HTTPS instead of `file://`, serve the folder locally using any static server — for example:

- **VS Code Live Server** extension (Right-click `index.html` → **Open with Live Server**), or
- **Python** (if installed): `python -m http.server 8000` and open `http://localhost:8000/`

## Deployment (GitHub Pages)

1. Push this folder to a GitHub repository.
2. Go to **Repository Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**, choose your branch (e.g., `main`) and `/ (root)`.
4. Save and wait for GitHub Pages to publish your URL.

All links and assets use relative paths so the site works cleanly at `https://<username>.github.io/<repo-name>/`.

## Current Status

- **Phase 1 (Complete):** Static multipage structure, Firebase CDN integration, basic `admin/` login/logout with session persistence, protected routes, collapsible sidebar, Light/Dark KU Buddy Material Design 3 theme, live Dashboard statistics, Settings page, and placeholder pages.
- **Phase 2 (Complete):** Notes Management CRUD (`notes/{sem}/{subject}/{unit}/pdfurl`) — semester tabs (`sem1`–`sem6`), subject search/add/rename/delete (with multi-unit creation), unit add/edit/delete, and external PDF URL add/edit/clear without any PDF viewer or file upload.
- **Phase 3 (Complete):** Notice Management (root-level `notice` string) — live published notice display, editor with character counter, text preview, confirmation dialogs, publish, reset, and clear (`""` empty string).
- **Phase 4 (Pending approval):** Final testing, responsive audit, and deployment verification.

## Security Note

This initial login compares the entered credentials against the existing `admin/` node in Firebase Realtime Database (`email` and `password`) without modifying or deleting it. Only `{ email, loggedInAt }` is stored in `localStorage` (never the password). This is intended as a basic initial login mechanism, not production-grade security.
