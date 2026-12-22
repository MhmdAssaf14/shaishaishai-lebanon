// Shop settings read by index.html. Change values here; no code changes needed.
// Everything in this file is public. Never put a password, a secret key or a token here.
// When the site is served by the shop server, the server sets `api` for you.
window.SSS_CONFIG = Object.assign({
  api: null,               // shop server address, e.g. "https://api.yourdomain.com". null = preview mode: orders are sent by WhatsApp
  whatsapp: "96181070130", // WhatsApp Business number: country code + number, digits only
  whishLogo: false,        // true once the official logo is saved as assets/payments/whish.svg
  legalPages: false,       // true once privacy.html, terms.html and returns.html are final and published
  frameGuardHosts: ["mhmdassaf14.github.io"],   // on these hosts the shop refuses to load inside another site's frame; add the real domain at launch
  // Analytics (both off while empty). Before switching either on:
  //  1. add its hosts to the Content-Security-Policy in index.html;
  //  2. GA4: turn OFF "Outbound clicks" under Enhanced measurement, or it records the WhatsApp order link,
  //     which carries the customer's name, phone and address.
  ga4: "",                 // Google Analytics 4 ID, e.g. "G-XXXXXXXXXX"
  metaPixel: "",           // Meta Pixel ID
  turnstileSiteKey: ""     // Cloudflare Turnstile site key (spam protection, used with the shop server only)
}, window.SSS_CONFIG || {});
