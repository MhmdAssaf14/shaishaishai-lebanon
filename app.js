(() => {
"use strict";

/* ============ CONFIG (config.js) ============ */
const CFG = window.SSS_CONFIG || {};
// API: back-end address. null = preview mode: there is no shop server, so an order is sent to the shop as a WhatsApp message.
// Accepted: "" (same address as the page), an https:// origin, or localhost while developing. Anything else is ignored.
const API = (v => typeof v === "string" && (v === "" || /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(v) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(v)) ? v : null)(
  typeof CFG.api === "string" ? CFG.api.replace(/\/+$/, "") : null);
const LIVE = API !== null;
const WHATSAPP = String(CFG.whatsapp || "").replace(/\D/g, "");
// Clickjacking guard. Static hosting cannot send a frame-ancestors header, so on the real site (the hosts listed in
// config.js) the shop refuses to run inside another site's frame and offers to open in its own tab instead.
// PROD: the page is on its real address (the hosts listed in config.js, or any GitHub Pages address).
const PROD = (Array.isArray(CFG.frameGuardHosts) ? CFG.frameGuardHosts : []).includes(location.hostname) || /\.github\.io$/i.test(location.hostname);
const FRAMED = (() => {
  if (window.top === window.self || !PROD) return false;
  try { return window.top.location.origin !== location.origin; } catch (e) { return true; }
})();
const SHOP = "Visage Cosmetics";         // the shop's own name; "shaishaishai" is the brand it distributes
const BRAND = "shaishaishai";            // shown above every product name (search engines and shoppers look for the brand first, as on Sephora)
const brandTag = () => `<span class="brand-tag">${BRAND}</span> `;   // the space keeps "shaishaishai" and the name apart for screen readers
const LEGAL = CFG.legalPages === true;   // privacy / terms / returns pages are published and can be linked
// Defaults below are replaced by the live catalog (prices, fees, stock) when the back end is connected.
let FREE_DELIVERY = 50;               // USD threshold
let DELIVERY_FEE = 4;                 // USD under threshold

/* ============ DATA ============ */
const LINES = {
  banana:{tint:"#FBF5D9", dot:"#F4C842", tile:"banana-shades-7.jpg"},
  aloe:{tint:"#E9F0EA", dot:"#9FB5A4", tile:"aloe-ampoule.jpg"},
  caf:{tint:"#FCEBD3", dot:"#EB8E0D", tile:"caffeine-booster.jpg"}      // tile: the picture on the line's "Shop by line" tile
};
const LINE_NAME = {banana:"BANANA PDRN", aloe:"ALOE PDRN", caf:"CAFFEINE SHOT"};
const LINE_ORDER = ["caf", "banana", "aloe"];                     // CAFFEINE SHOT first, everywhere (the shop filters by line)
// Shade photos (23 Dec 2026), all the brand's own, none recoloured:
//   assets/banana-cut-<id>.webp     that shade's tube, cut out of the 7-tube photo on shaishaishai.kr (product 303)
//   assets/banana-smear-<id>.jpg    that shade's cream, from the shade chart on the same page (its labels removed)
//   assets/banana-sq-<id>.jpg       a square of that cream, for the shade buttons
//   assets/banana-onskin-<id>.jpg   skin: true only: "5 shades to match your skin" (shaishaishai.shop). Honey and
//                                   Ginger are newer (isNew: the KR page launches them as new) and have no such photo.
const SHADES = [
  {id:"cream",   name:"Cream",   c:"#F2D7BF", ink:"#161714", skin:true},
  {id:"vanilla", name:"Vanilla", c:"#E9C49E", ink:"#161714", skin:true},
  {id:"honey",   name:"Honey",   c:"#DFB48A", ink:"#161714", isNew:true},
  {id:"latte",   name:"Latte",   c:"#D4A276", ink:"#161714", skin:true},
  {id:"ginger",  name:"Ginger",  c:"#C38E62", ink:"#161714", isNew:true},
  {id:"caramel", name:"Caramel", c:"#B07A4F", ink:"#FFFFFF", skin:true},
  {id:"toffee",  name:"Toffee",  c:"#7E4F32", ink:"#FFFFFF", skin:true}
];
// price: a number once the Lebanese retail price is confirmed; null shows "Price coming soon". Before launch (no back
// end) "Add to bag" still works: the bag is then sent to the shop on WhatsApp, which replies with prices (canBag).
// The shop sells these eleven (owner's list, 23 Dec 2026). Shop order = the order below: CAFFEINE SHOT first, each line
// in the order its products are used. Not sold here (owner's decisions, 22–23 Dec 2026): ALOE PDRN Cooling Mud Mask,
// REPAIR MILKY, LIPOSOME REPAIR and GREEN PAPAYA.
// Names and sizes as printed on the packs, except: the Ampoule's 30ml is the owner's list (the brand sells 50ml; it says
// a 30ml bottle is being prepared), and "Dark Spot Eye Cream" is the brand's new name for the CAFFEINE SHOT Collagen
// Eye Cream, same formula (the tube in the photos still says Collagen Eye Cream).
const P = {
  "caf-booster":    {name:"CAFFEINE SHOT Toning Booster", ing:["Caffeine 1.5%", "Niacinamide 2%", "PHA (gluconolactone)", "Centella asiatica extract"], line:"caf", size:"200ml", price:null, img:"caffeine-booster.jpg", img2:"caffeine-cups.jpg"},
  "caf-bubble":     {name:"CAFFEINE SHOT Vita C Bubble Serum", ing:["Niacinamide 5%", "Caffeine 1.8%", "Adenosine 0.04%", "Sea buckthorn water 74%"], line:"caf", size:"110ml", price:null, img:"caffeine-bubble-serum.jpg", img2:"caffeine-bubble-serum-foam.jpg"},
  "caf-serum":      {name:"CAFFEINE SHOT Vita C Toning Serum", ing:["Niacinamide", "Vitamin C derivative", "Caffeine"], line:"caf", size:"30ml", price:null, img:"caffeine-serum.jpg", img2:"caffeine-model.jpg"},
  "caf-mask":       {name:"CAFFEINE SHOT Vita C Toning Mask", ing:["Niacinamide 2%", "Caffeine 1.8%", "Glutathione", "Vita 10 Complex"], line:"caf", size:"25ml", price:null, img:"caffeine-toning-mask.jpg", img2:"caffeine-toning-mask-face.jpg"},
  "caf-eye":        {name:"CAFFEINE SHOT Dark Spot Eye Cream", ing:["Caffeine 1.8%", "Niacinamide 2%", "Adenosine 0.04%", "Panthenol 1%"], line:"caf", size:"30g", price:null, img:"caffeine-eye-cream.jpg", img2:"caffeine-eye-cream-model.jpg"},
  "banana-eye":     {name:"BANANA PDRN Conceal Eye Cream", ing:["Banana PDRN", "Banana extract", "Niacinamide", "Panthenol", "Ectoin"], line:"banana", size:"15g", price:null, img:"banana-shades-7.jpg", img2:"banana-swatch-model.jpg", shades:true, badge:"viral"},
  "banana-sun":     {name:"BANANA PDRN Tone Up Sun Primer", ing:["3 UV filters (9%)", "Niacinamide 2%", "Banana PDRN", "Banana extract", "Ectoin", "Panthenol"], line:"banana", size:"35ml", price:null, img:"banana-sun-primer.jpg", img2:"banana-sun-primer-tube.jpg"},
  "aloe-toner":     {name:"ALOE PDRN Cooling Sebum Toner", ing:["Witch hazel leaf water 3%", "Aloe leaf water 3%", "Green tea water 2%", "Aloe PDRN", "10 types of hyaluronic acid"], line:"aloe", size:"200ml", price:null, img:"aloe-sebum-toner.jpg", img2:"aloe-sebum-toner-water.jpg"},
  "aloe-ampoule":   {name:"ALOE PDRN Cooling Repair Ampoule", ing:["Aloe leaf water 60%", "Aloe PDRN", "10 types of hyaluronic acid", "Collagen water", "Adenosine"], line:"aloe", size:"30ml", price:null, img:"aloe-ampoule.jpg", img2:"aloe-ampoule-splash.jpg"},
  "aloe-gelpad":    {name:"ALOE PDRN Cooling Gel Pad Mask", ing:["Aloe leaf water 14.7%", "Niacinamide 2%", "Adenosine 0.04%", "Aloe PDRN", "10 types of hyaluronic acid"], line:"aloe", size:"21ml", price:null, img:"aloe-gelpad-mask.jpg", img2:"aloe-gelpad-mask-sheet.jpg"},
  "aloe-cream":     {name:"ALOE PDRN Cooling Repair Cream", ing:["Aloe leaf water 66%", "Collagen water 10%", "Aloe PDRN", "10 types of hyaluronic acid", "Adenosine"], line:"aloe", size:"50ml", price:null, img:"aloe-repair-cream.jpg", img2:"aloe-repair-cream-texture.jpg"}
};
// Every product has its own page, named after the product (tools/build-pages.js writes them from index.html):
// "BANANA PDRN Conceal Eye Cream" -> banana-pdrn-conceal-eye-cream.html
const slugOf = id => P[id].name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const pageOf = id => slugOf(id) + ".html";
// Routines, products in the order of use. The brand's orders: skincare, then the Sun Primer, then the Conceal Eye Cream
// ("Banana 2-step base"); ALOE PDRN toner, ampoule, gel pad mask, cream; CAFFEINE SHOT Bubble Serum, Toning Serum, eye cream.
const BUNDLES = {
  "rt-sobhiye":{items:["caf-booster","aloe-ampoule","banana-sun","banana-eye"], steps:["tone","hydrate","spf","eyes"], price:null, img:"caffeine-booster.jpg", line:"banana"},
  "rt-office": {items:["caf-booster","caf-serum","banana-sun","banana-eye"], steps:["tone","serum","spf","eyes"], price:null, img:"caffeine-cups.jpg", line:"caf"},
  "rt-beach":  {items:["aloe-toner","aloe-ampoule","aloe-gelpad","aloe-cream"], steps:["tone","cool","mask","cream"], price:null, img:"aloe-banner.jpg", line:"aloe"},
  "rt-sahra":  {items:["caf-bubble","caf-serum","caf-eye"], steps:["foam","serum","eyes"], price:null, img:"caffeine-bubble-serum-foam.jpg", line:"caf"}
};
// One chapter per line on the home page: two products to start with, then a button that shows the whole line in the shop.
const CHAPTERS = [
  {key:"caf",    line:"caf",    img:"caffeine-booster.jpg", items:["caf-booster","caf-serum"]},
  {key:"banana", line:"banana", img:"banana-sun-primer-duo.jpg", items:["banana-sun","banana-eye"], flip:true},
  {key:"aloe",   line:"aloe",   img:"aloe-ampoule-splash.jpg", items:["aloe-ampoule","aloe-gelpad"]}
];
const CITIES = [
  {id:"beirut", lat:33.8938, lon:35.5018},
  {id:"tripoli",lat:34.4367, lon:35.8497},
  {id:"saida",  lat:33.5571, lon:35.3729},
  {id:"zahle",  lat:33.8463, lon:35.9020},
  {id:"faraya", lat:34.0130, lon:35.8250}
];
const GOVS = [
  {id:"beirut", eta:"eta_next"},{id:"mount", eta:"eta_12"},{id:"keserwan", eta:"eta_12"},{id:"north", eta:"eta_23"},{id:"akkar", eta:"eta_23"},
  {id:"beqaa", eta:"eta_23"},{id:"baalbek", eta:"eta_23"},{id:"south", eta:"eta_23"},{id:"nabatieh", eta:"eta_23"}
];
const DEMO_CODES = {
  "LB-7K2Q-0425":{p:"BANANA PDRN Conceal Eye Cream · Latte", batch:"BP2510-L", date:"2026-11"},
  "LB-3M8X-1102":{p:"ALOE PDRN Cooling Repair Ampoule", batch:"AP2509-A", date:"2026-11"}
};

/* ============ COPY: EN / AR ============ */
const T = {
en:{
  util1:"Official shaishaishai distributor in Lebanon", util3:"Free delivery from $50",
  menu:"Menu", bag:"Bag", close:"Close",
  close_bag:"Close bag", close_quiz:"Close shade finder", close_menu:"Close menu", close_product:"Close product details", bag_0:"Bag, empty", bag_1:"Bag, 1 item", bag_n:"Bag, {n} items", add_named:"Add {n} to bag", qty_less:"Remove one {n}", qty_more:"Add one {n}", qty_now:"Quantity: {n}", rm_named:"Remove {n} from bag", accepts_sr:"cash on delivery and Whish", uv_sr:"UV index: {u}, {l}", arc_sr:"The sun's path over {c} today. Sunrise {r}, sunset {s}.", nav_verify_long:"Verify a product", new_tab:"(opens in a new tab)", done_title:"Thank you", al_filter:"Filter products", al_city:"Choose a city", al_shade:"Shade", al_shade_card:"Shade on the product card", al_shade_vto:"Shade in the try-on", ch_aloe_alt:"Bottle of ALOE PDRN Cooling Repair Ampoule standing in a pool of green serum", ch_caf_alt:"Bottle of CAFFEINE SHOT Toning Booster splashed with amber liquid",
  nav_shop:"Shop", nav_shade:"Find your shade", nav_sun:"Sun Index", nav_story:"Brand story", nav_verify:"Verify",
  hero_h1:"Love the sun.<br>Keep your shade.",
  hero_sub:"The original Korean banana eye cream, by shaishaishai. It cares first and conceals second. Seven shades, from fair to medium-deep skin.",
  hero_alt:"Model holding a tube of BANANA PDRN Conceal Eye Cream, with five shades dotted under her eye",
  cta_shade:"Find my shade", cta_shop:"Shop all products",
  clock_day:"Beirut · {t} · sun {a}° high", clock_night:"Beirut · {t} · the sun is down",
  t1:"Exclusive shaishaishai distributor", t2:"Sold at Olive Young in Korea and Sephora in Australia", t3:"900,000+ banana eye creams sold since 2021", t4:"Cash on delivery or Whish",
  sh_h2:"Seven shades. One is yours.",
  sh_p:"Mostly eye cream, with a touch of tint. A moisturising base with Banana PDRN, and a tint that covers the look of dark circles.",
  shade_alt:"BANANA PDRN Conceal Eye Cream swatched under the eye",
  s_cream:"Pink ivory, for fair skin", s_vanilla:"Neutral ivory, for light skin. The original shade", s_latte:"Soft medium beige, for medium skin",
  s_honey:"Bright natural beige, for light to medium skin", s_ginger:"Neutral tan beige, for medium to tan skin",
  s_caramel:"Warm sand beige, for tan skin", s_toffee:"Deep tan brown, for medium-deep skin. The deepest shade",
  quiz_cta:"Or answer three quick questions", swap:"Not your shade? We swap it free within 14 days.",
  ch_aloe_h:"Cool down after a day under the sun.", ch_aloe_p:"Cooling care with aloe leaf water and aloe-derived PDRN, for skin that feels hot after a day outside.",
  ch_caf_h:"Your morning coffee, for skin.", ch_caf_p:"Caffeine and niacinamide for dull, tired-looking skin. Pairs well with a fenjan.",
  d_banana_eye:"Eye cream and light concealer in one step. Seven shades.", d_aloe_ampoule:"Watery cooling ampoule with 60% aloe leaf water.",
  d_caf_booster:"Watery first-step caffeine toner for dull-looking skin.", d_caf_serum:"Serum with caffeine, niacinamide and a vitamin C derivative.",
  b_viral:"900,000+ sold",
  shop_h:"Shop shaishaishai", f_all:"All products",
  bs_kicker:"Official in Lebanon · Visage Cosmetics",
  bs_intro:"An anti-aging skincare brand from Seoul, made for life under the sun. As UV gets stronger and summers get hotter, shaishaishai makes care for skin aged by sun and heat.",
  bs_f1:"Founded in Seoul, 2020", bs_f2:"Sold at Olive Young in Korea and Sephora in Australia", bs_f3:"In Lebanon only through Visage Cosmetics",
  bs_lines:"Shop by line", bs_lines_al:"Show one line",
  for_caf:"For dull, tired-looking skin", for_banana:"For the look of dark circles and dull tone", for_aloe:"For skin that feels hot after a day outside",
  crumbs:"Breadcrumb", home:"Home", pdp_rt:"Use it in a routine", pdp_rt_all:"See all routines", pdp_more:"More from shaishaishai",
  pdp_verify:"How to check a product is genuine", shades_n:"{n} shades",
  ft_discover:"Discover", ft_care:"Customer care", ft_contact:"Contact", ft_wa:"WhatsApp us", ft_faq:"Questions & answers",
  ft_tryon:"Try a shade on live", ft_korea:"What Korea already knows",
  ft_dist_short:"Official exclusive distributor of shaishaishai in Lebanon",
  shop_1:"1 product", shop_n:"{n} products", details:"View details", details_aria:"View details: {n}", k_banana_eye:"Tinted eye cream", k_aloe_ampoule:"Ampoule", k_caf_booster:"Toner", k_caf_serum:"Serum",
  add:"Add", add_to_bag:"Add to bag",
  // shade gallery, featured card, bag before prices (23 Dec)
  sg_al:"{p}, one photo per shade. Swipe, or use the arrow keys, to change the shade.", sg_of:"{s}, {n} of {t}",
  sg_prev:"Previous", sg_next:"Next", sg_hint:"Swipe to see every shade", shade_new:"New",
  qty_l:"Qty", feat_more:"Full details", more_photos:"More photos", on_skin:"{s} on skin", all_shades:"All {n} shades", pd_applied:"Under the eye",
  photo_open:"Open the photo: {n}", photo_close:"Close photo",
  req_note:"Prices coming soon. Send us your bag on WhatsApp and we'll reply.",
  req_send:"Send my bag on WhatsApp", req_end:"Please send me the prices and how to get them. Thank you.",
  keep_shopping:"Keep shopping", price_soon_short:"Price soon",
  req_sent_p:"Your bag is written out in WhatsApp. Press send there and we'll reply.",
  sun_h:"Sun Index", sun_p:"Live UV across Lebanon, and skin care to go with it.",
  sun_note:"Only the BANANA PDRN Tone Up Sun Primer is sun protection (SPF50+ PA++++). The rest is skin care. Cover up and seek shade too.",
  c_beirut:"Beirut", c_tripoli:"Tripoli", c_saida:"Saida", c_zahle:"Zahle", c_faraya:"Faraya",
  uv0:"Low", uv1:"Moderate", uv2:"High", uv3:"Very high", uv4:"Extreme",
  adv0:"Low UV right now. Enjoy being outside.", adv1:"Moderate. SPF 30+ on, hat and sunglasses, shady side at midday.", adv2:"High. Shade from 10:00 to 16:00. SPF 30+, hat, sunglasses.",
  adv3:"Very high. Out of the midday sun. Shirt, hat and SPF 50+ are a must.", adv4:"Extreme. Stay bil fay. If you must go out: shirt, hat, SPF 50+.",
  adv0n:"Sun's down. Wash off today's SPF and let your skin rest.", spf_morning:"SPF back on in the morning.", spf_rise:"It reaches 3 around {t}: SPF on 20 minutes before.", spf_low:"Out all day, or on snow or water? SPF still counts.", spf_top:"SPF on now? Top up by {t}, sooner after a swim or sweat.", spf_drop:"UV drops below 3 around {t}. Stay covered until then.", sun_routine_night:"Skin care for tonight, after today's UV", sun_burn:"Red, sore or blistered skin? Skip these tonight and ask a pharmacist.", sun_snow:"Snow bounces UV back up. On the slopes: SPF, lip balm, sunglasses.", u_morning:"Morning", u_after_spf:"After SPF", u_tonight:"Tonight",
  uv_meta_live:"Peak today {m} · live from Open-Meteo · {t}", uv_meta_est:"Estimated from the sun's position · no live data · {t}",
  
  sun_routine:"Skin care to pair with today's UV", add_all:"Add all to bag", share_sun:"Download today's card",
  sun_card:"UV {u} in {c} today.", sun_card2:"I'm in the shade.",
  rt_h:"Ready-made routines", rt_p:"Products that work together. Each routine shows what to use, when and how.",
  rt_sobhiye:"Sobhiye, Every Morning", rt_sobhiye_d:"Tone, hydrate, SPF, conceal. Out the door.", rt_sobhiye_when:"Every morning, all year",
  rt_sobhiye_s1:"Wipe on with a soaked cotton pad, or pat in with your hands.",
  rt_sobhiye_s2:"Smooth over the whole face and let it absorb.",
  rt_sobhiye_s3:"Last step of skincare: an even, generous layer over the face and neck.",
  rt_sobhiye_s4:"Dot a tiny amount under each eye and pat to blend.",
  rt_sobhiye_note:"The Sun Primer is the SPF here (SPF50+ PA++++), and it goes on before the tinted eye cream. Not waterproof: reapply after sweating, swimming or towel-drying.",
  rt_office:"Office in August", rt_office_d:"Wake up dull skin, hide the late night.", rt_office_when:"Weekday mornings, before makeup",
  rt_office_s1:"Wipe on with a soaked cotton pad, or pat in with your hands.",
  rt_office_s2:"After toner, spread a little along the skin's texture and let it absorb. Keep it away from the eyes.",
  rt_office_s3:"Last step of skincare: an even layer over the face and neck. Two thin layers sit better than one thick one.",
  rt_office_s4:"Dot a tiny amount under each eye and pat to blend.",
  rt_office_note:"The toner has mild exfoliating acids, so don't skip the Sun Primer. Not waterproof: reapply after sweating or towel-drying.",
  rt_beach:"After the Beach, Batroun", rt_beach_d:"Four steps to cool down after a day in the sun.", rt_beach_when:"Evening, after a day outdoors and after cleansing, on skin that is not sunburnt",
  rt_beach_s1:"Pat in with your hands, or wipe gently with a soaked cotton pad.",
  rt_beach_s2:"Smooth over the whole face. Add a second coat where skin feels warm.",
  rt_beach_s3:"Smooth on from the forehead down, away from the eyes and mouth. Remove after 10 to 20 minutes and pat in the rest.",
  rt_beach_s4:"Finish with an even layer over the face, and a second coat where skin still feels warm.",
  rt_beach_note:"Care for after the sun, not protection from it. Red, sore or peeling skin is sunburn: skip this and ask a pharmacist.",
  rt_sahra:"After the Sahra, Mar Mikhael", rt_sahra_d:"Three steps before bed, for dull, tired-looking skin.", rt_sahra_when:"Every evening, after cleansing",
  rt_sahra_s1:"Pump 2 to 3 times into your hand, spread the foam along the skin's texture and pat in.",
  rt_sahra_s2:"Spread a little along the skin's texture and let it absorb. Keep it away from the eyes.",
  rt_sahra_s3:"Last step: smooth a little around the eyes, outside the eye-socket bone, and let it absorb.",
  rt_sahra_note:"2 to 3 evenings a week, add the CAFFEINE SHOT Vita C Toning Mask as extra care. Dry skin: finish with a cream.",
  
  
  
  rt_named:"the {n} routine",
  pd_title:"Product details", pd_what:"What it is", pd_ing:"Key ingredients", pd_how:"How to use", pd_gtk:"Good to know",
  pd_pic:"Show picture {n}", notify_long:"Notify me on WhatsApp",
  pt_banana_eye:"Tinted eye cream for daytime: 95% eye cream, 5% colour pigment.", how_banana_eye:"After skincare and sunscreen, dot a tiny amount under each eye, pat to blend and build in thin layers. Cleanse before bed.", gtk_banana_eye:"No SPF: apply it after your sunscreen, such as the BANANA PDRN Tone Up Sun Primer. Contains fragrance, so patch test first. Coverage is light and buildable. Colour can transfer to bedding.",
  pt_aloe_ampoule:"Lightweight, watery ampoule: the first step after cleansing or toner.", how_aloe_ampoule:"Smooth over the face after cleansing. Add a second coat where skin feels warm. On first use, lift off the aluminium seal carefully and fit the nozzle cap.", gtk_aloe_ampoule:"No SPF. Avoid the eyes. Not for broken skin. Store out of direct sunlight.",
  pt_caf_booster:"Watery first-step toner, used right after cleansing, morning or evening.", how_caf_booster:"Soak a cotton pad and wipe along the skin's texture, or pat in with your hands. Follow with serum.", gtk_caf_booster:"Has mild exfoliating acids: wear sunscreen by day. Can be kept in the fridge and used cold; do not freeze. Contains fragrance and caramel colour. Keep out of the eyes.",
  pt_caf_serum:"Serum for morning and evening, after toner.", how_caf_serum:"Take a small amount with the dropper, spread along the skin's texture and let it absorb. Close the cap tightly.", gtk_caf_serum:"Contains fragrance. Avoid the eyes.",
  step_tone:"Tone", step_serum:"Serum", step_eyes:"Eyes", step_mask:"Mask", step_cool:"Cool", step_hydrate:"Hydrate",
  vf_h:"Is it the real thing?", vf_p:"Every box we import carries a numbered seal. Scan the QR on the box or type the code here.",
  vf_label:"Seal code", vf_btn:"Check", vf_demo:"Try the demo code",
  vf_ok:"Genuine. Imported by Visage Cosmetics, official distributor.", vf_prod:"Product", vf_batch:"Batch", vf_imp:"Imported",
  vf_bad:"We don't recognise this code.", vf_bad2:"Check for typos: codes start with LB- and have 8 letters and numbers. Still failing? Hold off using it and tell us where you bought it.", vf_report:"Report on WhatsApp",
  vf_empty:"Type the code printed under the QR seal.",
  kr_h:"What Korea already knows.", kr_s1:"banana conceal eye creams sold since 2021", kr_s3:"the year it reached Olive Young stores across Korea",
  kr_love:"What people love", kr_l1:"Hydrating, absorbs fast, fresh finish", kr_l2:"Natural-looking coverage under the eyes", kr_l3:"Comfortable on the skin for most reviewers", kr_l4:"Makeup sits well on top",
  kr_know:"Good to know, honestly", kr_k1:"BANANA PDRN gives light, buildable coverage. It cares first, conceals second.", kr_k2:"It has no SPF, so it goes on after your sunscreen.", kr_k3:"The tint can transfer to pillows, so cleanse before bed.",
  kr_src:"Sales figures: shaishaishai's own shipment data, to October 2026. Review themes: Hwahae and the brand's Korean store.",
  story_alt:"Model holding the BANANA PDRN tube against her cheek, five shade dots under her eye",
  st_h:"Born in Korea. At home in the Lebanese sun.",
  st_p1:"shaishaishai was founded in Seoul in 2020 on one idea: love summer without paying for it with your skin. Its formulas target ageing from light and heat, and every product is made in Korea.",
  st_p2:"Few places live under the sun like Lebanon does. So Visage Cosmetics brought the brand here, officially and exclusively, with every box traceable from Seoul to your door.",
  f1:"Founded in Seoul", f2:"Sold across Korea", f3:"Every product",
  dl_h:"Delivered across Lebanon.", eta_next:"Next day", eta_12:"1–2 days", eta_23:"2–3 days",
  g_beirut:"Beirut", g_mount:"Mount Lebanon", g_north:"North", g_akkar:"Akkar", g_beqaa:"Beqaa", g_baalbek:"Baalbek-Hermel", g_south:"South", g_nabatieh:"Nabatieh",
  g_keserwan:"Keserwan-Jbeil",
  eta_other:"Other governorates",
  dl_fee:"{f} · free from {m}",
  wa_ask:"Ask us on WhatsApp", wa_hours:"Mon–Sat, 10:00–19:00. After hours, we reply by 10:00.",
  faq_h:"Questions",
  q1:"How do I know it's authentic?", a1:"Every box carries our numbered QR seal. Scan it or enter the code under Verify. If a code doesn't check out, tell us where you bought it.",
  q2:"How can I pay?", a2:"Two ways: cash in USD to the courier when your order arrives (exact change helps), or with Whish from your Whish wallet. We confirm every order on WhatsApp before it leaves.",
  q3:"How long does delivery take?", a3:"Beirut next day, Mount Lebanon and Keserwan-Jbeil 1–2 days, other governorates 2–3 days. Free from $50, otherwise $4.",
  q4:"What if the shade isn't right?", a4:"Swap your BANANA PDRN shade free within 14 days, even if you've opened it.",
  q5:"Can I return a product?", a5:"Return unopened products within 14 days. Message us on WhatsApp and we'll arrange pickup.",
  ft_tag:"A Healthy Anti-Aging Life Under the Sun.", ft_dist:"Visage Cosmetics is the official exclusive distributor of shaishaishai in Lebanon.",
  ft_brand:"shaishaishai:",
  ft_shop:"Shop", ft_all:"All products", ft_help:"Help", ft_del:"Delivery & payment", ft_ret:"Returns & shade swap",
  proto:"Preview site · opening soon",
  bag_title:"Your bag", empty:"Your bag is empty. Start with your shade.", empty_cta:"Find my shade",
  meter_left:"{n} away from free delivery", meter_ok:"Free delivery unlocked",
  subtotal:"Subtotal", delivery:"Delivery", free:"Free", total:"Total", remove:"Remove",
  checkout:"Checkout · cash or Whish", wa_order:"Order on WhatsApp", shade_l:"Shade",
  co_title:"Delivery details", back:"Back",
  l_name:"Full name", l_phone:"Phone (WhatsApp)", l_gov:"Governorate", l_area:"Area / town", l_street:"Street & building", l_floor:"Floor (optional)", l_land:"Nearby landmark (optional)",
  choose:"Choose…", l_pay:"Payment",
  pay_cod:"Cash on delivery", pay_cod_d:"Pay the courier in USD cash when it arrives.", pay_whish:"Whish", pay_whish_d:"Pay from your Whish wallet. We'll send the request on WhatsApp.", accepts:"We accept",
  place:"Place order · {t}",
  e_name:"Enter your full name.", e_phone:"Enter a Lebanese number, like 03 123 456.", e_gov:"Choose a governorate.", e_area:"Tell us your area or town.", e_street:"Add the street and building.",
  done_h:"Order received", done_p:"We'll message you on WhatsApp to confirm before dispatch (Mon–Sat, 10:00–19:00). Nothing else to do: pay the courier in cash on arrival.", done_p_whish:"We'll send your Whish payment request on WhatsApp (Mon–Sat, 10:00–19:00). Your order ships once it's paid.", done_eta:"Expected delivery: {e}", done_ref:"Order {r}",
  done_wa:"Questions? WhatsApp us", keep:"Keep browsing",
  added:"Added to bag", view_bag:"View bag", n_products:"{n} products",
  quiz_title:"Find your shade", q_of:"Question {i} of 3",
  qa1:"Which is closest to the skin around your eyes?", qa2:"How much do you want to cover?", qa3:"What do you mostly see under your eyes?",
  o_d0:"Fair", o_d1:"Light", o_d2:"Light to medium", o_d3:"Medium", o_d4:"Medium to tan", o_d5:"Tan", o_d6:"Medium-deep or deeper", o_cov0:"A little: I just want to look fresher", o_cov1:"Dark circles", o_cov2:"Deep dark circles", r_cov0:"One thin layer is enough.", r_cov1:"Where it's darkest, add a second thin layer.", r_cov2:"Two thin layers, then a little concealer on top if you want more.",
  
  
  o_blue:"Blue or purple shadows", o_brown:"Brown shadows", o_tired:"Not much, just tired",
  r_is:"Your shade is", r_blue:"Tap it on the inner corner, where blue shows most.", r_brown:"Cover the whole darker area in one thin, even layer.", r_tired:"It gives a fresh, rested look.",
  r_between:"Between two shades? Pick the closer match, or mix the two.",
  r_deep:"Toffee is our deepest shade, made for medium-deep skin. Try it live before you order.",
  r_card:"Download my shade card", r_again:"Start again", card_find:"Find yours in Lebanon",
  im:"I'm {s}.",
  vto_btn:"Try it on", vto_title:"Try your shade, live", vto_intensity:"Coverage", vto_compare:"Hold to compare",
  vto_loading:"Loading the try-on…", vto_cam:"Starting your camera…", vto_noface:"Centre your face in good light",
  vto_denied:"Camera access is blocked. Allow it in your browser settings, or use a photo instead.",
  vto_nocam:"We couldn't find a camera. Use a photo instead.", vto_insecure:"Live try-on isn't available in this browser. Use a photo instead.",
  vto_fail:"We couldn't load the try-on. Check your connection and try again.", vto_noface_photo:"We couldn't find a face in this photo. Try a front-facing selfie in good light.",
  vto_upload:"Use a photo instead", vto_camera:"Use my camera", vto_quiz:"Answer three questions instead", vto_retry:"Try again",
  vto_privacy:"Runs on your device. Your camera and photos are never uploaded.", vto_live:"Try {s} live",
  vto_canvas:"Preview of the shade under your eyes",
  wa_msg_order:"Hello Visage Cosmetics, I'd like to order:", wa_msg_verify:"Hello Visage Cosmetics, this seal code didn't verify: {c}. I bought it from: ",
  wa_msg_help:"Hello Visage Cosmetics, I have a question: ",
  wa_msg_confirm_live:"Hello Visage Cosmetics, about my order {r} ({t}): ",
  wa_msg_notify:"Hello Visage Cosmetics, please let me know when *{n}* is available. Thank you.",
  wa_name:"Name", wa_phone:"Phone", wa_addr:"Address", wa_land:"Landmark",
  wa_deliver:"Deliver to", wa_area:"Area", wa_floor:"Floor", wa_thanks:"Thank you.",
  price_soon:"Price coming soon", notify:"Notify me", notify_shade:"Notify me about {s}", notify_aria:"Notify me on WhatsApp when {n} is available",
  co_send:"Send order on WhatsApp · {t}", co_note:"Your order opens in WhatsApp, ready to send. We'll reply to confirm delivery and payment.",
  sent_title:"Almost done", sent_h:"One step left", sent_p:"Press send in WhatsApp to place your order. Already sent? We'll reply to confirm delivery and payment.",
  sent_p_whish:"Press send in WhatsApp to place your order. Already sent? We'll reply with your Whish payment request.",
  sent_again:"Open WhatsApp again", sent_done:"Done, I've sent it", sent_edit:"Change my order", sent_thanks:"Thank you. We'll reply on WhatsApp.",
  max_qty:"That's the most we send in one order. For more, message us on WhatsApp.",
  vf_demo_tag:"Demo result · not a real check", vf_soon:"Checks go live with our first shipment. Until then, try the demo code.",
  vf_demo_other:"Seal checks aren't live yet. They start with our first shipment. Until then, try the demo code.", vf_demo_empty:"Type a seal code, or try the demo code.",
  sold_out:"Sold out", sold_out_msg:"Sorry, {n} is sold out right now.",
  placing:"Placing your order…", co_err:"We couldn't place your order. Please try again.",
  co_net:"We couldn't reach our shop. Check your connection and try again, or send the order on WhatsApp.",
  co_wa:"Send order on WhatsApp", co_agree:"By ordering, you agree to our {terms} and {privacy}.",
  terms:"Terms of sale", privacy:"Privacy policy",
  done_track:"Track this order",
  trk_h:"Track your order", trk_p:"Enter your order number and the phone number you used.",
  trk_ref:"Order number", trk_phone:"Phone", trk_btn:"Track",
  trk_nf:"We couldn't find that order. Check both numbers and try again.", trk_err:"Tracking is unavailable right now. Please try again.",
  st_new:"Received", st_confirmed:"Confirmed", st_shipped:"Out for delivery", st_delivered:"Delivered", st_cancelled:"Cancelled", st_returned:"Returned",
  trk_eta:"Expected delivery: {e}",
  vf_warn:"This code was already checked ({n}×, first on {d}). If that wasn't you, please tell us.",
  vf_void:"It has been cancelled. Tell us where you bought it and we'll take it from there.",
  vf_void_h:"This code is no longer valid.",
  vf_err:"We couldn't check the code right now. Please try again.",
  consent_txt:"We use cookies to measure visits and improve our ads.", consent_yes:"Accept", consent_no:"No thanks",
  // after usability testing (23 Dec)
  skip:"Skip to content", undo:"Undo", removed:"Removed {n}.", last_order:"Your last order: {r}",
  pv_note:"Prices coming soon. Add it to your bag, then send the bag to us on WhatsApp and we'll reply.",
  pv_note_live:"Ordering opens soon. Tap Notify me and we'll message you on WhatsApp when it does.",
  as_del:"Delivery across Lebanon: Beirut next day, elsewhere 1–3 days. {f}, free from {m}.",
  as_pay:"Pay cash on delivery or with Whish.", as_ret:"Unopened? Return it within 14 days.",
  m_help:"Help & delivery", mk_caf:"Toner, serums, mask, eye cream", mk_banana:"SPF50+ sun primer, eye cream in 7 shades", mk_aloe:"Toner, ampoule, mask, cream",
  trk_whish:"Waiting for your Whish payment. We sent the request on WhatsApp.",
  vto_save:"Save photo", quiz_back:"Back", prices_wait:"Getting the shop's prices… If this takes long, check your connection and open the bag again.",
  m_shade:"3 questions or live try-on", m_shop:"All {n} products", m_rt:"Products that work together", m_sun:"Today's UV in your city",
  m_verify:"Check the seal code on a box", m_story:"Why shaishaishai, and why Lebanon", m_help_s:"Delivery, payment and questions",
  // eleven products (23 Dec). Sources: the brand's Korean store (shaishaishai.kr, product pages and their FAQ) and
  // US store (shaishaishai.shop), read 22–23 Dec 2026, and the names printed on the packs.
  ch_all:"See all {n} {l} products",
  ch_banana_h:"The banana two-step base.",
  ch_banana_p:"Step one, the Tone Up Sun Primer: SPF50+ PA++++, a light banana-yellow tone-up and a soft, dry-touch finish. Step two, the Conceal Eye Cream for the look of dark circles. A no-makeup look, done.",
  ch_banana_alt:"Tube of BANANA PDRN Tone Up Sun Primer resting on BANANA PDRN Conceal Eye Cream and a banana slice",
  step_spf:"SPF", step_cream:"Cream", step_foam:"Foam", u_spf:"SPF", sun_routine_hot:"SPF now, and skin care for tonight",
  d_banana_sun:"SPF50+ PA++++ sunscreen, primer and tone-up in one step.", k_banana_sun:"Sun primer",
  pt_banana_sun:"Sunscreen, primer and tone-up in one, for the last step of morning skincare. A light banana-yellow cream in one shade that goes on moist and dries to a soft, dry-touch finish.",
  how_banana_sun:"As the last step of skincare, spread an even, generous layer over the face and neck. Go over areas with visible pores or fine lines once more. Two thin layers sit better than one thick one. Need coverage? Add the Conceal Eye Cream on top.",
  gtk_banana_sun:"Not waterproof: reapply after sweating, swimming or towel-drying. It evens out the look of skin tone but doesn't cover spots or dark circles. One light-yellow shade, most natural on light to medium skin. Contains fragrance. Use within 12 months of opening.",
  d_aloe_toner:"Watery first-step toner, light enough for oily skin.", k_aloe_toner:"Toner",
  pt_aloe_toner:"A clear green, watery toner (pH 5.4) for the first step after cleansing, morning and evening. Light and non-sticky.",
  how_aloe_toner:"Pour a little into your hands, smooth it on along the skin's texture and pat in. Or soak a cotton pad and wipe gently. Layer it where skin looks shiny or feels warm. Follow with serum or cream.",
  gtk_aloe_toner:"No added fragrance, no ethanol. Light enough for oily skin, but it hasn't been tested for oil or pore control. Dry skin: follow with a moisturiser. Keep out of the eyes. Use within 12 months of opening.",
  d_aloe_gelpad:"Cooling sheet mask for skin that feels hot and dry.", k_aloe_gelpad:"Sheet mask",
  pt_aloe_gelpad:"A thick, gel-like cellulose sheet soaked in a clear green essence: one single-use pouch, 21 ml of essence. In a test of 22 women with dry skin, skin warmed with infrared light was 7.46°C cooler after 10 minutes under the mask; skin without the mask cooled by 1.53°C in the same time.",
  how_aloe_gelpad:"After cleansing and toner, tap the pouch a few times, unfold the sheet and smooth it on from the forehead down, away from the eyes and mouth. Remove after 10 to 20 minutes and pat in the rest of the essence. At night, finish with cream.",
  gtk_aloe_gelpad:"Single use: use it as soon as the pouch is open, and don't sleep in it. Not for broken skin. Sunburn with blisters needs a doctor, not a mask. Contains fragrance. Keep at room temperature, away from heat, cold and direct sun.",
  d_caf_bubble:"Foaming first-step serum with niacinamide 5% and caffeine 1.8%.", k_caf_bubble:"Bubble serum",
  pt_caf_bubble:"A clear yellow serum that comes out of the pump as fine foam and turns back into liquid as you spread it: the first step after cleansing, morning or evening. Made with sea buckthorn water instead of plain water. In a test of 22 women with dry skin, measured cheek surface hydration was 145.74% higher after one use than before use (no untreated comparison).",
  how_caf_bubble:"After cleansing, pump 2 to 3 times into your hand, spread the foam along the skin's texture and pat in. Layer it 2 to 3 times where you want more. Follow with serum, then cream.",
  gtk_caf_bubble:"Not a vitamin C serum: the “Vita” in its name is the sea buckthorn (vitamin tree) water it's made with. No SPF: in the morning, finish with sunscreen. Contains fragrance. You can use it on the body too. Sensitive skin: test it on the inner arm first. Use within 12 months of opening.",
  d_caf_mask:"Sheet mask with niacinamide 2% and caffeine 1.8%, for dull-looking skin.", k_caf_mask:"Sheet mask",
  pt_caf_mask:"One soft microfibre sheet soaked in 25 ml of essence, for skin that looks dull and uneven: niacinamide 2% and caffeine 1.8%, with glutathione and the Vita 10 Complex (10 vitamin-related ingredients). The sheet clings closely and stays moist for 20 minutes.",
  how_caf_mask:"After cleansing and toner, unfold the sheet and smooth it over the face, away from the eyes and mouth. Remove after 15 to 20 minutes and pat in the rest of the essence. Use it 2 to 3 times a week, on top of your routine.",
  gtk_caf_mask:"One sheet per pouch, for one use. Contains fragrance. Keep it away from the eyes and mouth.",
  d_caf_eye:"Untinted night eye cream with caffeine 1.8% and niacinamide 2%.", k_caf_eye:"Eye cream",
  pt_caf_eye:"A thick, untinted eye cream for the last step of evening skincare: caffeine 1.8%, niacinamide 2% and adenosine 0.04% in a moisturising base with panthenol. Same formula as the CAFFEINE SHOT Collagen Eye Cream: the brand is renaming it, so the tube may still say Collagen Eye Cream.",
  how_caf_eye:"At night, as the last step, smooth a little around the eyes and let it absorb. In the morning, pat in a rice-grain amount, let it sink in, then sunscreen. You can also use it around the mouth, between the brows and on smile lines.",
  gtk_caf_eye:"No SPF. No tint, so it doesn't cover dark circles: the brand pairs it with the BANANA PDRN Conceal Eye Cream, Banana by day and this one at night. No fragrance or colourants; contains silicones. Sensitive eyes: test it behind the ear first, and keep it outside the eye-socket bone.",
  d_aloe_cream:"Light cooling gel-cream for skin that feels hot, morning and night.", k_aloe_cream:"Gel-cream",
  pt_aloe_cream:"A light, white gel-cream made with aloe leaf water (66%) in place of most of the water, plus collagen water and aloe-derived PDRN, for the cream step, morning and evening. In a test of 21 women with dry skin, facial skin warmed with infrared light was 4.00°C cooler right after one application; the untreated side cooled by 0.78°C in the same time.",
  how_aloe_cream:"After toner, smooth an even layer over the face and let it absorb. Add a second coat where skin feels warm. For extra care at night, apply a thicker layer, like a sleeping mask. Before makeup, give it 1 to 2 minutes to sink in.",
  gtk_aloe_cream:"No SPF: in the morning, sunscreen goes on top. Contains fragrance (green floral). No ethanol, silicones, mineral oil or parabens. Not for broken skin; sunburn with blisters needs a doctor, not a cream. Sensitive skin: test it behind the ear or on the inner arm first."
}
};

// Preview mode (no shop server yet): lines that would otherwise describe things that start with the first shipment.
const PREVIEW_COPY = {
  vf_p:"Every box we import will carry a numbered seal. You'll scan its QR or type the code here.",
  a1:"Every box will carry our numbered QR seal. From our first shipment, scan it or enter the code under Verify. If a code doesn't check out, tell us where you bought it.",
  st_p2:"Few places live under the sun like Lebanon does. So we at Visage Cosmetics are bringing the brand here, officially and exclusively, with every box traceable from Seoul to your door.",
  // prices and delivery fees stay off the site until the official launch
  a2:"Once ordering opens: cash in USD to the courier when your order arrives, or with Whish from your Whish wallet. We'll confirm every order on WhatsApp before it leaves.",
  a3:"Once ordering opens: Beirut next day, Mount Lebanon and Keserwan-Jbeil 1–2 days, other governorates 2–3 days."
};

/* ============ STATE + STORAGE ============ */
const store = {
  get(k, d){ try{ const v = localStorage.getItem("sss_lb_"+k); return v ? JSON.parse(v) : d; }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem("sss_lb_"+k, JSON.stringify(v)); }catch(e){} }
};
const S = {
  lang: "en",
  cart: store.get("cart", []),          // cleaned by cleanCart() at boot: storage can hold anything
  shade: (v => SHADES.some(s => s.id === v) ? v : "latte")(store.get("shade", "latte")),
  filter: "all",
  qty: {},         // the "Qty" chosen next to each "Add to bag" (by the select's id)
  city: "beirut",
  uv: {},          // cityId -> {now, max, live}
  quiz: {step:0, a:[]},
  view: "bag",
  order: null,
  avail: null,     // live availability + fees from the back end
  idem: null,      // one key per checkout attempt, so a double tap can't create two orders
  coStart: 0
};
// Which page is this? index.html is the home page; a product page has <body data-product="…">.
const PAGE_PRODUCT = (id => id && Object.prototype.hasOwnProperty.call(P, id) ? id : null)(document.body.dataset.product);
const HOME = PAGE_PRODUCT ? "./" : "";   // prefix for links to sections of the home page
// A product page link can name a shade (…/banana-pdrn-conceal-eye-cream.html?shade=caramel), to share one shade.
{ const q = PAGE_PRODUCT && P[PAGE_PRODUCT].shades && new URLSearchParams(location.search).get("shade");
  if (q && SHADES.some(s => s.id === q)) S.shade = q; }
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const t = (k, v={}) => {
  let s = (T[S.lang] && T[S.lang][k]) ?? T.en[k] ?? k;
  for (const [a,b] of Object.entries(v)) s = s.replaceAll("{"+a+"}", b);
  return s;
};
const money = n => "$" + Number(n).toFixed(2);
const fmtMonth = ym => { const m = /^(\d{4})-(\d{2})$/.exec(ym || ""); return m ? new Intl.DateTimeFormat("en-GB", {month: "short", year: "numeric", timeZone: "UTC"}).format(new Date(Date.UTC(+m[1], +m[2] - 1, 1))) : String(ym || ""); };
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const shadeById = id => SHADES.find(s => s.id === id) || SHADES.find(s => s.id === "latte");
// Payment marks. For the official Whish logo: save it as assets/payments/whish.svg (from the Whish merchant kit)
// and set whishLogo: true in config.js. Until then a plain text badge is shown.
const CASH_MARK = `<span class="paymark" title="Cash"><svg viewBox="0 0 40 24" aria-hidden="true"><rect x="1" y="4" width="38" height="16" rx="2.5" fill="#1F6F43"/><rect x="4" y="7" width="32" height="10" rx="1.5" fill="none" stroke="#E7FCC6" stroke-width="1"/><circle cx="20" cy="12" r="3.6" fill="#E7FCC6"/><path d="M20 9.8v4.4M18.9 10.9h1.8a.9.9 0 010 1.8h-1.4a.9.9 0 000 1.8h1.8" stroke="#1F6F43" stroke-width=".8" fill="none"/></svg></span>`;
const WHISH_MARK = CFG.whishLogo === true
  ? `<span class="paymark" title="Whish"><img src="assets/payments/whish.svg" alt="Whish"></span>`
  : `<span class="paymark paymark--text" title="Whish"></span>`;
const ICON_WA = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 20l1.3-3.9A8 8 0 1112 20a8 8 0 01-4.1-1.1L4 20z"/></svg>';
// "Notify me" links open WhatsApp: the icon says so before the tap (testers missed it without)
const waBtn = (cls, href, aria, label) => `<a class="${cls}" target="_blank" rel="noopener noreferrer" href="${esc(href)}" aria-label="${esc(aria)}">${ICON_WA}<span>${esc(label)}</span></a>`;
// A product or routine can be bought once it has a confirmed price (and, with the back end, is in stock).
const priced = id => { const x = P[id] || BUNDLES[id]; return !!x && typeof x.price === "number" && isFinite(x.price); };
const priceTag = id => priced(id)
  ? `<span class="price num" dir="ltr">${money((P[id] || BUNDLES[id]).price)}</span>`
  : `<span class="price price--soon">${esc(t("price_soon"))}</span>`;
// Can it go in the bag? With the back end: once it has a price. Before launch: always. A bag with something that has
// no price yet is sent to the shop on WhatsApp instead of going to checkout, and the shop replies with prices.
const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const canBag = id => LIVE ? priced(id) : hasOwn(P, id) || hasOwn(BUNDLES, id);
// The eye cream's own tube for the chosen shade (one real photo per shade); other products: their pack shot.
const tubeOf = sid => `assets/banana-cut-${sid}.webp`;
const imgOf = (id, shade) => P[id] && P[id].shades && shade ? tubeOf(shade) : `assets/${(P[id] || BUNDLES[id]).img}`;
// How an item looks wherever it is small: in the bag, in the "Added to bag" message and in the bag animation.
// One look everywhere: its photo on its line's colour (the eye cream: the tube of its shade).
const chipOf = (id, shade) => {
  const p = P[id], b = BUNDLES[id];
  return {src: imgOf(id, b ? null : shade), tint: LINES[b ? b.line : p.line].tint, tube: !!(p && p.shades && shade)};
};
const chipHTML = (c, cls = "") => `<div class="mini-img${cls ? " " + cls : ""}" style="--tint:${c.tint}"><img src="${esc(c.src)}" alt=""${c.tube ? ' class="is-tube"' : ""}></div>`;

/* ============ LIVE BACK END ============ */
async function apiCall(path, opts = {}){
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), opts.timeout || 15000);
  try {
    const r = await fetch(API + path, {method: opts.method || "GET", signal: ctl.signal,
      headers: opts.body ? {"Content-Type": "application/json"} : undefined,
      body: opts.body ? JSON.stringify(opts.body) : undefined});
    let data = {};
    try { data = await r.json(); } catch (e) {}
    return {ok: r.ok, status: r.status, data};
  } finally { clearTimeout(timer); }
}
// prices, delivery fees and availability come from the back end; the page's own numbers are only defaults
async function syncCatalog(){
  if (!LIVE) return;
  try {
    const {ok, data} = await apiCall("/api/catalog");
    if (!ok || !data.products) return;
    for (const [id, p] of Object.entries(data.products)) if (P[id]) P[id].price = p.price_cents / 100;
    for (const [id, b] of Object.entries(data.bundles)) if (BUNDLES[id]) BUNDLES[id].price = b.price_cents / 100;
    FREE_DELIVERY = data.free_delivery_cents / 100; DELIVERY_FEE = data.default_delivery_cents / 100;
    S.avail = data;
    cleanCart(); renderAll();
  } catch (e) {}
}
function isOut(id, shade){
  const a = S.avail; if (!a) return false;
  const p = a.products[id];
  if (p) return !p.active || (p.shades ? p.shades[shade] === "out" : p.stock === "out");
  const b = a.bundles[id];
  if (b) return !b.active || BUNDLES[id].items.some(pid => isOut(pid, P[pid].shades ? shade : null));
  return false;
}
function deliveryFee(gov){
  const g = gov && S.avail && S.avail.governorates[gov];
  return g ? g.fee_cents / 100 : DELIVERY_FEE;
}
const newKey = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const fmtDate = iso => new Intl.DateTimeFormat("en-GB", {timeZone: "Asia/Beirut", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"}).format(new Date(iso));

/* analytics: nothing loads unless an ID is set in config.js AND the visitor accepts */
const consent = () => store.get("consent", null);
function loadAnalytics(){
  if (CFG.ga4 && !window.gtag){
    const s = document.createElement("script"); s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(CFG.ga4); document.head.append(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function(){ dataLayer.push(arguments); };
    gtag("js", new Date()); gtag("config", CFG.ga4);
  }
  if (CFG.metaPixel && !window.fbq){
    const f = window.fbq = function(){ f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
    f.push = f; f.loaded = true; f.version = "2.0"; f.queue = []; window._fbq = f;
    const s = document.createElement("script"); s.async = true; s.src = "https://connect.facebook.net/en_US/fbevents.js"; document.head.append(s);
    fbq("set", "autoConfig", false, String(CFG.metaPixel));     // no automatic reading of buttons, links or form fields
    fbq("init", String(CFG.metaPixel)); fbq("track", "PageView");
  }
}
const FB_EVENT = {add_to_cart: "AddToCart", begin_checkout: "InitiateCheckout", purchase: "Purchase"};
function track(ev, params = {}){
  if (consent() !== "yes") return;
  try {
    if (window.gtag) gtag("event", ev, params);
    if (window.fbq && FB_EVENT[ev]) fbq("track", FB_EVENT[ev], {value: params.value, currency: params.currency || "USD"});
  } catch (e) {}
}
function consentBar(){
  if (!(CFG.ga4 || CFG.metaPixel)) return;
  if (consent() === "yes") return loadAnalytics();
  if (consent() === "no") return;
  const bar = document.createElement("div");
  bar.className = "consent"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Cookies");
  bar.innerHTML = `<p>${esc(t("consent_txt"))} <a href="privacy.html">${esc(t("privacy"))}</a></p>
    <div><button class="btn btn--sm btn--ghost" data-c="no">${esc(t("consent_no"))}</button><button class="btn btn--sm" data-c="yes">${esc(t("consent_yes"))}</button></div>`;
  bar.addEventListener("click", e => {
    const b = e.target.closest("[data-c]"); if (!b) return;
    store.set("consent", b.dataset.c); bar.remove(); if (b.dataset.c === "yes") loadAnalytics();
  });
  document.body.append(bar);
}

/* optional Cloudflare Turnstile on checkout (only when a site key is set in config.js) */
let tsWidget = null;
function mountTurnstile(){
  if (!CFG.turnstileSiteKey || !$("#cfTs")) return;
  const render = () => { tsWidget = turnstile.render("#cfTs", {sitekey: CFG.turnstileSiteKey}); };
  if (window.turnstile) return render();
  if (!$("#tsScript")){
    const s = document.createElement("script"); s.id = "tsScript"; s.async = true;
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; s.onload = () => $("#cfTs") && render();
    document.head.append(s);
  }
}

/* ============ SUN MATH (Beirut solar position, no API) ============ */
const BEIRUT = {lat:33.8938, lon:35.5018};
function solar(date, lat, lon){
  const r = Math.PI/180;
  const n = date.getTime()/86400000 + 2440587.5 - 2451545.0;
  const L = (280.46 + 0.9856474*n) % 360;
  const g = ((357.528 + 0.9856003*n) % 360) * r;
  const lam = (L + 1.915*Math.sin(g) + 0.020*Math.sin(2*g)) * r;
  const eps = (23.439 - 0.0000004*n) * r;
  const ra = Math.atan2(Math.cos(eps)*Math.sin(lam), Math.cos(lam)) / r;
  const dec = Math.asin(Math.sin(eps)*Math.sin(lam));
  const gmst = ((18.697374558 + 24.06570982441908*n) % 24 + 24) % 24;
  const ha = (((gmst*15 + lon - ra) % 360) + 540) % 360 - 180;
  const H = ha*r, la = lat*r;
  const alt = Math.asin(Math.sin(la)*Math.sin(dec) + Math.cos(la)*Math.cos(dec)*Math.cos(H)) / r;
  const az = (Math.atan2(-Math.sin(H), Math.tan(dec)*Math.cos(la) - Math.sin(la)*Math.cos(H)) / r + 360) % 360;
  return {alt, az};
}
const fmtTime = d => new Intl.DateTimeFormat("en-GB", {timeZone:"Asia/Beirut", hour:"2-digit", minute:"2-digit"}).format(d);
const beirutDay = d => new Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Beirut", year:"numeric", month:"2-digit", day:"2-digit"}).format(d);
function sunTimes(now, lat=BEIRUT.lat, lon=BEIRUT.lon){
  const today = beirutDay(now); let rise=null, set=null;
  let prev = solar(new Date(now - 26*3600e3), lat, lon).alt;
  for (let m = -26*60 + 5; m <= 26*60; m += 5){
    const d = new Date(+now + m*60e3), a = solar(d, lat, lon).alt;
    // the moment the sun's top edge crosses the horizon (-0.833°), found between the two 5-minute samples
    const cross = () => new Date(+d - 5*60e3 * (a + 0.833) / (a - prev));
    if (beirutDay(d) === today){
      if (prev < -0.833 && a >= -0.833) rise = cross();
      if (prev >= -0.833 && a < -0.833) set = cross();
    }
    prev = a;
  }
  return {rise, set};
}
function paintSun(){
  const now = new Date(), {alt, az} = solar(now, BEIRUT.lat, BEIRUT.lon), root = document.documentElement.style;
  const up = alt > 0, k = Math.max(0, Math.min(1, alt/70));
  root.setProperty("--slat-angle", (90 + (az - 180) * 0.4).toFixed(1) + "deg");
  root.setProperty("--slat-gap", Math.round(56 + (1-k) * 90) + "px");
  root.setProperty("--slat-w", Math.round(22 + (1-k) * 36) + "px");
  root.setProperty("--slat-a", up ? (0.035 + 0.045*k).toFixed(3) : "0.018");
  root.setProperty("--warm", (up && alt < 15) ? (1 - alt/15).toFixed(2) : "0");
  const c = $("#clock"); if (!c) return;
  c.classList.toggle("night", !up);
  c.querySelector("span").textContent = up ? t("clock_day", {t:fmtTime(now), a:Math.round(alt)}) : t("clock_night", {t:fmtTime(now)});
}
function drift(){
  if (reduced) return;
  let ticking = false;
  addEventListener("scroll", () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const max = document.documentElement.scrollHeight - innerHeight || 1;
      document.documentElement.style.setProperty("--drift", (-(scrollY / max) * innerHeight * 0.03).toFixed(1) + "px");
      $(".hdr").classList.toggle("scrolled", scrollY > 8);
      ticking = false;
    });
  }, {passive:true});
}

/* ============ LINE DRENCH ============ */
const TINT = {surface:"#F6F7F1", surface2:"#ECEEE6", banana:"#FBF5D9"};
function drench(){
  const io = new IntersectionObserver(es => {
    es.forEach(e => {
      if (!e.isIntersecting) return;
      const tint = e.target.dataset.tint, dark = e.target.dataset.dark === "1";
      const bg = TINT[tint] || (LINES[tint] && (dark ? "#0A332D" : LINES[tint].tint)) || TINT.surface;
      const r = document.documentElement;
      r.style.setProperty("--bg", bg);
      r.style.setProperty("--fg", dark ? "#F3F6F2" : "#161714");
      r.style.setProperty("--fg-muted", dark ? "rgba(243,246,242,.72)" : "#4A4C45");
      r.style.setProperty("--line", dark ? "rgba(243,246,242,.16)" : "rgba(22,23,20,.12)");
      r.classList.toggle("is-dark", dark);
      $('meta[name="theme-color"]').setAttribute("content", bg);
    });
  }, {rootMargin:"-48% 0px -48% 0px"});
  $$("[data-tint]").forEach(s => io.observe(s));
}
function reveals(){
  const els = $$(".rv");
  if (!("IntersectionObserver" in window)) { els.forEach(e => e.classList.add("in")); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target);} }), {rootMargin:"0px 0px -10% 0px"});
  els.forEach(e => io.observe(e));
}

