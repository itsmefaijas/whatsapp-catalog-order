(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function promos(text) {
    var out = {};
    String(text || '').split(/\r?\n/).forEach(function (l) {
      var c = l.split(',').map(function (x) { return x.trim(); }); if (!c[0] || !c[1]) return;
      var p = /%$/.test(c[1]) ? { percent: Number(c[1].replace('%', '')) } : { amount: Number(c[1]) };
      if (c[2]) p.min = Number(c[2]);
      if (Object.keys(p).every(function (k) { return isFinite(p[k]); })) out[c[0].toUpperCase().replace(/\s+/g, '')] = p;
    });
    return out;
  }
  function build() {
    var cur = $('cur').value.split('|'), r = Cart.productsFromCsv($('csv').value), errs = $('errs'); errs.textContent = '';
    r.errors.forEach(function (e) { var li = document.createElement('li'); li.textContent = e; errs.appendChild(li); });
    var wa = $('wa').value.replace(/\D/g, '');
    if (wa && (wa.length < 10 || /^0/.test(wa))) { var li = document.createElement('li'); li.textContent = 'The WhatsApp number should start with the country code (968, 971, 966…) and have no leading 0.'; errs.appendChild(li); }
    var shop = {
      name: { en: $('nameEn').value.trim(), ar: $('nameAr').value.trim() }, tagline: { en: $('tagEn').value.trim(), ar: $('tagAr').value.trim() },
      whatsapp: wa || '96890000000', currency: cur[0], decimals: +cur[1], vatPercent: +$('vat').value || 0, pricesIncludeVat: $('incl').checked,
      deliveryFee: +$('fee').value || 0, freeDeliveryFrom: +$('freeFrom').value || 0, minDeliveryOrder: +$('minDel').value || 0, promos: promos($('promos').value),
      categories: r.categories, products: r.products
    };
    $('count').textContent = r.products.length + ' products in ' + r.categories.length + ' categories.';
    var js = Cart.shopJs(shop); $('out').textContent = js; return js;
  }
  Array.prototype.forEach.call(document.querySelectorAll('input,select,textarea'), function (e) { e.addEventListener('input', build); e.addEventListener('change', build); });
  $('dl').onclick = function () { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([build()], { type: 'text/javascript' })); a.download = 'shop.js'; a.click(); };
  $('copy').onclick = function () { if (navigator.clipboard) navigator.clipboard.writeText(build()); $('copy').textContent = 'Copied'; };
  build();
})();
