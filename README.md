# DNSC e-Clearance Hub — Web Client (`IT312 Track A`)

Decoupled **Vue 3 + Vite + Tailwind CSS** frontend client for the **DNSC e-Clearance Hub**.  
All data, authentication, and business rules are consumed strictly via the Hub REST API (no direct database access — Requirement **R8**).

---

## Prerequisites & UI Dependencies
* **Node.js** 20+ (verified on v24) & **npm**
* Running Hub REST API backend (`https://dnsc-clearance-hub-api.onrender.com/api/v1/` or `http://127.0.0.1:8000/api/v1/`)
* **Core & UI packages** (installed automatically via `npm install` from `package.json`):
  * `vue`, `vue-router`, `pinia`, `axios`
  * `tailwindcss`, `@tailwindcss/vite` (Tailwind CSS v4)
  * `reka-ui`, `clsx`, `tailwind-merge`, `class-variance-authority` (shadcn-vue accessible headless primitives & utilities)
  * `lucide-vue-next`, `lenis`, `qrcode`

---

## Setup Steps

1. **Install dependencies:**
   ```powershell
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local`:
   ```powershell
   Copy-Item .env.example .env.local
   ```
   Variables:
   * `VITE_API_BASE_URL` — Base URL of the Hub REST API ending in `/api/v1/`

3. **Start the development server:**
   ```powershell
   npm run dev
   ```
   Open `http://localhost:5173`.

4. **Build for production:**
   ```powershell
   npm run build
   ```

---

## Routes & Role Views
* `/login` — JWT authentication for `student`, `staff`, and `admin`
* `/verify/:token?` — Public QR clearance slip verification (no login required)
* `/student` — Student Portal (`student` role)
* `/staff` — Office Staff Sign-Off Dashboard (`staff` role, office-scoped)
* `/admin` — Admin & Registrar Control Center (`admin` role)

---

## Team Collaboration & Documentation
See [docs/README.md](docs/README.md) for the 4-member branch/file ownership breakdown and per-member documentation folders.
