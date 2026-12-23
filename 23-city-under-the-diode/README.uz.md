# 23 Diod ostidagi shahar

[English](README.md)

[![Diod ostidagi shahar](preview.jpg)](https://lab.soddalab.uz/23-city-under-the-diode/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/23-city-under-the-diode/?lang=uz)**

Elektronika darsi uchun video pleyer, faqat tasvir o‘rnida jonli 3D sahna turadi. Dars ish stolidagi kichik platadan boshlanadi, keyin kamera detallar orasiga tushadi va plata tungi shaharga aylanadi, yashil diod esa uning mayog‘i bo‘ladi. Xatcho‘p o‘sha soniyaga bog‘langan qizil atlas tasma ko‘rinishida. Dars namunaviy, xatcho‘plar faqat shu sahifada turadi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, oddiy pleyer kabi ishlaydi.

| Harakat | Natija |
|---|---|
| **Ijro etish** va **Pauza** yoki probel | Darsni yurgizadi yoki to‘xtatadi |
| Bo‘limni tanlash yoki **Keyingi bo‘lim** | Darsning o‘sha qismiga o‘tkazadi |
| **Ijro tezligi** | Dars tezligini o‘zgartiradi |
| Chap va o‘ng strelkalar | Besh soniya orqaga yoki oldinga |
| **Xatcho‘p** yoki B tugmasi | Shu soniya uchun eslatma ochadi, **Saqlash** tasmani bog‘laydi |
| Xatcho‘pni bosish | O‘sha soniyaga qaytaradi |
| Xatcho‘pdagi xoch belgisi | Uni o‘chiradi |
| **Musiqani yoqish** | Sokin akkordlar yangraydi; boshida ovoz o‘chiq |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Ikki soat** (`time.js`, `state.js`): biri namoyishni yurgizadi, ikkinchisi darsning o‘z vaqti; surilganda faqat ikkinchisi o‘zgaradi.
- **Plata va shahar** (`board.js`, `city.js`): ikkalasida ham bitta geometriya, mis yo‘laklar ravoqli ko‘chalarga ko‘tariladi.
- **Materiallar** (`materials.js`): bitta qiymat hamma yuzani platadan tungi shaharga aylantiradi.
- **Diod** (`diode.js`, `lighthouse.js`): epoksid gumbaz, ichida kristall, oyoqlar va nurlar; ostidagi bino plata ko‘rinishida yashirin turadi.
- **Tasma** (`ribbon.js`): gumbazni o‘rab, uzoq ko‘chaga cho‘zilgan qizil atlas.
- **Pleyer** (`panel.js`): haqiqiy HTML tugmalar, vaqt chizig‘i va ro‘yxatlar, klaviaturadan ham ishlaydi.
- **Musiqa** (`sound.js`): sokin akkordlar brauzerning o‘zida yaratiladi, faqat tugma bosilgach yangraydi.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
