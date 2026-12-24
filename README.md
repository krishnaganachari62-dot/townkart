# TownKart — Local-Services & Commerce Marketplace

**Project Owner:** Krishna Ranganath Ganachari  
**Initial Launch:** Guledgudda, Bagalkot District, Karnataka, India  
**Expansion Roadmap:** Bagalkot, Vijayapura, Hubli-Dharwad, and across India

TownKart connects local customers with neighborhood kirana stores, vegetable & fruit vendors, Guledgudda Khana & Ilkal handloom shops, medical stores, restaurants, and home-service technicians (plumbers, electricians, mechanics) in one mobile-first web app (with Android PWA install support).

---

## 1. Windows 11 Beginner-Friendly Setup Instructions

### Step 1: Install Node.js
1. Download **Node.js (LTS version 18 or 20+)** from [https://nodejs.org](https://nodejs.org).
2. Run the installer and click **Next** until finished (keep default options).
3. Extract this `super-local.zip` folder to a convenient location, such as `C:\Projects\super-local`.

### Step 2: Install Dependencies
1. Open **PowerShell** or **Command Prompt** in Windows 11.
2. Navigate to the project folder:
   ```powershell
   cd C:\Projects\super-local
   ```
3. Install both backend and frontend packages:
   ```powershell
   npm run install:all
   ```
   *(Or run `npm install` inside `backend` and then inside `frontend` separately.)*

### Step 3: Run the Project Locally (Zero-Config Demo Mode)
By default, TownKart runs in **Demo Mode** (`DATA_MODE=demo`) using a local JSON database (`backend/data/demo-db.json`) pre-loaded with Guledgudda shops, products, and sample orders—so you can test everything immediately without setting up external accounts.

Open **two** PowerShell windows:

**Window 1 — Start Backend API (`http://localhost:5000`):**
```powershell
cd C:\Projects\super-local\backend
npm run dev
```

**Window 2 — Start Frontend App (`http://localhost:5173`):**
```powershell
cd C:\Projects\super-local\frontend
npm run dev
```

Open your browser and visit **[http://localhost:5173](http://localhost:5173)**.

---

## 2. Demo Login Accounts (Password: `demo1234`)

On the **Login** page, you can click any of the quick-fill buttons or enter these credentials:

| Role | Name | Mobile Number | Password |
| :--- | :--- | :--- | :--- |
| **Super Admin (Owner)** | Krishna Ranganath Ganachari | `9900000001` | `demo1234` |
| **Customer** | Ramesh Kulkarni | `9900000002` | `demo1234` |
| **Merchant** | Mallikarjun Pattar | `9900000003` | `demo1234` |
| **Delivery Partner** | Basavaraj Hugar | `9900000005` | `demo1234` |

*(For the **Demo OTP** login tab, use any 10-digit Indian mobile number and OTP `123456`.)*

---

## 3. Connecting to Supabase PostgreSQL (Production Database)

When you are ready to switch from local Demo Mode to **Supabase PostgreSQL**:
1. Create a free project at [https://supabase.com](https://supabase.com).
2. Open **SQL Editor** in Supabase and run:
   - First: `database/schema.sql` (creates all 12 tables and indexes).
   - Second: `database/seed.sql` (inserts Guledgudda demo users, categories, and settings).
3. Copy `backend/.env.example` to `backend/.env` and update:
   ```env
   DATA_MODE=supabase
   SUPABASE_URL=https://your-project-id.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
   JWT_SECRET=your-long-random-secret-string
   ```
4. Restart the backend server (`npm run dev`).

---

## 4. Folder Structure Explained

```text
super-local/
├── .env.example              # Master environment variable reference
├── package.json              # Root helper scripts
├── database/
│   ├── schema.sql            # Complete PostgreSQL / Supabase table schema
│   └── seed.sql              # Initial Guledgudda categories, users & settings
├── backend/
│   ├── .env.example          # Backend environment template
│   ├── package.json          # Express, JWT, bcrypt, Zod, Supabase SDK
│   ├── src/
│   │   ├── index.js          # Express server entry point
│   │   ├── config/           # Env loader & Supabase client
│   │   ├── db/               # Unified store (Demo JSON + Supabase) & Guledgudda seed data
│   │   ├── middleware/       # JWT auth, role checks (RBAC), Zod validation, error handling
│   │   ├── routes/           # REST APIs: auth, public, customer, merchant, delivery, admin
│   │   └── utils/            # Order lifecycle state transition rules
│   └── tests/
│       └── api.test.js       # Automated end-to-end API tests
└── frontend/
    ├── .env.example          # Frontend API URL template
    ├── public/               # PWA manifest, Service Worker (sw.js), 192px & 512px icons
    └── src/
        ├── i18n/             # English (en.js) & Kannada (kn.js) translations
        ├── context/          # AuthContext, CartContext, LocationContext (town selector)
        ├── services/         # API fetch wrapper
        ├── utils/            # INR currency formatter, date & status helpers
        ├── components/       # Navbar, Footer, ShopCard, ProductCard, StatusBadge, ProtectedRoute
        └── pages/            # Customer, Merchant, Delivery Partner, and Super Admin pages
```

---

## 5. Testing Instructions

1. **Run Backend Automated Tests:**
   ```powershell
   cd C:\Projects\super-local\backend
   npm test
   ```
   This verifies health checks, town-based shop filtering, role-based access control (RBAC), and the full order lifecycle (Customer -> Merchant -> Delivery -> Super Admin).

2. **Test Frontend Production Build:**
   ```powershell
   cd C:\Projects\super-local\frontend
   npm run build
   ```

---

## 6. Implemented Features vs. Incomplete External Integrations

### Implemented & Working
- **Customer Panel:** Mobile registration/login, location-aware shop discovery (Guledgudda, Bagalkot, Vijayapura, Hubli-Dharwad), 12 local categories, shop & product search, stock-validated cart, Delivery vs. Pickup checkout, INR formatting, step-by-step order tracking, order cancellation, and complaint submission.
- **Merchant Panel:** Shop profile & delivery/pickup settings, full product CRUD (add, edit price/stock, pause, delete), order accept/reject/prepare/dispatch workflow, delivery partner assignment, daily & monthly sales metrics.
- **Delivery Partner Panel:** View & accept delivery assignments, shop pickup & customer drop-off details with click-to-call links, delivery status updates, and earnings/payout dashboard.
- **Super Admin Panel:** Platform KPIs, daily/weekly/monthly sales, order & commission reports, shop approval/suspension, featured listings, subscription plan management, delivery partner payouts, platform expenses, category & user management, promotional ads, complaints resolution, and configurable commission/fee settings.
- **Architecture & UX:** English + Kannada (`ಕನ್ನಡ`) language switcher, JWT + bcrypt authentication, server-side RBAC, Zod input validation, PWA manifest + service worker for Android installation.

### Incomplete / External Integrations (Require Live Credentials)
- **Live SMS OTP:** Currently uses a **Demo OTP (`123456`)** endpoint. To enable real SMS, integrate MSG91, Twilio, or Fast2SMS in `backend/src/routes/auth.js`.
- **Online Payments (UPI / Cards):** Currently supports **Cash on Delivery (COD)**, **Pay at Shop**, and a clearly labeled **UPI Demo Simulation**. To accept live payments, integrate **Razorpay** or **PhonePe PG** webhooks.
- **Live GPS Map Tracking:** Order tracking shows real-time status steps, delivery partner contact, and ETA minutes. Live map pin tracking requires Google Maps / Mapbox API keys.
- **Push Notifications:** In-app status updates work on refresh; real-time push alerts require Firebase Cloud Messaging (FCM).
