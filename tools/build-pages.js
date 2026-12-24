// Builds one page per product (e.g. banana-pdrn-conceal-eye-cream.html) from index.html, so every product has its own
// address, title, description and search data, the way big beauty shops do it.
//
// Run it after changing index.html (header, footer, styles) or the products and their copy in app.js:
//     node tools/build-pages.js
//
// Each page is index.html with its own <head> facts and its own <main>: the product as plain HTML (what search engines
// read first), which app.js then replaces with the interactive version. Links to sections of the home page become ./#…
// Nothing here is secret or user data; the output is plain static HTML.
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const js = fs.readFileSync(path.join(ROOT, "app.js"), "utf8");

// The data section of app.js (products, lines, copy) has no browser code, so it can run here as it is.
const a = js.indexOf("/* ============ DATA ============ */"), b = js.indexOf("/* ============ STATE + STORAGE ============ */");
if (a < 0 || b < 0) throw new Error("app.js: DATA / STATE markers not found");
const D = new Function(js.slice(a, b) + "\nreturn {LINES, LINE_NAME, SHADES, P, BUNDLES, T, slugOf, pageOf};")();
const {LINES, LINE_NAME, SHADES, P, BUNDLES, slugOf, pageOf} = D, EN = D.T.en;
const BRAND = "shaishaishai";
const SEO = require("./seo.js");          // search title tail + description per product
for (const id of Object.keys(P)) if (!SEO[id]) throw new Error("tools/seo.js: no entry for " + id);

// The site address comes from the home page's canonical link (change it there at launch, then run this again).
const SITE = (html.match(/<link rel="canonical" href="([^"]+)">/) || [])[1];
if (!SITE || !SITE.endsWith("/")) throw new Error("index.html: canonical link (ending in /) not found");

const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const has = k => Object.prototype.hasOwnProperty.call(EN, k);
function swap(src, re, to, label){
  if (!re.test(src)) throw new Error("index.html: " + label + " not found");
  return src.replace(re, to);
}

// "More from shaishaishai": the rest of the product's line first, then the other lines (as on the live page)
function moreFrom(id){
  const others = Object.keys(P).filter(x => x !== id);
  return [...others.filter(x => P[x].line === P[id].line), ...others.filter(x => P[x].line !== P[id].line)];
}

function productMain(id){
  const p = P[id], key = id.replace(/-/g, "_");
  const lineHref = "./#line-" + p.line;
  const row = (label, val) => `<div><dt>${esc(EN[label])}</dt><dd>${val}</dd></div>`;
  const rts = Object.keys(BUNDLES).filter(r => BUNDLES[r].items.includes(id));
  return `<main id="main" tabindex="-1">
<section class="pdp-top" data-tint="${p.line}"><div class="wrap" id="pdTop">
  <nav class="crumbs" aria-label="Breadcrumb"><ol>
    <li><a href="./">Home</a></li><li><a href="./#shop">${BRAND}</a></li><li><a href="${lineHref}">${LINE_NAME[p.line]}</a></li><li aria-current="page">${esc(p.name)}</li></ol></nav>
  <div class="pdp">
    <div class="pd-gallery"><div class="pd-media" style="--tint:${LINES[p.line].tint}"><img id="pdImg" src="assets/${p.img}" alt="${esc(BRAND + " " + p.name)}" width="1000" height="1000"></div></div>
    <div class="pdp-info">
      <a class="pdp-brand" href="./#shop">${BRAND}</a>
      <h1 class="pdp-name">${esc(p.name)}</h1>
      <p class="card-kind">${esc(EN["k_" + key])}${p.size ? " · " + esc(p.size) : ""}${p.shades ? " · " + esc(EN.shades_n.replace("{n}", SHADES.length)) : ""}</p>
      <p class="pd-desc">${esc(EN["d_" + key])}</p>
      ${p.shades ? `<p>${esc(EN.shade_l)}: ${SHADES.map(s => esc(s.name)).join(", ")}</p>` : ""}
      <dl class="pd-facts">
        ${has("pt_" + key) ? row("pd_what", esc(EN["pt_" + key])) : ""}
        ${p.ing && p.ing.length ? row("pd_ing", `<ul class="pd-chips">${p.ing.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`) : ""}
        ${has("how_" + key) ? row("pd_how", esc(EN["how_" + key])) : ""}
        ${has("gtk_" + key) ? row("pd_gtk", esc(EN["gtk_" + key])) : ""}
      </dl>
    </div>
  </div>
</div></section>
${rts.length ? `<section class="sec pdp-rt" data-tint="surface"><div class="wrap" id="pdRt">
  <h2>${esc(EN.pdp_rt)}</h2>
  <ul>${rts.map(r => `<li><a href="./#routines">${esc(EN[r.replace("rt-", "rt_")])}</a>: ${BUNDLES[r].items.map(i => esc(P[i].name)).join(", ")}</li>`).join("")}</ul>
</div></section>` : ""}
<section class="sec pdp-more" data-tint="surface2"><div class="wrap" id="pdMore">
  <h2>${esc(EN.pdp_more)}</h2>
  <ul>${moreFrom(id).map(x => `<li><a href="${pageOf(x)}">${BRAND} ${esc(P[x].name)}</a></li>`).join("")}</ul>
</div></section>
</main>`;
}

function productLd(id, url){
  const p = P[id], key = id.replace(/-/g, "_");
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product", "@id": url + "#product",
        "name": p.name,
        "brand": {"@type": "Brand", "name": BRAND},
        "image": [p.img, p.img2].filter(Boolean).map(f => SITE + "assets/" + f),
        "description": has("pt_" + key) ? EN["pt_" + key] : EN["d_" + key],
        "category": EN["k_" + key],
        "url": url
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          {"@type": "ListItem", "position": 1, "name": "Home", "item": SITE},
          {"@type": "ListItem", "position": 2, "name": p.name, "item": url}
        ]
      }
    ]
  };
  // no "offers" until the Lebanese prices are confirmed: search engines then show the price from here
  if (p.size) ld["@graph"][0].size = p.size;
  return `<script type="application/ld+json">\n${JSON.stringify(ld, null, 2)}\n</script>`;
}