/* ============ RENDER: SHADE FINDER ============ */
// Every shade picker is a radio group: only the chosen shade is a Tab stop, the arrow keys move between shades.
const swTab = id => id === S.shade ? "0" : "-1";
function renderShade(animate){
  if (!$("#swatches")) return;
  const sh = shadeById(S.shade);
  $("#swatches").innerHTML = SHADES.map(s =>
    `<button class="sw" role="radio" aria-checked="${s.id===S.shade}" tabindex="${swTab(s.id)}" data-action="shade" data-shade="${s.id}" style="--c:${s.c}"><b></b><span>${s.name}</span></button>`).join("");
  $("#shadeDesc").innerHTML = `<strong>${sh.name}</strong> · ${esc(t("s_"+sh.id))}`;
  $("#shadePrice").innerHTML = priceTag("banana-eye");
  $("#shadeBuy").innerHTML = shadeCta(sh, "btn");
  // the photo stays the brand's own swatch; the disc shows the chosen shade
  const d = $("#disc");
  d.style.background = sh.c; d.style.color = sh.ink;
  d.innerHTML = `<span>${sh.name}<small>BANANA PDRN</small></span>`;
  if (animate && !reduced) d.animate([{clipPath:"circle(0% at 50% 50%)"},{clipPath:"circle(50% at 50% 50%)"}], {duration:380, easing:"cubic-bezier(.23,1,.32,1)"});
}

