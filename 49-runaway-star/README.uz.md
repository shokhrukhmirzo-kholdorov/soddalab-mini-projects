# 49 Qochgan yulduzcha

[English](README.md)

[![Qochgan yulduzcha](preview.jpg)](https://lab.soddalab.uz/49-runaway-star/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/49-runaway-star/?lang=uz)**

Oltin yulduzcha kod satridan sakrab chiqadi, havoda suzib turgan orol atrofida uchadi va yo‘l-yo‘lakay archa quradi. Ikki shisha qavs ko‘tarilib, kirish formasini o‘rab turadi. **Kirish** tugmasini bosing: yulduzcha archa uchida charaqlab ketadi va osmonda mushaklar otiladi. Keyin u archani yig‘ishtirib, kod satridagi joyiga qaytadi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

Bu namoyish formasi. Yozganlaringiz hech qayerga yuborilmaydi va saqlanmaydi, lekin baribir haqiqiy parolingizni yozmang.

## Boshqarish

| Harakat | Natija |
|---|---|
| Sichqonchani surish | Kamera biroz siljiydi |
| Ikki maydonga yozish | Matn shisha maydonlarda ko‘rinadi |
| **Kirish** yoki Enter | Yulduzcha charaqlaydi, archa chiroqlari yonadi va mushaklar otiladi. Maydon bo‘sh qolsa, forma silkinadi. |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. 7.45 va undan katta bo‘lsa, forma ham o‘tkazib yuboriladi. |
| `lang` | `uz` bo‘lsa, forma va tabrik yozuvi o‘zbekcha chiqadi |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Yulduzcha va yo‘li** (`code.js`, `path.js`): ikkita egri chiziq kod satridan archa uchiga va orqaga olib boradi. Izning har bir nuqtasi qachon paydo bo‘lganini biladi, shuning uchun o‘zi yonib, o‘zi so‘nadi.
- **Kod satri va qavslar** (`code.js`): satr qoramtir shisha plitaga chizilgan; qavslar pastdan yuqoriga o‘sadigan shisha naychalar.
- **Archa** (`island.js`): shoxlari kod bilan yasaladi. Yonib turgan chegara yulduzchaga ergashadi va archaning faqat qurilgan qismini ko‘rsatadi.
- **Orol va osmon** (`island.js`, `sky.js`): qoya, qor, sumalaklar, kraterli oy, tog‘lar va bulut dengizi shovqin funksiyalari bilan yasalgan.
- **Uchqunlar** (`sparks.js`): bir necha ming uchqun, har birining tug‘ilish vaqti, joyi va tezligi bor. Ular videokartada harakatlanadi va faqat vaqtga bog‘liq.
- **Forma** (`fields.js`, `main.js`): iliq hoshiyali qoramtir shishaga chizilgan matn va oltin tugma.
- **Yozish**: 3D forma ustida shaffof, haqiqiy HTML maydonlar turadi, shuning uchun yozish, Tab va Enter odatdagidek ishlaydi.
- **Kamera effekti** (`engine.js`): fokus chuqurligi, yorug‘lik taralishi va rang berish renderdan keyin qo‘shiladi.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
