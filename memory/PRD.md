# JobLane – Product Requirements Document

## Original Problem Statement
Build a subscription-based Indian job/opportunities platform with a 24-hour free trial and ₹29/month premium plan.
- 24-hour trial from signup, one per user
- Automatic reminders (12h, 2h, expired)
- Premium: verified walk-in drives, off-campus, internships, hiring events, real-time push/email/WhatsApp, AI job recommendations, AI interview prep, resume analyzer, Google Maps navigation, advanced filters, unlimited bookmarks, priority support
- Payments: Razorpay (UPI, cards, netbanking, wallets)
- Signup: Email, Google, Mobile Number

## User Choices
- Auth: JWT email/password + Emergent Google OAuth
- Payment: Razorpay (MOCKED for MVP)
- AI: Emergent LLM Key (Claude Sonnet 4.5)
- Notifications: Email + WhatsApp (MOCKED for MVP)
- Data: Admin dashboard + seeded mock opportunities

## Architecture
- Backend: FastAPI + MongoDB (motor). JWT auth (bcrypt), Emergent Google OAuth callback, trial/subscription access logic, opportunities CRUD, bookmarks, subscription (MOCK Razorpay), AI endpoints via emergentintegrations LlmChat + Claude Sonnet 4.5.
- Frontend: React + React Router + Tailwind + shadcn UI. Dark theme with emerald accents. AuthContext with localStorage token + cookies.
- Design: Dark, high-contrast, emerald primary, amber urgency banner. Font: Outfit (display) + Inter (body). Grid-borders + glass nav.

## Personas
- Fresher/student in India (primary) – looking for walk-ins/internships
- Working professional 1-3 yrs – looking for off-campus + hiring events
- Admin – manages opportunities and views stats

## Core Requirements (static)
- Authentication (email/password + Google), 24-hour trial, ₹29/month subscription
- Opportunities discovery with filters and detail view
- AI: recommendations, interview prep chat, resume analyzer
- Bookmarks
- Admin dashboard
- Trial countdown UI with 12h/2h/expired states

## What's Been Implemented — 2026-02-12
- Backend: `/api/auth/{register,login,logout,me,google/session}`, opportunities CRUD, bookmarks CRUD, subscription (create-order, verify, cancel — MOCK Razorpay), AI recommendations (Claude Sonnet 4.5), admin stats. MongoDB indexes + seed opportunities (12) + seed admin user.
- Frontend: Landing, Login, Register, AuthCallback, Dashboard (3-col), Bookmarks, Subscribe, Admin, Profile. Trial banner with real-time countdown. Dark emerald theme. Protected routes.

## What's Been Implemented — 2026-07-18 (Iteration 3)
- **User roles renamed**: `Aspirant` (job seeker) + `Scout` (recruiter/HR) — plus admin. Cool single-word names.
- **OTP login/signup** via WhatsApp (Twilio, SID configured, auth token pending) — MOCK mode returns `dev_otp` in response. Any 10-digit Indian phone works. Endpoints: `POST /api/auth/otp/send`, `POST /api/auth/otp/verify`.
- **Naukri-style extended profile**:
  - Aspirant: dob, gender, city, phone, bio, current company/designation, total exp, notice period, current + expected CTC (LPA), skills, preferred roles, preferred locations, languages, open-to-relocate, resume/LinkedIn/GitHub/portfolio URLs. Chip inputs.
  - Scout: designation, LinkedIn, company name/website/logo/industry/size/city/about, hiring_for chips.
  - Endpoints: `PATCH /api/profile/aspirant`, `PATCH /api/profile/scout`.
- **Community feed** (`/community`): posts of 3 types — Discussion / News / Job. Filter chips, create modal, likes, comments. Endpoints: `POST/GET/DELETE /api/posts`, `POST /api/posts/{id}/like`, `GET/POST /api/posts/{id}/comments`.
- **Scout public profile** (`/scout/:userId`): company header with logo, hiring-for chips, opportunities feed, community posts.
- **Scout dashboard** (`/scout-dashboard`): scout can post opportunities directly (previously admin-only). Backend `POST /api/opportunities` now allows both `scout` and `admin` via new `require_poster` dep.
- **All 12 seeded opportunities cleared** — DB now starts empty; scouts/admins populate.
- Navbar shows role-based links (Scout: Post jobs + Community; Aspirant: Opportunities + Community + Saved).
- Login + Register pages both have "Continue with phone (OTP)" link.
- Testing agent iteration 3: **100% backend**, **95% frontend** — the one scout post-signup route bug has been fixed (now navigates to `/profile`).

## Prioritized Backlog

### P0 (blocking productionisation)
- Real Razorpay integration (currently MOCK) – user must provide Razorpay Key ID + Secret
- Real email notifications (Resend/SendGrid) for trial reminders
- WhatsApp Business API integration (Twilio) for trial reminders + new opportunity alerts

### P1 (high value)
- Trial-reminder cron: automatically send 12h/2h/expired emails + WhatsApp
- Mobile number signup + OTP verification
- Company insights page with logo + about + past drives
- Resume upload (PDF parsing) instead of paste-only
- Push notifications (web + FCM)

### P2 (nice-to-have)
- Referral program (extend trial by 24h for each referral)
- Interview tips + document checklist per opportunity
- Employer/company self-serve portal
- Analytics dashboard for admin (applies-clicked, conversion, churn)
- Testimonials from real users

## Test Credentials
See `/app/memory/test_credentials.md`
