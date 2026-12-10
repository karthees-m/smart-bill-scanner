# BillScan — Smart Receipt Scanner & GST Expense Ledger

[![React](https://img.shields.io/badge/React-19-0f766e?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-115e59?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-0f766e?logo=firebase&logoColor=white)](https://firebase.google.com/)
[![PWA](https://img.shields.io/badge/PWA-Offline%20Ready-14b8a6)](https://vite-pwa-org.netlify.app/)
[![Deployment](https://img.shields.io/badge/Deployed%20On-Vercel-0f172a?logo=vercel&logoColor=white)](https://vercel.com/)

A responsive, mobile-first Progressive Web App (PWA) for scanning receipts, extracting vendor, date, GST, and total amounts, managing a cloud-synced expense ledger with sequential daily bill IDs (`BILL-YYYYMMDD-001`), tracking monthly spend on a calendar, and exporting statements to PDF, CSV, and Excel.

**Live App:** [https://smart-bill-scanner.vercel.app/](https://smart-bill-scanner.vercel.app/)

---

## System Architecture

```mermaid
flowchart LR
    subgraph Client["Client (React + Vite PWA)"]
        UI["Navbar, Scanner, Ledger, Filters, Calendar, Profile"]
        SW["Service Worker & Web Manifest"]
        OCR["Receipt Extractor (receiptExtractor.js)"]
    end

    subgraph Cloud["Firebase & Hosting"]
        Auth["Firebase Auth (Google Sign-In)"]
        FS["Cloud Firestore (User Bills & Profile)"]
        Vercel["Vercel Edge & Static Hosting"]
    end

    UI --> OCR
    UI --> Auth
    UI --> FS
    UI <--> SW
    Vercel -.-> UI
```

---

## Receipt Capture & Ledger Workflow

```mermaid
flowchart TD
    A["Tap to Scan / Upload Receipt"] --> B["Live Camera Viewfinder or File Picker"]
    B --> C["Capture Photo & Extract Details (Vendor, Date, GST, Total)"]
    C --> D["Preview & Verify Data Sheet (Duplicate & GST Check)"]
    D --> E{"Save to Ledger?"}
    E -- "Retake" --> B
    E -- "Save" --> F["Save to Cloud Firestore (billDb.js)"]
    F --> G["Ledger, Filters, Calendar & PDF/CSV/Excel Export"]
```

---

## Core Modules & Capabilities

| Module | File(s) | Key Capabilities |
| :--- | :--- | :--- |
| **Navigation Shell** | `src/components/Navbar.jsx`, `src/components/Navbar.css` | Collapsible desktop sidebar, mobile bottom navigation bar, daily bill counter (`Today`), and account status |
| **Receipt Scanner** | `src/components/Scanner.jsx`, `src/components/Scanner.css` | Live camera viewfinder, torch toggle, front/back camera switch, upload mode, duplicate & GST validation |
| **Expense Ledger** | `src/components/Ledger.jsx`, `src/components/Ledger.css` | Sequential bill IDs (`BILL-YYYYMMDD-001`), search, category filtering, zoomable receipt modal, edit & delete |
| **Spend & GST Filters** | `src/components/Filters.jsx`, `src/components/Filters.css` | Multi-criteria filtering by category, payment mode (`UPI`, `Cash`, `Card`), and date range with totals |
| **Monthly Calendar** | `src/components/Calendar.jsx`, `src/components/Calendar.css` | Date-wise bill count and spend overview with direct jump-to-ledger inspection |
| **Profile & PWA** | `src/components/Profile.jsx`, `src/components/Profile.css` | Account overview, light/dark theme toggle (`billscan_theme`), and one-tap PWA install trigger |
| **Export Engine** | `src/components/ExportModal.jsx`, `src/components/Footer.jsx` | Export filtered records to PDF (`jspdf` + `html2canvas`), CSV, and Excel (`xlsx`) |
| **Data & Auth Layer** | `src/firebase.js`, `src/services/billDb.js`, `src/utils/receiptExtractor.js` | Google authentication, real-time Firestore subscription, CRUD operations, and receipt detail parsing |

---

## Project Structure

```text
smart-bill-scanner/
├── public/
│   ├── ai-catalog.json
│   └── llms.txt
├── src/
│   ├── components/
│   │   ├── Calendar.jsx
│   │   ├── Calendar.css
│   │   ├── ExportModal.jsx
│   │   ├── ExportModal.css
│   │   ├── Filters.jsx
│   │   ├── Filters.css
│   │   ├── Footer.jsx
│   │   ├── Footer.css
│   │   ├── Ledger.jsx
│   │   ├── Ledger.css
│   │   ├── LoginPage.jsx
│   │   ├── LoginPage.css
│   │   ├── Navbar.jsx
│   │   ├── Navbar.css
│   │   ├── Profile.jsx
│   │   ├── Profile.css
│   │   ├── Scanner.jsx
│   │   └── Scanner.css
│   ├── services/
│   │   └── billDb.js
│   ├── utils/
│   │   └── receiptExtractor.js
│   ├── App.jsx
│   ├── App.css
│   ├── firebase.js
│   └── main.jsx
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── README.md
└── vite.config.js
```

---

## Local Development & Deployment

### 1. Run Locally

```bash
git clone [https://github.com/karthees-m/smart-bill-scanner.git](https://github.com/karthees-m/smart-bill-scanner.git)
cd smart-bill-scanner
npm install
cp .env.example .env
npm run dev
```

### 2. Production Build & Preview

```bash
npm run build
npm run preview
```

### 3. Deploy to Vercel

1. Push the repository to GitHub (`main` branch).
2. Import the repository into **Vercel** and set build command `npm run build` and output directory `dist`.
3. Add all `VITE_FIREBASE_*` environment variables in **Vercel Project Settings -> Environment Variables**.
4. Add the deployed `*.vercel.app` domain under **Firebase Console -> Authentication -> Settings -> Authorized domains**.

---

## Author

**Kartheeswaran M**  
GitHub: [https://github.com/karthees-m](https://github.com/karthees-m)
