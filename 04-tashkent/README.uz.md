# 04 Toshkent

[English](README.md)

[![Toshkent](preview.jpg)](https://lab.soddalab.uz/04-tashkent/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/04-tashkent/?lang=uz)**

Toshkentda, suv bo‘yida Yangi yil oqshomi, narigi qirg‘oqda teleminora. Minoradan ikkita nur lentasi uchib chiqib, qirovli muzdan kirish formasini chizadi. Formani to‘ldirib, **Kirish** tugmasini bosing: nur minorani archa kabi o‘raydi, mushaklar otiladi va osmonda uchqunlardan “2027” yoziladi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan. Minora haqiqiy suratlarga qarab qurilgan, atrofidagi qirg‘oq va shahar esa xayoliy.

Bu namoyish formasi. Yozganlaringiz hech qayerga yuborilmaydi va saqlanmaydi, lekin baribir haqiqiy parolingizni yozmang.

## Boshqarish

| Harakat | Natija |
|---|---|
| Sichqonchani surish | Kamera biroz siljiydi |
| Ikki maydonga yozish | Matn muz ustida ko‘rinadi |
| **Kirish** yoki Enter | Bayram boshlanadi. Maydon bo‘sh qolsa, forma silkinadi. |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. 8 va undan katta bo‘lsa, forma ham o‘tkazib yuboriladi. |
| `lang` | `uz` bo‘lsa, forma o‘zbekcha chiqadi |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Minora** (`tower.js`): sterjenlar va aylantirilgan profillardan qurilgan. 1 birlik 10 metrga teng, shuning uchun 375 metrli minora 37,5 birlik.
- **Ko‘l** (`sky.js`): sahna suv ostidan yarim o‘lchamda yana bir marta chiziladi, keyin shader uni cho‘zib, mavjlantiradi. U yerda tejash uchun archaning siyrak nusxasi ishlatiladi.
- **Forma** (`form.js`, `fields.js`): qirov canvas’da chiziladi va ikki chetdan ichkariga o‘sadi. Muz ustida shaffof, haqiqiy HTML maydonlar turadi, shuning uchun yozish, Tab va Enter odatdagidek ishlaydi.
- **Nur va mushaklar** (`light.js`, `fireworks.js`): har bir uchqun faqat vaqtdan hisoblanadi, shuning uchun sahna sakrashsiz takrorlanadi.
- **Shahar, qirg‘oq va daraxtlar** (`city.js`, `shore.js`, `trees.js`): binolar, fonuslar, qorli yo‘lak va archaning har bir ninasi boshlang‘ich qiymati o‘zgarmas tasodifiy sonlardan yasaladi, shuning uchun har safar bir xil chiqadi.
- **Kamera effekti** (`engine.js`): fokus chuqurligi, yorug‘lik taralishi va rang berish renderdan keyin qo‘shiladi.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
