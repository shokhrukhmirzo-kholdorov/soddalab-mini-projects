# 22 Bulutga ketgan poyezd

[English](README.md)

[![Bulutga ketgan poyezd](preview.jpg)](https://lab.soddalab.uz/22-train-to-the-cloud/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/22-train-to-the-cloud/?lang=uz)**

Fayl yuklash qog‘oz temir yo‘l ko‘rinishida. Konvert o‘zidan to‘q sariq poyezdga buklanadi, server tasdiqlagan har bir bo‘lak oldinda yo‘l ochadi. Aloqani uzsangiz, yo‘l bo‘ron ichida to‘xtaydi; davom ettirsangiz, poyezd o‘sha joydan ketadi va tasdiqlangan bo‘laklar qayta yuborilmaydi. Fayl namunaviy: hech narsa yuklanmaydi va saqlanmaydi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, yuklash sizniki bo‘ladi.

| Harakat | Natija |
|---|---|
| **Yuklashni boshlash** yoki konvertni bulutdagi omborga sudrash | Konvert poyezdga aylanadi va yuklash boshlanadi |
| **Aloqani uzish** | Poyezd to‘xtaydi, panel serverda nima borligini ko‘rsatadi |
| **Davom ettirish** | Yuklash oxirgi tasdiqlangan bo‘lakdan davom etadi |
| **Nusxalash** | Fayl to‘liq yetib kelgach, namunaviy havolani nusxalaydi |
| **Yangi fayl** | Yangi konvert buklanib, hammasi boshidan boshlanadi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Yuklash modeli** (`model.js`): 100 MB, 25 bo‘lak; tasdiqlangan bo‘lak qayta yuborilmaydi, yarim ketgani yuboriladi. Sahifadagi hamma raqam shu yerdan olinadi.
- **Temir yo‘l** (`rails.js`, `track.js`): har tasdiqlangan bo‘lak yo‘lning keyingi qismini ustuni bilan ochadi.
- **Poyezd va konvert** (`train.js`, `envelope.js`): ikkalasi ham buklanish chiziqlari bor tekis varaq, har chiziq alohida buklanadi.
- **Qog‘oz** (`paper.js`): buklangan yuzalarni quradi, tolalar va yeyilgan qirralarni chizadi.
- **Osmon** (`sky.js`): tiniq va bo‘ronli bulut dengizi bir marta hisoblanadi, aloqa holatiga qarab almashadi.
- **Kamera** (`shots.js`): oltita ko‘rinish, tik telefon uchun masofalar alohida.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
