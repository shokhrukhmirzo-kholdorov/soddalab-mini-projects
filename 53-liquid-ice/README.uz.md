# 53 Suyuq muz

[English](README.md)

[![Suyuq muz](preview.jpg)](https://lab.soddalab.uz/53-liquid-ice/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/53-liquid-ice/?lang=uz)**

Muzlagan ko‘l ustida tiniq suv shari suzadi, uning ichida tog‘lar teskari ko‘rinadi. Shar uchga bo‘linadi, muzlaydi va muzdan yasalgan kirish formasiga aylanadi. **Kirish** tugmasini bosing: muz yorilib, parchalanadi, bahaybat qor parchasi ochiladi va qishloqda kechki chiroqlar yonadi. Keyin qor parchasi yana suv shariga aylanadi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

Bu namoyish formasi. Yozganlaringiz hech qayerga yuborilmaydi va saqlanmaydi, lekin baribir haqiqiy parolingizni yozmang.

## Boshqarish

| Harakat | Natija |
|---|---|
| Sichqonchani surish | Kamera biroz siljiydi |
| Ikki maydonga yozish | Matn muz ustida ko‘rinadi |
| **Kirish** yoki Enter | Muz parchalanadi va qor parchasi ochiladi. Maydon bo‘sh qolsa, forma yozuvlari silkinadi. |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. 10.7 va undan katta bo‘lsa, forma ham o‘tkazib yuboriladi. |
| `lang` | `uz` bo‘lsa, forma va tabrik yozuvi o‘zbekcha chiqadi |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Suv shari** (`ball.js`): yuzasi formula bilan topiladi, nur esa ichidan o‘tishda ikki marta sinadi, shuning uchun ichidagi manzara teskari ko‘rinadi.
- **Bo‘linish va muzlash** (`liquid.js`, `motion.js`): kapsulalar, sachratqilar va muz maydonlar bitta masofa maydoni; har bir piksel nuri uning yuzasini qidirib topadi.
- **Qirov** (`frost.js`): muz shoxlari har birining paydo bo‘lish vaqti bilan bir marta chiziladi, shuning uchun ular maydonlar va kadr burchaklarida o‘sa oladi.
- **Parchalanish** (`shatter.js`, `motion.js`): muz aynan ko‘rinib turgan yoriqlar bo‘ylab kesiladi, shuning uchun har bir bo‘lak o‘z joyidan boshlaydi; keyin uchib ketadi, kichrayadi va o‘rnida billur qoladi.
- **Billurlar va qor parchasi** (`crystals.js`): ichida qishloq ko‘rinadigan qirrali parchalar, muz bo‘laklari, tomchilar va olti qo‘lli qor parchasi.
- **Muzlagan ko‘l** (`lake.js`): ko‘zgudek aks, halqa to‘lqinlar, yoriqlar va harakatlanuvchi yorug‘lik to‘ri.
- **Tog‘lar** (`sky.js`): sahifa ochilayotganda balandlik xaritasidan bitta keng rasm chiziladi.
- **Qishloq va archazor** (`village.js`, `forest.js`): derazalari yonadigan yog‘och uylar; haqiqiy 3D archalar bir marta rasmga olinadi, keyin tekis rasm sifatida chiziladi.
- **Forma** (`fields.js`, `main.js`): faqat matn chiziladi, shisha o‘rnida muzning o‘zi turadi.
- **Yozish**: 3D forma ustida shaffof, haqiqiy HTML maydonlar turadi, shuning uchun yozish, Tab va Enter odatdagidek ishlaydi.
- **Kamera effekti** (`engine.js`): fokus chuqurligi, yorug‘lik taralishi va rang berish renderdan keyin qo‘shiladi.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
