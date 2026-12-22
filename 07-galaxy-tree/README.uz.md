# 07 Galaktik archa

[English](README.md)

[![Galaktik archa](preview.jpg)](https://lab.soddalab.uz/07-galaxy-tree/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/07-galaxy-tree/?lang=uz)**

Aylanayotgan galaktika yulduz changidan yasalgan archaga aylanadi: o‘yinchoqlari sayyoralar, atrofida esa sovg‘alar aylanib yuradi. Neon formani to‘ldirib, **Kirish** tugmasini bosing: archa giperfazoga otiladi va yana galaktikaga aylanadi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

Bu namoyish formasi. Yozganlaringiz hech qayerga yuborilmaydi va saqlanmaydi, lekin baribir haqiqiy parolingizni yozmang.

## Boshqarish

| Harakat | Natija |
|---|---|
| Sichqonchani surish | Kamera biroz siljiydi |
| Ikki maydonga yozish | Matn neon maydonlarda ko‘rinadi |
| **Kirish** yoki Enter | Archa giperfazoga otiladi. Maydon bo‘sh qolsa, forma silkinadi. |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. 7 va undan katta bo‘lsa, forma ham o‘tkazib yuboriladi. |
| `lang` | `uz` bo‘lsa, forma o‘zbekcha chiqadi |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Shakl almashinuvi** (`morph.js`): GLSL va JavaScript uchun yozilgan bitta formula hamma narsani disk va archa konusi orasida ko‘chiradi.
- **Yulduz changi** (`stardust.js`, `galaxy.js`): har bir zarraning ikkita joyi bor: biri galaktikada, biri archa shoxida.
- **Sovg‘alar va sayyoralar** (`gifts.js`): tez uchgan sovg‘a bir nechta xira nusxada chiziladi va harakatda xiralashgandek ko‘rinadi.
- **Forma** (`panel.js`, `fields.js`): neon hoshiyalar va oltin tugma, ikkalasini ham shader chizadi.
- **Koinot** (`sky.js`, `warp.js`): Somon yo‘li, tumanliklar va giperfazodagi yulduz izlari.
- **Yozish**: 3D forma ustida shaffof, haqiqiy HTML maydonlar turadi, shuning uchun yozish, Tab va Enter odatdagidek ishlaydi.
- **Kamera effekti** (`engine.js`): yorug‘lik taralishi va rang berish renderdan keyin qo‘shiladi.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
