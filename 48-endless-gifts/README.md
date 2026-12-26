# 48 Endless Gifts

[O‘zbekcha](README.uz.md)

[![Endless Gifts](preview.jpg)](https://lab.soddalab.uz/48-endless-gifts/)

**[Open it live](https://lab.soddalab.uz/48-endless-gifts/)**

A gift box opens and a smaller gift flies out of it, then an even smaller golden one. The first two boxes unfold into the fields of a sign-in form. Press **Sign in**: the golden box opens, and a whole snowy village is inside, with a glowing tree and a train. Then the next gift arrives and it all starts again. There are no 3D models or image files; everything is generated in code.

This is a demo form. What you type is not sent or stored anywhere, but please don't use a real password.

## Controls

| Action | Result |
|---|---|
| Move the mouse | The camera shifts slightly |
| Type in the two fields | The text appears inside the open boxes |
| Press **Sign in** or Enter | The golden box opens and shows the village. If a field is empty, the form shakes. |

## Options

Add these to the address, for example `?quality=low&start=12`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. From 9.7 on, the form is skipped too. |
| `lang` | `uz` shows the form and the greeting in Uzbek |

If it runs slowly, try `?quality=lite`.

## How it works

- **Gifts** (`gifts.js`, `ribbon.js`): the green and pink boxes open one after another, stretch and turn into the two fields. The ribbons bend and flutter as they fly off.
- **Form** (`form.js`, `text.js`): the finished fields with golden clasps, the red button with its bow, and small gifts floating around them.
- **Golden box** (`box.js`, `decor.js`): it waits under the button, then jumps to the middle and opens.
- **Village** (`village.js`, `train.js`): wooden houses with lit windows, a bridge, a tree full of lights, and a train that puffs steam as it goes around.
- **Sky and mountains** (`sky.js`, `nature.js`): clouds, a low sun, snowy peaks and fir trees.
- **Stars and golden dust** (`decor.js`, `particles.js`, `behind.js`): the dust flies from each box to the next one, and the stars circle around them. The stars pass behind the greeting, never over its text.
- **Typing**: real, transparent HTML fields sit exactly over the 3D form, so typing, Tab and Enter work as on any page.
- **Camera look** (`engine.js`): depth of field, bloom and color grading are added after rendering.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
