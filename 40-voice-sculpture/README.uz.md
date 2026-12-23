# 40 Ovozni haykaldek kesing

[English](README.md)

[![Ovozni haykaldek kesing](preview.jpg)](https://lab.soddalab.uz/40-voice-sculpture/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/40-voice-sculpture/?lang=uz)**

Yozuv billur haykalga aylanadigan ovoz muharriri. Namunani yoki o‘z audio faylingizni oching, ikkita oltin tekislikni surib parcha tanlang, oxirini tinglang, sukutni kesing va parchani shisha kassetada MP3 qilib oling. Faylingiz faqat brauzerda ochiladi: hech qayerga yuborilmaydi, asl yozuv o‘zgarmaydi. Namuna kod bilan yaratilgan, haqiqiy odam ovozi emas. 3D model ham, rasm ham, ovoz fayli ham yo‘q.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, yozuv sizniki bo‘ladi.

| Harakat | Natija |
|---|---|
| **Namunani ochish** | Namunaviy yozuvdan haykal o‘stiradi |
| **Fayl ochish** yoki faylni sahifaga tashlash | O‘z audiongizni ochadi: 1 soniyadan 10 daqiqagacha, 80 MB gacha |
| Oltin tekislikni yoki tasmadagi tutqichni surish | Parcha boshi yoki oxirini siljitadi |
| Tutqichda strelkalar | 0,1 s ga, Shift bilan 1 s ga siljitadi; Page Up va Page Down 5 s ga; Home va End chetiga |
| Tinglash tugmasi yoki probel | Parchani chaladi yoki to‘xtatadi |
| **Oxirini tinglash** | Oxirgi olti soniyani chaladi |
| **Sukutni kesish** yoki **Parchani kesish** | Tekisliklardan tashqaridagi qismni olib tashlaydi |
| **MP3 yuklab olish** yoki kassetani bosish | Parchani saqlaydi |
| **Qayta kesish** | Chegaralarga qaytaradi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Holat** (`state.js`): namoyish faqat vaqtdan hisoblanadi; mehmon aralashsa, tanlov turgan holida unikiga aylanadi.
- **Signal** (`signal.js`): balandlik, cho‘qqilar va oxiridagi sukut yozuvning o‘zidan o‘lchanadi.
- **Haykal** (`sculpture.js`, `glass.js`): 120 ta shisha kristall, har birining bo‘yi yozuvning o‘sha bo‘lagi qanchalik balandligiga teng.
- **MP3** (`mp3.js`, `mp3-tables.js`, `mp3-worker.js`): noldan yozilgan MP3 kodlagich alohida oqimda ishlaydi, sahna qotib qolmaydi.
- **Fayllar** (`files.js`): hajm, tur va uzunlik fayl xotiraga to‘liq olinishidan oldin tekshiriladi.
- **Namuna** (`sample.js`): namunaviy suhbat unli, undosh va pauzalardan sintez qilinadi.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
