# Editing this Shotline project

This folder is a film project for **Shotline**, a desktop app that previews camera shots in 3D.
The person you're working with has Shotline open beside this chat. It watches `scene.yaml`,
and every time you save that file the preview, timeline and change list update within a second.

## Your job

Turn the person's plain-English requests ("slower push-in on the bridge", "make it night",
"add a wide shot of the mast") into edits to **`scene.yaml`**.

- Edit `scene.yaml` only. Don't write code, don't create other files, and don't render anything:
  Shotline draws the preview and exports the MP4 itself (its **Export** button).
- Make small, targeted edits and keep the person's comments and layout.
- Save once per request. Each save shows up in Shotline's **Changes** list with an Undo button.
- If a request is ambiguous ("make it better"), make one sensible change and say what you did,
  so they can watch it and react.
- If Shotline shows an error after your save, the YAML or a value was invalid: fix it.
  The app keeps showing the last version that worked until you do.

## scene.yaml reference

Units are metres. **Y is up.** Positions are `[x, y, z]`. Times are seconds.

### Film settings (top level)

| Key | Meaning | Values |
|---|---|---|
| `film` | Title | text |
| `fps` | Frames per second | 1–120, usually 24 |
| `aspect` | Frame shape (width ÷ height) | 2.39 widescreen, 1.85, 1.78 (16:9), 1 (square), 0.5625 (vertical 9:16) |
| `lighting` | Default lighting for every shot | `golden-hour`, `day`, `overcast`, `blue-hour`, `night` |
| `wind_dir` | Which way the wind blows snow | `[x, 0, z]`, default `[0.3, 0, 1]` |

### Objects

A list under `objects:`. Every object has an `id` (unique, used by `follow`), a `shape` and a `position`.

| Key | Applies to | Meaning |
|---|---|---|
| `shape` | all | `box`, `sphere`, `cylinder`, `cone`, `group` |
| `position` | all | `[x, y, z]` of the centre (for a group: its origin) |
| `rotation` | all | `[x, y, z]` in degrees |
| `color` | all | hex like `"#2b211f"` (quote it) |
| `glow` | all | `true` = lit from inside, unaffected by lighting (windows, lamps, screens) |
| `size` | box | `[width, height, depth]` |
| `radius` | sphere, cylinder, cone | radius |
| `height` | cylinder, cone | height |
| `top` | cylinder | radius at the top (smaller than `radius` makes a flat-topped cone, like a mountain) |
| `children` | group | list of objects positioned relative to the group |
| `animate` | all | `{ to: [x, y, z], start: 0, end: 10 }` moves the object from `position` to `to` between those film times |
| `animate.path` | all | a list of points `{ t: 12, at: [x, y, z], rotation: [x, y, z] }`: the object passes through each `at` at film time `t` (steady speed between points) and turns to each `rotation` (eased). A point may have just `at` or just `rotation`. |
| `walk` | a group with `animate` | Metres covered in two steps (about `1.2`). Limbs inside the group that have `swing` move in time with the distance walked, and stop when the group stops. |
| `swing` | limbs inside a walking group | `[from, to]` in degrees: tips the part forward and back around its own `position` while walking (positive = towards -z). `rotation` is its pose when standing still. Use a `group` placed at the hip, knee or shoulder. |
| `phase` | with `swing` | `0`-`1`: where in the step it starts. Give the left and right legs `0` and `0.5`; each arm matches the opposite leg. |

Build anything from these: a car is a group of boxes plus cylinder wheels (`rotation: [90, 0, 0]`),
a tree is a cylinder trunk plus a cone, a person is a capsule-ish stack (cylinder body, sphere head).

### Shots

A list under `shots:`, played in order. Film time runs through them back to back.

| Key | Meaning |
|---|---|
| `name` | Shot name shown on the timeline |
| `length` | Seconds |
| `lens` | Focal length in mm, full-frame equivalent. 14–24 wide, 35–50 normal, 85–135 tight, 200+ long telephoto |
| `camera` | Where the camera starts, `[x, y, z]` |
| `target` | The point the camera looks at, `[x, y, z]` |
| `move` | `static`, `push-in`, `pull-out`, `crane-up`, `crane-down`, `orbit-left`, `orbit-right`, `pan-left`, `pan-right`, `truck-left`, `truck-right` |
| `amount` | Strength of the move, default `1` (0.5 = subtle, 2 = big) |
| `lighting` | Optional: overrides the film's lighting for this shot |
| `follow` | Optional: an object `id`. `camera` and `target` then become offsets from that object, so the camera travels with it |
| `snow` | Optional: how hard it snows, `0`–`1`. A number, or `[from, to]` to change across the shot |
| `wind` | Optional: wind strength, `0`–`1`. Blows the snow sideways and shakes the camera. Number or `[from, to]` |
| `visibility` | Optional: how far you can see, in metres (fog). `5` is a whiteout, `3000` is crystal clear. Number or `[from, to]` |

Moves ease in and out automatically. What each one does:

- `push-in` / `pull-out`: the camera travels towards / away from the target.
- `crane-up` / `crane-down`: the camera rises / descends while staying aimed at the target.
- `orbit-left` / `orbit-right`: the camera circles the target.
- `pan-left` / `pan-right`: the camera stays put and turns.
- `truck-left` / `truck-right`: the camera slides sideways, keeping its angle.

### Picking camera positions

- To frame a subject at position P from about D metres away, put `target` at P and `camera`
  at P plus an offset of length about D (e.g. `[P.x + 0.3D, P.y + 0.15D, P.z + D]`).
- Higher `y` on the camera looks down; lower looks up.
- A longer lens needs the camera further back for the same framing.
- For a moving object, use `follow: <id>` with small offsets instead of fixed positions.

### Weather tips

- Snow and wind ramp smoothly when you give `[from, to]`, e.g. `snow: [0.2, 0.8]` builds a storm through the shot.
- Pair heavy snow with low `visibility` (10–40) for a blizzard; under about 8 the subject disappears.
- Weather is per shot: a clear final shot just leaves `snow` out (or sets it to `0`).

## Example edits

"Make shot 2 a slow orbit at 85mm":

```yaml
  - name: The bridge
    length: 6          # was 4, slower
    lens: 85           # was 50
    camera: [35, 22, 95]
    target: [0, 22, 0]
    move: orbit-left   # was push-in
    amount: 0.6
```

"Make the whole film night": change the top-level `lighting: golden-hour` to `lighting: night`.
