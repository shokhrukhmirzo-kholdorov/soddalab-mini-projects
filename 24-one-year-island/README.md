# 24 One-Year Island

[O‘zbekcha](README.uz.md)

[![One-Year Island](preview.jpg)](https://lab.soddalab.uz/24-one-year-island/)

**[Open it live](https://lab.soddalab.uz/24-one-year-island/)**

A pricing page as floating islands. Each plan is an island with its own workplace, and the price of a year splits into twelve gold coins, one for each monthly payment. The coins fill two jars, so you can see how many the yearly plan leaves over. Then the chosen island lands on a desk inside a glass globe, together with its bill. The prices are samples, and nothing is sent or charged. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then every step waits for you.

| Action | Result |
|---|---|
| **See the yearly price** | The ring of the year turns through the four seasons and the cards show yearly prices |
| **Split into 12 months** | The twelve months turn into twelve coins |
| Drag, or the arrow keys on the scene | Turns the ring of coins and picks a month |
| **Compare the totals** | The coins fill two jars: twelve monthly payments and the yearly plan |
| Choose a card: **Solo**, **Team** or **Company** | Its island comes forward and all the numbers follow |
| **Choose the … plan**, then **Save the bill** | The island goes into a glass globe on the desk |
| **Open the yearly bill**, then **Save as a file** | Shows the bill and saves it as a small text file |
| **Monthly** and **Yearly** | Switches the billing period |

## Options

Add these to the address, for example `?quality=low&start=9`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **Prices** (`prices.js`): the only price model; the cards, coins, jars and the bill are all computed from it.
- **Steps** (`timeline.js`, `controls.js`): the demo runs through them by itself, and after the first touch each one waits for its button.
- **Islands** (`island.js`, `houses.js`, `foliage.js`, `waterfall.js`): rocks, a workplace, trees made of separate leaves and a waterfall.
- **Year** (`wheel.js`): a ring of twelve months and four seasons.
- **Coins and jars** (`coins.js`, `flow.js`, `jars.js`): one instanced mesh holds all the coins, and every coin has its own path from the ring to a jar.
- **Clouds** (`clouds.js`): six cloud shapes are computed once and then float as flat cards.
- **Globe and desk** (`globe.js`, `room.js`): a glass shell that closes around the island, on a marble table with a real reflection.
- **Page** (`panel.js`, `text.js`): HTML cards, buttons and the bill.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
