# 46 Soya archa

[English](README.md)

[![Soya archa](preview.jpg)](https://lab.soddalab.uz/46-shadow-tree/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/46-shadow-tree/?lang=uz)**

Devor oldida tilla parchalar, shisha sharlar, yulduzlar va sovg‘alar osilib turibdi, ularning soyasi esa archa. Poldan tilla chiziq yugurib o‘tib, kirish formasini chizadi. **Kirish** tugmasini bosing: bezaklar aylanib yig‘ilib, haqiqiy archaga aylanadi va uning soyasi devorga “2027” deb yozadi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

Bu namoyish formasi. Yozganlaringiz hech qayerga yuborilmaydi va saqlanmaydi, lekin baribir haqiqiy parolingizni yozmang.

## Boshqarish

| Harakat | Natija |
|---|---|
| Sichqonchani surish | Kamera biroz siljiydi |
| Ikki maydonga yozish | Matn och rangli maydonlarda ko‘rinadi |
| **Kirish** yoki Enter | Bezaklar archaga yig‘iladi. Maydon bo‘sh qolsa, forma silkinadi. |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. 8 va undan katta bo‘lsa, forma ham o‘tkazib yuboriladi. |
| `lang` | `uz` bo‘lsa, forma o‘zbekcha chiqadi |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Soya** (`shadow.js`): archa va “2027” bir marta kichik kanvasga chizilib, masofa maydoniga aylantiriladi. Shuning uchun bitta tekstura ham aniq, ham yumshoq chet beradi.
- **Devor va pol** (`room.js`): devor bu soyani o‘z shaderida chizadi va bezaklarning haqiqiy soyasi bilan qo‘shadi. Silliq pol sahnani haqiqatan aks ettiradi.
- **Bezaklar** (`ornaments.js`, `shapes.js`): 49 bezakning har birida uchta joy bor: bulutda, forma atrofida yoki kadr tepasida va archada. Ular shu joylar orasida egri yo‘l bo‘ylab uchadi.
- **Tilla nur** (`sparks.js`): poldagi iz, forma hoshiyalari, archa atrofidagi nur tolalari va uchqunlar, hammasi faqat vaqtdan hisoblanadi.
- **Chang va yog‘du** (`nature.js`): nurdagi mayda zarralar va yumshoq chaqnashlar.
- **Yozish**: 3D forma ustida shaffof, haqiqiy HTML maydonlar turadi, shuning uchun yozish, Tab va Enter odatdagidek ishlaydi.
- **Kamera effekti** (`engine.js`): fokus chuqurligi, yorug‘lik taralishi va rang berish renderdan keyin qo‘shiladi.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
