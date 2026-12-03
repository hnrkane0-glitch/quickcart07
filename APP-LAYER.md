# QuickCart mobile app layer (v4)

Phones and tablets get an app-style layout. **Desktop is unchanged**: all layout rules sit under `html.qc-app`,
a class that is only set on narrow screens (<= 900px) or touch devices up to 1400px wide.

Preview on a laptop: add `?qcapp=1` to any URL (`?qcapp=0` turns it off, `?qcapp=reset` clears it).

## New files (assets/)
| File | Purpose |
|---|---|
| `qc-install.js` | Install controller. Android/Chrome one-tap prompt; iPhone/iPad "Add to Home Screen" guide; in-app-browser warning. Lives in the top window (index.html) and child iframes reuse it. |
| `qc-app.css` | All app-mode styles (scoped under `html.qc-app`). |
| `qc-app.js` | Mode detection, safe areas, install icon, table-to-cards, pop-ups to bottom sheets, keyboard handling, pull-to-refresh. |
| `qc-app-admin.js` | Dashboard: app bar, bottom tabs (Home, Orders, POS, Products, More), "More" screen built from the live sidebar, Back-button history. |
| `qc-app-pos.js` | POS: floating sale bar, slide-up sale sheet, "..." menu that triggers the original toolbar buttons. |

## Edited files
- `index.html`: viewport-fit=cover, iOS home-screen meta tags, loads qc-install.js, installed app opens straight to /dashboard (or /login) with a shorter loader.
- `manifest.json`: start_url `/?source=pwa`, app shortcuts (POS, Orders, Dashboard), categories.
- `sw.js`: cache v17, precaches the new files, **offline fix**: cached pages now match even with the router's `?timestamp` query.
- `admin.html`, `pos.html`, `store-builder.html`, `page-editor.html`, `backend.html`, landing + marketing pages: added the includes (nothing removed).

## Notes
- The layout adapts live: iPad portrait = bottom tabs, iPad landscape = side navigation kept, touch-sized.
- The More screen mirrors `aside.sidebar`, so new modules and role/plan restrictions apply automatically.
- Store Builder / Page Editor headers: Save / Publish / View live / undo / redo are reachable on phones.
- Customer storefront (`shop.html`) is deliberately untouched.
- Deploy, then on Android Chrome the install icon installs in one tap; on iPhone it opens the Share guide.
