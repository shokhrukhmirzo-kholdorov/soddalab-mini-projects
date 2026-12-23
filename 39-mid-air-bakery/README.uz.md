# 39 Havoda pishgan shirinlik

[English](README.md)

[![Havoda pishgan shirinlik](preview.jpg)](https://lab.soddalab.uz/39-mid-air-bakery/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/39-mid-air-bakery/?lang=uz)**

Malina, pista kremi va suyuq shokolad havoda aylanib, o‘zidan makaron pishiradi. Har bir ta’m o‘zicha qo‘shiladi: malina bosiladi, krem aylantiriladi, shokolad bosib turib quyiladi. Shirinliklar sovg‘a qutisiga joylashadi, tabrigingiz kartochkada ko‘rinadi, atlas tasma o‘zi bog‘lanadi. Buyurtma namunaviy: hech narsa yuborilmaydi va saqlanmaydi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, quti sizniki bo‘ladi.

| Harakat | Natija |
|---|---|
| Paneldagi **+** va **−** | Shu ta’mdagi shirinlikni qo‘shadi yoki olib tashlaydi, jami oltita |
| Malinani bosish | Malinali shirinlik qo‘shiladi |
| Pista kremi ustida surish | Krem aylanadi va shirinlik tayyor bo‘ladi |
| Shokolad tanlanganda bosib turish | Shokolad quyiladi va shirinlik tayyor bo‘ladi |
| Paneldagi to‘la o‘rinni bosish | O‘sha shirinlik olinadi |
| **Qutiga joylash** | Shirinliklar o‘z o‘rniga tushadi |
| Tabrik maydoniga yozish | Matn kartochkada ko‘rinadi |
| **Tasmani bog‘lash** yoki tasmani bosish | Quti yopilib, bant bog‘lanadi; yana bosilsa yechiladi |
| Sahnada Enter, probel va strelkalar | Xuddi shu qadamlar sichqonchasiz |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Holat** (`state.js`): namoyish faqat vaqtdan hisoblanadi. Mehmon aralashsa, quti turgan holida unikiga aylanadi va tasvir silliq ergashadi.
- **Makaronlar** (`macaron.js`, `geo.js`): qobiq, krem, malina, yong‘oq va shokolad bo‘laklari formulalardan quriladi, har bir shirinlik istalgan payt yig‘iladi yoki tarqaladi.
- **Girdoblar** (`vortex.js`): malina girdobi, pistaning qo‘sh spirali va shokolad tasmasi quti atrofida yig‘iladi.
- **Materiallar** (`materials.js`): bodom qobig‘idan atlas va mato naqshli qog‘ozgacha hamma qattiq jismni bitta shader chizadi.
- **Tabrik kartochkasi** (`greeting-card.js`): matn kartochkaga moslanadi, uzun so‘z bo‘linadi, emoji butun qoladi.
- **Panel** (`panel.js`): haqiqiy HTML, 3D sahna bilan bitta holatdan chiziladi.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
