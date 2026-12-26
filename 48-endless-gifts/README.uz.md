# 48 Cheksiz sovg‘alar

[English](README.md)

[![Cheksiz sovg‘alar](preview.jpg)](https://lab.soddalab.uz/48-endless-gifts/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/48-endless-gifts/?lang=uz)**

Sovg‘a qutisi ochiladi, ichidan kichikrog‘i, undan esa yana ham kichik oltin quti uchib chiqadi. Birinchi ikkita quti yoyilib, kirish formasining maydonlariga aylanadi. **Kirish** tugmasini bosing: oltin quti ochiladi, ichida esa butun boshli qorli qishloq bor, archasi yonib turadi, poyezdi yuradi. Keyin navbatdagi sovg‘a keladi va hammasi qaytadan boshlanadi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

Bu namoyish formasi. Yozganlaringiz hech qayerga yuborilmaydi va saqlanmaydi, lekin baribir haqiqiy parolingizni yozmang.

## Boshqarish

| Harakat | Natija |
|---|---|
| Sichqonchani surish | Kamera biroz siljiydi |
| Ikki maydonga yozish | Matn ochiq qutilar ichida ko‘rinadi |
| **Kirish** yoki Enter | Oltin quti ochiladi va ichidagi qishloq ko‘rinadi. Maydon bo‘sh qolsa, forma silkinadi. |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. 9.7 va undan katta bo‘lsa, forma ham o‘tkazib yuboriladi. |
| `lang` | `uz` bo‘lsa, forma va tabrik yozuvi o‘zbekcha chiqadi |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Sovg‘alar** (`gifts.js`, `ribbon.js`): yashil va pushti quti birin-ketin ochiladi, cho‘ziladi va ikkita maydonga aylanadi. Lentalar uchib ketayotganda egilib, hilpiraydi.
- **Forma** (`form.js`, `text.js`): oltin qisqichli tayyor maydonlar, bantli qizil tugma va atrofida suzib yurgan kichik sovg‘alar.
- **Oltin quti** (`box.js`, `decor.js`): tugma ostida kutib turadi, keyin o‘rtaga sakrab chiqib ochiladi.
- **Qishloq** (`village.js`, `train.js`): derazalari yonib turgan yog‘och uylar, ko‘prik, chiroqlarga to‘la archa va bug‘ chiqarib aylanadigan poyezd.
- **Osmon va tog‘lar** (`sky.js`, `nature.js`): bulutlar, past turgan quyosh, qorli cho‘qqilar va archalar.
- **Yulduzlar va oltin chang** (`decor.js`, `particles.js`, `behind.js`): chang bir qutidan keyingisiga uchadi, yulduzlar esa atrofida aylanadi. Yulduzlar tabrik yozuvini to‘smaydi, uning orqasidan o‘tadi.
- **Yozish**: 3D forma ustida shaffof, haqiqiy HTML maydonlar turadi, shuning uchun yozish, Tab va Enter odatdagidek ishlaydi.
- **Kamera effekti** (`engine.js`): fokus chuqurligi, yorug‘lik taralishi va rang berish renderdan keyin qo‘shiladi.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
