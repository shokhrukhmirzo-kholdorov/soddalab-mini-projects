# 51 Qog‘oz qish

[English](README.md)

[![Qog‘oz qish](preview.jpg)](https://lab.soddalab.uz/51-paper-winter/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/51-paper-winter/?lang=uz)**

Bitta qog‘oz varaq egiladi, taxlanadi va yoyilib, tog‘lari, archalari va chirog‘i yoniq uylari bor qishki qishloqqa aylanadi. Uning oldida qog‘ozdan kirish formasi ochiladi. **Kirish** tugmasini bosing: qizil lenta sizni kutib oladi, varaq esa buklanib turnaga aylanadi, qor ustida uchib qaytadi va yana varaq bo‘ladi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

Bu namoyish formasi. Yozganlaringiz hech qayerga yuborilmaydi va saqlanmaydi, lekin baribir haqiqiy parolingizni yozmang.

## Boshqarish

| Harakat | Natija |
|---|---|
| Sichqonchani surish | Kamera biroz siljiydi |
| Ikki maydonga yozish | Matn qog‘oz tasmalarda yashil siyohda ko‘rinadi |
| **Kirish** yoki Enter | Forma buklanadi, lenta ochiladi va qog‘oz turna uchadi. Maydon bo‘sh qolsa, forma silkinadi. |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. 8.45 va undan katta bo‘lsa, forma ham o‘tkazib yuboriladi. |
| `lang` | `uz` bo‘lsa, forma va tabrik yozuvi o‘zbekcha chiqadi |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Qog‘oz** (`paper.js`): tolalar, g‘ijimlar va oltin tomirlarni videokarta bir marta chizadi, keyin ular hamma yuzada ishlatiladi.
- **Varaq va turna** (`sheet.js`, `crane.js`): varaq o‘raladi, taxlanadi va diagonal bo‘yicha buklanadi; turna aynan taxlangan varaq shaklidan ochiladi va oxirida yana shu shaklga buklanadi.
- **Qishloq** (`village.js`, `terrain.js`, `ridges.js`): yer garmonga o‘xshab qatorma-qator ochiladi, keyin uning ustida tog‘lar, uylar va archalar yoyiladi.
- **Shoxlar va qor parchalari** (`branches.js`, `main.js`): qizil gulli olxo‘ri shoxlari manzarani hoshiyalaydi, qirqilgan qor parchalari esa forma va lenta orqasidan tushadi va yozuvni to‘smaydi (`behind.js`).
- **Vaqt** (`timeline.js`): varaq, turna va kamera holati faqat vaqtga bog‘liq, shuning uchun davr sakramasdan yopiladi.
- **Forma** (`form.js`, `text.js`): uchlari buklangan ikkita tasma, qizil tugma va hajmli harfli lenta.
- **Yozish**: 3D forma ustida shaffof, haqiqiy HTML maydonlar turadi, shuning uchun yozish, Tab va Enter odatdagidek ishlaydi.
- **Kamera effekti** (`engine.js`): fokus chuqurligi, yorug‘lik taralishi va rang berish renderdan keyin qo‘shiladi.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
