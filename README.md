# Interactive AI Code Review Platform

A full-stack **MERN** application with **AI-powered code reviews**, **real-time collaboration**, and a **CI/CD pipeline**. Built as a placement project.

## 🚀 Tech Stack
- **Frontend**: React (Vite) + Vanilla CSS (Premium Dark Mode)
- **Backend**: Node.js + Express.js
- **Database**: MongoDB + Mongoose
- **Real-time**: Socket.io WebSockets
- **AI**: Google Gemini API
- **CI/CD**: GitHub Actions

## 🏃 Running Locally

### Prerequisites
- Node.js (v18+)
- MongoDB running locally (`mongod`)
- Google Gemini API Key

### 1. Start Backend
```bash
cd backend
# Add your Gemini API key to .env
echo "GEMINI_API_KEY=your_key_here" >> .env
npm run dev
# Runs on http://localhost:5000
```

### 2. Start Frontend
```bash
cd frontend
npm run dev
# Runs on http://localhost:5173
```

## ✨ Features
- **Authentication** — Register/Login with JWT
- **Upload Code Snippets** — Paste code, select language
- **Monaco Editor** — VS Code-like editing experience
- **AI Review** — Click "Request AI Review" to get Gemini AI line-by-line feedback
- **Real-time Comments** — Multiple users can comment on the same snippet simultaneously via WebSockets
- **Jump to Line** — Click any comment to jump to that line in the editor
- **Stats Dashboard** — See all your snippets, languages used, and filters

## 🔧 CI/CD
GitHub Actions pipeline at `.github/workflows/ci.yml` runs automatically on every push to `main`:
- Installs backend dependencies
- Installs and builds the frontend

## 📁 Project Structure
```
cv project/
├── .github/workflows/ci.yml   # GitHub Actions CI/CD
├── backend/
│   ├── models/                 # MongoDB Schemas (User, Snippet, Comment)
│   ├── routes/                 # Express Routes (auth, snippets, ai)
│   ├── server.js               # Express + Socket.io server
│   └── .env                    # Environment variables (not committed)
└── frontend/
    ├── src/
    │   ├── components/         # Navbar, Toast
    │   ├── context/            # AuthContext (global auth state)
    │   ├── pages/              # Auth, Dashboard, SnippetEditor
    │   ├── services/           # api.js (centralized API calls)
    │   └── index.css           # Premium dark mode design system
    └── vite.config.js          # Vite config with API proxy
```
