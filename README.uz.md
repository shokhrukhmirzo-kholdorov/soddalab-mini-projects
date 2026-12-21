# SoddaLab mini loyihalar

[English](README.md)

Kod bilan yaratilgan kichik 3D sahnalar. Ular brauzerda [three.js](https://threejs.org) yordamida jonli ishlaydi, hech narsa yig‘ish yoki o‘rnatish shart emas.

**[Jonli galereyani ochish](https://shokhrukhmirzo-kholdorov.github.io/soddalab-mini-projects/)**

## Loyihalar

| | Loyiha | Jonli | Kod |
|---|---|---|---|
| [![Qo‘g‘irchoqboz](02-puppeteer/preview.jpg)](https://shokhrukhmirzo-kholdorov.github.io/soddalab-mini-projects/02-puppeteer/?lang=uz) | **02 Qo‘g‘irchoqboz**<br>Yog‘och qo‘g‘irchoq kirish formasini beradi | [Ochish](https://shokhrukhmirzo-kholdorov.github.io/soddalab-mini-projects/02-puppeteer/?lang=uz) | [Papka](02-puppeteer/) |
| [![Sakura](01-sakura-glass/preview.jpg)](https://shokhrukhmirzo-kholdorov.github.io/soddalab-mini-projects/01-sakura-glass/) | **01 Sakura**<br>Tongda orolda sakura daraxti o‘sib chiqadi | [Ochish](https://shokhrukhmirzo-kholdorov.github.io/soddalab-mini-projects/01-sakura-glass/) | [Papka](01-sakura-glass/) |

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
