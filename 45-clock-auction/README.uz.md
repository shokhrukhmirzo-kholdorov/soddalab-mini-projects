# 45 Vaqt ichidagi auksion

[English](README.md)

[![Vaqt ichidagi auksion](preview.jpg)](https://lab.soddalab.uz/45-clock-auction/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/45-clock-auction/?lang=uz)**

Ulkan soat ichida, baxmal stol ustida eski kamera turibdi, uni yutish uchun 35 soniya bor. Taklifni jez dastak yoki surgich bilan belgilang: tilla tangalar sizning narxingiz bilan, kumush tangalar boshqa qatnashchi narxi bilan ko‘tariladi. Taklif faqat siz tasdiqlaganda yuboriladi. Vaqt tugagach, kamera ustiga shisha gumbaz tushadi. Boshqa qatnashchini dastur boshqaradi. To‘lov yo‘q, hech narsa yuborilmaydi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, shu savdo sizning qo‘lingizga o‘tadi.

| Harakat | Natija |
|---|---|
| **Lotni ochish** | 35 soniyalik yangi savdo boshlanadi |
| Dastakni tortish, surgichni surish yoki **−** va **+** | Narx tanlanadi, hali hech narsa yuborilmaydi |
| **Taklifni tasdiqlash** | Taklifingiz qabul qilinadi |
| **Umumiy**, **Obyektiv**, **Dastak** | Ko‘rinishni almashtiradi |
| Kamerani bosish | Obyektivga yaqinlashadi, yana bosilsa qaytadi |
| **Qayta boshlash** | Yangi savdo |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Qoidalar** (`auction.js`): narx, yetakchi, g‘olib va tarix bitta takliflar ro‘yxatidan kelib chiqadi.
- **Namoyish** (`script.js`): faqat vaqtdan hisoblanadi va xuddi shu qoidalardan foydalanadi.
- **Tishli g‘ildiraklar** (`gears.js`): g‘ildiraklar haqiqatan ilashadi: masofa radiusdan, tezlik tishlar sonidan chiqadi.
- **Obyektiv** (`mirror.js`, `camera-lot.js`): haqiqiy zal kichik tasvirga chizilib, qavariq ko‘zgudagidek egiladi.
- **Dastak** (`lever.js`, `dragging.js`): surish faqat narxni tanlaydi va eng yaqin qadamga o‘tiradi.
- **Materiallar** (`material.js`): jez, xrom, charm, baxmal, yog‘och va tangalarni bitta shader chizadi.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
