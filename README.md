# REVE Boulder — Resident Guide

Central resident guide for REVE Boulder: https://reveboulder.github.io/resident/

Tabs (each has its own link, e.g. `/resident/#transportation`):
Home · Emergency Contacts · Door Access · Packages & Trash · Internet ·
Transportation · Pets · Apartment Care. Print prints the open tab.

## Files

- `index.html` — all tabs and their content (from the move-in handouts).
- `styles.css` — the Rêve look (cream, orange, charcoal; pill titles).
- `door.css` — Door Access tab styles, scoped from the Door Devices site's
  `site.css` and `how-to.html`.
- `app.js` — tabs, print, copy buttons, and the Door Devices map/photo viewer.
- `docs/` — the document behind each tab (Download and Print use these):
  Resident Guide (all), Emergency Contacts, How to Use DOOR, Packages & Trash
  (Bundle + Trash Policies), Internet (Quantum Fiber), Transportation (BCycle +
  RTD EcoPass), Pets (PetScreening), Apartment Care Tips; plus the maintenance
  request QR code (`maintenance-request-qr.png`).
- `icons/`, `manifest.webmanifest` — R logo (tab icon, home screen).

## Door Access

The map and photos load live from the Door Devices site
(`../doordevices/data.json`, `photos.json`, `photos/`), so updating that repo
updates this tab too. The How to Use DOOR steps are copied from
`doordevices/how-to.html`; the PDF button links to `doordevices/how-to-use-door.pdf`.

## Updating content

Edit the tab's section in `index.html` (search for `id="tab-…"`). Codes and
links (Bundle property code, BCycle promo code, Quantum referral, RTD form,
PetScreening, maintenance request) are in plain text there.

The site asks search engines not to list it; anyone with the link can open it.
