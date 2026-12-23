# 37 Cho‘ntakdagi Quyosh

[English](README.md)

[![Cho‘ntakdagi Quyosh](preview.jpg)](https://lab.soddalab.uz/37-pocket-sun/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/37-pocket-sun/?lang=uz)**

Qo‘lga sig‘adigan tom uchun quyosh hisobi. Quyoshni yoy bo‘ylab torting va daraxt soyasi panellar ustida qanday siljishini ko‘ring, panel qo‘shing yoki oling, energiya yo‘lini ko‘rish uchun uyni oching. Kunlik baho: nominal quvvat × quyosh soati × 0,8. Hozirgi quvvatda daraxt soyasi ham hisobga olinadi. Raqamlar dastlabki tasavvur uchun namunaviy, haqiqiy tom loyihasi emas. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, quyosh sizniki bo‘ladi.

| Harakat | Natija |
|---|---|
| Quyoshni yoki **Quyosh balandligi** surgichini surish | Quyosh yoy bo‘ylab yuradi, yorug‘lik va soya ergashadi |
| Bo‘sh joyni surish | Orolchani aylantiradi |
| **−**, **+** va **+4** | Panelni oladi yoki qo‘shadi, 16 tagacha |
| **Ekvivalent quyosh soati** surgichi | Kunlik quyosh soatini belgilaydi, 1 dan 8 gacha |
| **Tush** va **Botirish** | Quyoshni eng baland nuqtaga chiqaradi yoki botiradi |
| **Uyni ochish** va **Uyni yopish** | Ichkaridagi energiya yo‘lini ko‘rsatadi yoki yopadi |
| Surgichda strelkalar | Xuddi shu qadamlar sichqonchasiz |
| **Boshidan** | Boshiga qaytaradi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Holat** (`state.js`): namoyish faqat vaqtdan hisoblanadi; mehmon tanlagan quyosh, panel va soat uning qiymatlari o‘rnini silliq egallaydi.
- **Hisob** (`tally.js`): kunlik baho, hozirgi quvvat va panellarning soyadagi ulushi bitta kichik faylda hisoblanadi.
- **Panellar** (`panels.js`): har bir panel uchib kelib, tomdagi o‘z o‘rniga qo‘nadi.
- **Uy** (`house.js`, `furniture.js`): uy ochilib, xonalar va inverter ko‘rinadi.
- **Energiya yo‘li** (`stream.js`): yorug‘lik panellardan inverter orqali uyga oqadi, quvvat ko‘p bo‘lsa yorqinroq.
- **Osmon va bog‘** (`sky.js`, `tree.js`, `plant.js`): osmon rangi quyosh balandligiga ergashadi, ko‘rinayotgan soyani daraxtning o‘zi tashlaydi.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