/* ============ RENDER: CHAPTERS / SHOP ============ */
function mini(id, label){
  const p = P[id], shade = p.shades ? S.shade : null, ask = shade ? `${p.name} (${shadeById(shade).name})` : p.name;
  // the same buttons as the product cards
  const action = !canBag(id)
    ? waBtn("btn btn--sm", notifyLink(ask), t("notify_aria", {n: ask}), t("notify"))
    : isOut(id, shade)
    ? `<span class="soldout">${esc(t("sold_out"))}</span>`
    : `<button class="btn btn--sm" data-action="add" data-id="${id}" ${p.shades?'data-from-shade="1"':''} aria-label="${esc(t("add_named", {n: ask}))}">${esc(t("add_to_bag"))}</button>`;
  return `<div class="mini" style="--tint:${LINES[p.line].tint}">
    <a class="mini-img" href="${pageOf(id)}" tabindex="-1" aria-hidden="true"><img src="${imgOf(id, shade)}"${shade ? ' class="is-tube"' : ""} alt="${esc(BRAND + " " + p.name)}" loading="lazy" width="200" height="200"></a>
    <div class="mini-txt">${typeof label === "string" ? `<span class="st-l">${esc(t(label))}</span>` : ""}
      <h3><a class="card-link" href="${pageOf(id)}">${brandTag()}${p.name}</a></h3>
      <p>${esc(t("d_"+id.replace(/-/g,"_")))}</p>
      <div class="mini-buy">${priceTag(id)}${action}</div>
    </div>
  </div>`;
}
function renderChapters(){
  if (!$("#chapters")) return;
  $("#chapters").innerHTML = CHAPTERS.map(c => `
    <section class="chapter${c.flip?" flip":""}" id="line-${c.key}" data-tint="${c.line}" ${c.dark?'data-dark="1"':''}>
      <div class="wrap ch-grid">
        <div class="ch-media rv${c.wide?" wide":""}" style="--tint:${LINES[c.line].tint}"><img src="assets/${c.img}" alt="${esc(t("ch_"+c.key+"_alt"))}" loading="lazy" width="1000" height="1000"></div>
        <div class="ch-copy rv">
          <p class="line-name" style="--dot:${LINES[c.line].dot}">${LINE_NAME[c.line]}</p>
          <h2>${esc(t("ch_"+c.key+"_h"))}</h2>
          <p class="lede">${esc(t("ch_"+c.key+"_p"))}</p>
          <div class="minis">${c.items.map(id => mini(id)).join("")}</div>
          ${lineCount(c.line) > c.items.length ? `<button class="textlink ch-all" data-action="filter" data-f="${c.line}" data-go="shop"><span>${esc(t("ch_all", {n: lineCount(c.line), l: LINE_NAME[c.line]}))}</span><svg class="flip" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>` : ""}
          ${has("ch_"+c.key+"_note") ? `<p class="ch-note">${esc(t("ch_"+c.key+"_note"))}</p>` : ""}
        </div>
      </div>
    </section>`).join("");
}
// The shaishaishai section of the shop: one tile per line (a tile shows that line only; pressing it again shows all),
// then the product cards. Each card links to the product's own page.
const lineCount = line => Object.keys(P).filter(id => P[id].line === line).length;
function renderShop(){
  if (!$("#grid")) return;
  $("#lineTiles").innerHTML = LINE_ORDER.map(line => {
    const n = lineCount(line);
    return `<button class="bs-line" data-action="filter" data-f="${S.filter === line ? "all" : line}" aria-pressed="${S.filter === line}" style="--tint:${LINES[line].tint}; --dot:${LINES[line].dot}">
      <span class="bs-line-img"><img src="assets/${LINES[line].tile}" alt="" loading="lazy" width="600" height="600"></span>
      <span class="bs-line-txt"><b>${LINE_NAME[line]}</b><span>${esc(t("for_" + line))}</span><small>${esc(t(n === 1 ? "shop_1" : "shop_n", {n}))}</small></span>
    </button>`;
  }).join("");
  const ids = Object.keys(P).filter(id => S.filter === "all" || P[id].line === S.filter);
  $("#shopCount").textContent = t(ids.length === 1 ? "shop_1" : "shop_n", {n: ids.length});
  // All products, then one chip per line, next to the grid (the line tiles above do the same)
  $("#chips").innerHTML = [["all", t("f_all")], ...LINE_ORDER.map(l => [l, LINE_NAME[l]])].map(([f, label]) =>
    `<button class="chip" data-action="filter" data-f="${f}" aria-pressed="${S.filter === f}">${esc(label)}</button>`).join("");
  // the featured product sits on top of the shop, so the grid under it doesn't repeat it
  const feat = ids.includes(FEATURED);
  renderFeature(feat);
  $("#grid").innerHTML = ids.filter(id => !(feat && id === FEATURED)).map(cardHTML).join("");
}

