# 03 Samarqand

[English](README.md)

[![Samarqand](preview.jpg)](https://lab.soddalab.uz/03-samarkand/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/03-samarkand/?lang=uz)**

Samarqanddagi Registondan ilhomlangan maydonda qorli Yangi yil oqshomi. Havoda uchib yurgan koshin bo‘laklari yig‘ilib, kirish formasiga aylanadi. Formani to‘ldirib, **Kirish** tugmasini bosing: bo‘laklar sochiladi, katta darvoza ochiladi, osmonda mushaklar otiladi va peshtoq tepasida koshinlardan “2027” yig‘iladi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

Bu namoyish formasi. Yozganlaringiz hech qayerga yuborilmaydi va saqlanmaydi, lekin baribir haqiqiy parolingizni yozmang.

## Boshqarish

| Harakat | Natija |
|---|---|
| Sichqonchani surish | Kamera biroz siljiydi |
| Ikki maydonga yozish | Matn koshinlar orasidagi shishada ko‘rinadi |
| **Kirish** yoki Enter | Darvoza ochiladi. Maydon bo‘sh qolsa, forma silkinadi. |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. Keyin sahna qurilma tezligiga o‘zi moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. 10 va undan katta bo‘lsa, forma ham o‘tkazib yuboriladi. |
| `lang` | `uz` bo‘lsa, forma o‘zbekcha chiqadi |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Naqshlar** (`square.js`): devordagi yulduz, islimi va halqali kamarlarni shader oddiy shakllardan chizadi. Sakkiz qirrali yulduz aslida ikkita kvadrat, bittasi 45 gradusga burilgan.
- **Koshinlar** (`tiles.js`): shakllar tasodifiy bo‘laklarga bo‘linadi. Hamma bo‘lak bitta meshda turadi, har birining joyini videokarta kichik teksturadan o‘qiydi.
- **Forma:** matn canvas’da chiziladi. Ustida shaffof, haqiqiy HTML maydonlar turadi, shuning uchun yozish, Tab va Enter odatdagidek ishlaydi.
- **Uchqunlar** (`sparks.js`): tilla dumlar va mushaklar faqat vaqtdan hisoblanadi, shuning uchun sahna sakrashsiz takrorlanadi.
- **Kamera effekti** (`main.js`): fokus chuqurligi, yorug‘lik taralishi va rang berish renderdan keyin qo‘shiladi.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
