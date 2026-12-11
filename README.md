<div align="center">

# Smart Bill Scanner

### Smart Receipt Scanner & GST Expense Ledger (PWA)

[![React](https://img.shields.io/badge/React-19-0f766e?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-115e59?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-0f766e?style=for-the-badge&logo=firebase&logoColor=white)](https://firebase.google.com/)
[![PWA](https://img.shields.io/badge/PWA-Offline%20Ready-14b8a6?style=for-the-badge)](https://vite-pwa-org.netlify.app/)
[![Vercel](https://img.shields.io/badge/Vercel-Live%20App-0f172a?style=for-the-badge&logo=vercel&logoColor=white)](https://smart-bill-scanner.vercel.app/)

A responsive, mobile-first Progressive Web App (PWA) for scanning receipts, extracting vendor, date, GST, and total amounts, managing a cloud-synced expense ledger with sequential daily bill IDs (`BILL-YYYYMMDD-001`), tracking monthly spend on a calendar, and exporting statements to PDF, CSV, and Excel.

**[Launch Live App](https://smart-bill-scanner.vercel.app/)** ... **[Report an Issue](https://github.com/karthees-m/smart-bill-scanner/issues)**

</div>

---

## Key Highlights

- **Live Receipt Scanner & Upload:** Portrait viewfinder with alignment guides, flash/torch toggle, front & back camera switching, and gallery/file upload.
- **Automated Receipt Parsing:** Extracts merchant name, bill date, GST amount, and grand total with inline editing before saving.
- **Smart Validation:** Detects duplicate bills (matching vendor, date, and total) and flags GST amounts exceeding the bill total.
- **Cloud-Synced Expense Ledger:** Generates sequential daily IDs (`BILL-YYYYMMDD-001`) with instant search, category filters, zoomable receipt inspection, and full CRUD support.
- **Analytics, Calendar & Exports:** Filter spend by category, payment mode (`UPI`, `Cash`, `Card`), and date range, inspect monthly calendar totals, and export to **PDF**, **CSV**, or **Excel (`.xlsx`)**.
- **Installable PWA:** Offline service-worker caching, light/dark theme persistence (`billscan_theme`), and one-tap app installation.

---

## System Architecture

```mermaid
flowchart LR
    A[React + Vite PWA UI] --> B[Receipt Extractor]
    A --> C[Firebase Authentication]
    A --> D[Cloud Firestore]
    A --> E[Service Worker & Manifest]
    F[Vercel Edge Hosting] --> A
```

---

## Receipt Capture & Ledger Workflow

```mermaid
flowchart TD
    A[Tap to Scan or Upload Receipt] --> B[Live Camera Viewfinder or File Picker]
    B --> C[Capture Photo & Extract Vendor, Date, GST, Total]
    C --> D[Preview Data & Run Duplicate / GST Checks]
    D --> E{Save to Ledger?}
    E -->|Retake| B
    E -->|Save| F[Store in Cloud Firestore]
    F --> G[Ledger, Filters, Calendar & PDF / CSV / Excel Export]
```

---

## Core Modules & Capabilities

| Module | Source File(s) | Key Capabilities |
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

### 3. Live Deployment

Hosted on **Vercel** at [https://smart-bill-scanner.vercel.app/](https://smart-bill-scanner.vercel.app/) with `VITE_FIREBASE_*` environment variables configured for Firebase Auth and Cloud Firestore, and `smart-bill-scanner.vercel.app` registered under Firebase **Authorized domains**.

---

## Author

**Kartheeswaran M**  
GitHub: [@karthees-m](https://github.com/karthees-m) · Live Project: [smart-bill-scanner.vercel.app](https://smart-bill-scanner.vercel.app/)
