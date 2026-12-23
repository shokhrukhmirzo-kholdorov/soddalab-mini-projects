# 29 Quloqchin simidagi shahar

[English](README.md)

[![Quloqchin simidagi shahar](preview.jpg)](https://lab.soddalab.uz/29-headphone-city/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/29-headphone-city/?lang=uz)**

Quloqchin simi yo‘lga aylanadigan rasmiylashtirish sahifasi. Kuryerni tanlasangiz, yo‘l skuter bilan qizil eshikka boradi; olib ketishni tanlasangiz, pochta kataklari bor metro bekatiga buriladi. Quloqchin qutiga joylanadi, tanga to‘lov usulini ko‘rsatadi, tasma buyurtmani yopadi. Do‘kon namunaviy: karta ma’lumoti so‘ralmaydi, hech narsa yuborilmaydi va saqlanmaydi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, buyurtma sizniki bo‘ladi. 25 soniya tegilmasa, namoyish siz to‘xtagan bosqichdan davom etadi.

| Harakat | Natija |
|---|---|
| Paneldagi katta tugma | **Savatni ochish**dan **Buyurtmani tasdiqlash**gacha keyingi bosqichga o‘tadi |
| **Kuryer** yoki **Olib ketish** | Uyingizga yoki kataklarga yo‘l quradi |
| Bo‘sh katakni bosish | Katak qutingiz uchun ochiladi |
| **Olganda to‘lash** yoki **Hozir to‘lash** | Tangani tashqarida qoldiradi yoki qutiga soladi |
| Tepaga va pastga strelkalar | Ikki tanlov orasida o‘tadi |
| **Yangi buyurtma** | Hammasini boshidan boshlaydi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Holat** (`state.js`, `data.js`): namoyish faqat vaqtdan, mehmonning buyurtmasi bir nechta tanlovdan iborat, tasvir ikkisiga ham silliq ergashadi.
- **Yo‘l** (`road.js`): to‘qima simdan boshlanib, tagida ravoqlari bor yo‘lga kengayadigan bitta tasma.
- **Harakat** (`motion.js`): quloqchin, skuter, quti va tanganing yo‘llari, hammasi faqat bajarilish qiymatlaridan hisoblanadi.
- **Buyumlar** (`headphones.js`, `gift.js`, `lockers.js`, `house.js`): charm quloqchin, guldek yopiladigan quti, pochta kataklari, uy va skuter.
- **Shahar** (`city.js`, `station.js`, `trees.js`): marmar minoralar va ko‘priklar, poyezd o‘tadigan metro bekati, gullagan daraxtlar.
- **Panel** (`panel.js`): haqiqiy HTML, 3D sahna bilan bitta holatdan chiziladi.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
