# 53 Liquid Ice

[O‘zbekcha](README.uz.md)

[![Liquid Ice](preview.jpg)](https://lab.soddalab.uz/53-liquid-ice/)

**[Open it live](https://lab.soddalab.uz/53-liquid-ice/)**

A ball of clear water floats over a frozen lake and shows the mountains upside down inside it. It splits into three, freezes, and becomes a sign-in form made of ice. Press **Sign in**: the ice cracks and shatters, a giant snowflake opens, and evening lights come on in the village. Then the snowflake shrinks back into a ball of water. There are no 3D models or image files; everything is generated in code.

This is a demo form. What you type is not sent or stored anywhere, but please don't use a real password.

## Controls

| Action | Result |
|---|---|
| Move the mouse | The camera shifts slightly |
| Type in the two fields | The text appears in the ice |
| Press **Sign in** or Enter | The ice shatters and the snowflake opens. If a field is empty, the text of the form shakes. |

## Options

Add these to the address, for example `?quality=low&start=11`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. From 10.7 on, the form is skipped too. |
| `lang` | `uz` shows the form and the greeting in Uzbek |

If it runs slowly, try `?quality=lite`.

## How it works

- **Ball of water** (`ball.js`): its surface is found with a formula, and light is bent twice on its way through, so the view inside is upside down.
- **Splitting and freezing** (`liquid.js`, `motion.js`): the capsules, splashes and ice fields are one distance field; the ray of every pixel searches for its surface.
- **Frost** (`frost.js`): icy branches are drawn once, together with the moment each one appears, so they can grow over the fields and the corners of the picture.
- **Shatter** (`shatter.js`, `motion.js`): the ice is cut along the cracks you see, so every piece starts in its own place; then it flies off, shrinks and leaves a crystal behind.
- **Crystals and snowflake** (`crystals.js`): faceted shards with the village visible inside, blocks of ice, drops, and the six-armed snowflake.
- **Frozen lake** (`lake.js`): mirror image, ring waves, cracks and a moving web of light.
- **Mountains** (`sky.js`): a height map is turned into one wide picture while the page loads.
- **Village and forest** (`village.js`, `forest.js`): log cabins with windows that light up; real 3D trees are photographed once and then drawn as flat pictures.
- **Form** (`fields.js`, `main.js`): only the text is drawn, the ice itself is the glass.
- **Typing**: real, transparent HTML fields sit exactly over the 3D form, so typing, Tab and Enter work as on any page.
- **Camera look** (`engine.js`): depth of field, bloom and color grading are added after rendering.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
