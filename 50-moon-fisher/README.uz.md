# 50 Oydagi baliqchi

[English](README.md)

[![Oydagi baliqchi](preview.jpg)](https://lab.soddalab.uz/50-moon-fisher/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/50-moon-fisher/?lang=uz)**

Kigizdan tikilgan qorbobo kigiz oyda o‘tirib, bulutlar dengizidan baliq ovlaydi. Qarmoq ipi siltanadi va pastdan kigizdan tikilgan kirish formasi chiqadi. **Kirish** tugmasini bosing: forma pastga tushib ketadi, qorbobo qarmoqni yana tashlaydi va tabrik yozilgan oltin yulduzni tortib chiqaradi. Keyin ov boshidan boshlanadi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

Bu namoyish formasi. Yozganlaringiz hech qayerga yuborilmaydi va saqlanmaydi, lekin baribir haqiqiy parolingizni yozmang.

## Boshqarish

| Harakat | Natija |
|---|---|
| Sichqonchani surish | Kamera biroz siljiydi |
| Ikki maydonga yozish | Matn ko‘k kigiz panellarda ko‘rinadi |
| **Kirish** yoki Enter | Forma pastga tushadi, o‘rniga oltin yulduz chiqadi. Maydon bo‘sh qolsa, forma silkinadi. |
| Bosish | O‘sha joydan oltin uchqunlar sachraydi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. 8.65 va undan katta bo‘lsa, forma ham o‘tkazib yuboriladi. |
| `lang` | `uz` bo‘lsa, forma va tabrik yozuvi o‘zbekcha chiqadi |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Kigiz** (`felt.js`): mayin yuzasi kod bilan chizilgan, chetlarida minglab mayda tuklar bor, choklar esa shakl chetidan yuradi.
- **Oy va qorbobo** (`moon.js`, `fisher.js`): ichi to‘ldirilgan yarim oy hamda to‘qilgan qalpoqli, sharfli va yuz ifodasi o‘zgaradigan qorbobo; qo‘llari doim qarmoqni ushlab turadi.
- **Qarmoq va ip** (`main.js`, `utils.js`): qarmoq yuk ostida egiladi, ip esa har kadrda qayta egiladigan ingichka naycha.
- **Bulutlar dengizi** (`clouds.js`): yumshoq bulut uyumlari, qora suvdagi oltin halqalar va tungi osmondagi yulduzlar.
- **Uchqun va yorug‘lik** (`sparks.js`, `beams.js`): tomchilar, sachrashlar, katta yulduz, uning orqasidagi nurlar va pastdagi oltin yorug‘lik halqasi.
- **Forma** (`form.js`): ikkita kigiz panel va oltin tugma kalta iplarda birin-ketin osilib turadi.
- **Yozish**: 3D forma ustida shaffof, haqiqiy HTML maydonlar turadi, shuning uchun yozish, Tab va Enter odatdagidek ishlaydi.
- **Kamera effekti** (`engine.js`): fokus chuqurligi, yorug‘lik taralishi va rang berish renderdan keyin qo‘shiladi.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
