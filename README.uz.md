# SoddaLab mini loyihalar

[English](README.md)

Kod bilan yaratilgan kichik 3D sahnalar. Ular brauzerda [three.js](https://threejs.org) yordamida jonli ishlaydi, hech narsa yig‘ish yoki o‘rnatish shart emas.

**[Jonli galereyani ochish](https://lab.soddalab.uz/)**

## Loyihalar

| | Loyiha | Jonli | Kod |
|---|---|---|---|
| [![Xiva](10-khiva/preview.jpg)](https://lab.soddalab.uz/10-khiva/?lang=uz) | **10 Xiva**<br>Qumga chizilgan chiziqdan qadimiy Xiva o‘sib chiqadi | [Ochish](https://lab.soddalab.uz/10-khiva/?lang=uz) | [Papka](10-khiva/) |
| [![Muzlab qolgan vaqt](09-frozen-clock/preview.jpg)](https://lab.soddalab.uz/09-frozen-clock/?lang=uz) | **09 Muzlab qolgan vaqt**<br>Soat 11:58 da muzlab qolgan. Kirsangiz, Yangi yil boshlanadi | [Ochish](https://lab.soddalab.uz/09-frozen-clock/?lang=uz) | [Papka](09-frozen-clock/) |
| [![Shisha shar](08-snow-globe/preview.jpg)](https://lab.soddalab.uz/08-snow-globe/?lang=uz) | **08 Shisha shar**<br>Shisha shar ichidagi qor kirish formasini chizadi. Kirsangiz, qishloqqa sho‘ng‘iysiz | [Ochish](https://lab.soddalab.uz/08-snow-globe/?lang=uz) | [Papka](08-snow-globe/) |
| [![Galaktik archa](07-galaxy-tree/preview.jpg)](https://lab.soddalab.uz/07-galaxy-tree/?lang=uz) | **07 Galaktik archa**<br>Galaktika archaga aylanadi. Kirsangiz, giperfazoga otiladi | [Ochish](https://lab.soddalab.uz/07-galaxy-tree/?lang=uz) | [Papka](07-galaxy-tree/) |
| [![So‘nggi poyezd](06-last-train/preview.jpg)](https://lab.soddalab.uz/06-last-train/?lang=uz) | **06 So‘nggi poyezd**<br>Tungi poyezd kirish formasini olib keladi. Kirsangiz, u 2027-yilga jo‘naydi | [Ochish](https://lab.soddalab.uz/06-last-train/?lang=uz) | [Papka](06-last-train/) |
| [![Mandarin archa](05-mandarin-tree/preview.jpg)](https://lab.soddalab.uz/05-mandarin-tree/?lang=uz) | **05 Mandarin archa**<br>Mandarin o‘zi artilib, shisha shar ichidagi kichik archaga aylanadi | [Ochish](https://lab.soddalab.uz/05-mandarin-tree/?lang=uz) | [Papka](05-mandarin-tree/) |
| [![Toshkent](04-tashkent/preview.jpg)](https://lab.soddalab.uz/04-tashkent/?lang=uz) | **04 Toshkent**<br>Teleminora nuri kirish formasini, keyin 2027 ni chizadi | [Ochish](https://lab.soddalab.uz/04-tashkent/?lang=uz) | [Papka](04-tashkent/) |
| [![Samarqand](03-samarkand/preview.jpg)](https://lab.soddalab.uz/03-samarkand/?lang=uz) | **03 Samarqand**<br>Koshin bo‘laklari kirish formasiga, keyin 2027 ga yig‘iladi | [Ochish](https://lab.soddalab.uz/03-samarkand/?lang=uz) | [Papka](03-samarkand/) |
| [![Qo‘g‘irchoqboz](02-puppeteer/preview.jpg)](https://lab.soddalab.uz/02-puppeteer/?lang=uz) | **02 Qo‘g‘irchoqboz**<br>Yog‘och qo‘g‘irchoq kirish formasini beradi | [Ochish](https://lab.soddalab.uz/02-puppeteer/?lang=uz) | [Papka](02-puppeteer/) |
| [![Sakura](01-sakura-glass/preview.jpg)](https://lab.soddalab.uz/01-sakura-glass/?lang=uz) | **01 Sakura**<br>Tongda orolda sakura daraxti o‘sib chiqadi | [Ochish](https://lab.soddalab.uz/01-sakura-glass/?lang=uz) | [Papka](01-sakura-glass/) |

## O‘z kompyuteringizda ishga tushirish

Loyiha papkasidagi `index.html` ustiga ikki marta bossangiz, bo‘sh sahifa chiqadi: brauzer JavaScript modullarini `file://` orqali yuklamaydi. Buning o‘rniga kichik lokal server ishlating.

1. [Node.js](https://nodejs.org) bo‘lmasa, o‘rnating.
2. Repozitoriyani yuklab oling (**Code → Download ZIP**) va arxivdan chiqaring.
3. Windowsda `start.bat` ustiga ikki marta bosing. Istalgan tizimda papka ichida shu buyruqni yozsangiz ham bo‘ladi:

```
node serve.mjs
```

Galereya brauzerda ochiladi. three.js internetdan (CDN) yuklanadi, shuning uchun internet kerak.

## O‘z sahnangizni yarating

[`_template`](_template/) papkasidan nusxa oling, nomini o‘zgartiring va `main.js` faylini tahrirlang.

## Litsenziya

[MIT](LICENSE): koddan erkin foydalaning, faqat mualliflik yozuvini saqlab qoling.

---

[SoddaLab](https://soddalab.uz) ishi
