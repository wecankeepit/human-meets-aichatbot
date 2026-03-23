# human-meets-aichatbot

**Source snapshot** — a point-in-time copy of the working human-meets-aichatbot
codebase with secrets and personal data removed.

For an introduction to what this project does:
**[wecankeepit.org/human-meets-aichatbot](https://wecankeepit.org/human-meets-aichatbot)**

This is not a maintained open-source project. There is no issue tracker, no PR
workflow, and no guarantee of updates. If you want to run your own instance,
follow the setup guide below.

**Stack:** Vite, React, TypeScript, Firebase (Auth, Firestore, Cloud Functions,
Hosting), Tailwind CSS, Algolia.

---

## Architecture

```
app/                         # Vite + React frontend
├── src/
│   ├── components/          # UI (cards, calendar, search, comments, admin)
│   ├── hooks/               # Data fetching, state, auth
│   ├── services/            # Firestore writes, starring
│   ├── types/               # TypeScript types
│   └── utils/               # Date, text, URL, image utilities
├── public/                  # Static assets
└── index.html               # Entry point

functions/                   # Firebase Cloud Functions
└── src/index.ts             # Comment notification trigger (IFTTT webhook)

data/                        # Sample data
└── sample-cards.csv         # Dummy conversation cards (8 rows)

firebase.json                # Firebase project configuration
firestore.rules              # Firestore security rules
firestore.indexes.json       # Firestore composite indexes
```

---

## Prerequisites

- **Node.js** ≥ 18
- **Firebase CLI**: `npm install -g firebase-tools`
- A **Firebase project** (Blaze plan for Cloud Functions)
- Optionally: an **Algolia** account for search

---

## Setup

### 1. Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project and enable:
   - **Authentication** (Google and/or anonymous sign-in)
   - **Cloud Firestore**
   - **Cloud Functions** (Blaze plan)
   - **Hosting**

### 2. Configure Environment Variables

```bash
cp app/.env.example app/.env
```

Fill in your Firebase config values and (optionally) Algolia keys.

### 3. Update Project References

Search for `your-firebase-project-id` and replace with your actual Firebase
project ID. Key locations:
- `.firebaserc`
- Any deployed Cloud Function URLs

### 4. Import Data

The `data/sample-cards.csv` file shows the expected card format. To use your
own data:
1. Export your Gemini history via [Google Takeout](https://takeout.google.com/)
2. Process the export into the CSV format shown in `data/sample-cards.csv`
3. Import rows into your Firestore `cards` collection

### 5. Install and Run

```bash
# Frontend
cd app
npm install
npm run dev
```

The app will be available at `http://localhost:5173`.

### 6. Deploy

```bash
firebase login
firebase use --add

# Deploy everything
cd app && npm run build && cd ..
firebase deploy
```

---

## License

CC0 1.0 Universal — this work is dedicated to the public domain.
See [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) for details.

## Legal / Copyright

Knowledge lives in relationship, not ownership.

---

*This snapshot was generated on 2026-03-23.*
