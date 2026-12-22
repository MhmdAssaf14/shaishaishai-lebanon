# Visage Cosmetics: shaishaishai in Lebanon

The website of Visage Cosmetics, the official exclusive distributor of the Korean skincare brand shaishaishai in Lebanon.

This is a **preview**: the site is marked `noindex` and says "Preview site · opening soon" in the footer.

## What is here

| File | What it is |
|---|---|
| `index.html` | The page: content, layout and styles |
| `app.js` | Everything the page does: shop, bag, checkout, shade try-on, Sun Index |
| `config.js` | Shop settings: WhatsApp number, analytics IDs, feature switches |
| `assets/` | Product and campaign photos |
| `preview.bat` | Windows: opens the site on `http://localhost:8765` |

There is no build step. Edit a file, commit, push: GitHub Pages serves the `main` branch.

## How ordering works in the preview

There is no shop server behind the preview. Checkout builds the order (items, total, payment, name, phone, address)
as a WhatsApp message to the shop's number, and the customer presses send. The shop confirms in the chat.

Because the customer sends the message themselves, **check every total against the price list before confirming an order.**

## Changing things

- **WhatsApp number, analytics, switches:** `config.js`.
- **Prices:** the `P` table at the top of `app.js`. A product with `price: null` shows "Price coming soon" and a "Notify me" button.
- **Wording:** the `T.en` table in `app.js`. The matching text in `index.html` is only what shows before the script runs.
- **After any change to `app.js` or `config.js`:** update the `?v=` date on the two `<script>` lines in `index.html`, so browsers never mix an old script with a new page.

## Security notes

- The page carries a Content-Security-Policy (first lines of `index.html`). It lists every outside host the page may load from or talk to.
  If you add analytics or a shop server on another address, add its host there, or the browser will block it.
- The camera try-on runs in the browser. No photo or camera frame is uploaded.
- No keys, passwords or customer data belong in this repository. It is public.

## Before the official launch

- Remove the `noindex` line in `index.html`.
- Replace the site address in the `<head>` of `index.html` (canonical link, share tags) and in `config.js` (`frameGuardHosts`) with the real domain.
- Set `legalPages: true` in `config.js` once the privacy, terms and returns pages are final.