/* ============ FEATURED PRODUCT + SHADE GALLERY ============ */
// The owner's pick (23 Dec): the BANANA PDRN Conceal Eye Cream on top of the shop, one swipeable photo per shade.
const FEATURED = "banana-eye";
const shadeIdx = () => Math.max(0, SHADES.findIndex(s => s.id === S.shade));
// One slide per shade: that shade's own tube and its cream. Swiping, dragging or the arrow keys change the shade
// everywhere on the page (the slide in view IS the chosen shade).
function sgHTML(gid){
  const p = P[FEATURED];
  return `<div class="sg" id="${gid}">
    <div class="sg-track" tabindex="0" role="region" aria-roledescription="carousel" aria-label="${esc(t("sg_al", {p: BRAND + " " + p.name}))}">${SHADES.map((s, n) => `
      <figure class="sg-slide" role="group" aria-roledescription="slide" aria-label="${esc(t("sg_of", {s: s.name, n: n + 1, t: SHADES.length}))}" data-shade="${s.id}">
        <img class="sg-tube" src="${tubeOf(s.id)}" alt="${esc(BRAND + " " + p.name + ", " + s.name)}" width="90" height="424" draggable="false">
        <figcaption class="sg-card"><img src="assets/banana-smear-${s.id}.jpg" alt="" width="192" height="125" draggable="false"><b>${s.name}${s.isNew ? ` <i>${esc(t("shade_new"))}</i>` : ""}</b><small>${esc(t("s_" + s.id))}</small></figcaption>
      </figure>`).join("")}
    </div>
    ${p.badge ? `<span class="badge">${esc(t("b_" + p.badge))}</span>` : ""}
    <p class="sg-hint" aria-hidden="true">${esc(t("sg_hint"))}</p>
    <div class="sg-bar"><span class="sg-count num" aria-hidden="true"></span>
      <span class="sg-steps"><button class="sg-step" data-action="sg-step" data-d="-1">${esc(t("sg_prev"))}</button><button class="sg-step" data-action="sg-step" data-d="1">${esc(t("sg_next"))}</button></span></div>
  </div>`;
}
// Bring every shade gallery in root to the chosen shade (smoothly after a tap on a shade, at once otherwise).
function sgSync(root = document, smooth = false){
  const i = shadeIdx(), s = SHADES[i];
  $$(".sg", root).forEach(g => {
    const tr = $(".sg-track", g), w = tr ? tr.clientWidth : 0;
    if (w && Math.abs(tr.scrollLeft - i * w) > 1) tr.scrollTo({left: i * w, behavior: smooth && !reduced ? "smooth" : "auto"});
    const c = $(".sg-count", g); if (c) c.textContent = `${s.name} · ${i + 1}/${SHADES.length}`;
    $$(".sg-step", g).forEach(b => b.setAttribute("aria-label",
      `${t(+b.dataset.d < 0 ? "sg_prev" : "sg_next")}: ${SHADES[(i + (+b.dataset.d) + SHADES.length) % SHADES.length].name}`));
  });
}
// Sephora-style shade picker: "Shade: Latte" and what it suits, over square buttons that show each shade's own cream.
function shadePickHTML(boxId){
  const sh = shadeById(S.shade);
  return `<p class="sq-label">${esc(t("shade_l"))}: <strong>${sh.name}</strong>${sh.isNew ? ` <span class="sq-new">${esc(t("shade_new"))}</span>` : ""}<span class="sq-desc">${esc(t("s_" + sh.id))}</span></p>
    <div class="sqs" id="${boxId}" role="radiogroup" aria-label="${esc(t("shade_l"))}">${SHADES.map(s => `<button class="sq" role="radio" aria-checked="${s.id === sh.id}" tabindex="${swTab(s.id)}" data-action="shade" data-shade="${s.id}"${isOut(FEATURED, s.id) ? " data-out" : ""} aria-label="${esc(s.name + (s.isNew ? ", " + t("shade_new") : "") + (isOut(FEATURED, s.id) ? ", " + t("sold_out") : ""))}" title="${esc(s.name)}"><img src="assets/banana-sq-${s.id}.jpg" alt="" width="96" height="96"></button>`).join("")}</div>`;
}
// Quantity and the big "Add to bag" button (the product's own shade, if it has shades).
function buyRowHTML(id, qtyId){
  const p = P[id], shade = p.shades ? S.shade : null, sh = shade ? shadeById(shade) : null, ask = sh ? `${p.name} (${sh.name})` : p.name;
  if (!canBag(id)) return `<div class="buy-row">${waBtn("btn btn--block", notifyLink(ask), t("notify_aria", {n: ask}), t("notify_long"))}</div>`;
  if (isOut(id, shade)) return `<div class="buy-row"><button class="btn btn--block" disabled>${esc(t("sold_out"))}</button></div>`;
  const q = Math.min(5, Math.max(1, S.qty[qtyId] || 1));
  return `<div class="buy-row">
    <label class="qty-pick" for="${qtyId}"><span>${esc(t("qty_l"))}</span><select id="${qtyId}" data-qty>${[1, 2, 3, 4, 5].map(n => `<option${n === q ? " selected" : ""}>${n}</option>`).join("")}</select></label>
    ${addBtn("btn btn--block", id, shade, qtyId)}
  </div>`;
}
// Every "Add to bag" button in the shop: the same words (the shade and the price are shown next to it), and the
// product and shade spelled out for screen readers.
function addBtn(cls, id, shade, qtyId){
  const p = P[id], ask = shade ? `${p.name} (${shadeById(shade).name})` : p.name;
  return `<button class="${cls}" data-action="add" data-id="${id}"${shade ? ` data-shade="${shade}"` : ""}${qtyId ? ` data-qty-from="${qtyId}"` : ""} aria-label="${esc(t("add_named", {n: ask}))}">${esc(t("add_to_bag"))}</button>`;
}
// The featured card is built once: a redraw (a new shade, a filter) only refreshes its text and buttons, so the
// gallery is never rebuilt in the middle of a swipe.
function renderFeature(show){
  const box = $("#feature"); if (!box) return;
  const wasHidden = box.hidden;
  box.hidden = !show; if (!show) return;
  const fresh = !$("#sgFeat", box), p = P[FEATURED], key = FEATURED.replace(/-/g, "_"), sh = shadeById(S.shade);
  if (fresh) box.innerHTML = `<article class="feat" aria-labelledby="featName" style="--tint:${LINES[p.line].tint}">
      <div class="feat-media">${sgHTML("sgFeat")}</div>
      <div class="feat-info" id="featInfo"></div>
    </article>`;
  $("#featInfo").innerHTML = `
    <a class="pdp-brand" href="${pageOf(FEATURED)}">${BRAND}</a>
    <h3 class="feat-name" id="featName"><a href="${pageOf(FEATURED)}?shade=${sh.id}">${p.name}</a></h3>
    <p class="card-kind" style="--dot:${LINES[p.line].dot}">${esc(t("k_" + key))} · <span dir="ltr">${esc(p.size)}</span> · <span>${esc(t("shades_n", {n: SHADES.length}))}</span></p>
    <p class="feat-desc">${esc(t("d_" + key))}</p>
    ${shadePickHTML("sqFeat")}
    <p class="feat-price">${priceTag(FEATURED)}</p>
    ${buyRowHTML(FEATURED, "featQty")}
    <div class="feat-links"><a class="textlink" href="${pageOf(FEATURED)}?shade=${sh.id}">${esc(t("feat_more"))}</a>
      <button class="textlink" data-action="open-vto">${esc(t("vto_live", {s: sh.name}))}</button>
      <button class="textlink" data-action="open-quiz">${esc(t("cta_shade"))}</button></div>`;
  sgSync(box, !fresh && !wasHidden);
}
// A swipe (or a drag) settles: the slide in view becomes the chosen shade.
document.addEventListener("scroll", e => {
  const tr = e.target;
  if (!tr || !tr.classList || !tr.classList.contains("sg-track")) return;
  const w = tr.clientWidth; if (!w) return;
  const g = tr.closest(".sg"), i = Math.max(0, Math.min(SHADES.length - 1, Math.round(tr.scrollLeft / w)));
  const c = $(".sg-count", g); if (c) c.textContent = `${SHADES[i].name} · ${i + 1}/${SHADES.length}`;
  if (i !== shadeIdx()) g.classList.add("sg--seen");          // the "swipe" hint has done its job
  clearTimeout(tr._settle);
  tr._settle = setTimeout(() => {
    if (tr._drag || !tr.isConnected) return;
    const s = SHADES[Math.round(tr.scrollLeft / tr.clientWidth)];
    if (s && s.id !== S.shade) pickShade(s.id);
  }, 120);
}, {capture: true, passive: true});
// With a mouse: drag the photos like a finger would (a short flick is enough).
document.addEventListener("pointerdown", e => {
  const tr = e.target.closest && e.target.closest(".sg-track");
  if (!tr || e.pointerType !== "mouse" || e.button !== 0) return;
  const x0 = e.clientX, s0 = tr.scrollLeft;
  tr._drag = true; tr.classList.add("is-drag");
  const move = ev => { tr.scrollLeft = s0 - (ev.clientX - x0); };
  const up = ev => {
    removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up);
    tr._drag = false; tr.classList.remove("is-drag");
    const w = tr.clientWidth, dx = ev.clientX - x0;
    let i = Math.round(s0 / w); if (Math.abs(dx) > w * 0.1) i += dx < 0 ? 1 : -1;
    i = Math.max(0, Math.min(SHADES.length - 1, i));
    tr.scrollTo({left: i * w, behavior: reduced ? "auto" : "smooth"});
    if (i === shadeIdx()) sgSync(tr.closest(".sg").parentNode);
  };
  addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
});
addEventListener("resize", () => sgSync());
// More photos of the eye cream, opened large in a viewer: the chosen shade on skin (when the brand has that photo),
// the model with every shade, and the seven tubes.
function photosHTML(id){
  const p = P[id], sh = shadeById(S.shade);
  const list = [
    sh.skin && {src: `assets/banana-onskin-${sh.id}.jpg`, label: t("on_skin", {s: sh.name})},
    p.img2 && {src: `assets/${p.img2}`, label: t("pd_applied")},
    {src: `assets/${p.img}`, label: t("all_shades", {n: SHADES.length})}
  ].filter(Boolean);
  return `<p class="pd-photos-h">${esc(t("more_photos"))}</p>
    <div class="pd-photos-row">${list.map(x => `<button class="pd-photo" data-action="view-photo" data-src="${esc(x.src)}" data-alt="${esc(x.label)}" aria-label="${esc(t("photo_open", {n: x.label}))}"><img src="${esc(x.src)}" alt="" loading="lazy" width="120" height="120"><span>${esc(x.label)}</span></button>`).join("")}</div>`;
}
function viewPhoto(src, alt){
  let d = $("#photoView");
  if (!d){
    d = document.createElement("dialog"); d.id = "photoView"; d.className = "pv";
    d.innerHTML = `<img alt=""><button class="btn btn--sm" data-action="close-photo">${esc(t("photo_close"))}</button>`;
    d.addEventListener("click", e => { if (e.target === d) d.close(); });      // a tap beside the photo closes it
    document.body.appendChild(d);
  }
  const im = $("img", d); im.src = src; im.alt = alt;
  if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", "");
}
function cardHTML(id){
    const p = P[id], key = id.replace(/-/g, "_"), shade = p.shades ? S.shade : null;
    const dots = p.shades ? `<div class="mini-dots" role="radiogroup" aria-label="${esc(t("al_shade_card"))}">${SHADES.map(s=>`<button role="radio" aria-checked="${s.id===S.shade}" tabindex="${swTab(s.id)}" aria-label="${s.name}" title="${s.name}" data-action="shade" data-shade="${s.id}" style="--c:${s.c}"></button>`).join("")}</div>
      <p class="card-shade">${esc(t("shade_l"))}: <strong>${shadeById(S.shade).name}</strong></p>` : "";
    const ask = p.shades ? `${p.name} (${shadeById(S.shade).name})` : p.name;
    const buy = !canBag(id)
      ? waBtn("btn btn--sm", notifyLink(ask), t("notify_aria", {n: ask}), t("notify"))
      : isOut(id, shade)
      ? `<button class="btn btn--sm" disabled>${esc(t("sold_out"))}</button>`
      : `<button class="btn btn--sm" data-action="add" data-id="${id}" ${p.shades?'data-from-shade="1"':''} aria-label="${esc(t("add_named", {n: ask}))}">${esc(t("add_to_bag"))}</button>`;
    return `<article class="card">
      <a class="card-media" href="${pageOf(id)}${shade ? "?shade=" + shade : ""}" tabindex="-1" aria-hidden="true" style="--tint:${LINES[p.line].tint}">
        <img src="${imgOf(id, shade)}"${shade ? ' class="is-tube"' : ""} alt="${esc(BRAND + " " + p.name)}" loading="lazy" width="1000" height="1000">
        ${p.img2?`<img src="assets/${p.img2}" alt="" loading="lazy">`:""}
        ${p.badge?`<span class="badge">${esc(t("b_"+p.badge))}</span>`:""}
      </a>
      <div class="card-body">
        <p class="card-kind" style="--dot:${LINES[p.line].dot}">${esc(t("k_"+key))}${p.size?` · <span dir="ltr">${esc(p.size)}</span>`:""}</p>
        <h3><a class="card-link" href="${pageOf(id)}">${brandTag()}${p.name}</a></h3>
        <p class="desc">${esc(t("d_"+key))}</p>
        ${dots}
        <p class="card-price">${priceTag(id)}</p>
        <div class="card-actions">${buy}<a class="btn btn--sm btn--ghost" href="${pageOf(id)}" aria-label="${esc(t("details_aria", {n: p.name}))}">${esc(t("details"))}</a></div>
      </div>
    </article>`;
}

