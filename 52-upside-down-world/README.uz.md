# 52 Teskari dunyo

[English](README.md)

[![Teskari dunyo](preview.jpg)](https://lab.soddalab.uz/52-upside-down-world/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/52-upside-down-world/?lang=uz)**

Bulutlar dengizi ustida bitta qorli qishloq suzuvchi orolda turadi, ikkinchisi esa uning tepasida teskari osilib turadi. Ular orasida ikkita nurli iz uchib, kirish formasining hoshiyasini chizadi. **Kirish** tugmasini bosing: forma uchqunlarga aylanadi, tepadagi qishloq ag‘darilib, archa ortiga qo‘nadi va ikkalasi oltin halqa ichida bitta orolga aylanadi. Keyin ular yana ajraladi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

Bu namoyish formasi. Yozganlaringiz hech qayerga yuborilmaydi va saqlanmaydi, lekin baribir haqiqiy parolingizni yozmang.

## Boshqarish

| Harakat | Natija |
|---|---|
| Sichqonchani surish | Kamera biroz siljiydi |
| Ikki maydonga yozish | Matn oltin va muz hoshiyali maydonlarda ko‘rinadi |
| **Kirish** yoki Enter | Ikki qishloq bitta orolga birlashadi. Maydon bo‘sh qolsa, forma silkinadi. |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. 7.3 va undan katta bo‘lsa, forma ham o‘tkazib yuboriladi. |
| `lang` | `uz` bo‘lsa, forma va tabrik yozuvi o‘zbekcha chiqadi |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Ikki dunyo** (`worlds.js`, `island.js`): pastki orolda katta archa, uychalar va ko‘prik bor, tepadagisi esa zich kichik shaharcha. Har bir uyning o‘z joyi, o‘lchami va tomi bor.
- **Uylar** (`houses.js`, `batch.js`): devor, to‘sin, cherepitsa, qor va chiroqlar oddiy shakllardan yasaladi va material bo‘yicha birlashtiriladi, shuning uchun butun qishloq bir necha chaqiruvda chiziladi.
- **Hayot** (`life.js`, `waterfall.js`): mo‘rilardan chiqqan tutun, fonus ko‘targan odamlar va orollar birlashganda ochiladigan sharsharalar.
- **Bulutlar dengizi** (`clouds.js`): bir nechta hajmli bulut videokartada bir marta chiziladi va qavat-qavat teriladi.
- **Osmon** (`sky.js`): shafaq, yulduzlar, uzun bulutlar va qorli tog‘ tizmalari.
- **Izlar va halqa** (`trails.js`): uchqunlar spiral bo‘ylab uchadi, maydonlar hoshiyasini chizadi, keyin oltin halqaga yig‘iladi.
- **Forma** (`form.js`, `fields.js`): billurli oltin va muz hoshiyalar hamda oltin tugma.
- **Yozish**: 3D forma ustida shaffof, haqiqiy HTML maydonlar turadi, shuning uchun yozish, Tab va Enter odatdagidek ishlaydi.
- **Kamera effekti** (`engine.js`): fokus chuqurligi, yorug‘lik taralishi va rang berish renderdan keyin qo‘shiladi.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
