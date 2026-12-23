# 16 The Laboratory Inside a Clock

[O‘zbekcha](README.uz.md)

[![The Laboratory Inside a Clock](preview.jpg)](https://lab.soddalab.uz/16-clock-lab/)

**[Open it live](https://lab.soddalab.uz/16-clock-lab/)**

Book an hour in an engineering lab on a dial of sixteen white blocks. Taken hours hold green glass, free ones are empty slots. A robot arm on the central platform picks up your hour and sets it into its slot, and if somebody gets there first, that slot turns red and the arm offers the next free hour. A glass key then grows in the gripper and your lab pass is ready to save to a calendar. The bookings are sample data: nothing is sent or stored. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then every step waits for you.

| Action | Result |
|---|---|
| **Equipment**, **Day** and **Time** in the panel | Open a list and pick from it |
| Press the glass dome | Picks the equipment and starts the booking |
| Drag the dial while choosing a day | Turns it to another day |
| Press an empty slot on the dial | The robot brings that hour |
| Drag the glowing block | Moves your hour to another slot |
| **Confirm** | The robot places the block. If the hour was just taken, choose the glowing slot or another free one |
| **Get the pass** | A glass key grows and the pass opens |
| **Save to calendar** | Downloads the booking as an `.ics` file |
| **New booking** | Starts again |

## Options

Add these to the address, for example `?quality=lite&start=8`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **State** (`state.js`, `controls.js`): the demo is a function of time; once a visitor steps in, every gate waits for a choice.
- **Robot arm** (`robot.js`, `kinematics.js`, `motion.js`): inverse kinematics finds the angle of every joint, so the gripper really reaches each slot.
- **Dial** (`dial.js`): hour blocks, slots, brass rails and glass pieces, with a real shadow in every slot.
- **Dragging** (`dragging.js`): a ray from the pointer finds the slot, so blocks follow a mouse or a finger.
- **Glass** (`dome.js`, `key.js`): the dome and the clover-headed key are built from formulas.
- **Panel** (`panel.js`, `data.js`): real HTML drawn from the same state; free hours are counted from one table.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