/* ============ RENDER: ROUTINES ============ */
/* ============ PRODUCT DETAILS ============ */
// Optional facts per product, shown when present: pt_x (what it is), how_x (how to use), gtk_x (good to know); P[x].ing lists key ingredients.
// Product page (e.g. banana-pdrn-conceal-eye-cream.html). The page arrives with the same content as plain HTML
// (written by tools/build-pages.js, for search engines); this fills in the interactive version.
function renderProductPage(){
  const id = PAGE_PRODUCT; if (!id || !$("#pdTop")) return;
  const p = P[id], key = id.replace(/-/g, "_"), sh = shadeById(S.shade), shade = p.shades ? sh.id : null;
  const row = (label, html) => `<div><dt>${esc(t(label))}</dt><dd>${html}</dd></div>`;
  const lineHref = HOME + "#line-" + p.line;
  // pictures: the pack shot first, then the second photo (the eye cream: one photo per shade, then "More photos")
  const pics = [p.img, p.img2].filter(Boolean);
  const shown = Math.min(S.pdPic || 0, pics.length - 1);
  // under the button: before launch, how the bag works; at launch, delivery, payment and returns where people decide
  const assure = !priced(id) ? `<p class="pdp-note">${esc(t(LIVE ? "pv_note_live" : "pv_note"))}</p>`
    : LIVE ? `<ul class="pdp-assure"><li>${esc(t("as_del", {f: money(DELIVERY_FEE).replace(".00", ""), m: money(FREE_DELIVERY).replace(".00", "")}))}</li><li>${esc(t("as_pay"))}</li><li>${esc(t(p.shades ? "swap" : "as_ret"))}</li></ul>` : "";
  // The frame is drawn once per page; a new shade then only redraws the details beside the photos, so a swipe
  // through the shades is never interrupted by a redraw.
  const top = $("#pdTop"), fresh = top.dataset.built !== id;
  if (fresh){
    top.innerHTML = `
    <nav class="crumbs" aria-label="${esc(t("crumbs"))}"><ol>
      <li><a href="./">${esc(t("home"))}</a></li>
      <li><a href="${HOME}#shop">${BRAND}</a></li>
      <li><a href="${lineHref}">${LINE_NAME[p.line]}</a></li>
      <li aria-current="page">${esc(p.name)}</li></ol></nav>
    <div class="pdp">
      <div class="pd-gallery" id="pdGal">${p.shades ? `${sgHTML("sgPd")}<div class="pd-photos" id="pdPhotos"></div>` : ""}</div>
      <div class="pdp-info" id="pdInfo"></div>
    </div>`;
    top.dataset.built = id;
  }
  if (p.shades) $("#pdPhotos").innerHTML = photosHTML(id);
  else $("#pdGal").innerHTML = `
        <div class="pd-media${shown ? " pd-media--photo" : ""}" style="--tint:${LINES[p.line].tint}"><img id="pdImg" src="assets/${pics[shown]}" alt="${esc(BRAND + " " + p.name)}" width="1000" height="1000">${p.badge ? `<span class="badge">${esc(t("b_"+p.badge))}</span>` : ""}</div>
        ${pics.length > 1 ? `<div class="pd-thumbs">${pics.map((src, n) => `<button class="pd-thumb" data-action="pd-pic" data-n="${n}" aria-pressed="${n === shown}" aria-label="${esc(t("pd_pic", {n: n + 1}))}" style="--tint:${LINES[p.line].tint}"><img src="assets/${src}" alt="" width="120" height="120"></button>`).join("")}</div>` : ""}`;
  $("#pdInfo").innerHTML = `
        <a class="pdp-brand" href="${HOME}#shop">${BRAND}</a>
        <h1 class="pdp-name">${p.name}</h1>
        <p class="card-kind" style="--dot:${LINES[p.line].dot}">${esc(t("k_"+key))}${p.size ? ` · <span dir="ltr">${esc(p.size)}</span>` : ""}${p.shades ? ` · <span>${esc(t("shades_n", {n: SHADES.length}))}</span>` : ""}</p>
        <p class="pd-desc">${esc(t("d_"+key))}</p>
        <p class="pd-price">${priceTag(id)}</p>
        ${p.shades ? shadePickHTML("pdSw") : ""}
        <div class="pdp-actions">${buyRowHTML(id, "pdQty")}${assure}${p.shades ? `<button class="btn btn--block btn--ghost" data-action="open-vto">${esc(t("vto_live", {s: sh.name}))}</button>
          <button class="textlink" data-action="open-quiz">${esc(t("quiz_cta"))}</button>` : ""}</div>
        <dl class="pd-facts">
          ${has("pt_"+key) ? row("pd_what", esc(t("pt_"+key))) : ""}
          ${p.ing && p.ing.length ? row("pd_ing", `<ul class="pd-chips">${p.ing.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`) : ""}
          ${has("how_"+key) ? row("pd_how", esc(t("how_"+key))) : ""}
          ${has("gtk_"+key) ? row("pd_gtk", esc(t("gtk_"+key))) : ""}
        </dl>
        <p class="pdp-verify"><a href="${HOME}#verify">${esc(t("pdp_verify"))}</a></p>`;
  if (p.shades) sgSync(top, !fresh);
  const rts = Object.keys(BUNDLES).filter(rid => BUNDLES[rid].items.includes(id));
  if ($("#pdRt")) $("#pdRt").innerHTML = rts.length ? `
    <div class="sec-head"><h2>${esc(t("pdp_rt"))}</h2><a class="textlink" href="${HOME}#routines">${esc(t("pdp_rt_all"))}</a></div>
    <div class="routines">${rts.map(rid => routineHTML(rid, id)).join("")}</div>` : "";
  // the rest of the same line first, then the other lines
  const others = Object.keys(P).filter(x => x !== id);
  if ($("#pdMore")) $("#pdMore").innerHTML = `
    <div class="sec-head"><h2>${esc(t("pdp_more"))}</h2></div>
    <div class="grid">${[...others.filter(x => P[x].line === p.line), ...others.filter(x => P[x].line !== p.line)].map(cardHTML).join("")}</div>`;
  // Phones: a slim bar at the bottom keeps the buy button in reach while the page's own button is off screen.
  let bar = $("#pdpBar");
  if (!bar){
    bar = document.createElement("div"); bar.id = "pdpBar"; bar.className = "pdp-bar"; bar.hidden = true;
    document.body.appendChild(bar);
    addEventListener("scroll", () => requestAnimationFrame(syncBuyBar), {passive: true});
    addEventListener("resize", syncBuyBar);
  }
  const ask = p.shades ? `${p.name} (${sh.name})` : p.name;
  const barBtn = !canBag(id) ? waBtn("btn btn--sm", notifyLink(ask), t("notify_aria", {n: ask}), t("notify"))
    : isOut(id, shade) ? `<button class="btn btn--sm" disabled>${esc(t("sold_out"))}</button>`
    : addBtn("btn btn--sm", id, p.shades ? sh.id : null, "pdQty");
  bar.innerHTML = `<p class="pdp-bar-txt"><b>${esc(p.name)}</b><span>${p.shades ? `${esc(sh.name)} · ` : ""}${priceTag(id)}</span></p>${barBtn}`;
  syncBuyBar();
}
const NARROW = matchMedia("(max-width: 899px)");
function syncBuyBar(){
  const bar = $("#pdpBar"), a = $("#pdTop .pdp-actions");
  if (!bar || !a) return;
  const r = a.getBoundingClientRect();
  const show = NARROW.matches && (r.bottom < 72 || r.top > innerHeight - 40);
  if (bar.hidden === show) bar.hidden = !show;
}

// A routine lists its products in the order they are used. Optional copy per routine (shown when present):
// rt_x_when (when to use it), rt_x_s1..s3 (how to use each step), rt_x_note (good to know).
const has = k => Object.prototype.hasOwnProperty.call(T.en, k);
function renderRoutines(){
  if (!$("#routinesList")) return;
  $("#routinesList").innerHTML = Object.keys(BUNDLES).map(id => routineHTML(id)).join("");
}
// here: on a product page, that product's step is marked instead of linked
function routineHTML(id, here){
    const b = BUNDLES[id], key = id.replace("rt-","rt_"), title = t(key), shade = needsShade(id) ? S.shade : null;
    const sum = b.items.every(priced) ? Math.round(b.items.reduce((x, i) => x + P[i].price, 0) * 100) / 100 : null;
    const steps = b.items.map((pid, n) => {
      const p = P[pid], how = `${key}_s${n+1}`, label = `${p.name}${p.shades ? ` · ${shadeById(S.shade).name}` : ""}`;
      return `<li${pid === here ? ' class="is-here"' : ""}><span class="st-n num" aria-hidden="true">${n+1}</span><div>
          <span class="st-l">${esc(t("step_" + b.steps[n]))}</span>
          ${pid === here ? `<b aria-current="page">${label}</b>` : `<a class="rt-link" href="${pageOf(pid)}"><b>${label}</b></a>`}
          ${has(how) ? `<small>${esc(t(how))}</small>` : ""}</div></li>`;
    }).join("");
    const foot = canBag(id)
      ? `<span>${priceTag(id)}${sum && priced(id) && sum - b.price >= 1 ? `<span class="was num" dir="ltr">${money(sum)}</span>` : ""}</span>` +   // no "was" price for a saving under $1
        (isOut(id, shade)
          ? `<button class="btn btn--sm" disabled>${esc(t("sold_out"))}</button>`
          : `<button class="btn btn--sm" data-action="add-bundle" data-id="${id}" aria-label="${esc(t("add_named", {n: t("rt_named", {n: title})}))}">${esc(t("add_to_bag"))}</button>`)
      : `${priceTag(id)}${waBtn("btn btn--sm", notifyLink(t("rt_named", {n: title})), t("notify_aria", {n: t("rt_named", {n: title})}), t("notify"))}`;
    return `<article class="routine">
      <div class="routine-media"><img src="assets/${b.img}" alt="" loading="lazy" width="800" height="550"></div>
      <div class="routine-body">
        <h3>${esc(title)}</h3>
        <p class="muted" style="font-size:15px">${esc(t(key+"_d"))}</p>
        ${has(key+"_when") ? `<p class="routine-when">${esc(t(key+"_when"))}</p>` : ""}
        <ol class="routine-steps">${steps}</ol>
        ${has(key+"_note") ? `<p class="routine-note">${esc(t(key+"_note"))}</p>` : ""}
        <div class="routine-foot">${foot}</div>
      </div>
    </article>`;
}

/* ============ SUN INDEX ============ */
const uvLevel = u => u < 3 ? 0 : u < 6 ? 1 : u < 8 ? 2 : u < 11 ? 3 : 4;
const UV_COLORS = [["#E6F2EA","#1F6F43"],["#FBF5D9","#7A5B00"],["#FCEBD3","#8A4B00"],["#FBE3DC","#9B2C12"],["#F3E1F0","#6B1F63"]];
// Per UV level: the products in order of use, each with a short label. No leave-on exfoliant (the CAFFEINE SHOT
// toner has PHA) from "high" up; from "very high" the set is for the evening, after cleansing (the brand's order:
// ampoule, gel pad mask, cream). While the sun is up at "very high" and above, the Sun Primer comes first (sunState).
// Only the Sun Primer is sun protection (the note next to the set says so).
const UV_ROUTINE = [
  [["caf-booster","step_tone"],["caf-serum","step_serum"],["aloe-ampoule","step_hydrate"]],
  [["aloe-ampoule","u_morning"],["banana-sun","u_spf"],["banana-eye","u_after_spf"]],
  [["banana-sun","u_spf"],["banana-eye","u_after_spf"],["aloe-gelpad","u_tonight"]],
  [["aloe-ampoule","step_cool"],["aloe-gelpad","step_mask"],["aloe-cream","step_cream"]],
  [["aloe-ampoule","step_cool"],["aloe-gelpad","step_mask"],["aloe-cream","step_cream"]]
];
const UV_LOW_AM = [["caf-booster","step_tone"],["aloe-ampoule","step_hydrate"],["banana-sun","u_spf"],["banana-eye","u_after_spf"]];   // low UV, before noon: the morning order
function estUV(city, d=new Date()){
  const a = solar(d, city.lat, city.lon).alt;
  return a <= 0 ? 0 : Math.round(12.5 * Math.pow(Math.sin(a*Math.PI/180), 2.4) * 10) / 10;
}
// A Beirut wall-clock time "2026-12-22T11:00" as epoch ms (only for older cached data that still uses ISO times).
function beirutMs(s){
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(s)); if (!m) return NaN;
  const asUtc = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", {timeZone:"Asia/Beirut", hourCycle:"h23", year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit"})
    .formatToParts(asUtc).map(x => [x.type, x.value]));
  return asUtc - (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - asUtc);
}
// Open-Meteo's hourly uv_index is the AVERAGE OF THE HOUR BEFORE its timestamp (their docs: "Preceding hour mean").
// So each value is placed in the middle of that hour, and the UV at any moment is read between the two nearest values.
function uvPoints(times, vals){
  const pts = [];
  (times || []).forEach((tm, k) => {
    const v = vals[k], ms = typeof tm === "number" ? tm * 1000 : beirutMs(tm);
    if (v != null && isFinite(v) && isFinite(ms)) pts.push([ms - 1800e3, Math.max(0, +v)]);
  });
  return pts.sort((a, b) => a[0] - b[0]);
}
function uvAt(pts, ms){
  if (!pts || !pts.length) return null;
  if (ms <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++){
    if (ms <= pts[i][0]){ const [t0, v0] = pts[i-1], [t1, v1] = pts[i]; return v0 + (v1 - v0) * (ms - t0) / (t1 - t0); }
  }
  return pts[pts.length - 1][1];
}
let uvAsked = 0;
async function fetchUV(){
  uvAsked = Date.now();
  const lat = CITIES.map(c=>c.lat).join(","), lon = CITIES.map(c=>c.lon).join(",");
  try{
    let data;
    if (LIVE){   // the shop server caches UV for everyone (and can use a paid key)
      const r = await apiCall("/api/uv", {timeout: 8000});
      if (!r.ok) throw 0;
      data = r.data.data.map(d => ({hourly: d, daily: d.sunrise != null ? {sunrise: [d.sunrise], sunset: [d.sunset]} : null}));
    } else {
      const ctl = new AbortController(); setTimeout(() => ctl.abort(), 6000);
      // timeformat=unixtime: exact instants, so Lebanon's summer-time switch can't shift the hours
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=uv_index&daily=sunrise,sunset&timezone=Asia%2FBeirut&timeformat=unixtime&forecast_days=1`, {signal:ctl.signal});
      if (!r.ok) throw 0;
      data = await r.json(); if (!Array.isArray(data)) data = [data];
    }
    const day = beirutDay(new Date()), toMs = v => typeof v === "number" ? v * 1000 : beirutMs(v);
    data.forEach((d, i) => {
      if (!CITIES[i] || !d || !d.hourly) return;
      const pts = uvPoints(d.hourly.time, d.hourly.uv_index || []);
      if (!pts.length) return;
      // sunrise and sunset from the same source as the UV, so the page and the weather service agree to the minute
      const rise = d.daily && d.daily.sunrise ? toMs(d.daily.sunrise[0]) : NaN, set = d.daily && d.daily.sunset ? toMs(d.daily.sunset[0]) : NaN;
      S.uv[CITIES[i].id] = {pts, max: Math.max(0, ...pts.map(p => p[1])), live: true, day,
        rise: isFinite(rise) ? rise : null, set: isFinite(set) ? set : null};
    });
  }catch(e){}
  renderSun();
}
// Fresh UV on a page left open: every hour, and right after midnight.
function refreshUV(){
  const any = S.uv[CITIES[0].id];
  if (Date.now() - uvAsked > 60 * 60e3 || (any && any.day !== beirutDay(new Date()))) fetchUV();
}
// The second sentence of the advice: what to do about sunscreen right now (WHO: every two hours, sooner after
// swimming or sweating, and on before going out). Uses the hours left today, live when we have them.
function spfLine(city, data, u, now, sunUp, set){
  if (!sunUp) return t("spf_morning");
  const hm = fmtTime(now), nowH = +hm.slice(0, 2) + (+hm.slice(3, 5)) / 60, ahead = [];
  for (let h = Math.floor(nowH) + 1; h <= 23; h++){
    const at = new Date(+now + (h - nowH) * 3600e3), live = data.pts ? uvAt(data.pts, +at) : null;
    ahead.push({h, uv: Math.round(live != null ? live : estUV(city, at))});
  }
  const hh = h => String(h).padStart(2, "0") + ":00";
  if (u < 3){ const up = ahead.find(x => x.uv >= 3); return up ? t("spf_rise", {t: hh(up.h)}) : t("spf_low"); }
  const drop = ahead.find(x => x.uv < 3);
  return nowH + 2 < (drop ? drop.h : 24) ? t("spf_top", {t: fmtTime(new Date(+now + 2 * 3600e3))}) : t("spf_drop", {t: drop ? hh(drop.h) : fmtTime(set)});
}
function sunState(){
  const city = CITIES.find(c => c.id === S.city) || CITIES[0], now = new Date(), got = S.uv[city.id];
  // live UV for this moment (read between the hourly values); the estimate only when there is no live data for today
  const data = got && got.day === beirutDay(now) ? {...got, now: uvAt(got.pts, +now)} : {now: estUV(city, now), max: null, live: false};
  let {rise, set} = sunTimes(now, city.lat, city.lon);          // computed; replaced by the weather service's own times when live
  if (data.live && data.rise && data.set){ rise = new Date(data.rise); set = new Date(data.set); }
  const u = Math.round(data.now), lvl = uvLevel(u);
  const sunUp = !!(rise && set && now > rise && now < set);
  // after sunset the products follow the day's peak, so a scorching day does not end on the everyday set
  const peak = data.max != null ? uvLevel(Math.round(data.max)) : 0;
  const setLvl = sunUp ? lvl : (peak >= 3 ? peak : 0), morning = sunUp && lvl === 0 && +fmtTime(now).slice(0, 2) < 12;
  const hot = sunUp && lvl >= 3;    // very high or extreme right now: SPF first, then tonight's care
  return {city, now, data, u, lvl, rise, set, sunUp, setLvl, hot,
    routine: morning ? UV_LOW_AM : hot ? [["banana-sun","u_spf"], ...UV_ROUTINE[lvl]] : UV_ROUTINE[setLvl]};
}
function renderSun(){
  if (!$("#uvNum")) return;
  const {city, now, data, u, lvl, rise, set, sunUp, setLvl, hot, routine} = sunState();
  $("#cities").innerHTML = CITIES.map(c => `<button class="chip" data-action="city" data-c="${c.id}" aria-pressed="${c.id===S.city}">${esc(t("c_"+c.id))}</button>`).join("");
  $("#uvNum").textContent = u;
  const L = $("#uvLvl"); L.style.background = UV_COLORS[lvl][0]; L.style.color = UV_COLORS[lvl][1];
  L.querySelector("span").textContent = t("uv"+lvl);
  $("#uvAdv").textContent = t(sunUp ? "adv"+lvl : "adv0n") + " " + spfLine(city, data, u, now, sunUp, set);
  const month = +beirutDay(now).slice(5, 7), extra = [];
  if (setLvl >= 3) extra.push(t("sun_burn"));
  if (city.id === "faraya" && (month === 12 || month <= 3)) extra.push(t("sun_snow"));
  $("#uvExtra").textContent = extra.join(" "); $("#uvExtra").hidden = !extra.length;
  $("#uvMeta").textContent = data.live ? t("uv_meta_live", {m: Math.round(data.max), t: fmtTime(now)}) : t("uv_meta_est", {t: fmtTime(now)});
  // arc
  if (rise && set){
    $("#arcRise").textContent = fmtTime(rise); $("#arcSet").textContent = fmtTime(set);
    const p = Math.max(0, Math.min(1, (now - rise) / (set - rise)));
    const x = (1-p)*(1-p)*20 + 2*(1-p)*p*200 + p*p*380, y = (1-p)*(1-p)*200 + 2*(1-p)*p*(-40) + p*p*200;
    const sun = $("#arcSun"), halo = $("#arcHalo"), up = now > rise && now < set;
    [sun, halo].forEach(c => { c.setAttribute("cx", x.toFixed(1)); c.setAttribute("cy", y.toFixed(1)); });
    sun.setAttribute("fill", up ? "#F4C842" : "#9AA3B5"); halo.setAttribute("fill", up ? "#F4C842" : "#9AA3B5");
    const done = $("#arcDone"), len = done.getTotalLength();
    done.style.strokeDasharray = len; done.style.strokeDashoffset = len * (1 - p);
  }
  $("#arcTitle").textContent = t("arc_sr", {c: t("c_"+city.id), r: rise ? fmtTime(rise) : "–", s: set ? fmtTime(set) : "–"});
  $("#uvSr").textContent = t("uv_sr", {u, l: t("uv"+lvl)});
  $("#sunRoutineLabel").textContent = t(hot ? "sun_routine_hot" : setLvl >= 3 ? "sun_routine_night" : "sun_routine");
  $("#sunMinis").innerHTML = routine.map(([id, label]) => mini(id, label)).join("");
  $('[data-action="add-sun-routine"]').hidden = !routine.every(([id]) => buyable(id, P[id].shades ? S.shade : null));
}

/* ============ CART ============ */
const MAX_QTY = 20;                    // per line; the shop server enforces the same limit
const cartKey = (id, shade) => id + (shade ? ":" + shade : "");
const needsShade = id => P[id] ? !!P[id].shades : !!BUNDLES[id] && BUNDLES[id].items.some(x => P[x].shades);
const buyable = (id, shade) => canBag(id) && !isOut(id, shade);
const notifyLink = name => waLink(t("wa_msg_notify", {n: name}));
// The eye cream's main button for one shade: add it to the bag with its price, or, before there is a price,
// a WhatsApp "notify me" for that shade.
function shadeCta(sh, cls){
  const p = P["banana-eye"], name = `${p.name} (${sh.name})`;
  if (!canBag("banana-eye"))
    return waBtn(cls, notifyLink(name), t("notify_aria", {n: name}), t("notify_shade", {s: sh.name}));
  if (isOut("banana-eye", sh.id)) return `<button class="${cls}" disabled>${esc(t("sold_out"))}</button>`;
  return addBtn(cls, "banana-eye", sh.id);
}
// The bag comes from localStorage, so treat it as untrusted: keep only well-formed lines for things that can be bought now.
function cleanCart(){
  const raw = Array.isArray(S.cart) ? S.cart : [];
  // Live mode: prices arrive with the catalogue a moment after the page opens. Until then keep anything the shop sells;
  // dropping unpriced lines here used to empty the bag on every page load (found in usability testing, 23 Dec).
  // Before launch anything the shop sells can be in the bag (canBag).
  const sellable = LIVE && !S.avail ? (id => hasOwn(P, id) || hasOwn(BUNDLES, id)) : canBag;
  const ok = i => i && typeof i === "object" && typeof i.id === "string" && sellable(i.id) && Number.isInteger(i.qty) && i.qty > 0
    && (i.shade == null || SHADES.some(s => s.id === i.shade)) && (!needsShade(i.id) || !!i.shade);
  const clean = raw.filter(ok).map(i => ({id: i.id, shade: needsShade(i.id) ? i.shade : null, qty: Math.min(i.qty, MAX_QTY)}));
  const changed = JSON.stringify(clean) !== JSON.stringify(S.cart);
  S.cart = clean;
  if (changed) store.set("cart", clean);
  return changed;
}
function priceOf(item){ return (P[item.id] || BUNDLES[item.id]).price; }
function cartTotals(gov){
  // something without a price yet: no totals (the bag goes to the shop on WhatsApp, which replies with prices)
  if (S.cart.some(i => !priced(i.id))) return {sub: 0, del: 0, tot: 0, n: S.cart.reduce((a, i) => a + i.qty, 0), unpriced: true};
  const sub = Math.round(S.cart.reduce((a, i) => a + priceOf(i) * i.qty, 0) * 100) / 100;
  const del = sub === 0 || sub >= FREE_DELIVERY ? 0 : deliveryFee(gov);
  return {sub, del, tot: Math.round((sub + del) * 100) / 100, n: S.cart.reduce((a, i) => a + i.qty, 0)};
}
// quiet: the count changes when the bag animation lands, not before
function saveCart(quiet){ store.set("cart", S.cart); if (!quiet) updateCount(); }
// Every tab of the shop shares one bag (localStorage). When another tab changes it, take that version here too,
// so a tab left open never writes an old bag over a newer one.
addEventListener("storage", e => {
  if (e.key !== "sss_lb_cart") return;
  S.cart = store.get("cart", []); S.removed = null; cleanCart();
  updateCount();
  if (openSheet && openSheet.id === "cartSheet" && (S.view === "bag" || S.view === "checkout")) renderCart();
});
function updateCount(bump){
  const {n} = cartTotals(), c = $("#bagCount");
  c.textContent = n; c.classList.toggle("on", n > 0);
  $("#bagBtn").hidden = false;          // always there, as in any shop (before launch too: the bag goes to WhatsApp)
  $("#bagBtn").setAttribute("aria-label", n === 0 ? t("bag_0") : n === 1 ? t("bag_1") : t("bag_n", {n}));
  if (bump){ c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump"); }
}
function addItem(id, shade, qty=1, quiet=false){
  S.cart = store.get("cart", S.cart); cleanCart(); S.removed = null;     // start from the newest bag, in case another tab changed it
  const key = cartKey(id, shade), ex = S.cart.find(i => cartKey(i.id, i.shade) === key);
  if (ex) ex.qty = Math.min(MAX_QTY, ex.qty + qty); else S.cart.push({id, shade: shade || null, qty: Math.min(MAX_QTY, qty)});
  if (S.view === "sent") S.view = "bag";      // shopping again after a WhatsApp order: back to the bag
  saveCart(quiet);
}
function itemName(i){
  if (BUNDLES[i.id]) return t(i.id.replace("rt-","rt_"));
  return P[i.id].name;
}
function itemLine(i){ return BUNDLES[i.id] ? BUNDLES[i.id].line : P[i.id].line; }
// a line's picture: the same chip that dropped into the bag (the eye cream: the tube of its own shade)
const itemPic = i => chipHTML(chipOf(i.id, i.shade));
const qtyHTML = (i, n) => `<div class="qty"><button data-action="qty" data-n="${n}" data-d="-1" aria-label="${esc(t("qty_less", {n: itemName(i)}))}">−</button><span class="num" aria-label="${esc(t("qty_now", {n: Number(i.qty) || 0}))}" role="img">${Number(i.qty) || 0}</span><button data-action="qty" data-n="${n}" data-d="1" aria-label="${esc(t("qty_more", {n: itemName(i)}))}">+</button></div>
        <div><button class="rm" data-action="rm" data-n="${n}" aria-label="${esc(t("rm_named", {n: itemName(i)}))}">${esc(t("remove"))}</button></div>`;
// Before launch, with something that has no price yet: the bag is written out for WhatsApp, and the shop replies.
function reqMessage(){
  const lines = S.cart.map(i => `• ${i.qty} × ${itemName(i)}${i.shade ? ` (${t("shade_l").toLowerCase()}: ${shadeById(i.shade).name})` : ""}`);
  return [t("wa_msg_order"), "", ...lines, "", t("req_end")].join("\n");
}
function renderCart(){
  const body = $("#cartBody"), foot = $("#cartFoot"), {sub, del, tot, unpriced} = cartTotals();
  if (S.view === "done" && S.order) return renderDone();
  if (S.view === "sent" && S.order && S.cart.length) return renderSent();
  if (S.view === "checkout" && S.cart.length) return renderCheckout();
  S.view = "bag";
  $("#cartTitle").textContent = t("bag_title");
  // "Removed X. Undo": nothing is lost to a mis-tap
  const undo = S.removed ? `<div class="line-removed" role="status"><span>${esc(t("removed", {n: itemName(S.removed.item)}))}</span><button class="textlink" data-action="undo-rm">${esc(t("undo"))}</button></div>` : "";
  if (!S.cart.length){
    const last = LIVE ? store.get("last_order", null) : null;
    body.innerHTML = `${undo}<div class="empty"><b></b><p>${esc(t("empty"))}</p></div>` +
      (last && typeof last.ref === "string" ? `<p class="last-order">${esc(t("last_order", {r: last.ref}))} <button class="textlink" data-action="track-last">${esc(t("done_track"))}</button></p>` : "");
    foot.innerHTML = `<a class="btn btn--block" href="${HOME}#shade" data-action="close-sheet">${esc(t("empty_cta"))}</a>
      <a class="btn btn--block btn--ghost" href="${HOME}#shop" data-action="close-sheet">${esc(t("cta_shop"))}</a>`;
    return;
  }
  // live mode, before the shop's prices have arrived (or if they can't be fetched): no made-up $0.00 totals
  if (LIVE && !S.avail){
    body.innerHTML = `${undo}${S.cart.map(i => `<div class="line-item">${itemPic(i)}
      <div><h3>${esc(itemName(i))}</h3>${i.shade ? `<p>${esc(t("shade_l"))}: ${shadeById(i.shade).name}</p>` : ""}<p>${esc(t("qty_now", {n: Number(i.qty) || 0}))}</p></div><span></span></div>`).join("")}`;
    foot.innerHTML = `<p class="muted" role="status">${esc(t("prices_wait"))}</p><button class="btn btn--block" disabled>${esc(t("checkout"))}</button>`;
    return;
  }
  // before launch, with something not priced yet: change the bag freely, then send it to the shop on WhatsApp
  if (!LIVE && unpriced){
    body.innerHTML = `${undo}${S.cart.map((i, n) => `<div class="line-item">${itemPic(i)}
      <div><h3>${esc(itemName(i))}</h3>${i.shade ? `<p>${esc(t("shade_l"))}: ${shadeById(i.shade).name}</p>` : ""}
        ${qtyHTML(i, n)}</div>
      <span class="price price--soon">${esc(priced(i.id) ? money(priceOf(i) * i.qty) : t("price_soon_short"))}</span>
    </div>`).join("")}`;
    foot.innerHTML = `<p class="req-note">${esc(t("req_note"))}</p>
      <a class="btn btn--block" data-action="send-req" target="_blank" rel="noopener noreferrer" href="${esc(waLink(reqMessage()))}">${ICON_WA}<span>${esc(t("req_send"))}</span></a>
      <a class="btn btn--block btn--ghost" href="${HOME}#shop" data-action="close-sheet">${esc(t("keep_shopping"))}</a>`;
    return;
  }
  const pct = Math.min(100, sub / FREE_DELIVERY * 100);
  body.innerHTML = `${undo}
    <div class="meter"><p>${sub >= FREE_DELIVERY ? esc(t("meter_ok")) : esc(t("meter_left", {n: money(Math.round((FREE_DELIVERY - sub)*100)/100)}))}</p>
      <div class="track" style="--p:${pct}%"><b></b><i></i></div></div>
    ${S.cart.map((i, n) => `<div class="line-item">
      ${itemPic(i)}
      <div><h3>${esc(itemName(i))}</h3>${i.shade?`<p>${esc(t("shade_l"))}: ${shadeById(i.shade).name}</p>`:""}
        ${qtyHTML(i, n)}</div>
      <span class="price num" dir="ltr" style="font-weight:600">${money(priceOf(i) * i.qty)}</span>
    </div>`).join("")}`;
  foot.innerHTML = `
    <div class="sum"><div><span>${esc(t("subtotal"))}</span><span class="num" dir="ltr">${money(sub)}</span></div>
      <div><span>${esc(t("delivery"))}</span><span class="num" dir="ltr">${del ? money(del) : esc(t("free"))}</span></div>
      <div class="tot"><span>${esc(t("total"))}</span><span class="num" dir="ltr">${money(tot)}</span></div></div>
    <button class="btn btn--block" data-action="checkout">${esc(t("checkout"))}</button>
    ${LIVE ? `<a class="btn btn--block btn--ghost" target="_blank" rel="noopener noreferrer" href="${esc(waOrderLink())}">${ICON_WA}${esc(t("wa_order"))}</a>` : ""}
    <p class="accepts"><span>${esc(t("accepts"))}<span class="vh"> ${esc(t("accepts_sr"))}</span></span> <span aria-hidden="true" style="display:contents">${CASH_MARK} ${WHISH_MARK}</span></p>`;
}
function waLink(text){ return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`; }
const cartLines = () => S.cart.map(i => `• ${i.qty} × ${itemName(i)}${i.shade ? ` (${shadeById(i.shade).name})` : ""}: ${money(priceOf(i) * i.qty)}`);
// quick order from the bag: items and total only, the address is agreed in the chat
function waOrderLink(){
  const {tot} = cartTotals();
  return waLink([t("wa_msg_order"), "", ...cartLines(), "", `*${t("total")}: ${money(tot)}*`].join("\n"));
}
// full order from the checkout form (preview mode: this message IS the order)
const normPhone = raw => {
  const d = String(raw || "").replace(/[^\d]/g, "").replace(/^00/, "").replace(/^961/, "").replace(/^0(?=\d{7})/, "");
  return /^(3\d{6}|7[01689]\d{6}|81\d{6}|[1-9]\d{6})$/.test(d) ? d : null;
};
const prettyPhone = d => "+961 " + (d.length === 7 ? `${d[0]} ${d.slice(1, 4)} ${d.slice(4)}` : `${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5)}`);
const one = v => String(v || "").replace(/\s+/g, " ").trim();     // single line, no stray breaks in the message
function orderMessage(fd){
  const {sub, del, tot} = cartTotals(fd.gov);
  const lines = S.cart.map(i => `• ${i.qty} × ${itemName(i)}${i.shade ? ` (${t("shade_l").toLowerCase()}: ${shadeById(i.shade).name})` : ""}`);
  const address = [one(fd.street), one(fd.floor) && `${t("wa_floor")} ${one(fd.floor)}`].filter(Boolean).join(", ");
  const out = [t("wa_msg_order"), "", ...lines, "",
    `${t("subtotal")}: ${money(sub)}`, `${t("delivery")}: ${del ? money(del) : t("free")}`, `*${t("total")}: ${money(tot)}*`,
    `${t("l_pay")}: ${t(fd.pay === "whish" ? "pay_whish" : "pay_cod")}`, "",
    `*${t("wa_deliver")}*`, `${t("wa_name")}: ${one(fd.name)}`, `${t("wa_phone")}: ${prettyPhone(normPhone(fd.phone))}`,
    `${t("wa_area")}: ${one(fd.area)}, ${t("g_" + fd.gov)}`, `${t("wa_addr")}: ${address}`];
  if (one(fd.land)) out.push(`${t("wa_land")}: ${one(fd.land)}`);
  out.push("", t("wa_thanks"));
  return out.join("\n");
}
function renderCheckout(){
  $("#cartTitle").textContent = t("co_title");
  const f = S.form || {};
  const {tot} = cartTotals(f.gov);
  if (!S.idem) S.idem = newKey();
  S.coStart = Date.now();
  $("#cartBody").innerHTML = `
    <form class="form" id="coForm" novalidate>
      ${fld("name","l_name","text","name",f.name)}
      ${fld("phone","l_phone","tel","tel",f.phone,'dir="ltr" inputmode="tel" placeholder="03 123 456"')}
      <div class="field"><label for="f_gov">${esc(t("l_gov"))}</label>
        <select class="input select" id="f_gov" name="gov"><option value="">${esc(t("choose"))}</option>${GOVS.map(g => `<option value="${g.id}" ${f.gov===g.id?"selected":""}>${esc(t("g_"+g.id))}</option>`).join("")}</select>
        <span class="err" id="e_gov">${esc(t("e_gov"))}</span></div>
      ${fld("area","l_area","text","address-level2",f.area)}
      ${fld("street","l_street","text","address-line1",f.street)}
      <div class="row">${fld("floor","l_floor","text","address-line2",f.floor,"",true)}${fld("land","l_land","text","off",f.land,"",true)}</div>
      <fieldset class="pay" style="border:0; padding:0; margin:0"><legend class="label" style="margin-bottom:8px">${esc(t("l_pay"))}</legend>
        <label><input type="radio" name="pay" value="cod" ${f.pay !== "whish" ? "checked" : ""}><span class="pay-txt"><b>${esc(t("pay_cod"))}</b><small>${esc(t("pay_cod_d"))}</small></span>${CASH_MARK}</label>
        <label><input type="radio" name="pay" value="whish" ${f.pay === "whish" ? "checked" : ""}><span class="pay-txt"><b>${esc(t("pay_whish"))}</b><small>${esc(t("pay_whish_d"))}</small></span>${WHISH_MARK}</label>
      </fieldset>
      <div class="hp" aria-hidden="true"><label for="f_cw">Company website</label><input id="f_cw" name="company_website" type="text" tabindex="-1" autocomplete="off"></div>
      ${CFG.turnstileSiteKey && LIVE ? `<div id="cfTs"></div>` : ""}
      ${LEGAL ? `<p class="co-agree">${t("co_agree", {terms: `<a href="terms.html" target="_blank" rel="noopener noreferrer">${esc(t("terms"))}<span class="vh"> ${esc(t("new_tab"))}</span></a>`, privacy: `<a href="privacy.html" target="_blank" rel="noopener noreferrer">${esc(t("privacy"))}<span class="vh"> ${esc(t("new_tab"))}</span></a>`})}</p>` : ""}
      ${LIVE ? "" : `<p class="co-note">${ICON_WA}<span>${esc(t("co_note"))}</span></p>`}
      <div class="co-err" id="coErr" role="alert"></div>
    </form>`;
  // Preview mode: the button is a real link to WhatsApp (works without pop-ups); its address is filled in when it is tapped.
  $("#cartFoot").innerHTML = (LIVE
    ? `<button class="btn btn--block" data-action="place" id="coGo">${esc(t("place", {t: money(tot)}))}</button>`
    : `<a class="btn btn--block" data-action="send-wa" id="coGo" target="_blank" rel="noopener noreferrer" href="${esc(waLink(t("wa_msg_order")))}">${ICON_WA}<span>${esc(t("co_send", {t: money(tot)}))}</span></a>`) + `
    <button class="btn btn--block btn--ghost" data-action="back">${esc(t("back"))}</button>`;
  $("#f_gov").addEventListener("change", e => {
    S.form = Object.fromEntries(new FormData($("#coForm")));
    const b = $("#coGo"); if (!b || b.disabled) return;
    (b.querySelector("span") || b).textContent = t(LIVE ? "place" : "co_send", {t: money(cartTotals(e.target.value).tot)});
  });
  mountTurnstile();
}
function fld(id, label, type, ac, val="", extra="", optional=false){
  return `<div class="field"><label for="f_${id}">${esc(t(label))}</label>
    <input class="input" id="f_${id}" name="${id}" type="${type}" autocomplete="${ac}" value="${esc(val||"")}" ${extra}>
    ${optional ? "" : `<span class="err" id="e_${id}">${esc(t("e_"+id))}</span>`}</div>`;
}
// Reads and checks the checkout form. Returns the values, or null after showing what to fix.
function readCheckout(){
  const form = $("#coForm"); if (!form || !S.cart.length) return null;
  const fd = Object.fromEntries(new FormData(form)); S.form = fd;
  const checks = {
    name: one(fd.name).length >= 3,
    phone: !!normPhone(fd.phone),
    gov: GOVS.some(g => g.id === fd.gov), area: one(fd.area).length >= 2, street: one(fd.street).length >= 3
  };
  let first = null;
  for (const [k, ok] of Object.entries(checks)){
    const inp = $("#f_"+k), er = $("#e_"+k);
    inp.setAttribute("aria-invalid", !ok); if (er){ er.textContent = t("e_"+k); er.classList.toggle("on", !ok); inp.setAttribute("aria-describedby", "e_"+k); }
    if (!ok && !first) first = inp;
  }
  if (first){ first.focus(); return null; }
  return fd;
}
function placeOrder(){ const fd = readCheckout(); if (fd && LIVE) submitOrder(fd); }
// Preview mode. Called from the click on the WhatsApp link itself: returns false to cancel the click when the form is incomplete.
function sendOnWhatsApp(link){
  const fd = readCheckout(); if (!fd) return false;
  const {tot} = cartTotals(fd.gov);
  link.href = waLink(orderMessage(fd));              // set before the browser follows the link
  S.order = {wa: link.href, tot, pay: fd.pay,
    items: S.cart.map(i => ({qty: i.qty, name: itemName(i) + (i.shade ? ` · ${shadeById(i.shade).name}` : ""), line: priceOf(i) * i.qty}))};
  track("generate_lead", {currency: "USD", value: tot});
  setTimeout(() => { S.view = "sent"; renderCart(); }, 350);
  return true;
}
function renderSent(){
  const o = S.order;
  $("#cartTitle").textContent = t("sent_title");
  $("#cartBody").innerHTML = `<div class="done">
      <div class="sent-mark" aria-hidden="true">${ICON_WA}</div>
      <h3>${esc(t("sent_h"))}</h3>
      <p>${esc(t(o.req ? "req_sent_p" : o.pay === "whish" ? "sent_p_whish" : "sent_p"))}</p>
      <ul class="done-items">${o.items.map(i => `<li><span>${Number(i.qty) || 0} × ${esc(i.name)}</span>${o.req ? "" : `<span class="num" dir="ltr">${money(i.line)}</span>`}</li>`).join("")}
        ${o.req ? "" : `<li class="tot"><span>${esc(t("total"))}</span><span class="num" dir="ltr">${money(o.tot)}</span></li>`}</ul></div>`;
  $("#cartFoot").innerHTML = `
    <a class="btn btn--block" target="_blank" rel="noopener noreferrer" href="${esc(o.wa)}">${ICON_WA}<span>${esc(t("sent_again"))}</span></a>
    <button class="btn btn--block btn--ghost" data-action="sent-done">${esc(t("sent_done"))}</button>
    <button class="textlink" data-action="sent-edit" style="justify-self:center; margin-inline:auto">${esc(t("sent_edit"))}</button>`;
}
function coError(msg, withWhatsApp){
  const box = $("#coErr"); if (!box) return;
  box.innerHTML = `<p>${esc(msg)}</p>` + (withWhatsApp ? `<a class="btn btn--sm btn--ghost" target="_blank" rel="noopener noreferrer" href="${esc(waOrderLink())}">${esc(t("co_wa"))}</a>` : "");
  box.classList.add("on"); box.scrollIntoView({block: "nearest", behavior: reduced ? "auto" : "smooth"});
}
async function submitOrder(fd){
  const btn = $('[data-action="place"]');
  if (!btn || btn.disabled) return;
  const label = btn.textContent;
  btn.disabled = true; btn.textContent = t("placing");
  $("#coErr").classList.remove("on");
  const {tot} = cartTotals(fd.gov);
  const body = {
    items: S.cart.map(i => ({id: i.id, shade: i.shade, qty: i.qty})),
    customer: {name: fd.name, phone: fd.phone, gov: fd.gov, area: fd.area, street: fd.street, floor: fd.floor || "", landmark: fd.land || ""},
    pay: fd.pay, expected_total_cents: Math.round(tot * 100), idem_key: S.idem,
    t: Date.now() - S.coStart, company_website: fd.company_website || "",
    captcha: (window.turnstile && tsWidget != null) ? turnstile.getResponse(tsWidget) : undefined
  };
  try {
    const r = await apiCall("/api/orders", {method: "POST", body, timeout: 25000});
    if (r.ok){
      const o = r.data;
      S.order = {ref: o.ref, eta: o.eta, tot: o.total_cents / 100, del: o.delivery_cents / 100, pay: o.pay_method, items: o.items, phone: fd.phone};
      store.set("last_order", {ref: o.ref});   // the order number only (never the phone), so it can be tracked later from the bag
      track("purchase", {transaction_id: o.ref, currency: o.currency, value: o.total_cents / 100, shipping: o.delivery_cents / 100});
      S.cart = []; S.idem = null; saveCart(); S.view = "done"; renderCart(); syncCatalog();
      return;
    }
    const d = r.data || {};
    if (r.status === 422 && d.fields){
      let firstBad = null;
      for (const [k, msg] of Object.entries(d.fields)){
        const inp = $("#f_" + k), er = $("#e_" + k);
        if (inp){ inp.setAttribute("aria-invalid", "true"); firstBad = firstBad || inp; }
        if (er){ er.textContent = msg; er.classList.add("on"); }
      }
      coError(d.error); firstBad && firstBad.focus();
    } else if (r.status === 409 && d.quote){
      await syncCatalog(); S.view = "checkout"; renderCart(); coError(d.error);
    } else if (r.status === 409){
      const detail = (d.unavailable || []).concat((d.short || []).map(s => s.available == null ? s.item : `${s.item} (${Number(s.available) || 0} left)`)).join(", ");
      await syncCatalog(); S.view = "bag"; renderCart();
      toast((d.error || t("co_err")) + (detail ? " " + detail : ""));
    } else {
      coError(d.error || t("co_err"), r.status === 429 || r.status >= 500);
    }
  } catch (e) {
    coError(t("co_net"), true);
  } finally {
    const b = $('[data-action="place"]');
    if (b && S.view === "checkout"){ b.disabled = false; b.textContent = label; }
    if (window.turnstile && tsWidget != null) try { turnstile.reset(tsWidget); } catch (e) {}
  }
}
function renderDone(){
  const o = S.order;
  $("#cartTitle").textContent = t("done_title");
  $("#cartBody").innerHTML = `<div class="done">
      <svg class="ring" viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="44" fill="#E7FCC6"/><circle id="doneRing" cx="48" cy="48" r="30" fill="none" stroke="#161714" stroke-width="3" stroke-dasharray="189" stroke-dashoffset="189" transform="rotate(-90 48 48)" stroke-linecap="round"/><circle cx="48" cy="48" r="8" fill="#161714"/></svg>
      <h3>${esc(t("done_h"))}</h3>
      <p><strong>${esc(t("done_ref", {r: o.ref}))}</strong></p>
      <p>${esc(t(o.pay === "whish" ? "done_p_whish" : "done_p"))}</p>
      <p>${esc(t("done_eta", {e: o.eta}))}</p>
      <ul class="done-items">${o.items.map(i => `<li><span>${Number(i.qty) || 0} × ${esc(i.name)}</span><span class="num" dir="ltr">${money(i.line_cents / 100)}</span></li>`).join("")}
        ${typeof o.del === "number" && isFinite(o.del) ? `<li><span>${esc(t("delivery"))}</span><span class="num" dir="ltr">${o.del ? money(o.del) : esc(t("free"))}</span></li>` : ""}
        <li class="tot"><span>${esc(t("total"))}</span><span class="num" dir="ltr">${money(o.tot)}</span></li></ul></div>`;
  $("#cartBody").scrollTop = 0;
  $("#cartFoot").innerHTML = `
    <button class="btn btn--block" data-action="track-order">${esc(t("done_track"))}</button>
    <button class="btn btn--block btn--ghost" data-action="close-sheet">${esc(t("keep"))}</button>
    <a class="textlink" style="justify-self:center" target="_blank" rel="noopener noreferrer" href="${esc(waLink(t("wa_msg_confirm_live", {r: o.ref, t: money(o.tot)})))}">${ICON_WA}<span>${esc(t("done_wa"))}</span></a>`;
  const ring = $("#doneRing");
  if (!reduced) ring.animate([{strokeDashoffset:189},{strokeDashoffset:0}], {duration:700, easing:"cubic-bezier(.23,1,.32,1)", fill:"forwards"});
  else ring.style.strokeDashoffset = 0;
}

/* ============ SHEETS ============ */
let openSheet = null, lastFocus = null, lastFocusSel = null;
const EXPANDS = {cartSheet: "#bagBtn", menuSheet: ".menu-btn"};
// The button that opened a sheet may be redrawn while the sheet is open (a card after a shade change):
// remember how to find it again.
function focusSel(el){
  if (!el || el === document.body || !el.closest) return null;
  if (el.id) return "#" + el.id;
  const box = el.parentElement && el.parentElement.closest("[id]"), d = el.dataset || {};
  if (!box || !d.action) return null;
  return `#${box.id} [data-action="${d.action}"]` + (d.id ? `[data-id="${d.id}"]` : "") + (d.shade ? `[data-shade="${d.shade}"]` : "");
}
// While a sheet is open, the page behind it is out of reach: Tab stays in the sheet, screen readers read only the sheet.
function setInert(on){
  [...document.body.children].forEach(c => {
    if (c === openSheet || c.id === "scrim" || c.id === "toast" || c.tagName === "SCRIPT") return;
    c.inert = on;
  });
}
function setExpanded(id, on){ const s = EXPANDS[id]; if (s) $$(s).forEach(b => b.setAttribute("aria-expanded", on ? "true" : "false")); }
function open(id){
  if (openSheet) close(true);
  lastFocus = document.activeElement; lastFocusSel = focusSel(lastFocus);
  openSheet = $("#"+id); openSheet.classList.add("open"); $("#scrim").classList.add("on");
  document.body.style.overflow = "hidden";
  setInert(true); setExpanded(id, true);
  setTimeout(() => { const f = openSheet && openSheet.querySelector("button, a, input"); f && f.focus({preventScroll:true}); }, 60);
}
function close(silent){
  if (!openSheet) return;
  const id = openSheet.id;
  openSheet.classList.remove("open"); openSheet.style.transform = "";
  $("#scrim").classList.remove("on"); document.body.style.overflow = "";
  if (id === "cartSheet"){ if (S.view === "done") S.view = "bag"; S.removed = null; }
  setExpanded(id, false);
  openSheet = null; setInert(false);
  if (silent) return;
  // back to the button that opened the sheet (or its redrawn twin); a hidden toast button is no place for the focus
  let back = lastFocus && lastFocus.isConnected && !lastFocus.closest(".sheet") ? lastFocus : (lastFocusSel && $(lastFocusSel));
  if (back && back.closest("#toast") && !$("#toast").classList.contains("on")) back = $("#bagBtn");
  if (back && !back.hidden) back.focus();
}
// "Track this order". The tracking form is on the home page: from another page, the order number goes along in this
// tab's sessionStorage (never in the address) and is picked up on arrival. Without the phone number, ask for it.
function goTrack(ref, phone){
  close(true);
  if (!$("#track")){
    try { sessionStorage.setItem("sss_lb_track", JSON.stringify({ref, phone: phone || ""})); } catch (e) {}
    location.href = HOME + "#track"; return;
  }
  $("#t_ref").value = ref || ""; $("#t_phone").value = phone || "";
  $("#track").scrollIntoView({behavior: reduced ? "auto" : "smooth", block: "start"});
  if (phone){ trackOrder(ref, phone); $("#t_ref").focus({preventScroll:true}); }
  else $("#t_phone").focus({preventScroll:true});
}
function dragSheets(){
  $$(".sheet .handle").forEach(h => {
    let y0 = 0, dy = 0, t0 = 0, sheet = h.closest(".sheet");
    h.addEventListener("pointerdown", e => { y0 = e.clientY; t0 = performance.now(); dy = 0; sheet.classList.add("dragging"); h.setPointerCapture(e.pointerId); });
    h.addEventListener("pointermove", e => {
      if (!sheet.classList.contains("dragging")) return;
      dy = e.clientY - y0; const d = dy < 0 ? dy * 0.2 : dy;
      sheet.style.transform = `translate3d(0,${d}px,0)`;
    });
    const end = () => {
      if (!sheet.classList.contains("dragging")) return;
      sheet.classList.remove("dragging");
      const v = dy / (performance.now() - t0);
      if (dy > 120 || v > 0.5) close(); else sheet.style.transform = "";
    };
    h.addEventListener("pointerup", end); h.addEventListener("pointercancel", end);
  });
}

/* ============ FEEDBACK: fly + toast ============ */
// Long enough to read and reach "View bag" (testers missed it at 3 s); it waits while the pointer or the focus is on it.
let toastTimer, toastHold = false;
const TOAST_MS = 6500;
function hideToast(){ $("#toast").classList.remove("on"); $("#toast button").tabIndex = -1; }
function armToast(){ clearTimeout(toastTimer); toastTimer = setTimeout(() => { if (!toastHold) hideToast(); }, TOAST_MS); }
// chip: the item's picture, the same one the bag shows (chipOf)
function toast(msg, withBag = true, chip = null){
  const b = $("#toast button"), th = $("#toastThumb");
  b.hidden = !withBag; b.tabIndex = withBag ? 0 : -1;
  if (th){
    th.hidden = !chip;
    if (chip){ const im = $("img", th); th.style.setProperty("--tint", chip.tint); im.src = chip.src; im.classList.toggle("is-tube", chip.tube); }
  }
  $("#toastMsg").textContent = msg; $("#toast").classList.add("on");
  armToast();
}
{
  const el = $("#toast");
  if (el){
    $("#toast button").tabIndex = -1;           // out of the Tab order while hidden
    const hold = () => { toastHold = true; clearTimeout(toastTimer); };
    const go = () => { toastHold = false; if (el.classList.contains("on")) armToast(); };
    el.addEventListener("mouseenter", hold); el.addEventListener("mouseleave", go);
    el.addEventListener("focusin", hold); el.addEventListener("focusout", go);
  }
}
// Add to bag, the same everywhere (product cards, the featured card, product pages, the phone buy bar, the shade
// finder, routines): a Visage Cosmetics bag pops up in one place, right under the Bag button; what was added (its
// chip, as the bag will show it) leaves the button that was tapped and drops in; the bag gulps and goes into the Bag
// button, whose count goes up; then the "Added to bag" message. Quick taps share one open bag. Same sizes and timing
// every time. Reduced motion: no animation, only the count and the message. done() runs when it has landed.
const FX = {W: 100, H: 110, CHIP: 54, POP: 260, FLY: 620, STAGGER: 110, HOLD: 220, CLOSE: 340};
let fxBag = null;                     // the bag that is open now, if any
function fxAnchor(){
  const btn = $("#bagBtn"), r = btn && !btn.hidden ? btn.getBoundingClientRect() : null;
  return r && r.width && r.bottom > 0 && r.top < innerHeight ? r
    : {left: innerWidth - 76, top: 12, width: 64, height: 40, bottom: 52};      // no Bag button in view: the top corner
}
// The bag is two layers in the same place, its back (with the handle) and its front; the chips fly between them, in
// screen coordinates, so the bag's own bounce never pushes them off their path, and they vanish into it.
function openBag(){
  const {W, H} = FX, r = fxAnchor();
  const left = Math.round(Math.max(12, Math.min(innerWidth - W - 12, r.left + r.width / 2 - W / 2)));
  const top = Math.round(r.bottom + 46);                // the handle clears the Bag button
  const at = `left:${left}px; top:${top}px; width:${W}px; height:${H}px`;
  const root = document.createElement("div");
  root.className = "bagfx"; root.setAttribute("aria-hidden", "true");
  root.innerHTML = `<div class="bagfx-bag" style="${at}">
      <svg class="bagfx-handle" viewBox="0 0 112 46" focusable="false"><path d="M36 46V26a20 20 0 0140 0v20" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg>
      <div class="bagfx-back"></div></div>
    <div class="bagfx-bag" style="${at}"><div class="bagfx-front"><span class="bagfx-mark"><b>Visage</b>Cosmetics</span></div></div>`;
  document.body.appendChild(root);
  const layers = [...root.querySelectorAll(".bagfx-bag")];
  const s = {root, layers, front: layers[1], left, top, flying: 0, timer: 0, closing: false, done: []};
  bagAnim(s, [
    {transform: "translateY(22px) scale(.4)", opacity: 0},
    {transform: "translateY(-3px) scale(1.05)", opacity: 1, offset: .7},
    {transform: "none", opacity: 1}
  ], {duration: FX.POP, easing: "cubic-bezier(.34,1.4,.64,1)", fill: "both"});
  s.safety = setTimeout(() => closeBag(s, true), 4000);      // whatever happens, the count and the message arrive
  return s;
}
const bagAnim = (s, frames, opts) => s.layers.map(l => l.animate(frames, opts));
function dropChip(s, from, c, delay){
  const {W, H, CHIP} = FX;
  const el = document.createElement("div");
  el.className = "mini-img bagfx-chip"; el.style.setProperty("--tint", c.tint);
  el.innerHTML = `<img src="${esc(c.src)}" alt=""${c.tube ? ' class="is-tube"' : ""}>`;
  s.root.insertBefore(el, s.front);                    // under the bag's front: it disappears into the bag
  // from the middle of the tapped button (or from just above the bag, if the button is gone), over the bag's mouth,
  // then in. The arc never leaves the screen: its top stays 6px below the top edge.
  const mx = s.left + W / 2 - CHIP / 2, my = Math.max(18, s.top - CHIP - 20), ey = s.top + H * .36;
  const sx = from ? from.left + from.width / 2 - CHIP / 2 : mx, sy = from ? from.top + from.height / 2 - CHIP / 2 : my;
  const peak = Math.max(6, Math.min(sy, my) - 36);
  s.flying++;
  el.animate([
    {transform: `translate(${sx}px, ${sy}px) scale(.6)`, opacity: 0},
    {transform: `translate(${sx}px, ${sy}px) scale(.85)`, opacity: 1, offset: .08},
    {transform: `translate(${(sx + mx) / 2}px, ${peak}px) scale(1) rotate(-8deg)`, opacity: 1, offset: .52},
    {transform: `translate(${mx}px, ${my}px) scale(1) rotate(-3deg)`, opacity: 1, offset: .8},
    {transform: `translate(${mx}px, ${ey}px) scale(.9) rotate(0deg)`, opacity: 1}
  ], {duration: FX.FLY, delay: 60 + delay, easing: "cubic-bezier(.45,.05,.4,1)", fill: "both"})
    .finished.catch(() => {}).then(() => {
      el.remove();                                     // it's inside now, out of sight behind the front
      s.flying--;
      if (s.closing) return;
      bagAnim(s, [
        {transform: "scale(1, 1)"}, {transform: "scale(1.08, .9)", offset: .35}, {transform: "scale(.97, 1.05)", offset: .7}, {transform: "scale(1, 1)"}
      ], {duration: FX.HOLD, easing: "ease-out"});
      if (!s.flying){ clearTimeout(s.timer); s.timer = setTimeout(() => closeBag(s), FX.HOLD); }
    });
}
function closeBag(s, now){
  if (s.closing) return;
  s.closing = true; clearTimeout(s.timer); clearTimeout(s.safety);
  if (fxBag === s) fxBag = null;
  const land = () => { s.root.remove(); updateCount(true); s.done.forEach(f => f && f()); };
  if (now){ land(); return; }
  const {W, H} = FX, r = fxAnchor();
  const dx = r.left + r.width / 2 - (s.left + W / 2), dy = r.top + r.height / 2 - (s.top + H / 2);
  Promise.all(bagAnim(s, [
    {transform: "translate(0, 0) scale(1)", opacity: 1},
    {transform: `translate(${dx}px, ${dy}px) scale(.16)`, opacity: .3}
  ], {duration: FX.CLOSE, easing: "cubic-bezier(.55,0,.7,.25)", fill: "forwards"}).map(a => a.finished)).catch(() => {}).then(land);
}
// from: the button that was tapped; chips: what goes in (one per bag line it adds); done: shows the message
function bagFx(from, chips, done){
  if (reduced || typeof document.body.animate !== "function"){ updateCount(true); done && done(); return; }
  const s = fxBag || (fxBag = openBag());
  clearTimeout(s.timer);
  s.done.push(done);
  const r = from && from.isConnected ? from.getBoundingClientRect() : null;
  chips.forEach((c, k) => dropChip(s, r && r.width ? r : null, c, k * FX.STAGGER));
}

/* ============ QUIZ ============ */
function renderQuiz(){
  const q = S.quiz, b = $("#quizBody");
  const prog = `<div class="q-progress">${[0,1,2].map(i => `<i class="${i <= q.step ? "on" : ""}"></i>`).join("")}</div>`;
  const opts = [
    SHADES.map((s, i) => ["d" + i, s.c]),                                  // one skin depth per shade, lightest first
    [["cov0","#F2E6D8"],["cov1","#C9A98A"],["cov2","#8A6A55"]],
    [["blue","#8C8FBF"],["brown","#8A6A55"],["tired","#E7FCC6"]]
  ];
  const backBtn = q.step > 0 ? `<button class="textlink q-back" data-action="quiz-back"><svg class="flip" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true" focusable="false"><path d="M19 12H5M11 6l-6 6 6 6"/></svg><span>${esc(t("quiz_back"))}</span></button>` : "";
  if (q.step < 3){
    b.innerHTML = `${prog}<p class="q-step">${esc(t("q_of", {i: q.step+1}))}</p><h3 class="q-title" id="qTitle" tabindex="-1">${esc(t("qa"+(q.step+1)))}</h3>
      <div class="q-opts">${opts[q.step].map(([k, c], i) => `<button class="q-opt" data-action="qa" data-v="${i}" style="--c:${c}"><b style="background:${c}"></b>${esc(t("o_"+k))}</button>`).join("")}</div>${backBtn}`;
    return;
  }
  const [depth, cover, eye] = q.a;
  // Depth alone decides the shade (the brand: "choose the shade closest to the skin around your eyes"); the other
  // two answers only choose the advice on how to apply it.
  const sh = SHADES[depth] || shadeById("latte");
  const eyeTip = [t("r_blue"), t("r_brown"), t("r_tired")][eye] || "", covTip = [t("r_cov0"), t("r_cov1"), t("r_cov2")][cover] || t("r_cov0");
  const between = `<p class="result-tip muted">${esc(t("r_between"))}</p>` + (depth === SHADES.length - 1 ? `<p class="result-tip muted">${esc(t("r_deep"))}</p>` : "");
  // the result first, then what to do with it (buy or try it live), then how to apply it
  b.innerHTML = `${prog}<p class="q-step" id="qTitle" tabindex="-1">${esc(t("r_is"))} <span class="vh">${sh.name}</span></p>
    <div class="result-card"><div class="big" style="--c:${sh.c}; color:${sh.ink}"><div><strong>${esc(t("im", {s: sh.name}))}</strong><span>shaishaishai BANANA PDRN</span></div></div><div class="wm">${SHOP}</div></div>
    <div class="q-cta">
      ${shadeCta(sh, "btn btn--block")}
      <button class="btn btn--block btn--ghost" data-action="quiz-to-vto">${esc(t("vto_live", {s: sh.name}))}</button>
    </div>
    <p class="result-tip"><strong>${sh.name}.</strong> ${esc((eyeTip ? eyeTip + " " : "") + covTip)}</p>${between}
    <p class="note result-swap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true" focusable="false"><path d="M4 12a8 8 0 0113.7-5.6L20 9M20 4v5h-5M20 12a8 8 0 01-13.7 5.6L4 15M4 20v-5h5"/></svg><span>${esc(t("swap"))}</span></p>
    <div class="q-more">
      <button class="btn btn--block btn--ghost" data-action="shade-card" data-shade="${sh.id}">${esc(t("r_card"))}</button>
      <button class="textlink" data-action="quiz-reset" style="justify-self:center">${esc(t("r_again"))}</button>
    </div>${backBtn}`;
  S.shade = sh.id; store.set("shade", S.shade); shadeChanged(false);
}
// after each answer the next question (or the result) takes the focus, so it is read out and Tab starts there
function focusQuiz(){ const h = $("#qTitle"); h && h.focus({preventScroll:true}); $("#quizBody").scrollTop = 0; }

/* ============ SHARE CARDS (canvas, no external images → never tainted) ============ */
function download(canvas, name){
  try{
    const a = document.createElement("a"); a.download = name; a.href = canvas.toDataURL("image/png"); a.click();
  }catch(e){}
}
function cardBase(bg){
  const c = document.createElement("canvas"); c.width = 1080; c.height = 1920;
  const x = c.getContext("2d"); x.fillStyle = bg; x.fillRect(0,0,1080,1920);
  // shutter shadow
  x.save(); x.translate(540, 700); x.rotate(-0.35);
  for (let i = -14; i < 14; i++){ x.fillStyle = "rgba(22,23,20,.045)"; x.fillRect(-1400, i*86, 2800, 40); }
  x.restore();
  return [c, x];
}
const fontL = (w, s) => `${w} ${s}px "Schibsted Grotesk", system-ui, sans-serif`;
const fontA = (w, s) => `${w} ${s}px "Noto Kufi Arabic", "Noto Sans Arabic", system-ui, sans-serif`;
async function shadeCard(id){
  await document.fonts.ready;
  const sh = shadeById(id), [c, x] = cardBase("#FBF5D9"), ar = S.lang === "ar";
  x.fillStyle = sh.c; x.beginPath(); x.arc(540, 820, 380, 0, Math.PI*2); x.fill();
  x.fillStyle = sh.ink; x.textAlign = "center"; x.direction = ar ? "rtl" : "ltr";
  x.font = ar ? fontA(700, 104) : fontL(600, 132); x.fillText(t("im", {s: sh.name}), 540, 860);
  x.font = fontL(600, 38); x.fillText("shaishaishai BANANA PDRN", 540, 940);
  x.fillStyle = "#161714"; x.font = ar ? fontA(600, 46) : fontL(500, 46); x.fillText(t("card_find"), 540, 1460);
  x.font = fontL(600, 64); x.direction = "ltr"; x.fillText(SHOP, 540, 1720);
  download(c, `banana-shade-${sh.id}.png`);
}
async function sunCard(){
  await document.fonts.ready;
  const {city, u, lvl} = sunState();
  const [c, x] = cardBase(UV_COLORS[lvl][0]), ar = S.lang === "ar";
  x.fillStyle = "#F4C842"; x.beginPath(); x.arc(840, 360, 120, 0, Math.PI*2); x.fill();
  x.fillStyle = "#161714"; x.textAlign = "center"; x.direction = ar ? "rtl" : "ltr";
  x.font = fontL(600, 520); x.fillText(String(u), 540, 1080);
  x.font = ar ? fontA(700, 64) : fontL(600, 70); x.fillText(t("sun_card", {u, c: t("c_"+city.id)}), 540, 1300);
  x.fillText(t("sun_card2"), 540, 1400);
  x.font = fontL(500, 40); x.fillStyle = "#4A4C45"; x.fillText(fmtTime(new Date()) + " · " + t("uv"+lvl), 540, 1500);
  x.fillStyle = "#161714"; x.font = fontL(600, 64); x.direction = "ltr"; x.fillText(SHOP, 540, 1720);
  download(c, `sun-index-${city.id}.png`);
}

/* ============ TRACK ORDER ============ */
async function trackOrder(ref, phone){
  const out = $("#tresult");
  out.className = "tresult on"; out.textContent = "…";
  try {
    const r = await apiCall("/api/orders/track", {method: "POST", body: {ref: String(ref).trim(), phone: String(phone)}});
    if (!r.ok){ out.className = "tresult on bad"; out.textContent = r.status === 404 ? t("trk_nf") : (r.data.error || t("trk_err")); return; }
    const o = r.data, steps = ["new", "confirmed", "shipped", "delivered"];
    const reached = new Map(o.timeline.map(x => [x.status, x.at]));
    const closed = o.status === "cancelled" || o.status === "returned";
    out.className = "tresult on ok";
    out.innerHTML = `<p class="t-head"><strong dir="ltr">${esc(o.ref)}</strong><span class="t-status">${esc(t("st_" + o.status))}</span></p>
      <ol class="t-steps">${(closed ? [...steps.filter(s => reached.has(s)), o.status] : steps).map(s =>
        `<li class="${reached.has(s) ? "done" : ""}"><span>${esc(t("st_" + s))}</span>${reached.has(s) ? `<small dir="ltr">${esc(fmtDate(reached.get(s)))}</small>` : ""}</li>`).join("")}</ol>
      <ul class="done-items">${o.items.map(i => `<li><span>${Number(i.qty) || 0} × ${esc(i.name)}</span><span class="num" dir="ltr">${money(i.line_cents / 100)}</span></li>`).join("")}
        ${Number.isFinite(o.delivery_cents) ? `<li><span>${esc(t("delivery"))}</span><span class="num" dir="ltr">${o.delivery_cents ? money(o.delivery_cents / 100) : esc(t("free"))}</span></li>` : ""}
        <li class="tot"><span>${esc(t("total"))}</span><span class="num" dir="ltr">${money(o.total_cents / 100)}</span></li></ul>
      ${!closed && o.pay_method === "whish" && o.pay_status === "unpaid" ? `<p class="t-wait">${esc(t("trk_whish"))}</p>` : ""}
      ${closed || o.status === "delivered" ? "" : `<p class="muted">${esc(t("trk_eta", {e: o.eta}))}</p>`}`;
  } catch (e) { out.className = "tresult on bad"; out.textContent = t("trk_err"); }
}

/* ============ VERIFY ============ */
async function verify(code){
  const c = code.trim().toUpperCase().replace(/\s+/g, ""), out = $("#vresult"), ring = $("#sealRing");
  out.className = "vresult on";
  if (!c){ out.innerHTML = `<span>${esc(t(LIVE ? "vf_empty" : "vf_demo_empty"))}</span>`; return; }
  if (LIVE) return verifyLive(c, out, ring);
  const hit = DEMO_CODES[c];
  if (hit){
    out.classList.add("ok");
    out.innerHTML = `<strong>${esc(t("vf_ok"))}</strong><dl><dt>${esc(t("vf_prod"))}</dt><dd>${esc(hit.p)}</dd><dt>${esc(t("vf_batch"))}</dt><dd dir="ltr">${hit.batch}</dd><dt>${esc(t("vf_imp"))}</dt><dd dir="ltr">${esc(fmtMonth(hit.date))}</dd></dl><span class="proto-note" style="margin-top:10px">${esc(t("vf_demo_tag"))}</span>`;
    if (!reduced) ring.animate([{strokeDashoffset:402},{strokeDashoffset:0}], {duration:800, easing:"cubic-bezier(.23,1,.32,1)", fill:"forwards"});
    else ring.style.strokeDashoffset = 0;
  } else {
    // preview: real seal checks do not exist yet, so an unknown code is not treated as a fake
    ring.getAnimations().forEach(a => a.cancel()); ring.style.strokeDashoffset = 402;
    out.innerHTML = `<span>${esc(t("vf_demo_other"))}</span>`;
  }
}
async function verifyLive(c, out, ring){
  const report = `<a class="btn btn--sm" style="margin-top:10px; justify-self:start; width:max-content" target="_blank" rel="noopener noreferrer" href="${esc(waLink(t("wa_msg_verify", {c})))}">${esc(t("vf_report"))}</a>`;
  const fail = html => { out.classList.add("bad"); ring.getAnimations().forEach(a => a.cancel()); ring.style.strokeDashoffset = 402; out.innerHTML = html; };
  let r;
  try { r = await apiCall("/api/verify", {method: "POST", body: {code: c}}); }
  catch (e) { out.innerHTML = `<span>${esc(t("vf_err"))}</span>`; return; }
  const d = r.data || {};
  if (!r.ok){ out.innerHTML = `<span>${esc(d.error || t("vf_err"))}</span>`; return; }
  if (d.status === "genuine"){
    out.classList.add("ok");
    out.innerHTML = `<strong>${esc(t("vf_ok"))}</strong><dl><dt>${esc(t("vf_prod"))}</dt><dd>${esc(d.product)}</dd><dt>${esc(t("vf_batch"))}</dt><dd dir="ltr">${esc(d.batch)}</dd><dt>${esc(t("vf_imp"))}</dt><dd dir="ltr">${esc(fmtMonth(d.imported))}</dd></dl>` +
      (d.warning ? `<span class="proto-note" style="margin-top:10px">${esc(t("vf_warn", {n: d.checks_before, d: fmtDate(d.first_checked)}))}</span>${report}` : "");
    if (!reduced) ring.animate([{strokeDashoffset:402},{strokeDashoffset:0}], {duration:800, easing:"cubic-bezier(.23,1,.32,1)", fill:"forwards"});
    else ring.style.strokeDashoffset = 0;
  } else if (d.status === "void"){
    fail(`<strong>${esc(t("vf_void_h"))}</strong><span>${esc(t("vf_void"))}</span>${report}`);
  } else {
    fail(`<strong>${esc(t("vf_bad"))}</strong><span>${esc(t("vf_bad2"))}</span>${report}`);
  }
}

/* ============ VIRTUAL TRY-ON (MediaPipe Face Landmarker, on-device) ============ */
const DEBUG_VTO = !PROD && new URLSearchParams(location.search).has("debug");     // developer hooks: never on the real address
const DEBUG_DOTS = !PROD && new URLSearchParams(location.search).has("dots");
const VTO = (() => {
  const MP = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
  const MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
  // lower-lid landmarks, inner corner -> outer corner (face-mesh topology)
  const EYES = [[133,155,154,153,145,144,163,7,33], [362,382,381,380,374,373,390,249,263]];
  const root = $("#vto"), canvas = $("#vtoCanvas"), ctx = canvas.getContext("2d"), video = $("#vtoVideo");
  // full-resolution coverage mask, feathered with radial-gradient dabs (no canvas blur filter: missing on older Safari)
  const mask = document.createElement("canvas"), mctx = mask.getContext("2d");
  const perf = {detect: 0, draw: 0};
  const det = document.createElement("canvas"), dctx = det.getContext("2d");   // downscaled frame for detection
  let skipped = true;
  let lm = null, loading = null, stream = null, raf = 0, mode = "camera", photo = null, lastT = -1;
  let result = null, smooth = [null, null, null], showFx = true, intensity = 0.55, isOpen = false, run = 0;

  async function loadModel(){
    if (lm) return lm;
    if (!loading) loading = (async () => {
      const v = await import(MP + "/vision_bundle.mjs");
      const files = await v.FilesetResolver.forVisionTasks(MP + "/wasm");
      const make = delegate => v.FaceLandmarker.createFromOptions(files, {baseOptions:{modelAssetPath:MODEL, delegate}, runningMode:"VIDEO", numFaces:1});
      try { lm = await make("GPU"); } catch (e) { lm = await make("CPU"); }
      lm._mode = "VIDEO"; return lm;
    })();
    try { return await loading; } catch (e) { loading = null; throw e; }
  }
  async function runMode(m){ if (lm && lm._mode !== m){ await lm.setOptions({runningMode:m}); lm._mode = m; } }

  function status(msg, busy, retry){
    const s = $("#vtoStatus");
    $("#vtoCompare").hidden = !!msg;
    if (!msg){ s.hidden = true; return; }
    s.hidden = false;
    s.innerHTML = (busy ? '<i class="vto-sun" aria-hidden="true"></i>' : "") + `<p>${esc(msg)}</p>` +
      (busy ? "" : `<div class="cta-row" style="justify-content:center">${retry ? `<button class="btn btn--sm" data-action="vto-camera">${esc(t("vto_retry"))}</button>` : ""}<button class="btn btn--sm ${retry ? "btn--ghost" : ""}" data-action="vto-pick">${esc(t("vto_upload"))}</button></div>`);
  }
  function hint(msg){ const h = $("#vtoHint"); h.hidden = !msg; if (msg) $("#vtoHintTxt").textContent = msg; }

  function panel(){
    const sh = shadeById(S.shade);
    $("#vtoShades").innerHTML = SHADES.map(s => `<button class="sw" role="radio" aria-checked="${s.id===S.shade}" tabindex="${swTab(s.id)}" data-action="shade" data-shade="${s.id}" style="--c:${s.c}"><b></b><span>${s.name}</span></button>`).join("");
    const pill = $("#vtoPill"); pill.style.setProperty("--c", sh.c); pill.querySelector("span").textContent = sh.name;
    $("#vtoBuy").innerHTML = shadeCta(sh, "btn");
    $("#vtoModeBtn").textContent = mode === "camera" ? t("vto_upload") : t("vto_camera");
    $("#vtoModeBtn").dataset.action = mode === "camera" ? "vto-pick" : "vto-camera";
  }

  async function open(){
    isOpen = true; root.classList.add("open"); document.body.style.overflow = "hidden";
    panel(); setTimeout(() => root.querySelector('[data-action="close-vto"]').focus({preventScroll:true}), 50);
    await camera();
  }
  function close(){
    isOpen = false; run++; stop(); root.classList.remove("open"); document.body.style.overflow = "";
    result = null; photo = null; smooth = [null, null, null]; hint(null);
  }
  function stop(){
    cancelAnimationFrame(raf);
    if (stream){ stream.getTracks().forEach(tr => tr.stop()); stream = null; }
    video.srcObject = null;
  }
  async function camera(){
    const my = ++run;
    stop(); mode = "camera"; photo = null; result = null; smooth = [null, null, null]; panel(); hint(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){ status(t("vto_insecure")); return; }
    status(t("vto_loading"), true);
    try { await loadModel(); if (my !== run) return; await runMode("VIDEO"); } catch (e) { if (my === run) status(t("vto_fail"), false, true); return; }
    if (my !== run) return;
    status(t("vto_cam"), true);
    try {
      stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:"user", width:{ideal:1280}, height:{ideal:960}}, audio:false});
    } catch (e) {
      if (my === run) status(e && (e.name === "NotAllowedError" || e.name === "SecurityError") ? t("vto_denied") : t("vto_nocam"), false, true);
      return;
    }
    if (my !== run || !isOpen){ stream.getTracks().forEach(tr => tr.stop()); stream = null; return; }
    video.srcObject = stream;
    try { await video.play(); } catch (e) {}
    status(null); loop();
  }
  function loop(){
    cancelAnimationFrame(raf);
    const tick = () => {
      if (mode !== "camera" || !stream) return;
      if (video.readyState >= 2 && video.videoWidth){
        const t0 = performance.now();
        // detect on a 640px copy (landmarks are normalised, so placement is unchanged);
        // on slow devices skip every other frame so the video itself stays fluid
        if (video.currentTime !== lastT && !(skipped === false && perf.detect > 22)){
          lastT = video.currentTime;
          const k = Math.min(1, 640 / video.videoWidth);
          const dw = Math.round(video.videoWidth*k), dh = Math.round(video.videoHeight*k);
          if (det.width !== dw || det.height !== dh){ det.width = dw; det.height = dh; }
          dctx.drawImage(video, 0, 0, det.width, det.height);
          try { result = lm.detectForVideo(det, t0); } catch (e) {}
          perf.detect = perf.detect*0.9 + (performance.now() - t0)*0.1; skipped = false;
        } else skipped = true;
        const t1 = performance.now();
        draw(video, video.videoWidth, video.videoHeight, true, "cover");
        if (DEBUG_VTO) perf.draw = perf.draw*0.9 + (performance.now() - t1)*0.1;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  async function usePhoto(file){
    if (!file) return;
    const my = ++run;
    stop(); mode = "photo"; panel(); hint(null); status(t("vto_loading"), true);
    try { await loadModel(); if (my !== run) return; await runMode("IMAGE"); } catch (e) { if (my === run) status(t("vto_fail"), false, true); return; }
    if (my !== run) return;
    const img = new Image();
    img.onload = () => {
      if (my !== run) return;
      photo = img; smooth = [null, null, null];
      try { result = lm.detect(img); } catch (e) { result = null; }
      status(null); redraw();
      if (!(result && result.faceLandmarks && result.faceLandmarks.length)) status(t("vto_noface_photo"), false, true);
    };
    img.src = URL.createObjectURL(file);
    await new Promise(r => { img.addEventListener("load", r, {once:true}); img.addEventListener("error", r, {once:true}); });
  }
  function redraw(){ if (mode === "photo" && photo){ smooth = [null, null, null]; draw(photo, photo.naturalWidth, photo.naturalHeight, false, "contain"); } }

  function fit(){
    const r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (canvas.width !== w || canvas.height !== h){ canvas.width = w; canvas.height = h; mask.width = w; mask.height = h; smooth = [null, null, null]; }
    return [w, h];
  }
  function draw(src, sw, sh, mirror, how){
    const [cw, ch] = fit();
    const sc = how === "contain" ? Math.min(cw/sw, ch/sh) : Math.max(cw/sw, ch/sh);
    const dw = sw*sc, dh = sh*sc, dx = (cw-dw)/2, dy = (ch-dh)/2;
    ctx.save();
    ctx.fillStyle = "#0E0F0D"; ctx.fillRect(0, 0, cw, ch);
    if (mirror){ ctx.translate(cw, 0); ctx.scale(-1, 1); }
    ctx.drawImage(src, dx, dy, dw, dh);
    const face = result && result.faceLandmarks && result.faceLandmarks[0];
    if (face && showFx) paint(face, i => ({x: face[i].x*sw*sc + dx, y: face[i].y*sh*sc + dy}), cw);
    ctx.restore();
    if (mode === "camera") hint(face ? null : t("vto_noface"));
  }
  // Under-eye concealer, built from the face mesh's own rings below each eye:
  // lid (lash line) -> r1 -> r2 -> r3 (top of cheek), smoothed and feathered.
  const RINGS = [
    {lid:[33,7,163,144,145,153,154,155,133],   r1:[130,25,110,24,23,22,26,112,243],   r2:[226,31,228,229,230,231,232,233,244], r3:[143,111,117,118,119,120,121,128,245]},
    {lid:[263,249,390,373,374,380,381,382,362], r1:[359,255,339,254,253,252,256,341,463], r2:[446,261,448,449,450,451,452,453,464], r3:[372,340,346,347,348,349,350,357,465]}
  ];
  const mix = (a, b, f) => ({x: a.x + (b.x - a.x)*f, y: a.y + (b.y - a.y)*f});
  // adaptive smoothing: tiny jitter is damped hard, real head movement passes through
  function stabilise(e, pts, w){
    const prev = smooth[e];
    if (mode !== "camera" || !prev || prev.length !== pts.length){ smooth[e] = pts; return pts; }
    const out = pts.map((p, i) => {
      const q = prev[i], d = Math.hypot(p.x - q.x, p.y - q.y), a = Math.min(1, 0.12 + d/(w*0.05));
      return {x: q.x + (p.x - q.x)*a, y: q.y + (p.y - q.y)*a};
    });
    smooth[e] = out; return out;
  }
  // eye openings, cut out of the mask so the shade never sits on the eye itself
  const OPEN = [
    [33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7],
    [263,466,388,387,386,385,384,398,362,382,381,380,374,373,390,249]
  ];
  // smooth curve through the 9 control points (Catmull-Rom), s in [0, n-1]
  function spline(pts, s){
    const n = pts.length, i = Math.min(Math.floor(s), n - 2), f = s - i;
    const p0 = pts[Math.max(i-1, 0)], p1 = pts[i], p2 = pts[i+1], p3 = pts[Math.min(i+2, n-1)];
    const c = (a, b, c2, d) => 0.5*((2*b) + (-a + c2)*f + (2*a - 5*b + 4*c2 - d)*f*f + (-a + 3*b - 3*c2 + d)*f*f*f);
    return {x: c(p0.x, p1.x, p2.x, p3.x), y: c(p0.y, p1.y, p2.y, p3.y)};
  }
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a)/(b - a))); return t*t*(3 - 2*t); };
  // midline of the nose (between the eyes -> toward the tip) and the apple of each cheek
  const BRIDGE = [168, 6, 197, 195], CHEEK = [50, 280];
  function paint(face, P, cw){
    const ch = ctx.canvas.height, col = shadeById(S.shade).c;
    const box = [Infinity, Infinity, -Infinity, -Infinity];   // only touch the pixels around the eyes
    mctx.globalCompositeOperation = "source-over";
    mctx.clearRect(0, 0, mask.width, mask.height);
    // one soft brush dab: overlapping radial gradients = seamless feathering
    // wide, Gaussian-like falloff so every edge of the shade melts into the skin
    const dab = (c, r, a) => {
      if (a <= 0.002 || r < 1) return;
      r *= 1.35; a *= 0.8;
      box[0] = Math.min(box[0], c.x - r); box[1] = Math.min(box[1], c.y - r); box[2] = Math.max(box[2], c.x + r); box[3] = Math.max(box[3], c.y + r);
      const g = mctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, r);
      g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.25, `rgba(0,0,0,${a*0.85})`);
      g.addColorStop(0.5, `rgba(0,0,0,${a*0.45})`); g.addColorStop(0.75, `rgba(0,0,0,${a*0.13})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      mctx.fillStyle = g; mctx.beginPath(); mctx.arc(c.x, c.y, r, 0, Math.PI*2); mctx.fill();
    };
    const stroke = (a0, b0, steps, r0, r1, al0, al1) => {   // a row of dabs from a0 to b0
      for (let k = 0; k <= steps; k++){ const v = k/steps; dab(mix(a0, b0, v), r0 + (r1 - r0)*v, al0 + (al1 - al0)*v); }
    };
    const eyes = RINGS.map((R, e) => {
      const n = R.lid.length, raw = [...R.lid, ...R.r1, ...R.r2, ...R.r3].map(P);
      const w = Math.hypot(raw[0].x - raw[n-1].x, raw[0].y - raw[n-1].y) || 1;
      const all = stabilise(e, raw, w);
      return {e, n, w, lid: all.slice(0, n), r1: all.slice(n, 2*n), r2: all.slice(2*n, 3*n), r3: all.slice(3*n)};
    });
    const W = (eyes[0].w + eyes[1].w)/2;
    const ext = stabilise(2, [...BRIDGE, ...CHEEK].map(P), W);
    const bridge = ext.slice(0, BRIDGE.length), cheeks = ext.slice(BRIDGE.length);
    eyes.forEach(({e, n, w, lid, r1, r2, r3}) => {
      // 1) under-eye: band from just under the lashes into the hollow (strongest)
      const top = lid.map((p, i) => mix(p, r1[i], 0.3));
      const bot = r2.map((p, i) => mix(p, r3[i], 0.85));
      const mid = top.map((p, i) => mix(p, bot[i], 0.48));
      const thick = top.map((p, i) => Math.hypot(bot[i].x - p.x, bot[i].y - p.y));
      const tAt = s => { const j = Math.min(Math.floor(s), n - 2), f = s - j; return thick[j]*(1 - f) + thick[j+1]*f; };
      for (let k = 0, steps = 28; k <= steps; k++){
        const u = k/steps, s = u*(n - 1), t = tAt(s);
        // fades out toward the outer corner, strongest at the inner corner (tear trough)
        const wgt = sstep(0, 0.4, u) * (1 - 0.35*sstep(0.88, 1, u));
        dab(spline(mid, s), Math.max(2, t*0.64*(0.75 + 0.25*wgt)), 0.26*wgt);
      }
      // 2) upper cheek: a short, soft fan just below the under-eye (stops well above the cheek apple)
      const apex = mix(cheeks[e], bot[4], 0.55);
      for (let ku = 0; ku <= 10; ku++){
        const u = 0.2 + 0.8*ku/10, s = u*(n - 1), b = spline(bot, s), t = tAt(s);
        const side = sstep(0.2, 0.55, u);
        for (let kv = 1; kv <= 4; kv++){
          const v = kv/4;
          dab(mix(b, apex, v), t*(0.75 - 0.3*v) + w*0.05, 0.17*side*(1 - 0.6*v));
        }
      }
      // 3) side of the nose next to the inner corner (never the middle of the nose)
      const inner = mix(r1[n-1], r2[n-1], 0.5), sideTop = r3[n-1];
      const sideLow = mix(bridge[3], cheeks[e], 0.5);
      stroke(inner, mix(inner, mix(bridge[1], bridge[2], 0.4), 0.45), 5, w*0.2, w*0.16, 0.22, 0.12);
      stroke(sideTop, mix(sideTop, sideLow, 0.6), 7, w*0.22, w*0.16, 0.2, 0.06);
      if (DEBUG_DOTS){
        [[lid,"#fff"],[r1,"#ff0"],[r2,"#f80"],[r3,"#f00"]].forEach(([pts, c]) => { ctx.fillStyle = c; pts.forEach(p => { ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, 7); ctx.fill(); }); });
      }
    });
    // keep the middle of the nose clean: a soft-edged erase along the bridge
    mctx.globalCompositeOperation = "destination-out";
    for (let k = 0, steps = 16; k <= steps; k++){
      dab(spline(bridge, (k/steps)*(bridge.length - 1)), W*0.17, 1);
    }
    mctx.globalCompositeOperation = "source-over";
    if (DEBUG_DOTS){ ctx.fillStyle = "#0ff"; ext.forEach(p => { ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, 7); ctx.fill(); }); }
    // keep the eyes themselves clean (plus a hair of margin at the lash line)
    mctx.globalCompositeOperation = "destination-out";
    mctx.fillStyle = "#000"; mctx.strokeStyle = "#000"; mctx.lineJoin = "round";
    eyes.forEach(({e, w}) => {
      mctx.lineWidth = Math.max(1, w*0.04);
      mctx.beginPath(); OPEN[e].map(P).forEach((p, i) => i ? mctx.lineTo(p.x, p.y) : mctx.moveTo(p.x, p.y));
      mctx.closePath(); mctx.fill(); mctx.stroke();
    });
    mctx.globalCompositeOperation = "source-over";
    if (!(box[2] > box[0])) return;
    const bx = Math.max(0, Math.floor(box[0]) - 2), by = Math.max(0, Math.floor(box[1]) - 2);
    const bw = Math.min(mask.width, Math.ceil(box[2]) + 2) - bx, bh = Math.min(mask.height, Math.ceil(box[3]) + 2) - by;
    if (bw <= 0 || bh <= 0) return;
    const I = intensity, tint = c => { mctx.globalCompositeOperation = "source-in"; mctx.fillStyle = c; mctx.fillRect(bx, by, bw, bh); mctx.globalCompositeOperation = "source-over"; };
    // 1) coverage: the shade's own colour evens out darkness (capped so skin texture shows through)
    tint(col);
    ctx.globalAlpha = 0.12 + 0.5*I;  ctx.drawImage(mask, bx, by, bw, bh, bx, by, bw, bh);
    // 2) light: soft-light with the shade's brightness only (barely any hue) -
    //    light shades lift the under-eye, deep shades deepen it, no orange cast
    tint(lightOf(col));
    ctx.globalCompositeOperation = "soft-light";
    ctx.globalAlpha = 0.3 + 0.55*I;  ctx.drawImage(mask, bx, by, bw, bh, bx, by, bw, bh);
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
  }
  function lightOf(hex){
    const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const y = 0.2126*r + 0.7152*g + 0.0722*b, k = 0.2;   // keep 20% of the hue for warmth
    return `rgb(${Math.round(y + (r - y)*k)},${Math.round(y + (g - y)*k)},${Math.round(y + (b - y)*k)})`;
  }
  async function save(){
    const sh = shadeById(S.shade), out = document.createElement("canvas");
    out.width = canvas.width; out.height = canvas.height;
    const o = out.getContext("2d"); o.drawImage(canvas, 0, 0);
    await document.fonts.ready;
    const bar = Math.round(out.height*0.08);
    o.fillStyle = "rgba(246,247,241,.94)"; o.fillRect(0, out.height-bar, out.width, bar);
    o.fillStyle = sh.c; o.beginPath(); o.arc(bar*0.7, out.height-bar/2, bar*0.26, 0, Math.PI*2); o.fill();
    o.fillStyle = "#161714"; o.textBaseline = "middle"; o.font = fontL(600, Math.round(bar*0.32));
    o.fillText(`shaishaishai BANANA PDRN · ${sh.name}`, bar*1.2, out.height-bar/2);
    o.textAlign = "right"; o.fillText(SHOP, out.width - bar*0.5, out.height-bar/2);
    download(out, `banana-tryon-${sh.id}.png`);
  }
  // hold to compare
  const cmp = $("#vtoCompare");
  const off = e => { e.preventDefault(); showFx = false; redraw(); }, on = () => { showFx = true; redraw(); };
  cmp.addEventListener("pointerdown", off); ["pointerup","pointerleave","pointercancel"].forEach(ev => cmp.addEventListener(ev, on));
  $("#vtoRange").addEventListener("input", e => { intensity = e.target.value/100; redraw(); });
  $("#vtoFile").addEventListener("change", e => { usePhoto(e.target.files[0]); e.target.value = ""; });
  addEventListener("resize", () => isOpen && redraw());
  const api = {open, close, camera, save, panel, redraw, usePhoto, pick: () => $("#vtoFile").click(), get isOpen(){ return isOpen; }};
  if (DEBUG_VTO){ window.__vto = api; api.mask = mask; api.canvas = canvas; api.state = () => ({mode, showFx, run, photo: !!photo, faces: result && result.faceLandmarks ? result.faceLandmarks.length : -1, detectMs: +perf.detect.toFixed(1), drawMs: +perf.draw.toFixed(1)}); }
  return api;
})();

/* ============ STATIC TEXT / LANGUAGE ============ */
function renderStatic(){
  $$("[data-i18n]").forEach(e => e.textContent = t(e.dataset.i18n));
  $$("[data-i18n-html]").forEach(e => e.innerHTML = t(e.dataset.i18nHtml));
  $$("[data-i18n-alt]").forEach(e => e.alt = t(e.dataset.i18nAlt));
  $$("[data-i18n-aria]").forEach(e => e.setAttribute("aria-label", t(e.dataset.i18nAria)));
  // the delivery fee is a price: it shows from the official launch, like every other price
  if ($("#etaList")) $("#etaList").innerHTML = `<li><span>${esc(t("g_beirut"))}</span><b>${esc(t("eta_next"))}</b></li><li><span>${esc(t("g_mount"))} · ${esc(t("g_keserwan"))}</span><b>${esc(t("eta_12"))}</b></li><li><span>${esc(t("eta_other"))}</span><b>${esc(t("eta_23"))}</b></li>` +
    (LIVE ? `<li><span>${esc(t("delivery"))}</span><b class="num">${esc(t("dl_fee", {f: "$" + DELIVERY_FEE, m: "$" + FREE_DELIVERY}))}</b></li>` : "");
  if ($("#faq")) $("#faq").innerHTML = [1,2,3,4,5].map(i => `<details><summary>${esc(t("q"+i))}<i aria-hidden="true"></i></summary><p>${esc(t("a"+i))}</p></details>`).join("");
  $$("[data-wa-help]").forEach(a => a.href = waLink(t("wa_msg_help")));
  // the menu: each place with a line saying what is there
  const mk = (href, label, sub, c) => `<li><a href="${href}" data-action="close-sheet" style="--c:${c}"><i></i><span>${esc(label)}${sub ? `<small>${esc(sub)}</small>` : ""}</span></a></li>`;
  $("#menuList").innerHTML = [
    mk(HOME + "#shade", t("nav_shade"), t("m_shade"), "#F4C842"),
    mk(HOME + "#shop", t("cta_shop"), t("m_shop", {n: Object.keys(P).length}), "#161714"),
    mk(HOME + "#line-caf", "CAFFEINE SHOT", t("mk_caf"), "#EB8E0D"),
    mk(HOME + "#line-banana", "BANANA PDRN", t("mk_banana"), "#F4C842"),
    mk(HOME + "#line-aloe", "ALOE PDRN", t("mk_aloe"), "#9FB5A4"),
    mk(HOME + "#routines", t("rt_h"), t("m_rt"), "#EB8E0D"),
    mk(HOME + "#sun", t("nav_sun"), t("m_sun"), "#E7FCC6"),
    mk(HOME + "#verify", t("nav_verify_long"), t("m_verify"), "#161714"),
    mk(HOME + "#story", t("nav_story"), t("m_story"), "#161714"),
    mk(HOME + "#help", t("m_help"), t("m_help_s"), "#161714"),
    LIVE ? mk(HOME + "#track", t("trk_h"), "", "#161714") : ""
  ].join("");
}
// After a shade is chosen anywhere: redraw everything that names the shade on this page.
function shadeChanged(animate){
  renderShade(animate); renderShop(); renderRoutines(); renderProductPage();
  if (PAGE_PRODUCT && P[PAGE_PRODUCT].shades){
    try { history.replaceState(null, "", "?shade=" + S.shade); } catch (e) {}   // the address names the shade, for sharing
  }
}
// A shade picked on any set of shade buttons (home, product card, product page, try-on). boxId is the id around the
// button that was used: the redraw replaces the buttons, and the focus stays on the same set.
function pickShade(id, boxId){
  S.shade = id; store.set("shade", S.shade);
  shadeChanged(true);
  if (VTO.isOpen){ VTO.panel(); VTO.redraw(); }
  const b = boxId && $(`#${boxId} [data-action="shade"][data-shade="${S.shade}"]`);
  b && b.focus({preventScroll:true});
}
function renderAll(){
  renderStatic(); renderShade(false); renderChapters(); renderShop(); renderRoutines(); renderProductPage(); renderSun(); renderCart(); paintSun(); updateCount();
  if (openSheet && openSheet.id === "quizSheet") renderQuiz();
  drench(); reveals();
}

