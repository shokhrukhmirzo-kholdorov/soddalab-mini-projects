# 31 This page has moved

[O‘zbekcha](README.uz.md)

[![This page has moved](preview.jpg)](https://lab.soddalab.uz/31-bridge-404/)

**[Open it live](https://lab.soddalab.uz/31-bridge-404/)**

A 404 page that helps. A small robot stands at the edge of a cliff above the clouds, and the page you wanted is on another island. Search for a lesson, and the robot connects a cable: copper plates unfold over it one by one and become a bridge. On the other side a servo motor lesson opens, and its angle slider turns the motor in the scene. The site and its lessons are samples: nothing is sent or stored. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then it follows you.

| Action | Result |
|---|---|
| **Find the lesson**, then type in the search field | Lists matching lessons, even with a small typing mistake |
| ↑ ↓ and Enter in the search | Choose a lesson from the list |
| Choose the servo lesson | The cable connects, the bridge unfolds and the robot runs across |
| Choose another lesson | The path does not reach it, and the lesson can be opened directly |
| Angle slider in the lesson | Turns the servo motor and changes the pulse and the code |
| Press an island or the robot | Chooses that lesson; the robot jumps |
| **Home** | Opens the list of all lessons |

## Options

Add these to the address, for example `?quality=low&start=6`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **Story** (`state.js`, `controls.js`): the demo is a function of time; when a visitor steps in, every step waits for their choice.
- **Robot** (`robot.js`, `pose.js`): two-joint arms and legs, with the whole pose computed from one moment of the story.
- **Cable and bridge** (`cable.js`, `bridge.js`): the cable flies along the arc of a real throw, and copper plates unfold over it.
- **Magnifier** (`magnifier.js`): its glass really enlarges the scene with a second camera.
- **Search** (`catalog.js`): compares every typed word with titles and keywords and forgives small mistakes.
- **World** (`sky.js`, `stone.js`, `world.js`): a sea of clouds, cliffs, floating islands and waterfalls, all built from formulas.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
