/* Cart and order message logic. Browser: window.Cart. Node: require('./cart.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Cart = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /** Work in integer minor units to avoid floating point errors. */
  function toMinor(amount, decimals) { return Math.round(Number(amount) * Math.pow(10, decimals)); }
  function fromMinor(m, decimals) { return (m / Math.pow(10, decimals)).toFixed(decimals); }

  function totals(shop, items, delivery) {
    var d = shop.decimals, sub = 0, lines = [];
    var byId = {};
    shop.products.forEach(function (p) { byId[p.id] = p; });
    Object.keys(items).forEach(function (id) {
      var qty = Math.floor(items[id]);
      var p = byId[id];
      if (!p || qty <= 0) return;
      var line = toMinor(p.price, d) * qty;
      sub += line;
      lines.push({ id: id, product: p, qty: qty, line: line });
    });
    var fee = 0;
    if (delivery && lines.length) {
      fee = toMinor(shop.deliveryFee || 0, d);
      if (shop.freeDeliveryFrom && sub >= toMinor(shop.freeDeliveryFrom, d)) fee = 0;
    }
    var total = sub + fee;
    var vat = 0;
    if (shop.vatPercent) {
      vat = shop.pricesIncludeVat ? Math.round(total - total / (1 + shop.vatPercent / 100)) : Math.round(total * shop.vatPercent / 100);
      if (!shop.pricesIncludeVat) total += vat;
    }
    return { lines: lines, subtotal: sub, delivery: fee, vat: vat, total: total, count: lines.reduce(function (a, l) { return a + l.qty; }, 0) };
  }

  function money(shop, minor) { return shop.currency + ' ' + fromMinor(minor, shop.decimals); }

  /** Build the WhatsApp order text. lang: 'en' | 'ar'. customer: { name, phone, area, notes }. */
  function message(shop, items, opts) {
    var t = totals(shop, items, opts.delivery);
    var ar = opts.lang === 'ar';
    var L = ar
      ? { hi: 'طلب جديد من', order: 'الطلب', sub: 'المجموع الفرعي', del: 'التوصيل', free: 'مجاني', vat: 'منها ضريبة القيمة المضافة', vatAdd: 'ضريبة القيمة المضافة', tot: 'الإجمالي', name: 'الاسم', area: 'المنطقة', notes: 'ملاحظات', pick: 'استلام من المحل', how: 'طريقة الاستلام', deliver: 'توصيل' }
      : { hi: 'New order from', order: 'Order', sub: 'Subtotal', del: 'Delivery', free: 'free', vat: 'incl. VAT', vatAdd: 'VAT', tot: 'Total', name: 'Name', area: 'Area', notes: 'Notes', pick: 'Pick up at the shop', how: 'Collection', deliver: 'Delivery' };
    var c = opts.customer || {};
    var out = [L.hi + ' ' + (shop.name[opts.lang] || shop.name.en), ''];
    out.push('*' + L.order + '*');
    t.lines.forEach(function (l) {
      out.push(l.qty + ' × ' + (l.product[opts.lang] || l.product.en) + ' = ' + money(shop, l.line));
    });
    out.push('');
    out.push(L.sub + ': ' + money(shop, t.subtotal));
    if (opts.delivery) out.push(L.del + ': ' + (t.delivery ? money(shop, t.delivery) : L.free));
    if (t.vat) out.push((shop.pricesIncludeVat ? L.vat : L.vatAdd) + ' (' + shop.vatPercent + '%): ' + money(shop, t.vat));
    out.push('*' + L.tot + ': ' + money(shop, t.total) + '*');
    out.push('');
    out.push(L.how + ': ' + (opts.delivery ? L.deliver : L.pick));
    if (c.name) out.push(L.name + ': ' + c.name);
    if (c.area) out.push(L.area + ': ' + c.area);
    if (c.notes) out.push(L.notes + ': ' + c.notes);
    return out.join('\n');
  }

  function waLink(number, text) {
    var n = String(number).replace(/\D/g, '');
    return 'https://wa.me/' + n + '?text=' + encodeURIComponent(text);
  }

  return { toMinor: toMinor, fromMinor: fromMinor, totals: totals, message: message, waLink: waLink, money: money };
});