/* ============ EVENTS ============ */
document.addEventListener("click", e => {
  const el = e.target.closest("[data-action]"); if (!el) return;
  const a = el.dataset.action;
  switch (a){
    case "open-vto": VTO.open(); break;
    case "close-vto": VTO.close(); break;
    case "vto-pick": VTO.pick(); break;
    case "vto-camera": VTO.camera(); break;
    case "quiz-to-vto": close(true); VTO.open(); break;
    case "vto-save": VTO.save(); break;
    case "open-quiz-from-vto": VTO.close(); S.quiz = {step:0, a:[]}; renderQuiz(); open("quizSheet"); break;
    case "open-cart": if (VTO.isOpen) VTO.close(); S.view = S.view === "done" ? "bag" : S.view; renderCart(); open("cartSheet"); hideToast(); break;
    case "open-menu": open("menuSheet"); break;
    case "pd-pic": S.pdPic = +el.dataset.n || 0; renderProductPage(); { const b = $(`.pd-thumb[data-n="${S.pdPic}"]`); b && b.focus({preventScroll:true}); } break;
    case "open-quiz": S.quiz = {step:0, a:[]}; renderQuiz(); open("quizSheet"); break;
    case "close-sheet": {
      const href = el.tagName === "A" ? el.getAttribute("href") || "" : "";
      if (!href){ close(); break; }
      close(true);
      // a link to a part of this page: the focus goes there too, so Tab carries on from that section
      if (href.length > 1 && href[0] === "#"){
        setTimeout(() => { const tg = document.getElementById(href.slice(1)); if (!tg) return;
          if (!tg.hasAttribute("tabindex")) tg.setAttribute("tabindex", "-1"); tg.focus({preventScroll:true}); }, 0);
      }
      break; }
    case "shade": {
      if (!SHADES.some(x => x.id === el.dataset.shade)) break;
      const box = el.closest("[id]");          // found before the redraw replaces the button
      pickShade(el.dataset.shade, box && box.id);
      break; }
    case "add": {
      const id = el.dataset.id, p = P[id];
      if (!p || !canBag(id)) break;
      const shade = p.shades ? (SHADES.some(s => s.id === el.dataset.shade) ? el.dataset.shade : S.shade) : null;
      if (isOut(id, shade)){ toast(t("sold_out_msg", {n: p.name + (shade ? " · " + shadeById(shade).name : "")}), false); break; }
      const qf = el.dataset.qtyFrom ? $("#" + el.dataset.qtyFrom) : null;
      const q = qf ? Math.max(1, Math.min(MAX_QTY, parseInt(qf.value, 10) || 1)) : 1;
      addItem(id, shade, q, true);
      const chip = chipOf(id, shade), msg = `${t("added")} · ${q > 1 ? q + " × " : ""}${p.name}${shade ? " · " + shadeById(shade).name : ""}`;
      bagFx(el, [chip], () => toast(msg, true, chip));
      track("add_to_cart", {currency: "USD", value: priced(id) ? p.price * q : undefined, items: [{item_id: id, item_name: p.name, item_variant: shade || undefined, price: priced(id) ? p.price : undefined, quantity: q}]});
      if (openSheet && openSheet.id === "quizSheet") close(true);
      break; }
    case "add-bundle": {
      const id = el.dataset.id; if (!BUNDLES[id] || !canBag(id)) break;
      const shade = BUNDLES[id].items.includes("banana-eye") ? S.shade : null;
      if (isOut(id, shade)){ toast(t("sold_out_msg", {n: t(id.replace("rt-", "rt_"))}), false); break; }
      addItem(id, shade, 1, true);
      track("add_to_cart", {currency: "USD", value: priced(id) ? BUNDLES[id].price : undefined, items: [{item_id: id, item_name: t(id.replace("rt-", "rt_")), price: priced(id) ? BUNDLES[id].price : undefined, quantity: 1}]});
      { const chip = chipOf(id), msg = `${t("added")} · ${t(id.replace("rt-", "rt_"))}`; bagFx(el, [chip], () => toast(msg, true, chip)); }
      break; }
    case "add-sun-routine": {
      const ids = sunState().routine.map(x => x[0]).filter(id => buyable(id, P[id].shades ? S.shade : null));
      if (!ids.length) break;
      ids.forEach(id => addItem(id, P[id].shades ? S.shade : null, 1, true));
      { // one chip per product, as the bag will list them
        const chips = ids.map(id => chipOf(id, P[id].shades ? S.shade : null));
        const msg = `${t("added")} · ${ids.length === 1 ? P[ids[0]].name : t("n_products", {n: ids.length})}`;
        bagFx(el, chips, () => toast(msg, true, chips[0])); }
      break; }
    case "sg-step": {
      const i = shadeIdx(), d = +el.dataset.d === -1 ? -1 : 1;
      pickShade(SHADES[(i + d + SHADES.length) % SHADES.length].id);
      break; }
    case "view-photo": viewPhoto(el.dataset.src || "", el.dataset.alt || ""); break;
    case "close-photo": { const d = $("#photoView"); d && d.close && d.close(); break; }
    case "send-req": {
      // the link opens WhatsApp with the bag written out; then the sheet says what's left to do
      if (!S.cart.length){ e.preventDefault(); break; }
      el.href = waLink(reqMessage());
      S.order = {wa: el.href, req: true, items: S.cart.map(i => ({qty: i.qty, name: itemName(i) + (i.shade ? ` · ${shadeById(i.shade).name}` : "")}))};
      track("generate_lead", {});
      setTimeout(() => { S.view = "sent"; renderCart(); }, 350);
      break; }
    case "filter": {
      const f = el.dataset.f; if (f !== "all" && !LINE_ORDER.includes(f)) break;
      const fromTile = !!el.closest(".bs-line"), go = el.dataset.go === "shop";
      S.filter = f; renderShop();
      if (go){
        // "See all" in a line chapter: down to the shop, showing that line
        const bar = $(".bs-bar"), c = $("#shopCount");
        bar && bar.scrollIntoView({behavior: reduced ? "auto" : "smooth", block: "start"});
        if (c){ if (!c.hasAttribute("tabindex")) c.setAttribute("tabindex", "-1"); c.focus({preventScroll:true}); }
      } else if (fromTile){
        // a line tile in the brand section: show the products it picked, and say how many
        const g = $("#grid"), bar = $(".bs-bar"), c = $("#shopCount");
        if (g && bar && g.getBoundingClientRect().top > innerHeight * 0.55) bar.scrollIntoView({behavior: reduced ? "auto" : "smooth", block: "start"});
        if (c){ if (!c.hasAttribute("tabindex")) c.setAttribute("tabindex", "-1"); c.focus({preventScroll:true}); }
      } else { const b = $(`#chips [data-f="${S.filter}"]`); b && b.focus({preventScroll:true}); }
      break; }
    case "city": if (CITIES.some(x => x.id === el.dataset.c)){ S.city = el.dataset.c; renderSun(); } break;
    case "qty": {
      const n = +el.dataset.n, d = +el.dataset.d === 1 ? 1 : -1, i = S.cart[n]; if (!i) break;
      const next = i.qty + d;
      if (next > MAX_QTY){ toast(t("max_qty"), false); break; }
      S.removed = null;
      if (next < 1){ S.cart.splice(n, 1); S.removed = {item: i, n}; } else i.qty = next;
      saveCart(); renderCart();
      // keep the focus where the customer is tapping (or on "Undo" if that was the last one)
      { const b = next < 1 ? $('#cartBody [data-action="undo-rm"]') : $(`#cartBody [data-action="qty"][data-n="${n}"][data-d="${d}"]`); b && b.focus({preventScroll:true}); }
      break; }
    case "rm": {
      const n = +el.dataset.n, i = S.cart[n]; if (!i) break;
      S.cart.splice(n, 1); S.removed = {item: i, n};
      saveCart(); renderCart();
      { const b = $('#cartBody [data-action="undo-rm"]'); b && b.focus({preventScroll:true}); }
      break; }
    case "undo-rm": {
      const r = S.removed; if (!r) break;
      S.cart = store.get("cart", S.cart); cleanCart();
      const key = cartKey(r.item.id, r.item.shade), ex = S.cart.find(i => cartKey(i.id, i.shade) === key);
      if (ex) ex.qty = Math.min(MAX_QTY, ex.qty + r.item.qty); else S.cart.splice(Math.min(r.n, S.cart.length), 0, r.item);
      S.removed = null; saveCart(); renderCart();
      { const k = S.cart.findIndex(i => cartKey(i.id, i.shade) === key), b = $(`#cartBody [data-action="rm"][data-n="${k}"]`); b && b.focus({preventScroll:true}); }
      break; }
    case "checkout": {
      if (!S.cart.length) break;
      S.view = "checkout"; renderCart(); setTimeout(() => { const f = $("#f_name"); f && f.focus(); }, 40);
      const {tot} = cartTotals(); track("begin_checkout", {currency: "USD", value: tot}); break; }
    case "track-order": { const o = S.order; if (o) goTrack(o.ref, o.phone || ""); break; }
    case "track-last": { const l = store.get("last_order", null); if (l && typeof l.ref === "string") goTrack(l.ref, ""); break; }
    case "back": S.view = "bag"; renderCart(); { const c = $('#cartFoot [data-action="checkout"]'); c && c.focus({preventScroll:true}); } break;
    case "place": placeOrder(); break;
    case "send-wa": if (!sendOnWhatsApp(el)) e.preventDefault(); break;
    case "sent-done": S.cart = []; S.order = null; S.view = "bag"; saveCart(); close(); toast(t("sent_thanks"), false); break;
    case "sent-edit": S.view = "bag"; renderCart(); break;
    case "qa": if (S.quiz.step < 3){ S.quiz.a.push(+el.dataset.v); S.quiz.step++; renderQuiz(); focusQuiz(); } break;
    case "quiz-back": if (S.quiz.step > 0){ S.quiz.step--; S.quiz.a.pop(); renderQuiz(); focusQuiz(); } break;
    case "quiz-reset": S.quiz = {step:0, a:[]}; renderQuiz(); focusQuiz(); break;
    case "shade-card": shadeCard(el.dataset.shade); break;
    case "share-sun": sunCard(); break;
    case "demo-code": $("#vcode").value = "LB-7K2Q-0425"; verify("LB-7K2Q-0425"); break;
  }
});
$("#vform") && $("#vform").addEventListener("submit", e => { e.preventDefault(); verify($("#vcode").value); });
$("#tform") && $("#tform").addEventListener("submit", e => { e.preventDefault(); trackOrder($("#t_ref").value, $("#t_phone").value); });
document.addEventListener("keydown", e => {
  if (e.key === "Escape"){ if (VTO.isOpen) VTO.close(); else close(); }
  // the shade photos: the left and right arrows (Home, End) go through the shades
  const tr = e.target.closest && e.target.closest(".sg-track");
  if (tr && e.target === tr && ["ArrowRight","ArrowLeft","Home","End"].includes(e.key)){
    e.preventDefault();
    const i = shadeIdx(), j = e.key === "Home" ? 0 : e.key === "End" ? SHADES.length - 1 : Math.max(0, Math.min(SHADES.length - 1, i + (e.key === "ArrowRight" ? 1 : -1)));
    if (j !== i) pickShade(SHADES[j].id);
    return;
  }
  // arrow keys, Home and End inside every set of shade buttons (one Tab stop per set)
  const sw = e.target.closest && e.target.closest('[role="radio"][data-action="shade"]');
  if (sw && ["ArrowRight","ArrowLeft","ArrowDown","ArrowUp","Home","End"].includes(e.key)){
    e.preventDefault();
    const i = SHADES.findIndex(s => s.id === S.shade), rtl = document.documentElement.dir === "rtl";
    let j;
    if (e.key === "Home") j = 0;
    else if (e.key === "End") j = SHADES.length - 1;
    else { const fwd = e.key === "ArrowDown" || (e.key === "ArrowRight") !== rtl; j = (i + (fwd ? 1 : -1) + SHADES.length) % SHADES.length; }
    const box = sw.closest("[id]");
    pickShade(SHADES[j].id, box && box.id);
  }
});
// the "Qty" next to "Add to bag": kept while the page redraws
document.addEventListener("change", e => {
  const q = e.target.closest && e.target.closest("select[data-qty]");
  if (q) S.qty[q.id] = Math.max(1, Math.min(5, parseInt(q.value, 10) || 1));
});
// clear field errors as the user types
document.addEventListener("input", e => {
  const form = e.target.closest && e.target.closest("#coForm");
  if (form) S.form = Object.fromEntries(new FormData(form));
  if (e.target.matches(".input[aria-invalid='true']")){ e.target.setAttribute("aria-invalid", "false"); const er = $("#e_" + e.target.name); er && er.classList.remove("on"); }
});

