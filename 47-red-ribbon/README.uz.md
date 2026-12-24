# 47 Qizil lenta

[English](README.md)

[![Qizil lenta](preview.jpg)](https://lab.soddalab.uz/47-red-ribbon/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/47-red-ribbon/?lang=uz)**

Qizil atlas lenta aylanib archa shaklini oladi, kirish formasini o‘rab chiqadi va tugma atrofida bant bo‘lib bog‘lanadi. **Kirish** tugmasini bosing: to‘rtta devor ko‘tarilib, sovg‘a qutisiga aylanadi, qopqog‘i ochiladi va ichidan oltin archa chiqadi. Keyin lenta yangi aylanishni boshlaydi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

Bu namoyish formasi. Yozganlaringiz hech qayerga yuborilmaydi va saqlanmaydi, lekin baribir haqiqiy parolingizni yozmang.

## Boshqarish

| Harakat | Natija |
|---|---|
| Sichqonchani surish | Kamera biroz siljiydi |
| Ikki maydonga yozish | Matn krem rang plitalarda ko‘rinadi |
| **Kirish** yoki Enter | Sovg‘a qutisi yopiladi, keyin ochilib, ichidan oltin archa chiqadi. Maydon bo‘sh qolsa, forma silkinadi. |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. 7.1 va undan katta bo‘lsa, forma ham o‘tkazib yuboriladi. |
| `lang` | `uz` bo‘lsa, forma va tabrik yozuvi o‘zbekcha chiqadi |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Lenta** (`ribbon.js`): lenta bitta yopiq yo‘l bo‘ylab sirg‘aladi va har davrda aniq bir aylanishga siljiydi. Atlas yaltirashi, burmalari va oltin hoshiyasi ham kod bilan yasalgan.
- **Bant** (`ribbon.js`): to‘rtta halqa va ikkita uchi tugma atrofida ochiladi, keyin butun bant quti qopqog‘iga uchib o‘tadi.
- **Sovg‘a qutisi** (`box.js`): devorlar polda yotadi va birin-ketin ko‘tariladi; qopqoq tushadi, titraydi va ochilib ketadi.
- **Oltin archa** (`goldtree.js`): bitta kichik shox yasaladi va bir necha yuz marta takrorlanadi; ustida sharlar va ipga tizilgan 190 ta chiroq bor.
- **Studiya va zarralar** (`decor.js`): oq devor va pol, osilgan yulduzlar hamda lenta uchiga ergashadigan oltin zarralar.
- **Forma** (`fields.js`, `main.js`): oltin hoshiyali krem rang plitalarga chizilgan matn.
- **Yozish**: 3D forma ustida shaffof, haqiqiy HTML maydonlar turadi, shuning uchun yozish, Tab va Enter odatdagidek ishlaydi.
- **Kamera effekti** (`engine.js`): fokus chuqurligi, yorug‘lik taralishi va rang berish renderdan keyin qo‘shiladi.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
