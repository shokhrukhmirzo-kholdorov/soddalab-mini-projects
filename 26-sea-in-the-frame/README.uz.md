# 26 Kadrdan chiqib ketgan dengiz

[English](README.md)

[![Kadrdan chiqib ketgan dengiz](preview.jpg)](https://lab.soddalab.uz/26-sea-in-the-frame/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/26-sea-in-the-frame/?lang=uz)**

Haqiqiy kinotasmalardan yasalgan suratga olish doskasi. Har bir sahna kartasida jonli dengiz bor: kartani sudrasangiz, suv ortda qolib, kadr chetidan to‘kiladi. Montaj mas’ulini tanlang, ovozni tasdiqlang va montajni tugating, shunda tasmaning ikki uchi ulanadi. Tayyor sahna proyektorda ko‘rsatiladi, mayoq nuri ekrandan tashqariga chiqadi. Sahnalar va odamlar namunaviy: hech narsa yuborilmaydi va saqlanmaydi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, doska turgan holida sizniki bo‘ladi. 25 soniya tegilmasa, namoyish qaytadi.

| Harakat | Natija |
|---|---|
| Kartani boshqa tasmaga sudrash | Sahna **Reja**, **Jarayonda** yoki **Tayyor** tasmasiga o‘tadi, suv chayqaladi |
| Kartani bosish | Sahna tanlanadi va paneli ko‘rinadi |
| Karta ustida strelkalar | Kartani sichqonchasiz ko‘chiradi |
| Montaj mas’uli ismini bosish | Sahna shu odamga beriladi |
| **Ovoz** va **Montaj** | Ikki vazifani yopadi; montaj bir necha soniya davom etib, tasmani ulaydi |
| **Reja**, **Jarayonda**, **Tayyor** | Tanlangan sahnani ko‘chiradi. **Tayyor** faqat ikkala vazifa yopilganda ishlaydi |
| **Ekranda ko‘rsatish** | Tayyor sahna proyektorda ko‘rinadi |
| **Doskaga qaytish** yoki Escape | Tasmalarga qaytaradi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Namoyish va boshqaruv** (`film.js`, `controls.js`): namoyish faqat vaqtdan hisoblanadi. Mehmon aralashsa, kartalar, suv va g‘altaklar burchagi turgan holicha unga o‘tadi.
- **Suv** (`water.js`): har bir kadrdagi suvning inersiyasi bor: harakatdagi kartadan ortda qoladi, chayqaladi va chetidan sachraydi.
- **To‘kilish** (`overflow.js`): chet ustidagi suv pardasi, alohida tomchilar va oltin chang.
- **Kichik olamlar** (`scenery.js`, `sea.js`, `scenery-objects.js`): mayoq, muzlik, yelkanli qayiq va orol har biri o‘z tasviriga chiziladi, karta uni derazadek ko‘rsatadi.
- **Kinotasma** (`strip.js`): teshiklar, qahrabo chetlar, egilish va ulangan joyning choki.
- **Proyektor** (`projector.js`): kadr darchasi, yorug‘lik konusi va devordagi katta kadr.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
