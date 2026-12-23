# 15 Grafik ustida poyga

[English](README.md)

[![Grafik ustida poyga](preview.jpg)](https://lab.soddalab.uz/15-racing-on-the-graph/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/15-racing-on-the-graph/?lang=uz)**

Tezlik grafigi tog‘lar orasida yo‘lga aylanadi va uning ustida ikki poyga mashinasi yuradi. Mashina tezlashgan joyda yo‘l ko‘tariladi, tormozlagan joyda pastlaydi, shuning uchun ikki haydovchi orasidagi farq har bir metrda ko‘rinadi. Tormoz bosimini o‘zgartirsangiz, butun aylana qayta hisoblanadi. Aylanalar namunaviy: hech narsa yuborilmaydi va saqlanmaydi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, har bir qadam sizni kutadi.

| Harakat | Natija |
|---|---|
| Jadvaldan **A haydovchi** yoki **B haydovchi**ni tanlash | Birinchi bo‘lib o‘sha mashina yuradi |
| **Tezlikni ochish** | Yassi chiziq yo‘l bo‘lib ko‘tariladi |
| **Tormozni bosish** | Burilishda yo‘l pastlaydi |
| **Tormoz bosimi** surgichi | Tezlik, aylana vaqti va natijani qayta hisoblaydi |
| **A ni qo‘shish** yoki **B ni qo‘shish** | Ikkinchi haydovchi uchun parallel yo‘l ochiladi |
| **700 metrda to‘xtatish** | Shu nuqtadagi farqni o‘lchaydi |
| Grafikda yoki yo‘lda surish | Masofa kursorini siljitadi |
| **Finishga o‘tish** | Butun aylanada kim oldinda ekanini ko‘rsatadi |
| **Yana bir aylana**, **Boshidan** | Qaytadan boshlaydi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Telemetriya** (`data.js`): ikki aylana uchun masofa bo‘yicha tezlik; vaqt, tormoz va yo‘l balandligi shundan chiqadi.
- **Yo‘l** (`road.js`): yo‘l sirti, mashinalar va o‘lchov chizig‘ini bitta formula joylashtiradi.
- **Mashina** (`car-body.js`, `car.js`): kuzov silliq hajmdan to‘rga aylanadi, bo‘yoq, karbon va oynani shader chizadi.
- **Grafik** (`graph.js`): tepada tezlik, pastda tormoz bosimi bo‘lgan SVG, kursori yo‘l bilan bitta.
- **Effektlar** (`effect.js`): marra halqasi, oltin o‘lchov chizig‘i, teng masofalar orasidagi iplar va tormoz tutuni.
- **Holat** (`state.js`, `dragging.js`): mehmon tanlovlari va to‘g‘ridan-to‘g‘ri 3D yo‘lda surish.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
