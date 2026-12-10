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

## Personal links (keep them working)

REVE Office (Residents › Resident link, and the Check In email's "Resident
Information Website") sends residents a link like `…/resident/#k=CODE`.
Residents usually get it once and keep using it for their whole lease, so:

- Never change `RES_LINK_KEY` (here and in REVE Office) or the way codes are
  decoded. New details may be added to the code; old fields must keep their
  meaning, and the site must still work when a field is missing.
- The code holds the first name, unit, floor, the unit's outline on the site
  map, address, mailbox, floor plan details, move-in date and the move-in
  requirements still open on the day the link was made. Nothing personal is
  stored in this repo or on the plain site.
- Move-in requirements: the resident checks off the rest on their device
  (saved under an anonymous id); when all three are done the panel shrinks to
  a "complete" card, and it's gone after the move-in date.
- Floor plan images are kept here in `floorplans/` (copied from REVE Office),
  so My Apartment doesn't depend on the office site's files.
