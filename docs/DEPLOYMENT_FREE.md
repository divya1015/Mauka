# MAUKA — 100% Free Hosting & Architecture Guide

Is guide mein poora MAUKA system kaise kaam karta hai aur aap ise **bina kisi paisa kharch kiye (Free Tier)** live kaise deploy kar sakte hain, wo simple steps mein samjhaya gaya hai.

---

## 1. Poora System Kaise Kaam Karta Hai?

1. **Database — MongoDB Atlas (`M0` Free Tier — \$0):**
   - Saare users, preferences, opportunities, reports, aur verification logs yahan save hote hain.
2. **Backend (`backend/`) — Node.js + Express (`Render` Free Tier — \$0):**
   - Ye platform ka main dimaag hai: Login/Signup, Skill & State/City filtering, Public Submissions, Admin Moderation, aur **har 6 ghante mein Auto-Sync** (Remotive, Arbeitnow, The Muse, Himalayas, Devpost, Codeforces, Opportunity Desk, RapidAPI Events, aur Google Alerts RSS).
3. **Web Panel (`dashboard/`) — Next.js (`Vercel` Hobby Free Tier — \$0):**
   - **`/`**: Admin Console (opportunities manage karne, filters lagane, RSS/Events sync karne, aur Profile edit karne ke liye).
   - **`/submit`**: Public Submission Form (kisi bhi organizer, academy, ya college ke liye — bina login ke opportunity submit karne ke liye).
4. **Mobile App (`mobile/`) — Flutter (Android / iOS / Chrome Web):**
   - Sirf `backend/` API se baat karta hai (`HTTPS` par deploy hone ke baad Wi-Fi IP ya `adb reverse` ki zaroorat khatam ho jaati hai!).

---

## 2. Free Cloud Deployment Steps (Jab Aap Ready Hon)

### Step 1: GitHub par Push karein
```bash
git add .
git commit -m "MAUKA MVP ready"
```
(Apne private GitHub repo par push karein — `.env` files `.gitignore` ki wajah se automatically safe rahengi.)

### Step 2: Backend Deploy on Render (\$0 Free)
1. `https://render.com` par jaayein → **New + → Web Service** (ya `render.yaml` Blueprint use karein).
2. Root Directory: `backend`, Build: `npm install`, Start: `npm start`.
3. Environment Variables mein daalein:
   - `MONGODB_URI` = aapka MongoDB Atlas connection string
   - `JWT_SECRET` = koi bhi lamba random text
   - `CORS_ORIGIN` = aapka Vercel dashboard URL (e.g. `https://mauka-admin.vercel.app`)
   - `RAPIDAPI_KEY` = optional RapidAPI key
4. Deploy hone ke baad aapko live URL milega, jaise `https://mauka-backend.onrender.com`.

### Step 3: Web Dashboard Deploy on Vercel (\$0 Free)
1. `https://vercel.com` par jaayein → **Add New Project** → apna GitHub repo select karein.
2. **Root Directory** set karein: `dashboard`.
3. Environment Variable add karein:
   - `NEXT_PUBLIC_API_BASE_URL` = `https://mauka-backend.onrender.com/api`
4. Deploy par click karein — aapka live Web Dashboard + `/submit` page ready ho jayega!

### Step 4: Android APK Build (Share karne ke liye)
```bash
cd mobile
flutter build apk --release --dart-define=API_BASE_URL=https://mauka-backend.onrender.com/api
```
APK yahan banega: `mobile/build/app/outputs/flutter-apk/app-release.apk` — aap ise kisi ke bhi phone par install kar sakte hain!
