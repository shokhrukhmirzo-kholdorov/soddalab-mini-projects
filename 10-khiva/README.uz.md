# 10 Xiva

[English](README.md)

[![Xiva](preview.jpg)](https://lab.soddalab.uz/10-khiva/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/10-khiva/?lang=uz)**

Barmoq sahroda yorug‘ chiziq chizadi. Chiziq shahar rejasiga aylanadi, qumdan paxsa devor va minoralar ko‘tariladi, Kalta Minorga koshinlar qo‘nadi, oqshomda chiroqlar yonadi. Keyin shamol shaharni yana qumga qaytaradi. Bu Xivaning badiiy talqini, aniq xarita emas. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

| Harakat | Natija |
|---|---|
| Sichqonchani surish | Kamera biroz siljiydi |
| Sahnani bosish | Qum bosilsa, yorug‘ halqa tarqaladi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, yuklanish yozuvi o‘zbekcha chiqadi |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Reja** (`plan.js`): uylar, devor va burjlar bir marta joylashtiriladi, shu ma’lumotdan qumdagi chiziqlar ham, binolar ham quriladi.
- **Shahar** (`city.js`): hamma bino bitta meshga birlashtirilgan, har bir uchi qachon o‘sishini biladi.
- **Koshinlar** (`tiles.js`): paxsa, g‘isht va koshin naqshlari bitta shaderda, rasm fayllarisiz hisoblanadi.
- **Sahro** (`desert.js`): to‘lqinlar, bosilgan iz va yonib turgan reja bitta qum yuzasiga qo‘shilgan.
- **Zarralar** (`particles.js`): uchqun, qum, chang va qushlar faqat vaqtdan hisoblanadi, shuning uchun sahna sakrashsiz takrorlanadi.
- **Kamera effekti** (`engine.js`): fokus chuqurligi, yorug‘lik taralishi va rang berish renderdan keyin qo‘shiladi.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
