# 13 Tomchidagi bandargoh

[English](README.md)

[![Tomchidagi bandargoh](preview.jpg)](https://lab.soddalab.uz/13-drop-harbour/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/13-drop-harbour/?lang=uz)**

Stol ustidagi suv shari ichiga butun bir port sig‘gan. Kema va konteynerni tanlaysiz, kran uni ko‘tarib, ichini ko‘rsatadi. Keyin mashina yukni suvdan qilingan yo‘l bo‘ylab, tomchi devoridan o‘tkazib, stolga olib chiqadi. Kemalar, yuklar va vaznlar namunaviy: hech narsa yuborilmaydi va saqlanmaydi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, port sizning buyrug‘ingizni kutadi.

| Harakat | Natija |
|---|---|
| Tomchini surish yoki burish tugmalari | Portni aylantiradi |
| Ro‘yxatdan prichalni tanlash | Kamera suvga kiradi va yuk ro‘yxati ochiladi |
| Konteynerni tanlash | Kran uni ko‘taradi |
| **Tarkibini ko‘rish** | Konteyner qatlamlarga ajraladi |
| Tarkib qatorini bosish | O‘sha qutilar oldinga chiqadi |
| Orqaga tugmasi | Yuk ro‘yxatiga qaytadi |
| **Kuzatish** | Mashina suv yo‘liga chiqadi |
| **Darvozani ochish** | Suv pardasi ochiladi va yuk quruq chiqadi |
| **Keyingi yukni tanlash** | Boshidan boshlanadi; jo‘natilgan yuk hisobdan chiqadi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Suv tomchisi** (`water-drop.js`): port alohida olamda chiziladi, shar sirti esa uni sindirib ko‘rsatadi.
- **Voqealar** (`event.js`): kran, konteyner va mashinaning joyi faqat vaqtdan hisoblanadi.
- **Port** (`port.js`, `ship.js`, `crane.js`): prichal, kema, kran va taxlamlar kodda oddiy shakllardan quriladi.
- **Yo‘l** (`road.js`): mashinani tomchi devoridan olib o‘tadigan suv halqasi.
- **Stol** (`desk.js`): ko‘zgudek qora tosh va tomchi to‘plagan yorug‘lik.
- **Panel** (`panel.js`, `setting.js`): haqiqiy HTML; har bir jami son yuk ro‘yxatidan qo‘shib chiqiladi.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
