# CAMPUS CREW — AI-Powered Smart Campus Management & Digital Twin

**UBDT College of Engineering, Davangere, Karnataka**

CAMPUS CREW is a full-stack smart campus platform combining role-based academic operations (Admin, Multi-Department Lecturer, Student), Gemini-powered AI timetable rescheduling, an interactive Three.js 3D Digital Twin, and a cascading infrastructure failure simulator.

---

## Tech Stack

- **Frontend:** React 18 + Vite, JavaScript, Tailwind CSS (Light & Dark themes), Lucide Icons
- **3D Digital Twin:** Three.js + `@react-three/fiber` + `@react-three/drei`
- **Database, Auth & Storage:** Firebase Authentication, Cloud Firestore, Firebase Storage (with automatic Local Persistent Mode using `localStorage` + `IndexedDB` when `.env` is unconfigured)
- **AI Backend Proxy:** Node.js + Express (`server/index.js`) & Firebase Cloud Functions v2 (`functions/index.js`) calling Gemini API securely server-side
- **Hosting & Security:** Firebase Hosting, `firestore.rules`, `storage.rules`

---

## Quick Start (Frontend + Local Persistent Mode)

```bash
cd campus-crew
npm install
npm run dev
```

Open `http://localhost:5173`. You can immediately use the **Admin**, **Lecturer**, and **Student** portals with persistent local storage and IndexedDB file uploads.

### Demo Credentials (Password: `password123`)
- **Admin:** `admin@ubdtce.edu.in`
- **Lecturer (Multi-Dept CSE & ISE):** `rajeshwari.cse@ubdtce.edu.in`
- **Student (CSE 5th Sem):** `aarav.4bd22cs001@ubdtce.edu.in`

---

## Secure Gemini AI Backend Setup

Never place `GEMINI_API_KEY` in `VITE_*` frontend variables. Run the backend proxy separately:

```bash
cd server
npm install
# Create ../.env or set GEMINI_API_KEY in environment
npm start
```

Vite automatically proxies `/api/*` to `http://localhost:3001`.

---

## Firebase Setup & Deployment

1. Create a project in [Firebase Console](https://console.firebase.google.com/).
2. Enable **Authentication** (Email/Password), **Cloud Firestore**, and **Firebase Storage**.
3. Copy `.env.example` to `.env` and fill in your `VITE_FIREBASE_*` keys.
4. Deploy security rules, functions, and hosting:

```bash
npm run build
firebase deploy --only firestore:rules,storage,functions,hosting
```

For Cloud Functions secret management:
```bash
firebase functions:secrets:set GEMINI_API_KEY
```

---

## 3D Digital Twin Note

The interactive 3D campus model is a **clearly labeled conceptual architectural placeholder** representing UBDTCE Davangere blocks, floor layers (Foundation, Ground, 1st, 2nd, Roof), configurable Auditorium seating (200–1200 seats), and live operational status synced with the Cascading Failure Simulator until official UBDT CAD/BIM blueprints are supplied.
