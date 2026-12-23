# 17 Bilakdagi koinot

[English](README.md)

[![Bilakdagi koinot](preview.jpg)](https://lab.soddalab.uz/17-wrist-universe/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/17-wrist-universe/?lang=uz)**

Qo‘l soatingizni koinotda yig‘asiz. Sayyoralardek aylanayotgan g‘ildiraklar mexanizmga birlashadi, quyoshdan oqqan eritma korpusga aylanadi, sayyoradan kesilgan disk siferblat bo‘ladi, o‘ralgan charm esa tasma bo‘lib yoziladi. Tayyor soat atrofida kichik oy aylanadi, millar qurilmangiz vaqtini ko‘rsatishi mumkin. Butun model bitta havolaga sig‘adi: nusxalab, keyin xuddi shu soatni ochasiz. Narxlar namunaviy. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, har qadam sizni kutadi.

| Harakat | Natija |
|---|---|
| **Mexanizmni yig‘ish** paytida sahnani yoki surgichni surish | G‘ildiraklar birlashadi |
| **Korpus**, **Siferblat**, **Tasma** | Material tanlanadi; soat va narx o‘zgaradi |
| **Tasmani tortish** paytida sahnani yoki surgichni surish | Tasma yoziladi |
| Tayyor soatni surish | Soat istalgan tomonga buriladi |
| Sahnada strelkalar | Xuddi shu harakatlar sichqonchasiz |
| **Qurilmangiz vaqti** | Millar qurilmangiz vaqtini ko‘rsatadi |
| **Havolani nusxalash** | Aynan shu soatni ochadigan havola nusxalanadi |
| **Boshidan** | Qaytadan boshlaydi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Hikoya vaqti** (`controls.js`, `script.js`): kamera, soat va panel bitta vaqt chizig‘idan yuradi.
- **Mexanizm** (`movement.js`): g‘ildirak tishlari haqiqiy sonda, markaziy uzatma aniq 60 ga 1 nisbat beradi.
- **Siferblat** (`dial.js`, `sky.js`): disk sayyoradan kesiladi, tosh naqshi uning ichida ham davom etadi.
- **Korpus** (`casing.js`, `molten-stream.js`): ikki eritma oqimi chetdan aylanib, tanlangan metallga aylanadi.
- **Tasma** (`strap.js`): o‘ramdan halqaga o‘tganda uzunligi saqlanadi.
- **Tanlov** (`choice.js`, `data.js`): yangi material to‘lqin bo‘lib yoyiladi; narx va havola bitta jadvaldan olinadi.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
