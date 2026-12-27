const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../cart.js');
const vm = require('vm'); const fs = require('fs'); const box = { window: {} }; vm.runInNewContext(fs.readFileSync(__dirname + '/../shop.js', 'utf8'), box); const shop = box.window.SHOP;

test('totals in minor units, delivery and free delivery threshold', () => {
  const t = C.totals(shop, { p1: 3, p7: 2 }, true); // 0.9 + 1.0 = 1.9, delivery 0.5
  assert.equal(t.subtotal, 1900);
  assert.equal(t.delivery, 500);
  assert.equal(t.total, 2400);
  assert.equal(t.count, 5);
  const big = C.totals(shop, { p4: 5 }, true); // 6.0 >= 5 free
  assert.equal(big.delivery, 0);
  assert.equal(C.totals(shop, { p4: 5 }, false).delivery, 0);
});

test('VAT included is extracted, VAT excluded is added', () => {
  const inc = C.totals(shop, { p4: 1 }, false); // 1.200 incl 5%
  assert.equal(inc.total, 1200);
  assert.equal(inc.vat, 57); // 1200 - 1200/1.05 = 57.14
  const ex = C.totals(Object.assign({}, shop, { pricesIncludeVat: false }), { p4: 1 }, false);
  assert.equal(ex.vat, 60);
  assert.equal(ex.total, 1260);
});

test('unknown products and zero quantities are ignored', () => {
  const t = C.totals(shop, { nope: 2, p1: 0, p2: 1 }, false);
  assert.equal(t.lines.length, 1);
  assert.equal(t.total, 100);
});

test('message and link', () => {
  const msg = C.message(shop, { p1: 2 }, { lang: 'en', delivery: true, customer: { name: 'Sara', area: 'Sohar' } });
  assert.match(msg, /2 × French baguette = OMR 0\.600/);
  assert.match(msg, /\*Total: OMR 1\.100\*/);
  assert.match(msg, /Name: Sara/);
  const ar = C.message(shop, { p1: 2 }, { lang: 'ar', delivery: false, customer: {} });
  assert.match(ar, /خبز فرنسي/);
  assert.match(ar, /استلام من المحل/);
  const link = C.waLink('+968 9000 0000', 'Hi & bye');
  assert.equal(link, 'https://wa.me/96890000000?text=Hi%20%26%20bye');
});

const shop2 = Object.assign({}, shop, {
  promos: { EID10: { percent: 10 }, WELCOME: { amount: 0.5, min: 2 } }, minDeliveryOrder: 1.5,
  products: shop.products.concat([{ id: 'p9', cat: 'drinks', price: 0.5, en: 'Juice', ar: 'عصير', options: [{ en: 'Small', ar: 'صغير', price: 0.5 }, { en: 'Large', ar: 'كبير', price: 0.9 }] }, { id: 'p10', cat: 'bread', price: 1, en: 'Gone', ar: 'نفد', soldOut: true }])
});

test('options, sold out, promo codes, minimum for delivery', () => {
  const t = C.totals(shop2, { [C.key('p9', 1)]: 2, p10: 3, 'p9:7': 1 }, false);
  assert.equal(t.subtotal, 1800); assert.equal(t.lines.length, 1); assert.equal(t.lines[0].option.en, 'Large');
  const e = C.totals(shop2, { p4: 5 }, true, 'eid10'); assert.equal(e.discount, 600); assert.equal(e.total, 5400, '5.400 after the discount still gets free delivery');
  const e2 = C.totals(shop2, { p4: 4, p7: 1 }, true, 'EID10'); assert.equal(e2.total, 4770 + 500, 'under 5.000 after the discount, so delivery is charged');
  assert.equal(C.totals(shop2, { p1: 1 }, false, 'WELCOME').promo.error, 'min');
  assert.equal(C.totals(shop2, { p1: 1 }, false, 'nope').promo.error, 'unknown');
  assert.equal(C.totals(shop2, { p4: 2 }, false, 'WELCOME').discount, 500);
  assert.equal(C.totals(shop2, { p1: 1 }, true).belowMinimum, 1200); assert.equal(C.totals(shop2, { p4: 2 }, true).belowMinimum, 0);
});

test('message with options, discount, reference and time', () => {
  const m = C.message(shop2, { 'p9:0': 1, p4: 2 }, { lang: 'en', delivery: false, promo: 'EID10', ref: '1227-4821', when: 'Today 7 pm' });
  assert.match(m, /Order #1227-4821/); assert.match(m, /1 × Juice \(Small\) = OMR 0\.500/); assert.match(m, /Discount \(EID10\): −OMR 0\.290/); assert.match(m, /When: Today 7 pm/);
  assert.match(C.message(shop2, { p1: 1 }, { lang: 'ar', delivery: false, when: '' }), /الوقت: في أقرب وقت/);
  assert.equal(C.ref(new Date(2026, 11, 27), 0.4), '1227-4600');
});

test('shop builder from CSV', () => {
  const r = C.productsFromCsv('category,name_en,name_ar,price,emoji,sold_out\nSweets,Date cake,كيك التمر,1.200,🍰\n"Hot drinks","Tea, karak",شاي كرك,0.5,☕,yes\nBad,,x,1\nSweets,Cupcake,كب كيك,abc');
  assert.equal(r.products.length, 2); assert.deepEqual(r.categories.map(c => c.id), ['sweets', 'hot-drinks']);
  assert.equal(r.products[1].en, 'Tea, karak'); assert.equal(r.products[1].soldOut, true); assert.equal(r.errors.length, 2);
  const js = C.shopJs({ name: { en: 'X' }, products: r.products }); const b = { window: {} }; vm.runInNewContext(js, b); assert.equal(b.window.SHOP.products[0].price, 1.2);
});
