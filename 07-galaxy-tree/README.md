# 07 Galaxy Tree

[O‘zbekcha](README.uz.md)

[![Galaxy Tree](preview.jpg)](https://lab.soddalab.uz/07-galaxy-tree/)

**[Open it live](https://lab.soddalab.uz/07-galaxy-tree/)**

A spinning galaxy gathers into a New Year tree of stardust, with planets as ornaments and gifts in orbit around it. Fill in the neon form and press **Sign in**: the tree bursts into hyperspace and becomes a galaxy again. There are no 3D models or image files; everything is generated in code.

This is a demo form. What you type is not sent or stored anywhere, but please don't use a real password.

## Controls

| Action | Result |
|---|---|
| Move the mouse | The camera shifts slightly |
| Type in the two fields | The text appears in the neon fields |
| Press **Sign in** or Enter | The tree bursts into hyperspace. If a field is empty, the form shakes. |

## Options

Add these to the address, for example `?quality=low&start=7`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. From 7 on, the form is skipped too. |
| `lang` | `uz` shows the form in Uzbek |

If it runs slowly, try `?quality=lite`.

## How it works

- **Morph** (`morph.js`): one formula, written for both GLSL and JavaScript, moves everything between the disk and the cone of the tree.
- **Stardust** (`stardust.js`, `galaxy.js`): every particle has two homes, one in the galaxy and one on a branch of the tree.
- **Gifts and planets** (`gifts.js`): fast gifts are drawn as several faint copies, which looks like motion blur.
- **Form** (`panel.js`, `fields.js`): neon rims and a golden button, both drawn by shaders.
- **Space** (`sky.js`, `warp.js`): the Milky Way, nebulae and the star trails of hyperspace.
- **Typing**: real, transparent HTML fields sit exactly over the 3D form, so typing, Tab and Enter work as on any page.
- **Camera look** (`engine.js`): bloom and color grading are added after rendering.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
