# 19 Teleskop ichida qidiruv

[English](README.md)

[![Teleskop ichida qidiruv](preview.jpg)](https://lab.soddalab.uz/19-telescope-search/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/19-telescope-search/?lang=uz)**

Ikki harf yozasiz va tungi sahro ustidagi katta jez linza ichida sayyoralar, yo‘ldoshlar, yulduzlar va galaktikalar yig‘iladi. Bittasini tanlasangiz, linza portalga aylanadi: Saturnga uchib, silliq halqalari alohida muz bo‘laklariga ajralguncha yaqinlashasiz. Keyin natija rasadxona stoliga o‘yma disk va ma’lumotlar bilan tushadi. Qiymatlar yaxlitlangan, ko‘rinish kompyuterda chizilgan. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, qidiruv sizni kutadi.

| Harakat | Natija |
|---|---|
| Qidiruv maydoniga yozish yoki avval `/` ni bosish | Mos jismlar linzada ko‘rinadi |
| Yuqori va past strelkalar yoki jismni bosish | Natija tanlanadi |
| Enter yoki tanlangan jismni yana bosish | O‘sha yerga uchadi |
| Surgich, **+** va **−**, g‘ildirak yoki ikki barmoq | Yaqinlashadi yoki uzoqlashadi |
| **Natijani stolga olish** | Ma’lumotli karta ochiladi |
| Jez halqani soat miliga teskari sudrash yoki **Qidiruvga qaytish** | Sahroga qaytadi |
| `Esc` | Matnni tozalaydi yoki orqaga qaytadi |
| Yuqoridagi **English** | Tilni almashtiradi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Katalog** (`catalog.js`): kichik atlas, qidiruv o‘zbekcha va inglizcha nomlarni taniydi.
- **Jismlar** (`bodies.js`, `body-shader.js`): sayyora, yulduz, galaktika va tumanliklarni bitta shaderlar oilasi chizadi.
- **Halqalar** (`space.js`, `ice.js`): silliq tasmadan alohida qirrali muz bo‘laklarigacha.
- **Linza** (`lens.js`): quyma jez halqa, oynasida ikkinchi sahna portal bo‘lib ko‘rinadi.
- **Yo‘l** (`path.js`): sahrodan stolgacha parvoz faqat vaqt funksiyalaridan iborat.
- **Orqa fondagi ish** (`background.js`): og‘ir materiallar sahifa ochilgach, kadrlar orasida tayyorlanadi.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
