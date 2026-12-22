# 05 Mandarin archa

[English](README.md)

[![Mandarin archa](preview.jpg)](https://lab.soddalab.uz/05-mandarin-tree/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/05-mandarin-tree/?lang=uz)**

Yog‘och stoldagi mandarin o‘zi artiladi: po‘sti bitta uzun tasma bo‘lib ajraladi va buralib, kichik archaga aylanadi. Bo‘laklari archaga joylashadi, yulduz yonadi, atrofida shisha shar paydo bo‘lib, qorli shoxga ko‘tariladi. Keyin stolda yangi mandarin turgan bo‘ladi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

| Harakat | Natija |
|---|---|
| Sichqonchani surish | Kamera biroz siljiydi |
| Sahnani bosish | Yulduz va chiroqlar bir lahza kuchliroq yonadi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, yuklanish yozuvi o‘zbekcha chiqadi |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Po‘st** (`peel.js`): bitta tasma, uni vertex shader avval shardan prujinaga, keyin archaga bukadi.
- **Bo‘laklar** (`segments.js`): har biri mevadan ajralganda egiladi va ichidan yorug‘lik o‘tib turadi.
- **Shar** (`bauble.js`): shisha pastdan yuqoriga hosil bo‘ladi, chetida qirov, ichida qor bor.
- **Sharbat va uchqunlar** (`sparks.js`): har bir tomchi faqat vaqtdan hisoblanadi, shuning uchun sahna sakrashsiz takrorlanadi.
- **Stol va orqa fon** (`backdrop.js`, `nature.js`): nam yog‘och sahnani aks ettiradi, orqadagi xira kulba esa canvas’da chizilgan.
- **Kamera effekti** (`engine.js`): fokus chuqurligi, yorug‘lik taralishi va rang berish renderdan keyin qo‘shiladi.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
