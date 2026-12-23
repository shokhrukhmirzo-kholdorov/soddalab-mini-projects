# 24 Bir yillik orol

[English](README.md)

[![Bir yillik orol](preview.jpg)](https://lab.soddalab.uz/24-one-year-island/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/24-one-year-island/?lang=uz)**

Suzuvchi orollar ko‘rinishidagi tariflar sahifasi. Har tarif o‘z ish joyi bor bir orol, bir yillik narx esa o‘n ikki oltin tangaga bo‘linadi: har tanga bitta oylik to‘lov. Tangalar ikki idishga tushadi va yillik tarifda nechta tanga ortib qolishi ko‘rinadi. Keyin tanlangan orol hisobi bilan birga stol ustidagi shisha sharga joylashadi. Narxlar namunaviy, hech narsa yuborilmaydi va yechilmaydi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, har bir qadam sizni kutadi.

| Harakat | Natija |
|---|---|
| **Yillik narxni ko‘rish** | Yil halqasi to‘rt fasl bo‘ylab aylanadi, kartalarda yillik narx chiqadi |
| **12 oyga ajratish** | O‘n ikki oy o‘n ikki tangaga aylanadi |
| Surish yoki sahnada strelkalar | Tangalar halqasini aylantiradi va oyni tanlaydi |
| **Hisobni solishtirish** | Tangalar ikki idishga tushadi: o‘n ikki oylik to‘lov va yillik tarif |
| Kartani tanlash: **Yakka**, **Jamoa** yoki **Kompaniya** | Uning oroli oldinga chiqadi, hamma raqam o‘zgaradi |
| **… tarifini tanlash**, keyin **Hisobni saqlash** | Orol stol ustidagi shisha sharga joylashadi |
| **Yillik hisobni ochish**, keyin **Faylga saqlash** | Hisobni ko‘rsatadi va kichik matn fayli qilib saqlaydi |
| **Oylik** va **Yillik** | To‘lov davrini almashtiradi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Narxlar** (`prices.js`): yagona narx modeli; kartalar, tangalar, idishlar va hisob shundan chiqadi.
- **Qadamlar** (`timeline.js`, `controls.js`): namoyish ulardan o‘zi o‘tadi, birinchi tegishdan keyin har biri o‘z tugmasini kutadi.
- **Orollar** (`island.js`, `houses.js`, `foliage.js`, `waterfall.js`): toshlar, ish joyi, alohida barglardan yig‘ilgan daraxtlar va sharshara.
- **Yil** (`wheel.js`): o‘n ikki oy va to‘rt fasl halqasi.
- **Tanga va idishlar** (`coins.js`, `flow.js`, `jars.js`): hamma tanga bitta umumiy to‘rda, har birining halqadan idishgacha o‘z yo‘li bor.
- **Bulutlar** (`clouds.js`): olti xil bulut bir marta hisoblanadi, keyin tekis karta bo‘lib suzadi.
- **Shar va stol** (`globe.js`, `room.js`): orol ustidan yopiladigan shisha va haqiqiy aksli marmar stol.
- **Sahifa** (`panel.js`, `text.js`): HTML kartalar, tugmalar va hisob.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
