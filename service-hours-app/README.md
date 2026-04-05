# ServiceTrack — Service Hours Tracking & Verification

A minimal MVP web app for high school students, teachers, and organizations to log, track, and verify community service hours.

---

## Tech Stack

| Layer    | Tech                              |
|----------|-----------------------------------|
| Frontend | React 18 + Vite + Tailwind CSS    |
| Backend  | Node.js + Express                 |
| Database | SQLite (via better-sqlite3)       |
| Auth     | JWT (email + password)            |
| QR Codes | `qrcode` (server-side generation) |
| PDF      | jsPDF + jspdf-autotable (client)  |

---

## Project Structure

```
service-hours-app/
├── backend/
│   ├── .env              # Environment variables
│   ├── package.json
│   ├── db.js              # SQLite schema + connection
│   └── server.js          # Express API (all routes)
├── frontend/
│   ├── package.json
│   ├── vite.config.js     # Dev proxy to backend
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── index.html
│   └── src/
│       ├── main.jsx
│       ├── index.css
│       ├── api.js         # API helper functions
│       ├── App.jsx         # Root component + routing
│       └── components/
│           ├── AuthPage.jsx         # Login / Signup
│           ├── StudentDashboard.jsx # Student view
│           ├── AdminDashboard.jsx   # Admin view
│           └── CheckinPage.jsx      # QR check-in page
└── README.md
```

---

## Setup Instructions

### Prerequisites
- Node.js 18+ installed
- npm or yarn

### 1. Clone / Download the project

### 2. Start the Backend

```bash
cd backend
npm install
npm run dev
```

Server starts at **http://localhost:3001**.  
SQLite database (`data.db`) is created automatically on first run.

### 3. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

App opens at **http://localhost:5173**.  
API requests are proxied to the backend automatically.

---

## How to Test Each Feature

### 1. Authentication
1. Open http://localhost:5173
2. Click **Sign up** → create a student account (e.g., `student@test.com`)
3. Sign out, then create an admin account (e.g., `admin@test.com`, select "Teacher / Admin")
4. Sign in with either account to see the appropriate dashboard

### 2. Log Service Hours (Student)
1. Sign in as a student
2. Click **+ Log Service Hours**
3. Fill in date, hours, organization, description
4. Click **Save Entry** → entry appears with "pending" status

### 3. Approve / Reject Entries (Admin)
1. Sign in as an admin
2. See all student submissions in the **Submissions** tab
3. Click **Approve** or **Reject** on any pending entry
4. Filter by status using the filter buttons
5. Student can see updated status on their dashboard

### 4. Create Events + QR Check-in (Admin)
1. Sign in as admin → go to **Events** tab
2. Click **+ Create Event** → fill in details → submit
3. A QR code is generated for the event
4. The QR code links to `/checkin/:eventId`
5. Students scan the QR code (or open the link), sign in, and check in
6. Check-in auto-creates an approved service entry
7. Admin can click "View participants" to see who checked in

### 5. Export PDF (Student)
1. Sign in as a student with some logged entries
2. Click **📄 Export PDF**
3. A PDF downloads with your name, total hours, and a table of all entries

---

## Environment Variables

**Backend** (`backend/.env`):
```
PORT=3001
JWT_SECRET=change-this-to-a-random-secret-in-production
FRONTEND_URL=http://localhost:5173
```

---

## API Endpoints

| Method | Path                        | Auth   | Description                |
|--------|-----------------------------|--------|----------------------------|
| POST   | /api/auth/signup            | —      | Create account             |
| POST   | /api/auth/login             | —      | Login                      |
| GET    | /api/entries                | Token  | Student's own entries      |
| POST   | /api/entries                | Token  | Log new hours              |
| GET    | /api/admin/entries          | Admin  | All entries                |
| PATCH  | /api/admin/entries/:id      | Admin  | Approve / reject entry     |
| GET    | /api/events                 | Token  | List events                |
| GET    | /api/events/:id             | Token  | Event + participants       |
| POST   | /api/events                 | Admin  | Create event + QR code     |
| POST   | /api/events/:id/checkin     | Token  | Check in to event          |
| GET    | /api/export                 | Token  | Data for PDF export        |

---

## Suggested Next Improvements

1. **Email verification & password reset** — add email sending (e.g., Resend or Nodemailer) so accounts are verified and passwords can be recovered.

2. **Organization accounts** — let community organizations sign up, confirm hours from their side, and appear in a directory students can search.

3. **Photo/file attachments** — allow students to upload proof (photos, signed forms) alongside their hour entries for stronger verification.
