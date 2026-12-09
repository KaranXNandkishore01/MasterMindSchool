<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:151B4B,100:24307A&height=210&section=header&text=The%20Visarg%20Galaxy&fontSize=46&fontColor=ffffff&fontAlignY=38&desc=TheVisarg%20International%20Academy%2C%20Panchmari&descSize=17&descAlignY=58&animation=fadeIn" width="100%" alt="The Visarg Galaxy Animated Header" />

<a href="https://github.com/KaranXNandkishore01/MasterMindSchool">
  <img src="https://readme-typing-svg.demolab.com?font=Inter&weight=600&size=18&duration=2800&pause=900&color=151B4B&center=true&vCenter=true&width=640&lines=Campus+Website+%26+Enterprise+School+ERP;Geofenced+Selfie+Attendance+%26+Leave+Workflow;MasterX+AI+%26+CA+18%25+GST+Financial+Desk" alt="Animated Tagline" />
</a>

</div>

Official web platform and internal operations system for **TheVisarg International Academy, Panchmari** (State Highway, Panchmari, Madhya Pradesh).

It pairs a public-facing school website with an authenticated ERP for Management, Teachers, Accountants, and Support Staff—covering admissions, student records, fee & GST accounting, geofenced selfie attendance, leave approvals, and **MasterX**, a role-aware AI & CA assistant.

---

## Architecture at a Glance

The repository is split into two standalone apps:

- **`frontend/`** — React 19 SPA built with Vite 8, Redux Toolkit, React Router 7, Tailwind CSS v4, and Axios. Uses `vite.config.js` to proxy `/api` and `/uploads` locally, and `vercel.json` rewrites in production.
- **`backend/`** — Express 5 REST API backed by MongoDB (Mongoose 9) with a JSON fallback store (`backend/data/store.json`) for offline resilience. Secured with JWT (`httpOnly` cookies + `Bearer` fallback), `bcrypt`, Helmet, strict CORS, and `express-rate-limit`.

---

## Key Capabilities

### Public Website (`/`)
- Institutional overview, Campus Highlights, Facilities showcase (`School_front`, Computer Lab, Science Labs, Library, Sports Complex, Auditorium, Innovation Center, Bus Transport, Lunch Area), Leadership, Noticeboard, Admissions FAQ, and Careers.
- Online **Admission Appointment** booking (`/admissions`) and **Career Application** submissions with PDF resume upload (`/careers`), plus an interactive Panchmari campus map and inquiry form (`/contact`).

### Management & Admin ERP (`/management/dashboard`)
- **Student Information System (SIS)**: Admissions, profile updates, cumulative student dossiers, and printable **Transfer Certificates (TC)** with QR verification.
- **Staff & HR**: Employee directory, daily attendance roster, leave approval queue (`Pending` / `Approved` / `Rejected`), monthly salary disbursement, printable pay slips, and experience certificates.
- **Fees & Accounts**: Fee collection, due tracking, absent fine calculation, printable receipts, and **18% GST** Chartered Accountant Excel workbooks generated via `exceljs`.
- **CMS**: Live management of notices, campus gallery images, job postings, appointments, job applications, and contact messages.

### Class Teacher Workspace (`/teacher/dashboard`)
- **Class Operations**: Daily student attendance (`Present`, `Absent`, `Late`, `Leave`) with ₹10/day absent fine tracking, Excel exports, student profile edits, syllabus progress, PTM remarks/marks, and classroom camera verification.
- **Self-Service Check-In/Out & Leave**:
  - Live front-camera **Check-In / Check-Out** selfie capture with campus GPS verification.
  - **Leave Application** form (full-day or half-day) routed directly to Management for approval.
  - **Read-Only Track Record**: Personal attendance and leave history locked from teacher edits or self-approval.

### Staff Portal (`/staff/portal`, `/staff/attendance`)
- Mobile-friendly employee login for geofenced selfie check-in/out, read-only attendance logs, profile lookup, and HR helpdesk tickets.

### MasterX AI & CA Desk (`/api/masterx/*`)
- **Guest Mode**: Answers questions about the Academic Calendar, notices, facilities, and admissions while blocking access to financial, student, and staff records.
- **Authenticated Mode**: Provides live database summaries, notice drafting (with explicit confirmation tokens), and CA GST financial reporting.

---

## Repository Layout

