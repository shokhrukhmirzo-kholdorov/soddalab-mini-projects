# 27 Xabarlar orbitasi

[English](README.md)

[![Xabarlar orbitasi](preview.jpg)](https://lab.soddalab.uz/27-message-orbit/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/27-message-orbit/?lang=uz)**

Yer ustidagi kosmik bekat ko‘rinishidagi bildirishnomalar markazi. Uchta xabar shisha kapsula bo‘lib uchib keladi va orbitada kutadi. Shoshilinchini portga oling, u ochilib, nurdan yasalgan modelga aylanadi: siniq antennani qo‘lda aylantirsa bo‘ladi. Qolganlarini birga o‘qib, hammasini arxivga yuboring. «O‘qildi» va «hal qilindi» alohida belgilar, shuning uchun o‘qilgan xabar hali ochiq muammoni yashirmaydi. Xabarlar namunaviy: hech narsa yuborilmaydi va saqlanmaydi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, har qadamda sizni kutadi, 25 soniya tegilmasa, namoyish qaytadi.

| Harakat | Natija |
|---|---|
| Paneldagi katta tugma | Doim keyingi qadamni bajaradi: kuzatuvni yoqish, shoshilinchini portga olish, kapsulani ochish, qolganini birga o‘qish, arxivlash |
| Ochilgan modelni sudrash | Model aylanadi |
| **Hal qilish** | Antenna muammosini hal qilingan deb belgilaydi |
| **Ro‘yxatga qaytish** | Ochiq xabarni yopadi |
| **Xabarlar** va **Arxiv** | Ikki ro‘yxat orasida o‘tadi |
| **Boshidan ko‘rish** | Hikoyani qaytadan boshlaydi |
| Burchakdagi **English** | Sahifa tilini almashtiradi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Hikoya** (`timeline.js`, `controls.js`): namoyish va mehmon uchun bitta jadval. Mehmon aralashsa, har bir bosqich uning harakatini kutadi.
- **Holat** (`state.js`): hisoblagich, filtr va arxiv xabarlarning belgilaridan hisoblanadi.
- **Kapsulalar** (`capsule.js`, `capsules.js`): qovurg‘ali shisha qobiqlar va ularning kelishdan orbita, port va arxivgacha yo‘li.
- **Nur modellar** (`hologram.js`): siniq antenna, harorat sensori va Yer suratlari.
- **Bekat va port** (`station.js`, `port.js`): ustun va machtali zirhli halqa hamda obyektivdek ochiladigan pichoqlar.
- **Yer** (`earth.js`, `coast.js`): qirg‘oqlar va shahar chiroqlari koordinatalardan chiziladi, bulut, havo va yulduzlar shaderlarda.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
