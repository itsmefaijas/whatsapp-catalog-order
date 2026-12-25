# WhatsApp Catalog Order

A free, one-folder product catalog for small shops. Customers pick items, choose pick-up or delivery, and the order opens in **WhatsApp** as a ready message to the shop. English and Arabic, works on any phone, no server and no monthly fee.

**Live demo:** https://itsmefaijas.github.io/whatsapp-catalog-order/ (sample bakery, fake number)

## Make it your shop (5 minutes)

1. Click **Use this template** or fork this repo.
2. Edit `shop.js`: shop name, WhatsApp number in international format without `+` (for Oman `968…`, UAE `971…`), currency and decimals, VAT, delivery fee, categories and products.
3. Turn on GitHub Pages (Settings → Pages → Deploy from branch → `main` / root).
4. Share the link or print it as a QR code at the counter.

## Features

- Categories, search, quantity buttons, cart saved on the phone
- Pick-up or delivery, delivery fee with a free-delivery threshold
- VAT shown either included in prices or added on top
- Money worked out in whole baisa/fils, so totals never drift by 0.001
- English and Arabic (right-to-left), dark mode
- Order message lists each line, totals, collection method, name, area and notes

## Files

| File | What it is |
|---|---|
| `shop.js` | Your shop settings and products |
| `cart.js` | Totals and WhatsApp message builder (no DOM, tested) |
| `app.js` | The page |

## Tests

```bash
node --test
```

## License

MIT © Faijas Thacharakkal
