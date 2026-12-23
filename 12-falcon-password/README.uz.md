# 12 Parolni ko‘rmaydigan lochin

[English](README.md)

[![Parolni ko‘rmaydigan lochin](preview.jpg)](https://lab.soddalab.uz/12-falcon-password/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/12-falcon-password/?lang=uz)**

Oltin tuxum ichida mexanik lochin uxlaydi va aviakompaniya kabinetini qo‘riqlaydi. Loginning birinchi harfi uni uyg‘otadi, parol yozayotganingizda u ko‘zini qanoti bilan yopadi. Kirganingizda patlar girdob bo‘lib ko‘tariladi va tungi dunyo xaritasi ustidan uchadigan samolyotga aylanadi. Aviakompaniya va reyslar o‘ylab topilgan: hech narsa yuborilmaydi va saqlanmaydi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, kabinet sizniki; login va parol istalgancha bo‘lishi mumkin.

| Harakat | Natija |
|---|---|
| **Kabinetni ochish** yoki tuxumni bosish | Tuxum ochiladi va kirish oynasi chiqadi |
| Login maydoniga yozish | Birinchi harf lochinni uyg‘otadi |
| Parol maydoniga o‘tish | Lochin ko‘zini yopadi |
| Login maydoniga qaytish | Lochin mo‘ralaydi |
| **Kirish** yoki Enter | Kabinetni ochadi |
| **Parvozni boshlash** yoki lochinni bosish | U qanot qoqadi va parvoz boshlanadi |
| Shaharni tanlash yoki strelkalar | O‘sha reysni xaritada ko‘rsatadi |
| **Reysni ochish** | Samolyot yo‘nalish bo‘ylab uchadi |
| **Chiqish** | Patlar tuxumga qaytadi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Patlar** (`feather.js`, `feathers.js`): bitta naqshli pat ko‘p marta chiziladi; qushning har bir holati shu patlar uchun joylar ro‘yxati.
- **Lochin** (`falcon.js`, `head.js`): suyaklar holati har bir pat qayerda yotishini belgilaydi.
- **Girdob** (`vortex.js`): o‘sha patlarning o‘zi qushdan girdobga, samolyotga va yana tuxumga o‘tadi.
- **Xarita** (`map.js`, `continents.js`): tungi bronza qit’alar, shahar chiroqlari va parvoz izi.
- **Reyslar** (`flights.js`): masofa, davomiylik va qo‘nish vaqti koordinata va vaqt mintaqalaridan hisoblanadi.
- **Interfeys** (`ui.js`): haqiqiy HTML forma va kabinet, sahna bilan bitta vaqtda yuradi.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
