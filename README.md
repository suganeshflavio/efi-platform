# EFI BlueGreen — Modern Web3 Revamp Ecosystem

A decoupled full-stack, modern Web3-inspired revamp of **[indiaenvironment.org](https://indiaenvironment.org/)** and **[efiblog.org](https://efiblog.org/)** (*"Search for Water!"*) for the **Environmentalist Foundation of India (E.F.I)**.

---

## 1. Folder Architecture (Decoupled Multi-App Layout)

```text
d:\EFI\
├── backend/   → Node.js 22 + Express + TypeScript + SQLite (node:sqlite) + SHA-256 Proof Ledger   [Port 4000]
├── web/       → Main User App (indiaenvironment.org revamp) — React + Vite + Tailwind v4         [Port 5173]
├── blog/      → Standalone Field Journal (efiblog.org revamp) — React + Vite + Tailwind v4       [Port 5174]
├── admin/     → EFI Command Center (Admin Portal + CMS + Ledger Audit) — React + Vite + Recharts [Port 5175]
├── scripts/   → dev-all.mjs concurrent launcher
└── package.json
```

---

## 2. Quick Start

```powershell
# Launch Backend + Web + Blog + Admin together
npm run dev:all

# Or launch each individually
npm run dev:backend   # http://localhost:4000
npm run dev:web       # http://localhost:5173
npm run dev:blog      # http://localhost:5174
npm run dev:admin     # http://localhost:5175

# Build all four projects for production
npm run build:all

# Re-seed sample database (optional, creates backend/data/efi.db)
node --disable-warning=ExperimentalWarning --import tsx backend/src/seed.ts --force
```

---

## 3. Admin Portal Demo Credentials

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@indiaenvironment.org` | `EfiAdmin@2026` | Full CRUD across projects, events, donations, blog, badges, ledger, settings & users |
| **Blog Editor** | `editor@efiblog.org` | `EfiEditor@2026` | Compose/edit/publish stories on `efiblog.org` & moderate comments |
| **Chapter Lead** | `karthik@indiaenvironment.org` | `EfiLead@2026` | Manage projects, events, volunteer check-ins & messages |

*(All passwords are hashed with random-salt `crypto.scryptSync` and verified using `crypto.timingSafeEqual`.)*

---

## 4. Business Analysis & Product Capabilities

### A. Main Web App (`web/` — `indiaenvironment.org` Revamp)
- **Hero Telemetry Ribbon:** Water bodies revived (`400+`), states (`18`), volunteer hours (`184,500+`), and verified pledges pulled live from backend.
- **Interactive India Hydro Map:** SVG pan-India chapter visualization plotting real latitude/longitude nodes (`Sirukalathur Lake`, `Pozhichalur North Pond`, `Zundal Mansarovar`, `Chakia Pond`, `Panchot Pond`, `Besant Nagar Samudra`, `Kunnam ForesTree`, `Selvachintamani Kulam`, `Madambakkam Lake`, etc.).
- **Before / After Scientific Restoration Lens:** Draggable simulation slider comparing degraded silt baselines against revived BlueGreen ecology.
- **Projects Directory & Case Studies:** Filterable by state, status, category, and search; individual deep-dive pages with scientific methods, related drives, related blog dispatches, and ledger proof hashes.
- **Programs Hub:** Authentic EFI programs (*Lake Restoration*, *ForesTree*, *Samudra*, *Science Badge*, *Cyclakes*, *Schoolwaale*, *Hydrostan & E.F.A*, *Biodiversity Wall Art*).
- **Weekend Volunteering & Internships:** Live capacity bars + RSVP modal persisting directly into SQLite + Admin queue.
- **Web3 Impact Ledger & Soulbound Eco-Badges:** Live EIP-1193 (`window.ethereum`) wallet detection + instant Demo Eco-Wallet generator, 3D tilt holographic Soulbound Badge cards, minting flow, and one-click SHA-256 chain integrity verification.
- **Transparent Giving Sandbox:** Demo UPI / Card / Crypto (USDC) / CSR pledge form emitting an instant mock 80G tax reference and chained ledger proof block.

### B. Standalone Blog Platform (`blog/` — `efiblog.org` *"Search for Water!"*)
- **Dual Reading Theme:** Toggle smoothly between **Hydro-Obsidian Dark** and **Archival Warm Paper** reading modes (`Newsreader` + `Instrument Serif`).
- **Taxonomy & Discovery:** Category pills, `#BlueGreen` regional chapter filter tags, live search, featured cover spotlight, `#BlueGreen` regional archive (`/regions`), and **Hydrostan** visual dispatch hub (`/hydrostan`).
- **Article Reader:** Reading progress bar, safe Markdown rendering (`react-markdown`), interactive **Endorse / Clap** persistence, share link copy, **Web3 Content Provenance Certificate** modal (SHA-256 block index & hash), related stories, and live **Community Comments**.

### C. Admin Command Portal (`admin/`)
- **KPI & Analytics Dashboard:** Live Recharts visualizations (monthly momentum area chart, category donut, state-wise silt bar chart) + recent ledger blocks.
- **Full CRUD + File Uploads:** Projects (with base64 image uploads to `/media/uploads/`), weekend drives, volunteer check-in (auto-mints `VOLUNTEER_PROOF`), donation verification (auto-mints `DONATION_VERIFIED`), Blog CMS with **split Markdown editor + live preview** + comments moderation queue, Soulbound badge revocation, contact inquiry triage, subscriber CSV export, and site settings.

---

## 5. Transparency Notice (Demo Web3 Layer)

The **EFI BlueGreen Impact Ledger** uses a real, locally persisted **SHA-256 hash-chained block structure** (`prev_hash → hash`) verified live from genesis block `#0` to tip via `GET /api/ledger/verify`. Wallet connection supports real injected EIP-1193 wallets (e.g., MetaMask) alongside a gasless Demo Eco-Wallet mode. Donations and Soulbound Badge minting run in **local sandbox simulation mode** — no real payments are charged and no mainnet transactions are broadcast. The schema is designed for straightforward anchoring onto Polygon Amoy / Ethereum L2 smart contracts in production.
