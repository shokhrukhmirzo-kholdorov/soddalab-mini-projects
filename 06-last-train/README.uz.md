# 06 So‘nggi poyezd

[English](README.md)

[![So‘nggi poyezd](preview.jpg)](https://lab.soddalab.uz/06-last-train/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/06-last-train/?lang=uz)**

Oydin kechada parovoz qorli tog‘ bekatiga kirib keladi. Kirish formasi uning o‘zida: maydonlar ikki vagonda, tugma esa parovoz peshonasida. **Kirish** tugmasini bosing: poyezd toshko‘prikdan o‘tib, 2027 yozilgan oltin tunnelga kirib ketadi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

Bu namoyish formasi. Yozganlaringiz hech qayerga yuborilmaydi va saqlanmaydi, lekin baribir haqiqiy parolingizni yozmang.

## Boshqarish

| Harakat | Natija |
|---|---|
| Sichqonchani surish | Kamera biroz siljiydi |
| Ikki maydonga yozish | Matn vagonlarda ko‘rinadi |
| **Kirish** yoki Enter | Poyezd jo‘naydi. Maydon bo‘sh qolsa, forma silkinadi. |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. 10 va undan katta bo‘lsa, forma ham o‘tkazib yuboriladi. |
| `lang` | `uz` bo‘lsa, forma o‘zbekcha chiqadi |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Harakat** (`motion.js`): poyezd, vagonlar va kamera faqat vaqtga bog‘liq, takrorlanish boshlanadigan joyni esa tunnel nuri yashiradi.
- **Poyezd** (`locomotive.js`, `carriage.js`, `kit.js`, `materials.js`): bir xil materialli mayda bo‘laklar bitta meshga birlashtiriladi, shunda chizish tez bo‘ladi.
- **Bekat va yo‘l** (`station.js`, `railway.js`, `tunnel.js`, `ground.js`): fonuslar, ho‘l tosh, ravoqli ko‘prik va xarsangtoshli tunnel.
- **Osmon** (`sky.js`): bulutlar dengizini shader uning ichidan qadamma-qadam o‘tib chizadi.
- **Tutun va uchqunlar** (`particles.js`): bug‘, tutun va cho‘g‘lar faqat vaqtdan hisoblanadi.
- **Yozish**: 3D forma ustida shaffof, haqiqiy HTML maydonlar turadi, shuning uchun yozish, Tab va Enter odatdagidek ishlaydi.
- **Kamera effekti** (`engine.js`): fokus chuqurligi, yorug‘lik taralishi va rang berish renderdan keyin qo‘shiladi.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
