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
