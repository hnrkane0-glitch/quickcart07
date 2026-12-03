# QuickCart — what changed in this build

**Brand & look**: new open-C / open-Q logo (nav, footer, admin, backend, favicons, app icons, OG image); black/white loading screen; orange/navy brand layer removed; every public page, dashboard, POS and storefront uses the same white/black Geist style with checked text contrast.

**Backend console** (`/backend`): Inbox (account requests, package requests, contact messages, support tickets) · Owners & features (one switch per feature, saved instantly) · Subscriptions · Support (change the support phone/email/WhatsApp once — it updates the site and every dashboard).

**Features** (`assets/qc-industry.js`): Hotel, Hospital (+ pharmacy selling), Lounge & Bar, Services, Security & Fraud cases, Outlets & Sync — each self-contained with its own staff, roles, attendance and payroll, payments (cash/card/transfer/split) and printable receipts. Receipt store name is editable; "Powered by QuickCart" always prints.

**Other**: POS advanced filter fixed · export format picker (Excel, CSV, PDF, JSON, Sheets text) · invoice forms change per document type · feature switches also control Outlets & Sync · staff and owner permission storage separated (`qc_ent` vs `qc_modules`).

**Single backend**: the old "🛠 Backend" tab inside the dashboard (assets/admin-tools.js) was removed. The sidebar item now opens `/backend` (backend.html + api/console.js) — the only backend. `api/platform.js` + `assets/platform.js` stay: they are the runtime config every dashboard reads, not a second UI. Service-worker cache bumped to v14 so browsers drop the old copy.

**Paystack removed everywhere**: no Paystack keys, buttons, wording, scripts or server code remain. Customers pay by bank transfer, Moniepoint/Monnify, OPay, Flutterwave or POS terminals (Moniepoint/OPay). Removed: `api/paystack.js` (the plans list now comes from `/api/plans`), the Paystack provider in `api/gateway.js`, `api/terminal.js` and `api/webhook.js`, the Paystack public-key box and "Pay Now (card)" checkbox in the dashboard, the Paystack card checkout in the store (`assets/shop.js`), and all public-page text (landing, FAQ, features, how-it-works, privacy, terms). Bank-account details stay, still locked with the owner's password. A store that had saved Paystack as its gateway is shown as "not set up" until it picks another.

**Modules no longer mix between owners**: the browser keeps a copy of the signed-in account's modules (`qc_ent`). That copy is now stamped with whose it is (`qc_ent_for`) and ignored if it belongs to anyone else; every login/refresh overwrites it; if another tab signs in as a different account this tab reloads. Staff are stamped as `owner/username`.


---

## Owner isolation, feature-level plans, module sidebar

**Nothing mixes between owners on one browser any more**
- `qc-db.js` now has a session guard (`QCSess`). If another tab signs in as a different owner/staff (or signs out), every other open tab stops reading/writing the database immediately and reloads as the new account.
- Browser-saved data is now stored per account (`qc_outlets_c:<owner>`, `qc_pos_c:<owner>`, `qc_pos_q:<owner>` offline sales, `qc_pos_lq`, POS price level/profile, stock-count threshold, affiliate links). Before, these were shared, which is why one owner's outlets showed up on another.
- POS drops a saved outlet that isn't one of the signed-in account's outlets; the page editor always uses the signed-in owner.
- Offline sales saved under the old shared key (`qc_pos_q`) are left untouched and are NOT synced into any account.

**QuickCart Core is no longer default; every feature is switchable and priced**
- `assets/qc-catalog.js`: Core, Hotel, Hospital, Lounge & Bar and Services now list features as objects `{id, name, price, panels/roles/tab}`. Default prices add up to the old module prices.
- Per owner (Backend → Owners → Modules & features): a switch for every module and every feature, plus a price box per feature. Stored in `config.features` / `config.featurePrices`. Totals, subscriptions, MRR and invoices use them.
- Dashboard, POS, staff roles, hotel/hospital/lounge/services tabs and the orders/products/inventory exports all obey the switches. Dashboard, Settings and Help come with every account.
- An owner with no modules is stored as `entitled: ['none']` (Firebase drops empty lists, which used to turn into "everything on").
- Pricing and signup pages let visitors tick individual features; their choice arrives on the lead and pre-fills "Register client".

**Module sidebar**
- Hotel, Hospital, Lounge & Bar and Services now list their features down the left sidebar under the module when it is opened (the tab strip stays on phones).

## v3 — categories, sources and banks are the owner's own
- Product form: no preset categories. Owners create their own ("➕ Add new category…" or 🗂 Manage categories: add / rename / emoji / subcategories / delete). Saved to the same list the Store Builder, Page Editor, POS filters and storefront use.
- Product source: no Jumia/Konga/Slot. "My Store" plus any source the owner adds. Affiliate page: owners add any store with their own tag/parameter.
- Payments: any local bank or wallet account can be added (dashboard Settings and POS Settings). Card machine field accepts any bank. OPay/Moniepoint named only where their gateway/terminal keys are entered.

## v16 — owner-defined categories, sources and bank accounts
- Product form: no preset categories. Owners create their own (dropdown "Add new category…" or 🗂 Manage categories). Shared with Store Builder / Page Editor / storefront.
- Product source: no preset Jumia/Konga/Slot. Owners add their own sources.
- Affiliate page: owners add any store with their own tag.
- Payments: owners add any local bank/wallet account (dashboard + POS); copy no longer favours specific banks.

## v4 — Mobile app layer
Phones and tablets now get an app-style layout (bottom tabs, More screen, POS sale sheet, install icon).
Desktop unchanged. See APP-LAYER.md.
