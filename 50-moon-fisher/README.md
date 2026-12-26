# 50 Moon Fisher

[O‘zbekcha](README.uz.md)

[![Moon Fisher](preview.jpg)](https://lab.soddalab.uz/50-moon-fisher/)

**[Open it live](https://lab.soddalab.uz/50-moon-fisher/)**

A felt snowman sits on a felt moon and fishes in a sea of clouds. The line jerks, and up comes a sign-in form sewn from felt. Press **Sign in**: the form sinks back, the snowman casts again and pulls out a golden star with a greeting on it. Then the fishing starts over. There are no 3D models or image files; everything is generated in code.

This is a demo form. What you type is not sent or stored anywhere, but please don't use a real password.

## Controls

| Action | Result |
|---|---|
| Move the mouse | The camera shifts slightly |
| Type in the two fields | The text appears on the blue felt panels |
| Press **Sign in** or Enter | The form goes down and a golden star comes up instead. If a field is empty, the form shakes. |
| Click or tap | Golden sparks fly from that spot |

## Options

Add these to the address, for example `?quality=low&start=9`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. From 8.65 on, the form is skipped too. |
| `lang` | `uz` shows the form and the greeting in Uzbek |

If it runs slowly, try `?quality=lite`.

## How it works

- **Felt** (`felt.js`): soft shading made in code, thousands of tiny loose hairs on the edges, and stitches that follow the outline.
- **Moon and snowman** (`moon.js`, `fisher.js`): a stuffed crescent, and a snowman with a knitted hat, a scarf and a face that changes; the hands always reach for the rod.
- **Rod and line** (`main.js`, `utils.js`): the rod bends under the load, and the line is a thin tube that is bent again in every frame.
- **Sea of clouds** (`clouds.js`): soft cloud heaps, golden rings on the dark water, stars in the night sky.
- **Sparks and light** (`sparks.js`, `beams.js`): drips, splashes, the big star, the rays behind it and the curl of golden light below.
- **Form** (`form.js`): two felt panels and a golden button hang one under another on short cords.
- **Typing**: real, transparent HTML fields sit exactly over the 3D form, so typing, Tab and Enter work as on any page.
- **Camera look** (`engine.js`): depth of field, bloom and color grading are added after rendering.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
