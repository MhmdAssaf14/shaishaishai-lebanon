// Search titles and descriptions for the product pages, used by tools/build-pages.js.
//
// Title:       "shaishaishai <product name> | <tail>". The brand comes first, as the brand's partners asked; the tail is
//              the search people in Lebanon actually make for that kind of product.
// Description: under ~160 characters, so search results show it whole. Facts only from the product's own copy in
//              app.js (d_, pt_, gtk_ and its ingredient list), which was checked against the brand's stores.
//
// Monthly Google searches in Lebanon (DataForSEO, Dec 2026): sunscreen 1,000, concealer 1,000, niacinamide 1,000,
// vitamin c serum 480, niacinamide serum 480, korean skincare lebanon 320, toner 260, eye cream 260, pdrn 210,
// toner for face 140, sunscreen lebanon 110, spf 50 110, pdrn serum 70, eye cream for dark circles 70, under eye
// cream 50, dark circles 50, sheet mask 40, toner for oily skin 30, caffeine eye cream 30, pdrn cream 30,
// korean eye cream 20, korean facial mask 20. "shaishaishai" itself: 10.
//
// Don't promise what the copy doesn't: the Bubble Serum's "Vita" is sea buckthorn water, so it isn't sold as a
// vitamin C serum; the Dark Spot Eye Cream has no tint, so it isn't called a concealer; and the Sebum Toner's own
// copy (gtk_aloe_toner) says it hasn't been tested for oil or pore control.
"use strict";
module.exports = {
  "caf-booster": {
    tail: "Face Toner, Lebanon",
    desc: "Watery first-step caffeine toner with caffeine 1.5%, niacinamide 2% and PHA, for dull-looking skin. 200ml. Official shaishaishai in Lebanon."
  },
  "caf-bubble": {
    tail: "Niacinamide Serum, Lebanon",
    desc: "Foaming first-step serum with niacinamide 5% and caffeine 1.8%, made with sea buckthorn water. 110ml. Official shaishaishai in Lebanon."
  },
  "caf-serum": {
    tail: "Vitamin C Serum, Lebanon",
    desc: "Serum with caffeine, niacinamide and a vitamin C derivative, for morning and evening after toner. 30ml. Official shaishaishai in Lebanon."
  },
  "caf-mask": {
    tail: "Korean Sheet Mask, Lebanon",
    desc: "Single-use sheet mask soaked in 25ml of essence with niacinamide 2%, caffeine 1.8% and glutathione, for dull-looking skin. Official shaishaishai in Lebanon."
  },
  "caf-eye": {
    tail: "Korean Eye Cream, Lebanon",
    desc: "Untinted night eye cream with caffeine 1.8%, niacinamide 2% and adenosine, the last step of evening skincare. 30g. Official shaishaishai in Lebanon."
  },
  "banana-eye": {
    tail: "Under-Eye Concealer, Lebanon",
    desc: "Tinted eye cream that covers the look of dark circles: 95% eye cream, 5% colour pigment, in 7 shades from Cream to Toffee. Official shaishaishai in Lebanon."
  },
  "banana-sun": {
    tail: "SPF50+ Sunscreen, Lebanon",
    desc: "Korean SPF50+ PA++++ sunscreen, primer and tone-up in one step: a light banana-yellow cream with a soft, dry-touch finish. Official shaishaishai in Lebanon."
  },
  "aloe-toner": {
    tail: "Toner for Oily Skin, Lebanon",
    desc: "Non-sticky aloe toner (pH 5.4) with witch hazel, green tea and aloe PDRN, light enough for oily skin. No added fragrance. Official shaishaishai in Lebanon."
  },
  "aloe-ampoule": {
    tail: "PDRN Serum, Lebanon",
    desc: "Watery cooling ampoule with 60% aloe leaf water, aloe PDRN and 10 types of hyaluronic acid. Official shaishaishai in Lebanon."
  },
  "aloe-gelpad": {
    tail: "Cooling Sheet Mask, Lebanon",
    desc: "Single-use gel sheet mask soaked in 21ml of essence with aloe PDRN and niacinamide 2%, for skin that feels hot and dry. Official shaishaishai in Lebanon."
  },
  "aloe-cream": {
    tail: "Aloe Gel-Cream, Lebanon",
    desc: "Light cooling gel-cream with 66% aloe leaf water, collagen water and aloe PDRN, for skin that feels hot, morning and night. Official shaishaishai in Lebanon."
  }
};
