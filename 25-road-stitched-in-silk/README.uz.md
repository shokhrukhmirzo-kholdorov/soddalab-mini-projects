# 25 Ipakka tikilgan yo‘l

[English](README.md)

[![Ipakka tikilgan yo‘l](preview.jpg)](https://lab.soddalab.uz/25-road-stitched-in-silk/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/25-road-stitched-in-silk/?lang=uz)**

O‘zbekistonning ipakka tikilgan xaritasida sayohat rejasi. Xiva, Buxoro va Samarqand matodan to‘qima maket bo‘lib, Chorvoq, Aydarko‘l va Ustyurt esa kichik manzara bo‘lib ko‘tariladi. Oltin igna manzillarni ip bilan bog‘laydi, tayyor reja cho‘ntak kitobiga buklanadi. Masofalar to‘g‘ri chiziqda, ip esa haqiqiy yo‘lni emas, manzillar tartibini bildiradi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, reja sizniki bo‘ladi.

| Harakat | Natija |
|---|---|
| **Xaritani yozish** yoki ipakni bosish | Taxlangan mato yoziladi |
| **Tarix** yoki **Tabiat** | Tarixiy shaharlar yoki tabiat manzillari ko‘tariladi |
| Xaritadan yoki ro‘yxatdan joy tanlash | Uni rejaga qo‘shadi yoki olib tashlaydi |
| Manzil yonidagi strelkalar | Uni oldinroqqa yoki keyinroqqa suradi |
| Kunlar soni | Qancha turishni o‘zgartiradi |
| **Teskari tortish** | Yo‘nalishni teskarisiga aylantiradi |
| **Kitobga buklash** | Xarita ichida reja bor kitobga buklanadi |
| **Xaritaga qaytish** yoki Escape | Xaritani qayta ochadi |
| **Boshidan** | Rejani tozalaydi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Joylar** (`geo.js`): haqiqiy kenglik va uzunliklar, xarita proyeksiyasi va masofalar; hamma o‘rin shu yerdan olinadi.
- **Mato** (`fold.js`, `silk.js`): burmalar, buklanish va sahifalar bitta formulada, u JavaScriptda ham, sheyderda ham ishlaydi.
- **Shaharlar va tabiat** (`models.js`, `nature.js`, `charvak.js`): har bir maket matodan o‘sib chiqadi, ostidagi kashta esa cho‘kadi.
- **Igna va ip** (`needle.js`, `pointer.js`): igna ko‘rsatkichga ergashadi va oltin ipni manzillardan o‘tkazadi.
- **Reja** (`state.js`, `panel.js`): manzillar, kunlar va filtrlar bitta holatda; namoyish ham, mehmon ham bitta sahifada chizadi.
- **Namoyish** (`demo.js`, `controls.js`): faqat vaqtga bog‘liq funksiya, siz aralashsangiz boshqaruvni silliq topshiradi.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
