# 35 Qog‘ozdan o‘sgan daraxt

[English](README.md)

[![Qog‘ozdan o‘sgan daraxt](preview.jpg)](https://lab.soddalab.uz/35-paper-tree/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/35-paper-tree/?lang=uz)**

Ko‘zga ko‘rinadigan sertifikat tekshiruvi. Kod yozsangiz, jez kalit qog‘ozdagi yulduz shaklli uyaga tushadi. Xato belgi kalitda ortiqcha tish chiqaradi va u uyaga sig‘maydi. Kod to‘g‘ri bo‘lsa, nurli ildizlar reyestrni qidiradi, yozuv topilsa, varaqdan oltin daraxt o‘sadi va keyin suv belgisi bo‘lib qog‘ozga singadi. Bu namuna reyestrli o‘quv maketi: kod hech qayerga yuborilmaydi va saqlanmaydi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, sizga bo‘ysunadi.

| Harakat | Natija |
|---|---|
| **Namunani ochish** yoki varaqni bosish | Uya va kod maydoni ochiladi |
| DEMO-042 kabi kod yozish yoki namuna kodni bosish | Kalit kodga ergashadi; xato belgi qizaradi |
| Xabar yonidagi tuzatish tugmasi | Xato belgini almashtiradi |
| **Tekshirish** yoki Enter | Ildizlar yozuvni izlaydi |
| **Mos yozuvni ochish** | Daraxt o‘sadi, yozuv kartasi ochiladi |
| **Kodni o‘zgartirish** | Yozuv topilmaganda chiqadi |
| **Yangi kod** | Daraxt suv belgisiga aylanadi, bo‘sh varaq keladi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Kod tekshiruvi** (`registry.js`): shakl va reyestr alohida tekshiriladi, o‘xshash harflarga taklif beriladi.
- **Kalit** (`key.js`): jez kalitning cheti koddagi xatolardan hisoblanadi.
- **Daraxt** (`tree-shape.js`, `tree.js`, `tubes.js`): tana, shox, barg va gullar yozuv sonlaridan o‘sadi, shuning uchun har yozuvning daraxti boshqacha.
- **Ildizlar** (`roots.js`): beshta asosiy uch beshta yozuvga mos, qidiruv ularni birma-bir yoritadi.
- **Varaq va suv belgisi** (`paper.js`, `watermark.js`): yirtiq chetli qog‘oz, o‘yma naqsh va o‘sha yozuvdan chizilgan medalyon.
- **Panel** (`panel.js`, `state.js`): haqiqiy HTML; namoyish ham, mehmon ham bitta qiymatlar to‘plamini boshqaradi.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
