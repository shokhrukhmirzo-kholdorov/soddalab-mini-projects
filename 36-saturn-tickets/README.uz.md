# 36 Saturnga ikkita chipta

[English](README.md)

[![Saturnga ikkita chipta](preview.jpg)](https://lab.soddalab.uz/36-saturn-tickets/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/36-saturn-tickets/?lang=uz)**

Kinodan ikkita joy oling va filmdagi sayyoraga uching. Seansni tanlang, 3D zaldagi 48 ta kreslodan to‘rttagachasini belgilang yoki «Yonma-yon» eng yaxshi bo‘sh juftni o‘zi topsin. Tasdiqlasangiz, ekran parchalanadi, kreslolar undan uchib o‘tib, Saturn halqalari ostiga qo‘nadi va chiptangiz tayyor bo‘ladi. Kinoteatr, film va narxlar namunaviy: to‘lov olinmaydi, hech narsa yuborilmaydi va saqlanmaydi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, buyurtma sizniki bo‘ladi.

| Harakat | Natija |
|---|---|
| Seansni bosish | Shu seansning zali ochiladi |
| Zaldagi kresloni bosish | Joy tanlanadi yoki bo‘shatiladi, ko‘pi bilan to‘rtta |
| Zal sxemasidagi joyni bosish | Xuddi shunday; telefonda sxema tugma bilan ochiladi |
| Sxemada strelkalar | Joydan joyga o‘tish |
| **Yonma-yon** | Markazga eng yaqin bo‘sh juftni topadi |
| **Tozalash** | Tanlangan joylarning hammasini bo‘shatadi |
| **Ikkisini olish**, keyin **Tasdiqlash** | Ekran ochiladi va parvoz boshlanadi |
| **Joyni o‘zgartirish** | Zalga qaytaradi |
| **Yangi chipta** | Boshidan boshlaydi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Holat** (`state.js`): namoyish faqat vaqtdan hisoblanadi. Birinchi tegishdan keyin buyurtma mehmonga ergashadi, 25 soniya tinchlikdan so‘ng namoyish qaytadi.
- **Joylar** (`seats.js`, `armchair.js`): 48 ta kreslo bitta shakldan ko‘paytiriladi; 3D zal va HTML sxema bitta ro‘yxatni o‘qiydi.
- **Ekran** (`screen.js`, `projector.js`): film shader ichida chiziladi, keyin ekran parchalanib yo‘l ochadi.
- **Parvoz** (`flight.js`): tanlangan kreslolar bitta yo‘l bo‘ylab uchib, yonma-yon qo‘nadi.
- **Saturn** (`sky.js`, `planet.js`): sayyora va halqalari osmon shaderida nur izlab chiziladi, bir-biriga soya ham tashlaydi; ostidagi yer sirti shovqindan quriladi.
- **Panel** (`ui.js`, `text.js`): ekran o‘quvchi dasturlar uchun nomlangan haqiqiy HTML, ikki tilda.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