/* ============ BOOT ============ */
// Footer wordmark: scale the text to the full width of its column (it replaces a full-width logo image).
function fitBigword(){
  const el = $("#bigword"); if (!el) return;
  el.style.fontSize = "100px";
  const r = document.createRange(); r.selectNodeContents(el);
  const natural = r.getBoundingClientRect().width, room = el.clientWidth;
  el.style.fontSize = natural > 0 && room > 0 ? (Math.floor(room / natural * 9950) / 100) + "px" : "";
}
function start(saved){
  $("#year").textContent = new Date().getFullYear();
  if (!LIVE) Object.assign(T.en, PREVIEW_COPY);
  $$("[data-live]").forEach(e => e.hidden = !LIVE);        // needs the shop server: order tracking
  $$("[data-preview]").forEach(e => e.hidden = LIVE);      // preview label, demo seal code
  $$("[data-legal]").forEach(e => e.hidden = !LEGAL);      // links to the legal pages, once they are published
  if (LEGAL) $$("[data-legal-href]").forEach(a => a.setAttribute("href", a.dataset.legalHref));
  if (saved && saved.form && typeof saved.form === "object") S.form = saved.form;
  cleanCart();
  renderAll();
  updateCount();
  drift(); dragSheets();
  fitBigword(); addEventListener("resize", fitBigword);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitBigword);
  setInterval(() => { paintSun(); if ($("#uvNum")){ renderSun(); refreshUV(); } }, 60e3);
  if ($("#uvNum")) fetchUV();     // the Sun Index is on the home page only
  syncCatalog();
  consentBar();
  // arriving from "Track this order" on another page of the shop (see goTrack)
  let tk = null;
  try { tk = JSON.parse(sessionStorage.getItem("sss_lb_track") || "null"); sessionStorage.removeItem("sss_lb_track"); } catch (e) {}
  if (tk && typeof tk.ref === "string" && LIVE && $("#track")) setTimeout(() => goTrack(tk.ref, typeof tk.phone === "string" ? tk.phone : ""), 300);
}
// Some preview hosts reload the page when a new version is published and offer window.claude.hot to carry state over.
// Everywhere else this is simply start({}).
const hot = PROD ? null : (window.claude && window.claude.hot);
if (FRAMED){
  document.body.innerHTML = `<div style="min-height:100vh; display:grid; place-content:center; gap:16px; padding:24px; text-align:center; background:#F6F7F1; color:#161714">
    <p style="font-size:18px; font-weight:600">${SHOP}</p><p>This shop opens in its own tab.</p>
    <a class="btn" target="_blank" rel="noopener noreferrer" href="${esc(location.origin + location.pathname)}">Open the shop</a></div>`;
} else {
  if (hot && typeof hot.snapshot === "function") hot.snapshot(() => ({form: S.form || null}));
  if (hot && typeof hot.ready === "function") hot.ready(start); else start((hot && hot.data) || {});
}
})();
