# SoddaLab Mini Projects

[O‘zbekcha](README.uz.md)

Small 3D scenes made with code. They run live in the browser with [three.js](https://threejs.org), with no build step and nothing to install.

**[Open the live gallery](https://lab.soddalab.uz/)**

## Projects

| | Project | Live | Code |
|---|---|---|---|
| [![Khiva](10-khiva/preview.jpg)](https://lab.soddalab.uz/10-khiva/) | **10 Khiva**<br>A line drawn in the sand grows into the old city of Khiva | [Open](https://lab.soddalab.uz/10-khiva/) | [Folder](10-khiva/) |
| [![Frozen Clock](09-frozen-clock/preview.jpg)](https://lab.soddalab.uz/09-frozen-clock/) | **09 Frozen Clock**<br>A clock is frozen at 11:58. Sign in and the New Year begins | [Open](https://lab.soddalab.uz/09-frozen-clock/) | [Folder](09-frozen-clock/) |
| [![Snow Globe](08-snow-globe/preview.jpg)](https://lab.soddalab.uz/08-snow-globe/) | **08 Snow Globe**<br>Snow in a glass globe draws a sign-in form. Sign in and dive into the village | [Open](https://lab.soddalab.uz/08-snow-globe/) | [Folder](08-snow-globe/) |
| [![Galaxy Tree](07-galaxy-tree/preview.jpg)](https://lab.soddalab.uz/07-galaxy-tree/) | **07 Galaxy Tree**<br>A galaxy gathers into a New Year tree. Sign in and it bursts into hyperspace | [Open](https://lab.soddalab.uz/07-galaxy-tree/) | [Folder](07-galaxy-tree/) |
| [![Last Train](06-last-train/preview.jpg)](https://lab.soddalab.uz/06-last-train/) | **06 Last Train**<br>A night train brings a sign-in form. Sign in and it leaves for 2027 | [Open](https://lab.soddalab.uz/06-last-train/) | [Folder](06-last-train/) |
| [![Mandarin Tree](05-mandarin-tree/preview.jpg)](https://lab.soddalab.uz/05-mandarin-tree/) | **05 Mandarin Tree**<br>A mandarin peels itself and becomes a tiny New Year tree in a glass bauble | [Open](https://lab.soddalab.uz/05-mandarin-tree/) | [Folder](05-mandarin-tree/) |
| [![Tashkent](04-tashkent/preview.jpg)](https://lab.soddalab.uz/04-tashkent/) | **04 Tashkent**<br>Light from the TV Tower draws a sign-in form, then 2027 | [Open](https://lab.soddalab.uz/04-tashkent/) | [Folder](04-tashkent/) |
| [![Samarkand](03-samarkand/preview.jpg)](https://lab.soddalab.uz/03-samarkand/) | **03 Samarkand**<br>Mosaic tiles build a sign-in form, then 2027 | [Open](https://lab.soddalab.uz/03-samarkand/) | [Folder](03-samarkand/) |
| [![Puppeteer](02-puppeteer/preview.jpg)](https://lab.soddalab.uz/02-puppeteer/) | **02 Puppeteer**<br>A wooden puppet hands you a sign-in form | [Open](https://lab.soddalab.uz/02-puppeteer/) | [Folder](02-puppeteer/) |
| [![Sakura](01-sakura-glass/preview.jpg)](https://lab.soddalab.uz/01-sakura-glass/) | **01 Sakura**<br>A cherry tree grows on an island at dawn | [Open](https://lab.soddalab.uz/01-sakura-glass/) | [Folder](01-sakura-glass/) |

## Run it on your computer

Double-clicking `index.html` in a project folder shows an empty page: browsers don't load JavaScript modules from `file://`. Use a small local server instead.

1. Install [Node.js](https://nodejs.org) if you don't have it.
2. Download this repository (**Code → Download ZIP**) and unzip it.
3. On Windows, double-click `start.bat`. On any system, run this in the folder:

```
node serve.mjs
```

The gallery opens in your browser. You need an internet connection, because three.js loads from a CDN.

## Make your own scene

Copy the [`_template`](_template/) folder, rename it and edit `main.js`.

## License

[MIT](LICENSE): use the code freely, just keep the copyright notice.

---

Made by [SoddaLab](https://soddalab.uz)
