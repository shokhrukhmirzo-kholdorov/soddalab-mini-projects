# 08 Shisha shar

[English](README.md)

[![Shisha shar](preview.jpg)](https://lab.soddalab.uz/08-snow-globe/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/08-snow-globe/?lang=uz)**

Shisha shar ichida butun bir qishloq bor: tog‘, viaduk va parovoz. Qor yig‘ilib, kirish formasini hosil qiladi. **Kirish** tugmasini bosing: kamera shisha orqali ichkariga sho‘ng‘iydi, tungi qishloq ko‘chasidan uchib o‘tadi va do‘kon vitrinasida to‘xtaydi. U yerda o‘sha sharning o‘zi turibdi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

Bu namoyish formasi. Yozganlaringiz hech qayerga yuborilmaydi va saqlanmaydi, lekin baribir haqiqiy parolingizni yozmang.

## Boshqarish

| Harakat | Natija |
|---|---|
| Sichqonchani surish | Kamera biroz siljiydi |
| Ikki maydonga yozish | Matn qirovli shishada ko‘rinadi |
| **Kirish** yoki Enter | Kamera shar ichiga sho‘ng‘iydi. Maydon bo‘sh qolsa, forma silkinadi. |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. 10 va undan katta bo‘lsa, forma ham o‘tkazib yuboriladi. |
| `lang` | `uz` bo‘lsa, forma o‘zbekcha chiqadi |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Shar** (`globe.js`, `snow.js`): shisha cheti qorong‘i va nurni sindiradi, ichidagi qor esa formani chizadi.
- **Qishloq** (`world.js`, `house.js`, `train.js`, `kit.js`): uylar, cherkov, viaduk va poyezd mayda bo‘laklardan yig‘ilgan va bitta materialdan foydalanadi.
- **Sho‘ng‘ish** (`blizzard.js`): bir sahna ikkinchisiga almashadigan lahzani oq bo‘ron yashiradi.
- **Ko‘cha va do‘kon** (`street.js`, `shop.js`, `interior.js`): ho‘l toshlar chiroqlarni aks ettiradi, uzoqdagi qishloq esa o‘sha geometriyaning kattalashtirilgan nusxasi.
- **Forma** (`field.js`, `fields.js`): qorli hoshiyali qirov shisha va oltin tugma.
- **Yozish**: 3D forma ustida shaffof, haqiqiy HTML maydonlar turadi, shuning uchun yozish, Tab va Enter odatdagidek ishlaydi.
- **Kamera effekti** (`engine.js`): fokus chuqurligi, yorug‘lik taralishi va rang berish renderdan keyin qo‘shiladi.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
