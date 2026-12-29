/* Cart and order message logic. Browser: window.Cart. Node: require('./cart.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Cart = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /** Work in integer minor units to avoid floating point errors. */
  function toMinor(amount, decimals) { return Math.round(Number(amount) * Math.pow(10, decimals)); }
  function fromMinor(m, decimals) { return (m / Math.pow(10, decimals)).toFixed(decimals); }

  function totals(shop, items, delivery, code) {
    var d = shop.decimals, sub = 0, lines = [];
    var byId = {};
    shop.products.forEach(function (p) { byId[p.id] = p; });
    Object.keys(items).forEach(function (k) {
      var qty = Math.floor(items[k]), kk = splitKey(k);
      var p = byId[kk.id];
      if (!p || qty <= 0 || p.soldOut) return;
      if (kk.opt != null && !(p.options && p.options[kk.opt])) return;
      var line = toMinor(priceOf(p, kk.opt), d) * qty;
      sub += line;
      lines.push({ id: k, product: p, option: kk.opt != null ? p.options[kk.opt] : null, qty: qty, line: line });
    });
    var pr = code ? promo(shop, code, sub) : null, discount = 0;
    if (pr && !pr.error) { discount = pr.percent ? Math.round(sub * pr.percent / 100) : toMinor(pr.amount || 0, d); discount = Math.min(discount, sub); }
    var fee = 0;
    if (delivery && lines.length) {
      fee = toMinor(shop.deliveryFee || 0, d);
      if (shop.freeDeliveryFrom && sub - discount >= toMinor(shop.freeDeliveryFrom, d)) fee = 0;
    }
    var total = sub - discount + fee;
    var vat = 0;
    if (shop.vatPercent) {
      vat = shop.pricesIncludeVat ? Math.round(total - total / (1 + shop.vatPercent / 100)) : Math.round(total * shop.vatPercent / 100);
      if (!shop.pricesIncludeVat) total += vat;
    }
    var minDel = delivery && shop.minDeliveryOrder ? toMinor(shop.minDeliveryOrder, d) : 0;
    return { lines: lines, subtotal: sub, discount: discount, promo: pr, delivery: fee, vat: vat, total: total, belowMinimum: minDel > 0 && lines.length > 0 && sub - discount < minDel ? minDel - (sub - discount) : 0, count: lines.reduce(function (a, l) { return a + l.qty; }, 0) };
  }

  function money(shop, minor) { return (shop.currency === 'OMR' ? 'RO' : shop.currency) + ' ' + fromMinor(minor, shop.decimals); }

  /** Build the WhatsApp order text. lang: 'en' | 'ar'. customer: { name, phone, area, notes }. */
  function message(shop, items, opts) {
    var t = totals(shop, items, opts.delivery, opts.promo);
    var ar = opts.lang === 'ar';
    var L = ar
      ? { ref: 'رقم الطلب', when: 'الوقت', asap: 'في أقرب وقت', disc: 'الخصم', hi: 'طلب جديد من', order: 'الطلب', sub: 'المجموع الفرعي', del: 'التوصيل', free: 'مجاني', vat: 'منها ضريبة القيمة المضافة', vatAdd: 'ضريبة القيمة المضافة', tot: 'الإجمالي', name: 'الاسم', area: 'المنطقة', notes: 'ملاحظات', pick: 'استلام من المحل', how: 'طريقة الاستلام', deliver: 'توصيل' }
      : { ref: 'Order', when: 'When', asap: 'As soon as possible', disc: 'Discount', hi: 'New order from', order: 'Order', sub: 'Subtotal', del: 'Delivery', free: 'free', vat: 'incl. VAT', vatAdd: 'VAT', tot: 'Total', name: 'Name', area: 'Area', notes: 'Notes', pick: 'Pick up at the shop', how: 'Collection', deliver: 'Delivery' };
    var c = opts.customer || {};
    var out = [L.hi + ' ' + (shop.name[opts.lang] || shop.name.en) + (opts.ref ? ' · ' + L.ref + ' #' + opts.ref : ''), ''];
    out.push('*' + L.order + '*');
    t.lines.forEach(function (l) {
      out.push(l.qty + ' × ' + (l.product[opts.lang] || l.product.en) + (l.option ? ' (' + (l.option[opts.lang] || l.option.en) + ')' : '') + ' = ' + money(shop, l.line));
    });
    out.push('');
    out.push(L.sub + ': ' + money(shop, t.subtotal));
    if (t.discount) out.push(L.disc + ' (' + t.promo.code + '): −' + money(shop, t.discount));
    if (opts.delivery) out.push(L.del + ': ' + (t.delivery ? money(shop, t.delivery) : L.free));
    if (t.vat) out.push((shop.pricesIncludeVat ? L.vat : L.vatAdd) + ' (' + shop.vatPercent + '%): ' + money(shop, t.vat));
    out.push('*' + L.tot + ': ' + money(shop, t.total) + '*');
    out.push('');
    out.push(L.how + ': ' + (opts.delivery ? L.deliver : L.pick));
    if (opts.when !== undefined) out.push(L.when + ': ' + (opts.when || L.asap));
    if (c.name) out.push(L.name + ': ' + c.name);
    if (c.area) out.push(L.area + ': ' + c.area);
    if (c.notes) out.push(L.notes + ': ' + c.notes);
    return out.join('\n');
  }

  function waLink(number, text) {
    var n = String(number).replace(/\D/g, '');
    return 'https://wa.me/' + n + '?text=' + encodeURIComponent(text);
  }


  /** Cart key for a product with an option: "p1" or "p1:2". */
  function key(id, opt) { return opt == null || opt === '' ? id : id + ':' + opt; }
  function splitKey(k) { var i = String(k).indexOf(':'); return i < 0 ? { id: k, opt: null } : { id: k.slice(0, i), opt: +k.slice(i + 1) }; }
  /** Price of a product, or of one of its options. */
  function priceOf(p, opt) { return opt != null && p.options && p.options[opt] ? p.options[opt].price : p.price; }
  /** Look up a promo code (case-insensitive) and say whether the subtotal qualifies. */
  function promo(shop, code, subtotalMinor) {
    var c = String(code || '').trim().toUpperCase(); if (!c) return null;
    var all = shop.promos || {}, found = null; Object.keys(all).forEach(function (k) { if (k.toUpperCase() === c) found = Object.assign({ code: k }, all[k]); });
    if (!found) return { code: c, error: 'unknown' };
    if (found.min && subtotalMinor < toMinor(found.min, shop.decimals)) return Object.assign(found, { error: 'min' });
    return found;
  }
  /** Short reference for the order, like 1227-4821. */
  function ref(date, rnd) { var d = date || new Date(), r = rnd == null ? Math.random() : rnd; return ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '-' + String(Math.floor(r * 9000) + 1000); }
  /** Read products from CSV: category,name_en,name_ar,price[,emoji][,sold_out]. */
  function productsFromCsv(text) {
    var rows = String(text || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean), cats = [], products = [], errors = [];
    function cells(line) { var out = [], cur = '', q = false; for (var i = 0; i < line.length; i++) { var ch = line[i]; if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; } else if (ch === '"') q = true; else if (ch === ',') { out.push(cur.trim()); cur = ''; } else cur += ch; } out.push(cur.trim()); return out; }
    rows.forEach(function (line, i) {
      var c = cells(line); if (i === 0 && /^category$/i.test(c[0])) return;
      if (c.length < 4 || !c[1]) { errors.push('Line ' + (i + 1) + ': needs category, English name, Arabic name and price.'); return; }
      var price = Number(String(c[3]).replace(/[^\d.]/g, '')); if (!/\d/.test(c[3]) || !(price >= 0)) { errors.push('Line ' + (i + 1) + ': the price "' + c[3] + '" is not a number.'); return; }
      var catId = c[0].toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g, '-').replace(/^-|-$/g, '') || 'other';
      if (!cats.some(function (x) { return x.id === catId; })) cats.push({ id: catId, en: c[0] || 'Other', ar: c[0] || 'أخرى' });
      var p = { id: 'p' + (products.length + 1), cat: catId, emoji: c[4] || '🛍️', price: price, en: c[1], ar: c[2] || c[1] };
      if (/^(yes|true|1|sold ?out)$/i.test(c[5] || '')) p.soldOut = true;
      products.push(p);
    });
    return { categories: cats, products: products, errors: errors };
  }
  /** The text of a shop.js file for these settings. */
  function shopJs(shop) { return '/* Edit this file to set up your shop. Keep the format: window.SHOP = { ... }; */\nwindow.SHOP = ' + JSON.stringify(shop, null, 2) + '\n;\n'; }

  return { key: key, splitKey: splitKey, priceOf: priceOf, promo: promo, ref: ref, productsFromCsv: productsFromCsv, shopJs: shopJs, toMinor: toMinor, fromMinor: fromMinor, totals: totals, message: message, waLink: waLink, money: money };
});
