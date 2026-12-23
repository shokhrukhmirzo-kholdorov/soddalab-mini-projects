# 28 Qumdan yasalgan qo‘shiq

[English](README.md)

[![Qumdan yasalgan qo‘shiq](preview.jpg)](https://lab.soddalab.uz/28-song-of-sand/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/28-song-of-sand/?lang=uz)**

Sahrodagi plastinka o‘z kuyini qum qilib ko‘taradi: igna ortidagi do‘ngliklar tovushning spektridir. Parchani A va B bilan belgilang, **Takrorlash**ni bosing, shunda uning egati oltin halqa bo‘lib bukiladi va qayta-qayta chalinadi. Halqani ochsangiz, qo‘shiq davom etadi. Uchala albom ham yozib olingan emas: har bir cholg‘u tinglayotganingizda shu sahifada hisoblanadi. Hech narsa yuborilmaydi va saqlanmaydi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna ovozsiz namoyish ko‘rsatadi. Kuyni eshitish uchun **Ijro**ni bosing.

| Harakat | Natija |
|---|---|
| **Ijro** va **Pauza** yoki probel | Kuyni boshlaydi va to‘xtatadi |
| **Sahro**, **Vodiy**, **Tun** | Albomni va qum rangini almashtiradi |
| **A** va **B** tugmalari yoki A va B klavishlari | Parchaning boshi va oxirini belgilaydi |
| **Takrorlash**, keyin **Halqani ochish** | Parchani halqaga bukadi, keyin qo‘shiqni davom ettiradi |
| Chap va o‘ng strelkalar | 5 soniya orqaga yoki oldinga o‘tkazadi |
| Plastinkani bosish | Igna shu egatga tushadi |
| **×** | Belgilarni olib tashlaydi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Qo‘shiq** (`song.js`, `instruments.js`): nota va cholg‘ular. Har bir takt alohida hisoblanadi, shuning uchun qo‘shiq istalgan joydan boshlanadi.
- **Pleyer** (`sound.js`, `song-worker.js`, `effects.js`): taktlarni alohida oqimlar hisoblaydi, brauzerning tovush soati ularni uzilishsiz ulaydi.
- **Qum** (`sand.js`, `envelope.js`): qum balandligi hozirgina chalingan soniyaning spektri: past tovushlar tashqarida, baland tovushlar ichkarida.
- **Plastinka va igna** (`record.js`, `needle.js`): yaltiroq egatlar, jez dastak va doim shu soniyaning egatida turadigan igna.
- **Halqa** (`ribbon.js`, `pillar.js`): belgilangan egat plastinkadagi chiziqdan ikki oltin ustun orasidagi tik tasmaga bukiladi.
- **Holat** (`state.js`, `actions.js`): namoyish vaqtdan, mehmonning pleyeri tovush soatidan hisoblanadi, ikkisi silliq almashadi.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
