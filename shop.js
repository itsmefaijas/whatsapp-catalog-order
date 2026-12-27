/* Edit this file to set up your shop. Keep the format: window.SHOP = { ... }; */
window.SHOP = {
  "name": { "en": "Al Noor Fresh Bakery", "ar": "مخبز النور الطازج" },
  "tagline": { "en": "Fresh bread and sweets, ordered on WhatsApp", "ar": "خبز وحلويات طازجة، اطلب عبر واتساب" },
  "whatsapp": "96890000000",
  "currency": "OMR",
  "decimals": 3,
  "vatPercent": 5,
  "pricesIncludeVat": true,
  "deliveryFee": 0.5,
  "freeDeliveryFrom": 5,
  "minDeliveryOrder": 1,
  "promos": { "FRESH10": { "percent": 10, "min": 3 } },
  "categories": [
    { "id": "bread", "en": "Bread", "ar": "خبز" },
    { "id": "sweets", "en": "Sweets", "ar": "حلويات" },
    { "id": "drinks", "en": "Drinks", "ar": "مشروبات" }
  ],
  "products": [
    { "id": "p1", "cat": "bread", "emoji": "🥖", "price": 0.3, "en": "French baguette", "ar": "خبز فرنسي" },
    { "id": "p2", "cat": "bread", "emoji": "🫓", "price": 0.1, "en": "Arabic flatbread (pack of 5)", "ar": "خبز عربي (5 حبات)" },
    { "id": "p3", "cat": "bread", "emoji": "🥐", "price": 0.25, "en": "Butter croissant", "ar": "كرواسون بالزبدة" },
    { "id": "p4", "cat": "sweets", "emoji": "🍰", "price": 1.2, "en": "Date cake slice", "ar": "شريحة كيك التمر" },
    { "id": "p5", "cat": "sweets", "emoji": "🍪", "price": 0.8, "en": "Maamoul box (6)", "ar": "علبة معمول (6)" },
    { "id": "p6", "cat": "sweets", "emoji": "🧁", "price": 0.6, "en": "Cardamom cupcake", "ar": "كب كيك بالهيل", "soldOut": true },
    { "id": "p7", "cat": "drinks", "emoji": "☕", "price": 0.5, "en": "Karak tea", "ar": "شاي كرك", "options": [{ "en": "Regular", "ar": "عادي", "price": 0.5 }, { "en": "Large", "ar": "كبير", "price": 0.8 }] },
    { "id": "p8", "cat": "drinks", "emoji": "🥤", "price": 0.7, "en": "Fresh lemon mint", "ar": "ليمون بالنعناع" }
  ]
}
;
