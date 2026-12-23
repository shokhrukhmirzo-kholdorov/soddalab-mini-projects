# 21 Ko‘za ichidagi muzey

[English](README.md)

[![Ko‘za ichidagi muzey](preview.jpg)](https://lab.soddalab.uz/21-vase-museum/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/21-vase-museum/?lang=uz)**

Eski saroy hovlisida ko‘k va oq naqshli ko‘za turibdi. Naqsh uning sirtidan ajralib, menyuga aylanadi, tanlangan bo‘lim esa ko‘zadagi eshik bo‘ladi. Eshik ortida gumbazli dumaloq zal bor: tokchalarda kulolchilik va misgarlikdan kashtachilik va qadimiy kitobgacha yetti hunar buyumlari turadi. Istalgan buyumni stolga qo‘yish mumkin, shunda uning naqshidan gul ochiladi. To‘plam namunaviy. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, har bir qadam sizni kutadi.

| Harakat | Natija |
|---|---|
| **Bo‘limlar** | Naqsh bo‘limlar va hunarlar menyusiga yoyiladi |
| Hunarni tanlash | Ko‘zada uning eshigi ochilib, zalga olib kiradi |
| **Keyingi eksponat** va **Oldingi eksponat** yoki chap va o‘ng strelkalar | Tokcha bo‘ylab yurgizadi |
| Surish | Zalni aylanib ko‘rish; stol yonida buyumni aylantiradi |
| **Stolga qo‘yish** | Tanlangan buyum tokchadan tushadi |
| Stol ustida sichqoncha g‘ildiragi yoki **Naqshni kattalashtirish** surgichi | Naqshdagi gulni ochadi yoki yopadi |
| **Boshqasini tanlash** | Tokchalarga qaytaradi |
| **Hovliga qaytish** | Ko‘zadan tashqariga olib chiqadi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Holat** (`state.js`, `controls.js`): bo‘lim, eksponat va voqea vaqti bitta joyda turadi, sahna ham, panel ham shundan o‘qiydi.
- **Masshtab** (`camera.js`): kamera hovlidan ko‘zadagi eshik orqali o‘tadi, dunyo shu payt kattalashadi, shuning uchun uzilish yo‘q.
- **Naqshlar** (`draw.js`, `patterns.js`): har bir chizma bir marta yozilgan va ikki xil o‘qiladi: bo‘yoq va bo‘rtma sifatida.
- **Eshiklar** (`portal.js`, `vase.js`): bo‘limlar ko‘za sirtidan ajralib, unga eshik bo‘lib qo‘nadi.
- **Eksponatlar** (`exhibit.js`, `shapes.js`): har hunarning 48 ta o‘rin uchun o‘z shakllari, naqsh varag‘i va materiali bor.
- **Gul** (`flower.js`): surgich surilganda to‘qqiz gulbarg tekis naqshdan ko‘tarilib ochiladi.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
