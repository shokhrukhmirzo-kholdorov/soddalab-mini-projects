# 30 Chiroq ichidagi uy

[English](README.md)

[![Chiroq ichidagi uy](preview.jpg)](https://lab.soddalab.uz/30-home-in-the-bulb/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/30-home-in-the-bulb/?lang=uz)**

Lampochka ichidagi xona uchun aqlli uy sozlamalari, lampochkaning o‘zi esa xuddi shu xonada turibdi. Har bir o‘zgarish ikkala xonada birga ko‘rinadi: chiroq guldek ochiladi, iliq yoki salqin havo kreslo atrofida aylanadi, 24 soatlik oltin halqa vaqtni belgilaydi. Kechki holatni rejim qilib saqlang va bir bosishda qaytaring. Uy namunaviy: hech narsa yuborilmaydi, saqlangan rejim sahifa yopilguncha turadi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, har qadam sizni kutadi, 25 soniya tegilmasa, namoyish qaytadi.

| Harakat | Natija |
|---|---|
| **Mehmonxona**, **Yotoqxona**, **Ish xonasi** | Ikkala xonadagi mebelni almashtiradi |
| Chiroq tugmasi yoki lampochkani bosish | Chiroqni yoqadi va o‘chiradi |
| Yorug‘lik surgichi | Chiroqni xiralashtiradi va quvvatini vattda ko‘rsatadi |
| Harorat bo‘limidagi **−** va **+** | Haroratni bir darajaga o‘zgartiradi, havo aylana boshlaydi |
| Jadval bo‘limidagi **‹** va **›** yoki oltin halqani surish | Rejim vaqtini belgilaydi |
| **Rejimni saqlash** | Sozlamalarni rejim qilib saqlaydi |
| Saqlangan rejimni yoki **Uyg‘onish**ni bosish | Uni ikkala xonaga qo‘llaydi |
| **Boshidan** | Birinchi qadamdan boshlaydi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Xona ichida xona** (`bulb.js`): lampochka ichida nusxa yo‘q: o‘sha xona kichraytirilgan kamera bilan qayta chiziladi, undagi lampochkada yana bir marta.
- **Kamera** (`camera.js`): shisha orqali uzilishsiz o‘tadigan bitta yo‘l.
- **Hikoya va holat** (`script.js`, `playback.js`, `state.js`): namoyish har bir qiymatni vaqtdan oladi, mehmonning sozlamalari silliq qo‘shiladi.
- **Vaqt halqasi** (`time-ring.js`, `ring-drag.js`): qo‘l ostida aylanadigan 24 soatlik oltin halqa.
- **Havo** (`airflow.js`): xona isiyotganda yoki soviyotganda nurli iplar kreslo atrofida aylanadi.
- **Jihozlar** (`room.js`, `furniture.js`, `cat.js`, `chandelier.js`): yog‘och xona, to‘qilgan yopinchiq, uxlayotgan mushuk va qandilga aylanadigan cho‘g‘lanma tola.
- **Panel** (`panel.js`): haqiqiy HTML: kompyuterda hamma bo‘lim ochiq, telefonda bittadan.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
