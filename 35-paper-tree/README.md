# 35 The tree that grew from paper

[O‘zbekcha](README.uz.md)

[![The tree that grew from paper](preview.jpg)](https://lab.soddalab.uz/35-paper-tree/)

**[Open it live](https://lab.soddalab.uz/35-paper-tree/)**

A certificate check that you can see. Type a code, and a brass key comes down to a star-shaped socket in the paper. A wrong character grows an extra tooth on the key, so it does not fit. With a correct code glowing roots search the registry, and when the record exists, a golden tree grows out of the sheet and sinks back into it as a watermark. This is a study mock-up with a sample registry: the code is never sent or stored. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then it follows you.

| Action | Result |
|---|---|
| **Open the sample**, or press the sheet | Opens the socket and the code field |
| Type a code such as DEMO-042, or press a sample code | The key follows the code; a wrong character turns red |
| The correction button next to the message | Replaces the wrong character |
| **Verify**, or Enter | The roots look for the record |
| **Open the matching record** | The tree grows and the record card opens |
| **Change the code** | Appears when no record was found |
| **New code** | The tree becomes a watermark and a blank sheet arrives |

## Options

Add these to the address, for example `?quality=low&start=6`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **Code check** (`registry.js`): the format and the registry are checked separately, and look-alike letters get a suggestion.
- **Key** (`key.js`): the outline of the brass key is computed from the errors in the code.
- **Tree** (`tree-shape.js`, `tree.js`, `tubes.js`): trunk, branches, leaves and flowers grow from the numbers of the record, so every record has its own tree.
- **Roots** (`roots.js`): five main tips stand for the five records, and the search lights them one by one.
- **Sheet and watermark** (`paper.js`, `watermark.js`): torn paper, a carved pattern and a medallion drawn from the same record.
- **Panel** (`panel.js`, `state.js`): real HTML; the demo and the visitor drive the same set of values.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