// The home page's shop grid starts as plain links to every product page: what search engines and visitors without
// JavaScript get (app.js replaces it with the product cards). Written into index.html itself.
{
  const gridRe = /<div class="grid" id="grid">[\s\S]*?<\/div>/;
  if (!gridRe.test(html)) throw new Error('index.html: <div class="grid" id="grid"> not found');
  const links = Object.keys(P).map(id => `<li><a href="${pageOf(id)}">${BRAND} ${esc(P[id].name)}</a></li>`).join("");
  const home = html.replace(gridRe, `<div class="grid" id="grid"><!-- product links: written by tools/build-pages.js --><ul class="grid-static">${links}</ul></div>`);
  if (home !== html){ fs.writeFileSync(path.join(ROOT, "index.html"), home, "utf8"); html = home; }
}

// Links to sections of the home page, written once for the whole template.
const shared = html
  .replace(/href="#top"/g, 'href="./"')
  .replace(/href="#(?=[a-z])/g, 'href="./#')
  .replace(/href="\.\/#main"/g, 'href="#main"');     // "Skip to content" stays on its own page

const made = [];
for (const id of Object.keys(P)){
  const p = P[id], key = id.replace(/-/g, "_"), file = pageOf(id), url = SITE + file;
  // brand first, then the product, then what people search for (tools/seo.js)
  const title = `${BRAND} ${p.name} | ${SEO[id].tail}`;
  const desc = SEO[id].desc;
  if (title.length > 78) throw new Error(`${id}: title is ${title.length} characters; keep it under 78`);
  if (desc.length > 160) throw new Error(`${id}: description is ${desc.length} characters; keep it under 160`);
  const img = SITE + "assets/" + p.img;
  let out = shared;
  out = out.replace("<!doctype html>", `<!doctype html>\n<!-- Built by tools/build-pages.js from index.html and app.js. Don't edit this file: edit those, then run: node tools/build-pages.js -->`);
  out = swap(out, /<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`, "title");
  out = swap(out, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(desc)}">`, "description");
  out = swap(out, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`, "canonical");
  out = swap(out, /<meta property="og:type" content="[^"]*">/, `<meta property="og:type" content="product">`, "og:type");
  out = swap(out, /<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(BRAND + " " + p.name)}">`, "og:title");
  out = swap(out, /<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(desc)}">`, "og:description");
  out = swap(out, /<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">`, "og:url");
  out = swap(out, /<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${img}">`, "og:image");
  out = swap(out, /<meta property="og:image:alt" content="[^"]*">/, `<meta property="og:image:alt" content="${esc(BRAND + " " + p.name)}">`, "og:image:alt");
  out = swap(out, /<meta property="og:image:width" content="[^"]*">/, `<meta property="og:image:width" content="1000">`, "og:image:width");
  out = swap(out, /<meta property="og:image:height" content="[^"]*">/, `<meta property="og:image:height" content="1000">`, "og:image:height");
  out = swap(out, /<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${esc(BRAND + " " + p.name)}">`, "twitter:title");
  out = swap(out, /<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${esc(desc)}">`, "twitter:description");
  out = swap(out, /<meta name="twitter:image" content="[^"]*">/, `<meta name="twitter:image" content="${img}">`, "twitter:image");
  out = swap(out, /<script type="application\/ld\+json">[\s\S]*?<\/script>/, productLd(id, url), "JSON-LD");
  out = swap(out, /<link rel="preload" as="image" href="[^"]*">/, `<link rel="preload" as="image" href="assets/${p.img}">`, "image preload");
  out = swap(out, /<body>/, `<body data-product="${id}">`, "<body>");
  out = swap(out, /<main id="main" tabindex="-1">[\s\S]*?<\/main>/, productMain(id), "<main>");
  fs.writeFileSync(path.join(ROOT, file), out, "utf8");
  made.push({file, title, title_len: title.length, desc_len: desc.length});
}

// A product that left the shop leaves its old page behind: remove pages this script built that it no longer builds.
const MARK = "<!-- Built by tools/build-pages.js from index.html and app.js.";
const removed = [];
for (const f of fs.readdirSync(ROOT)){
  if (!f.endsWith(".html") || made.some(m => m.file === f)) continue;
  const head = fs.readFileSync(path.join(ROOT, f), "utf8").slice(0, 400);
  if (head.includes(MARK)){ fs.unlinkSync(path.join(ROOT, f)); removed.push(f); }
}
if (removed.length) console.log("removed old product pages:", removed.join(", "));

// sitemap.xml (kept out of the public repo until launch): home, every product page, then the legal pages it already lists
const smPath = path.join(ROOT, "sitemap.xml");
if (fs.existsSync(smPath)){
  const keep = (fs.readFileSync(smPath, "utf8").match(/ *<url><loc>[^<]*(returns|terms|privacy)\.html<\/loc>.*<\/url>/g) || []);
  const rows = [`  <url><loc>${SITE}</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>`]
    .concat(Object.keys(P).map(id => `  <url><loc>${SITE}${pageOf(id)}</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>`))
    .concat(keep);
  fs.writeFileSync(smPath, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join("\n")}\n</urlset>\n`, "utf8");
}
console.log(JSON.stringify(made, null, 1));