```text
├── backend/
│   ├── app.js                  # Express middleware, CORS, Helmet, rate limiting, routes
│   ├── server.js               # Database connection & server bootstrap
│   ├── .env.example            # Required backend environment variables
│   ├── data/store.json         # Local JSON fallback data store
│   └── src/
│       ├── config/db.js        # MongoDB connection config
│       ├── controllers/        # Auth, ERP, Management, Staff, Academic, Public, MasterX
│       ├── middleware/         # JWT protect/authorize & rate limiters
│       ├── models/             # Mongoose schemas
│       ├── routes/             # API routers (/api/*)
│       ├── services/masterx/   # Agent, CA advisor, LLM provider, tool handlers
│       └── utils/              # Data store, memory cache, seed utilities
└── frontend/
    ├── index.html
    ├── vercel.json             # Production SPA fallback & API proxy rewrites
    ├── .env.example            # Optional VITE_API_URL override
    └── src/
        ├── assets/             # Campus photography, HeroIntro.gif, Sitelogo.png, icons
        ├── components/         # Layout, ProtectedRoute, ERP print modals, MasterX, Teacher & Academic hubs
        ├── features/auth/      # Redux auth slice
        ├── pages/              # Public, Auth, Management, Teacher, and Staff views
        ├── store/              # Redux store configuration
        └── utils/              # Cross-tab realtimeSync helper
```

---

## Local Development

### Prerequisites
- **Node.js** 18+ (verified on Node 24)
- **MongoDB** (Atlas cluster or local instance)

### 1. Start the Backend
```bash
cd backend
npm install
cp .env.example .env
```

Update `backend/.env` with your credentials:

| Variable | Description | Example |
| :--- | :--- | :--- |
| `PORT` | API port | `5000` |
| `NODE_ENV` | `development` or `production` | `development` |
| `CLIENT_URL` | Allowed frontend origin(s), comma-separated | `http://localhost:3000` |
| `MONGO_URI` | MongoDB connection string | `mongodb+srv://...` |
| `JWT_SECRET` | Secret for signing auth tokens | `your_secret_key` |
| `AI_PROVIDER` | `deterministic`, `openai`, or `gemini` | `deterministic` |
| `AI_API_KEY` | Provider API key (if external LLM enabled) | — |
| `AI_MODEL` | Model identifier | `gpt-4o-mini` |

```bash
npm run dev
```

### 2. Start the Frontend
```bash
cd frontend
npm install
npm run dev
```
The Vite dev server runs on port `3000` and proxies `/api/*` and `/uploads/*` to `http://127.0.0.1:5000`.

### Build & Lint
```bash
cd frontend
npm run lint
npm run build
```

---

## API Surface

| Prefix | Responsibility |
| :--- | :--- |
| `GET /api/health` | Service health & uptime check |
| `/api/auth` | Login, logout, session verification (`/verify`), logout-all-devices, registration |
| `/api/users` | User profile & admin user management |
| `/api/public` | Public gallery, notices, jobs, contact form, admission appointments, job applications |
| `/api/management` | Admin CMS CRUD for notices, gallery, jobs, inquiries, appointments, applications |
| `/api/erp` | Students, daily class attendance, fee records, ERP dashboard metrics |
| `/api/staff` | Staff directory, selfie check-in/out punch, teacher self-service & leaves, payroll, helpdesk |
| `/api/academic` | Syllabus tracking, academic calendar, PTM remarks/marks, classroom camera verification |
| `/api/masterx` | MasterX chat, action confirmation, conversation history, CA GST Excel export |

---

## Production Deployment

- **Backend (Render)**:
  - Set `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, and `CLIENT_URL`.
  - `app.set('trust proxy', 1)` is configured for accurate client IP rate-limiting behind reverse proxies, and auth cookies automatically switch to `SameSite=None; Secure` for cross-origin Vercel-to-Render sessions.
  - Ensure your MongoDB Atlas Network Access list permits connections from your Render service.
- **Frontend (Vercel)**:
  - Set the project Root Directory to `frontend`, Build Command to `npm run build`, and Output Directory to `dist`.
  - [vercel.json](frontend/vercel.json) handles client-side route fallbacks and rewrites `/api/*` and `/uploads/*` to the Render backend. If you prefer direct API calls, set `VITE_API_URL` in Vercel's environment variables.
