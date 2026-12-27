(function () {
  'use strict';
  var shop = window.SHOP, $ = function (id) { return document.getElementById(id); };
  var T = {
    en: { search: 'Search the menu', all: 'All', add: 'Add', none: 'Nothing matches your search.', review: 'Review order', items: 'items', yourOrder: 'Your order', pickup: 'Pick up', delivery: 'Delivery', name: 'Your name', area: 'Area / address', notes: 'Notes (optional)', send: 'Send order on WhatsApp', close: 'Back', total: 'Total', del: 'Delivery', free: 'free', freeFrom: 'Free delivery from', soldOut: 'Sold out', promo: 'Promo code', promoBad: 'This code does not exist.', promoMin: 'This code needs an order of at least', promoOk: 'Code applied', when: 'When', asap: 'As soon as possible', later: 'At a time', minDel: 'Add a little more for delivery:', disc: 'Discount' },
    ar: { search: 'ابحث في القائمة', all: 'الكل', add: 'أضف', none: 'لا توجد نتائج.', review: 'مراجعة الطلب', items: 'منتجات', yourOrder: 'طلبك', pickup: 'استلام', delivery: 'توصيل', name: 'الاسم', area: 'المنطقة / العنوان', notes: 'ملاحظات (اختياري)', send: 'أرسل الطلب عبر واتساب', close: 'رجوع', total: 'الإجمالي', del: 'التوصيل', free: 'مجاني', freeFrom: 'توصيل مجاني من', soldOut: 'نفدت الكمية', promo: 'رمز الخصم', promoBad: 'هذا الرمز غير موجود.', promoMin: 'هذا الرمز يحتاج طلبًا لا يقل عن', promoOk: 'تم تطبيق الرمز', when: 'الوقت', asap: 'في أقرب وقت', later: 'في وقت محدد', minDel: 'أضف قليلًا للتوصيل:', disc: 'الخصم' }
  };
  var lang = localStorage.getItem('wco-lang') || ((navigator.language || '').slice(0, 2) === 'ar' ? 'ar' : 'en');
  var cart = {}, cat = 'all';
  try { cart = JSON.parse(localStorage.getItem('wco-cart') || '{}'); } catch (_) { cart = {}; }
  var t = function (k) { return T[lang][k]; };
  var nm = function (o) { return o[lang] || o.en; };

  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  function save() { localStorage.setItem('wco-cart', JSON.stringify(cart)); }

  function renderCats() {
    var box = $('cats'); box.innerHTML = '';
    [{ id: 'all', en: T.en.all, ar: T.ar.all }].concat(shop.categories).forEach(function (c) {
      var b = el('button', nm(c)); b.type = 'button'; b.setAttribute('aria-pressed', c.id === cat);
      b.onclick = function () { cat = c.id; renderCats(); renderGrid(); };
      box.appendChild(b);
    });
  }

  function renderGrid() {
    var q = $('search').value.trim().toLowerCase(), grid = $('grid'); grid.innerHTML = '';
    var shown = shop.products.filter(function (p) {
      return (cat === 'all' || p.cat === cat) && (!q || (p.en + ' ' + p.ar).toLowerCase().indexOf(q) !== -1);
    });
    shown.forEach(function (p) {
      var card = el('div', null, 'item');
      card.appendChild(el('div', p.emoji || '🛍️', 'em'));
      card.appendChild(el('div', nm(p), 'nm'));
      var opt = null, pr = el('div', Cart.money(shop, Cart.toMinor(p.price, shop.decimals)), 'pr'); card.appendChild(pr);
      if (p.soldOut) { card.classList.add('out'); card.appendChild(el('div', t('soldOut'), 'badge')); grid.appendChild(card); return; }
      if (p.options && p.options.length) {
        opt = 0; var sel = el('select'); sel.setAttribute('aria-label', nm(p));
        p.options.forEach(function (o, i) { var op = el('option', nm(o) + ' · ' + Cart.money(shop, Cart.toMinor(o.price, shop.decimals))); op.value = i; sel.appendChild(op); });
        sel.onchange = function () { opt = +sel.value; pr.textContent = Cart.money(shop, Cart.toMinor(p.options[opt].price, shop.decimals)); n.textContent = cart[Cart.key(p.id, opt)] || 0; };
        card.appendChild(sel); pr.textContent = Cart.money(shop, Cart.toMinor(p.options[0].price, shop.decimals));
      }
      var k = function () { return Cart.key(p.id, opt); };
      var qty = el('div', null, 'qty');
      var minus = el('button', '−'); minus.type = 'button'; minus.setAttribute('aria-label', 'minus ' + p.en);
      var n = el('span', String(cart[k()] || 0));
      var plus = el('button', '+'); plus.type = 'button'; plus.setAttribute('aria-label', 'plus ' + p.en); plus.dataset.id = p.id;
      minus.onclick = function () { var kk = k(); cart[kk] = Math.max(0, (cart[kk] || 0) - 1); if (!cart[kk]) delete cart[kk]; save(); n.textContent = cart[kk] || 0; renderBar(); };
      plus.onclick = function () { var kk = k(); cart[kk] = (cart[kk] || 0) + 1; save(); n.textContent = cart[kk]; renderBar(); };
      qty.appendChild(minus); qty.appendChild(n); qty.appendChild(plus);
      card.appendChild(qty);
      grid.appendChild(card);
    });
    $('empty').hidden = shown.length > 0;
  }

  function delivery() { return document.querySelector('input[name=how]:checked').value === 'delivery'; }

  function renderBar() {
    var tt = Cart.totals(shop, cart, false);
    $('bar').hidden = tt.count === 0;
    $('barText').textContent = tt.count + ' ' + t('items') + ' · ' + Cart.money(shop, tt.total);
    if ($('dlg').open) renderOrder();
  }

  var orderRef = '';
  function renderOrder() {
    var code = $('promo').value, tt = Cart.totals(shop, cart, delivery(), code), ul = $('lines'); ul.innerHTML = '';
    tt.lines.forEach(function (l) {
      var li = el('li'); li.appendChild(el('span', l.qty + ' × ' + nm(l.product) + (l.option ? ' (' + nm(l.option) + ')' : ''))); li.appendChild(el('span', Cart.money(shop, l.line))); ul.appendChild(li);
    });
    var pm = $('promoMsg'); pm.textContent = ''; pm.className = 'muted';
    if (tt.promo) { if (tt.promo.error === 'unknown') { pm.textContent = t('promoBad'); pm.className = 'bad'; } else if (tt.promo.error === 'min') { pm.textContent = t('promoMin') + ' ' + Cart.money(shop, Cart.toMinor(tt.promo.min, shop.decimals)); pm.className = 'bad'; } else { pm.textContent = t('promoOk') + ': −' + Cart.money(shop, tt.discount); pm.className = 'ok'; } }
    $('whenTime').hidden = $('whenSel').value !== 'later';
    var short = tt.belowMinimum; $('minMsg').hidden = !short; if (short) $('minMsg').textContent = t('minDel') + ' ' + Cart.money(shop, short);
    $('send').classList.toggle('disabled', !!short); if (short) $('send').removeAttribute('href');
    var s = t('total') + ': ' + Cart.money(shop, tt.total);
    if (delivery()) s += ' (' + t('del') + ': ' + (tt.delivery ? Cart.money(shop, tt.delivery) : t('free')) + ')';
    if (delivery() && shop.freeDeliveryFrom) s += ' · ' + t('freeFrom') + ' ' + Cart.money(shop, Cart.toMinor(shop.freeDeliveryFrom, shop.decimals));
    $('sum').textContent = s;
    var when = $('whenSel').value === 'later' ? ($('whenTime').value || '').replace('T', ' ') : '';
    var text = Cart.message(shop, cart, { lang: lang, delivery: delivery(), promo: code, ref: orderRef, when: when, customer: { name: $('cname').value.trim(), area: $('carea').value.trim(), notes: $('cnotes').value.trim() } });
    if (!short) $('send').href = Cart.waLink(shop.whatsapp, text);
  }

  function applyLang() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    $('shopName').textContent = nm(shop.name); $('tagline').textContent = nm(shop.tagline);
    document.title = nm(shop.name);
    document.querySelectorAll('[data-t]').forEach(function (e) { e.textContent = t(e.dataset.t); });
    $('search').placeholder = t('search');
    $('lang').textContent = lang === 'ar' ? 'English' : 'العربية';
    renderCats(); renderGrid(); renderBar();
  }

  $('lang').onclick = function () { lang = lang === 'ar' ? 'en' : 'ar'; localStorage.setItem('wco-lang', lang); applyLang(); };
  $('search').addEventListener('input', renderGrid);
  $('open').onclick = function () { orderRef = Cart.ref(); renderOrder(); if ($('dlg').showModal) $('dlg').showModal(); else $('dlg').setAttribute('open', ''); };
  $('close').onclick = function () { if ($('dlg').close) $('dlg').close(); else $('dlg').removeAttribute('open'); };
  ['cname', 'carea', 'cnotes', 'promo', 'whenSel', 'whenTime'].forEach(function (id) { $(id).addEventListener('input', renderOrder); $(id).addEventListener('change', renderOrder); });
  $('promo').hidden = $('promoWrap').hidden = !shop.promos || !Object.keys(shop.promos).length;
  document.querySelector('#whenSel option[value=asap]').dataset.t = 'asap'; document.querySelector('#whenSel option[value=later]').dataset.t = 'later';
  document.querySelectorAll('input[name=how]').forEach(function (r) { r.addEventListener('change', renderOrder); });
  applyLang();
})();
