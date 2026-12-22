# 09 Muzlab qolgan vaqt

[English](README.md)

[![Muzlab qolgan vaqt](preview.jpg)](https://lab.soddalab.uz/09-frozen-clock/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/09-frozen-clock/?lang=uz)**

Tilla astronomik soat 11:58 da muzlab qolgan: gardishini muz bosgan, mushaklar osmonda qotib turibdi. Soat millari uchib chiqib, kirish formasini chizadi. **Kirish** tugmasini bosing: yarim tun bo‘ladi, muz yoriladi va osmonda “2027” yonadi. Keyin vaqt orqaga yurib, yana muzlaydi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

Bu namoyish formasi. Yozganlaringiz hech qayerga yuborilmaydi va saqlanmaydi, lekin baribir haqiqiy parolingizni yozmang.

## Boshqarish

| Harakat | Natija |
|---|---|
| Sichqonchani surish | Kamera biroz siljiydi |
| Ikki maydonga yozish | Matn to‘q shishada ko‘rinadi |
| **Kirish** yoki Enter | Yarim tun bo‘ladi va muz yoriladi. Maydon bo‘sh qolsa, forma silkinadi. |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. 8 va undan katta bo‘lsa, forma ham o‘tkazib yuboriladi. |
| `lang` | `uz` bo‘lsa, forma o‘zbekcha chiqadi |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Vaqt jadvali** (`timeline.js`): sahnani bir nechta soat boshqaradi: biri dunyo, biri mexanizm, biri muz uchun.
- **Soat** (`clock.js`): g‘ildiraklar tishlari bir-biriga tushadigan qilib yasaladi; siferblat, oy fazalari va millar ham kod bilan qurilgan.
- **Muz** (`ice.js`, `crystal.js`): qaytishda har bir parcha o‘sha yo‘ldan chiqqan joyiga uchib boradi.
- **Uchqunlar** (`sparks.js`): mushaklar, tilla izlar va “2027”, hammasi faqat vaqtdan hisoblanadi.
- **Manzara** (`landscape.js`, `branches.js`, `nature.js`): oydin tog‘lar, o‘rmon va sahnani haqiqatan aks ettiradigan muzlagan ko‘l.
- **Yozish**: 3D forma ustida shaffof, haqiqiy HTML maydonlar turadi, shuning uchun yozish, Tab va Enter odatdagidek ishlaydi.
- **Kamera effekti** (`engine.js`): fokus chuqurligi, yorug‘lik taralishi va rang berish renderdan keyin qo‘shiladi.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
