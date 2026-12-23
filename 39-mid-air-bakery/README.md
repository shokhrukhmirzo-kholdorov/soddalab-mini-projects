# 39 Baked in Mid-Air

[O‘zbekcha](README.uz.md)

[![Baked in Mid-Air](preview.jpg)](https://lab.soddalab.uz/39-mid-air-bakery/)

**[Open it live](https://lab.soddalab.uz/39-mid-air-bakery/)**

Raspberries, pistachio cream and liquid chocolate swirl in the air and bake themselves into macarons. Each flavor is added in its own way: press a raspberry, turn the cream, hold to pour chocolate. The macarons settle into a gift box, your message appears on the card, and a satin ribbon ties itself into a bow. The order is a sample: nothing is sent or stored. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then the box is yours.

| Action | Result |
|---|---|
| **+** and **−** in the panel | Add or remove a macaron of that flavor, six in total |
| Press a raspberry | Adds a raspberry macaron |
| Drag across the pistachio cream | Turns the cream until a macaron is ready |
| Press and hold with chocolate selected | Pours chocolate until a macaron is ready |
| Press a filled slot in the panel | Takes that macaron out |
| **Place in the box** | The macarons settle into their slots |
| Write in the message field | The text appears on the greeting card |
| **Tie the ribbon**, or press the ribbon | Closes the box and ties the bow; press again to untie it |
| Enter, Space and arrow keys on the scene | The same steps without a mouse |

## Options

Add these to the address, for example `?quality=low&start=6`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **State** (`state.js`): the demo is a pure function of time. When a visitor steps in, the box as it stands becomes theirs and the picture follows smoothly.
- **Macarons** (`macaron.js`, `geo.js`): shells, cream, berries, nuts and chocolate chunks are built from formulas, and every macaron can come together or fall apart at any moment.
- **Whirls** (`vortex.js`): a raspberry whirl, a double pistachio helix and a chocolate ribbon gather around the box.
- **Materials** (`materials.js`): one shader draws every solid object, from almond shells to satin and cloth-textured paper.
- **Greeting card** (`greeting-card.js`): the text is fitted to the card, long words are split and emoji stay whole.
- **Panel** (`panel.js`): real HTML that is drawn from the same state as the 3D scene.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
