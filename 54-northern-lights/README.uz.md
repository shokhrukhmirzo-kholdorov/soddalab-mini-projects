# 54 Shimol yog‘dusi

[English](README.md)

[![Shimol yog‘dusi](preview.jpg)](https://lab.soddalab.uz/54-northern-lights/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/54-northern-lights/?lang=uz)**

Tungi ko‘l shimol yog‘dusi ostida muzlaydi. Osmondan ikki yorug‘lik tasmasi quyilib tushadi va muz ustida kirish formasini chizadi. **Kirish** tugmasini bosing: ko‘l bo‘ylab yashil yo‘l yonadi va tog‘lar orasidan quyosh chiqadi. Keyin muz eriydi va tun qaytadan boshlanadi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

Bu namoyish formasi. Yozganlaringiz hech qayerga yuborilmaydi va saqlanmaydi, lekin baribir haqiqiy parolingizni yozmang.

## Boshqarish

| Harakat | Natija |
|---|---|
| Sichqonchani surish | Kamera biroz siljiydi |
| Ikki maydonga yozish | Matn yorug‘ kapsulalar ichida ko‘rinadi |
| **Kirish** yoki Enter | Muz ustidan tong tomon yashil yo‘l yonadi. Maydon bo‘sh qolsa, forma silkinadi. |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. 7.45 va undan katta bo‘lsa, forma ham o‘tkazib yuboriladi. |
| `lang` | `uz` bo‘lsa, forma va tabrik yozuvi o‘zbekcha chiqadi |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Yog‘du** (`aurora.js`): burma yorug‘lik pardalari alohida teksturaga chiziladi, osmon ham, muz ham undan foydalanadi.
- **Ko‘l** (`lake.js`): suv siljib boradigan chegara ortidan muzga aylanadi. Muzda bir necha qatlam yoriq, paporotnikka o‘xshash qirov va butun sahnaning xira aksi bor.
- **Tog‘lar** (`mountains.js`): relyef boshida bir marta eroziya formulasi bilan hisoblanadi va panorama qilib saqlanadi: biri keng ekran uchun, biri baland ekran uchun.
- **Qirg‘oq** (`shore.js`, `nature.js`): derazalari yonib turgan qizil yog‘och uycha, archalar va qor.
- **Formaning chizilishi** (`strokes.js`): yorug‘lik egri chiziq bo‘ylab quyiladi, keyin ikki kapsulani aylanib chiqadi.
- **Forma** (`fields.js`, `labels.js`): qoramtir shishaga tizimning sodda shrifti bilan chizilgan matn.
- **Yozish**: 3D forma ustida shaffof, haqiqiy HTML maydonlar turadi, shuning uchun yozish, Tab va Enter odatdagidek ishlaydi.
- **Kamera effekti** (`engine.js`): yorug‘lik taralishi va rang berish renderdan keyin qo‘shiladi.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
