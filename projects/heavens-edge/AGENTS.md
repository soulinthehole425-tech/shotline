# Editing this Shotline project

This folder is a film project for **Shotline**, a desktop app that previews camera shots in 3D.
The person you're working with has Shotline open beside this chat. It watches `scene.yaml`,
and every time you save that file the preview, timeline and change list update within a second.

## Your job

Turn the person's plain-English requests ("slower push-in on the bridge", "make it night",
"add a wide shot of the mast") into edits to **`scene.yaml`**.

- **Never use Blender or any other 3D program or script** to build characters, sets or previews. Build everything
  from Shotline's own shapes in `scene.yaml`: `lathe`, `tube` and `mesh` for people and creatures, with `finish` and
  `texture`. If something can't be done that way, say so and ask; don't reach for another tool.
- Edit `scene.yaml` only (and `notes.yaml`, see below). Don't write code, don't create other files, and don't render anything:
  Shotline draws the preview and exports the MP4 itself (its **Export** button).
- Make small, targeted edits and keep the person's comments and layout.
- Save once per request. Each save shows up in Shotline's **Changes** list with an Undo button.
- If a request is ambiguous ("make it better"), make one sensible change and say what you did,
  so they can watch it and react.
- If Shotline shows an error after your save, the YAML or a value was invalid: fix it.
  The app keeps showing the last version that worked until you do.

## Notes from the person

They can pin notes to a moment in Shotline. The notes are saved in `notes.yaml`, beside `scene.yaml`. When they say
"fix my notes" (or mention their notes), read that file and work through every note with `done: false`:

- `on: preview` is this film's live preview; anything else is a video in the Renders folder. `time` is in seconds from
  its start, and `shot` says which shot that was when they wrote it.
- Fix it in `scene.yaml`. A note on a finished video that didn't come from this preview may need a new clip instead:
  say so and ask first, above all if it costs money.
- Then set that note's `done: true` and add `reply:` with one short line on what you changed. Leave everything else in
  the file alone, and never mark a note done that you couldn't fix: tell the person why instead.

## scene.yaml reference

Units are metres. **Y is up.** Positions are `[x, y, z]`. Times are seconds.

### Film settings (top level)

| Key | Meaning | Values |
|---|---|---|
| `film` | Title | text |
| `fps` | Frames per second | 1–120, usually 24 |
| `aspect` | Frame shape (width ÷ height) | 2.39 widescreen, 1.85, 1.78 (16:9), 1 (square), 0.5625 (vertical 9:16) |
| `hide_loose` | Leave out loose hair and cloth, for a guide video | `true` or `false` |
| `lighting` | Default lighting for every shot | `golden-hour`, `day`, `overcast`, `blue-hour`, `night` |
| `wind_dir` | Which way the wind blows snow and rain | `[x, 0, z]`, default `[0.3, 0, 1]` |
| `bloom` | How much bright and glowing things spill light into the air | `0`–`1`, default `0.4` |
| `fill` | How much soft light reaches the shadows. Raise it when a night scene is too dark to read | `0`–`8`, default `1` |

### Objects

A list under `objects:`. Every object has an `id` (unique, used by `follow`), a `shape` and a `position`.

| Key | Applies to | Meaning |
|---|---|---|
| `shape` | all | `box`, `sphere`, `cylinder`, `cone`, `capsule`, `lathe`, `tube`, `mesh` (sculpted shapes, see below), `person` (moves by themselves, see below), `group`, `model` |
| `position` | all | `[x, y, z]` of the centre (for a group: its origin) |
| `rotation` | all | `[x, y, z]` in degrees |
| `color` | all | hex like `"#2b211f"` (quote it) |
| `glow` | all | `true` = lit from inside and glowing (windows, lamps, screens, blades, magic). A number sets the strength: `0.5` faint, `1` normal, `3` blinding |
| `light` | all | Makes the object a lamp that really lights what is near it. A number: `5` a candle, `20` a street lamp, `60` a blast. Its colour is the object's `color`. Pair it with `glow`. Keep to about a dozen lit at once; an object at `scale: 0` gives no light |
| `reach` | with `light` | How many metres the light carries, default `12` |
| `finish` | all but group | How the surface catches light: `matte` (default), `satin`, `glossy` (lacquer, wet paint, polished stone), `metal`, `chrome` (mirror-like), `glass` (see-through), `cloth` (soft fabric sheen), `skin` |
| `texture` | all but group | Surface detail drawn by Shotline: `rock`, `concrete`, `wood`, `bark`, `fabric`, `metal` (brushed), `snow`, `grass`, `skin`. Combines with `color` and `finish` |
| `roughness`, `metalness` | all but group | Optional fine-tuning, `0`–`1`, overriding the `finish` |
| `round` | box | Rounds the edges and corners by this many metres (e.g. `0.05`), so boxes look made rather than cut |
| `scale` | all | Stretches the shape: a number, or `[x, y, z]` along its own axes (e.g. `[1, 1, 0.6]` slims it sideways). Applied before `rotation` |
| `facets` | rounded and sculpted shapes | `true` = the low-poly look: flat faces that each catch the light, like a paper model. `sides` sets how many faces go round (default 10) |
| `size` | box | `[width, height, depth]` |
| `radius` | sphere, cylinder, cone | radius |
| `height` | cylinder, cone, capsule | height (a capsule's is end to end) |
| `radius` (capsule) | capsule | a pill shape: good for limbs, bodies and fingers |
| `top` | cylinder | radius at the top (smaller than `radius` makes a flat-topped cone, like a mountain) |
| `children` | group | list of objects positioned relative to the group |
| `file` | model | a `.glb` or `.gltf` file inside this project folder, e.g. `models/knight.glb`. `position` is the point under its feet |
| `height` | model | scales the model to this height in metres (e.g. `1.8` for a person). Or use `scale` (a number or `[x, y, z]`) |
| `clip` | model | the name (or number, from `0`) of an animation inside the file to play, e.g. `Walk`. It runs with film time; inside a walking group, one loop of it is two steps |
| `keep_origin` | model | `true` = place the file by its own zero point instead of by its feet. Use it when the animation inside the file already moves the figure around the set |
| `animate` | all | `{ to: [x, y, z], start: 0, end: 10 }` moves the object from `position` to `to` between those film times |
| `animate.path` | all | a list of points `{ t: 12, at: [x, y, z], rotation: [x, y, z], scale: 1 }`: the object passes through each `at` at film time `t` (steady speed between points), turns to each `rotation` and grows or shrinks to each `scale` (both eased). A point may have any of the three. `scale: 0` hides it: use it to make blasts, shockwaves and lightning appear and vanish, or clouds blow apart. |
| `walk` | a group with `animate` | Metres covered in two steps (about `1.2`). Limbs inside the group that have `swing` move in time with the distance walked, and stop when the group stops. |
| `swing` | limbs inside a walking group | `[from, to]` in degrees: tips the part forward and back around its own `position` while walking (positive = towards -z). `rotation` is its pose when standing still. Use a `group` placed at the hip, knee or shoulder. |
| `phase` | with `swing` | `0`-`1`: where in the step it starts. Give the left and right legs `0` and `0.5`; each arm matches the opposite leg. |

### Sculpted shapes

Use these for anything living or curved: bodies, heads, fish, whale-like creatures, vases, boats, trees, horns, tails.
They look far better than stacked boxes.

- **`lathe`**: draw half the outline and it is spun round the upright (y) axis.
  `profile: [[radius, height], ...]` from bottom to top, relative to `position`. Start and end at radius `0` to close it.
  A few points are enough: Shotline draws a smooth curve through them (with `facets: true` it keeps the corners).
  To lay it down (a fish or a body lying along x), use `rotation: [0, 0, -90]`; the bottom of the outline becomes the front.
  Slim or flatten it with `scale: [1, 1, 0.6]`.
- **`tube`**: a smooth line through `path: [[x, y, z], ...]` with a thickness. `radius` is one number, or a list
  that changes along the path, e.g. `[0.3, 0.2, 0]` for a tapering tail or tentacle ending in a point.
- **`mesh`**: place the triangles yourself. `points: [[x, y, z], ...]` and `faces: [[0, 1, 2], ...]`, each face
  listing 3 (or 4) point numbers counting from 0. For fins, wings, sails, blades, crystals, rocky outcrops.
  Faceted by default; `facets: false` smooths it.

Example, a fish swimming along +x (nose at the group's origin):

```yaml
  - id: fish
    shape: group
    position: [0, 2, 0]
    children:
      - {id: fish-body, shape: lathe, profile: [[0, 0], [0.22, 0.08], [0.42, 0.45], [0.5, 1.1], [0.4, 1.8], [0.2, 2.5], [0, 3]], rotation: [0, 0, -90], scale: [1, 1, 0.62], color: "#f2662a", finish: glossy}
      - {id: fish-tail, shape: mesh, points: [[2.75, 0, 0], [3.75, 0.75, 0], [3.45, 0, 0], [3.75, -0.65, 0]], faces: [[0, 1, 2], [0, 2, 3]], color: "#ff9a55"}
      - {id: fish-whisker, shape: tube, path: [[0.08, -0.08, 0.12], [-0.2, -0.25, 0.3], [-0.45, -0.55, 0.28]], radius: [0.03, 0.018, 0], color: "#ff9a55"}
      - {id: fish-eye, shape: sphere, position: [0.38, 0.1, 0.24], radius: 0.07, color: "#141414", finish: glossy}
```

The **Lantern Koi** project is a full example built this way.

Build anything from these: a car is a group of boxes plus cylinder wheels (`rotation: [90, 0, 0]`),
a tree is a cylinder trunk plus a cone. For people, use `shape: person` below.

### People who move by themselves

Use `shape: person` for anybody who walks, fights, sits on a bike or climbs over something. Say what they do and when,
and Shotline works out the weight, the feet, the knees and the timing. Don't move a person with `animate`.
At rotation `[0, 0, 0]` they face +z.

```yaml
  - id: rider
    shape: person
    height: 1.8
    position: [0, 0, 0]
    rotation: [0, 90, 0]
    skin: "#8a5636"
    top: "#c96a2b"
    legs: "#2b2f38"
    moves:
      - {t: 0, do: sit, on: bike, seat: [0, 0.78, -0.24], grips: [[0.32, 1.03, 0.3], [-0.32, 1.03, 0.3]]}
      - {t: 0.7, do: off, side: left}
      - {t: 3.3, do: walk, to: [-4.2, 0, -1.6]}
```

Colours: `skin`, `hair`, `top`, `legs`, `boots`, `coat`, or `plain` for one colour all over. Also `coat_length`, `braids` (how many) and `braid_length`.

Every move has `t` (seconds) and `do`. `who: other-id` aims it at another person. `at` and `to` are places, `[x, y, z]`.

| `do` | What happens | Also takes |
|---|---|---|
| `walk` | Walks to `to`, turning first if needed | `speed` (metres a second, usually 1.35) |
| `turn` | Turns on the spot to `face` (degrees) or `who` | `guard: true` |
| `look` | Eyes and head go to `at` or `who` | |
| `sit` | Sits astride something. `seat` and `grips` are measured from the thing in `on` | `on`, `grips` (left hand, then right) |
| `off` | Gets off it, leg over the back. Takes about 2.8 s | `side: left` or `right` |
| `over` | Walks up to `what` and steps over it. Up to 0.68 m high and 0.45 m deep | `lead: left` or `right`, `to` |
| `guard`, `relax` | Hands up, hands down | `who` |
| `step` | A fighter's step, `gap` metres from `who` | `gap`, `to` |
| `punch` | Lands at time `t` on `who` or `at` | `hand`, `part`, `kind: hook`, `power` |
| `kick` | Lands at time `t` | `leg`, `part`, `kind: front`, `drop: true` knocks them down |
| `block`, `dodge` | Stops or slips a blow that lands at the same `t` | `hand`; `way: left`, `right` or `down` |
| `hit`, `fall`, `rise` | Takes a blow, goes down, gets up | `from`, `power` |
| `ginga`, `armada`, `negativa`, `cartwheel`, `heelspin`, `sweep`, `esquiva` | Capoeira | `who` |
| `play` | A recorded movement from the Movements folder | `file`, `to`, `time`, `from`, `until` |

- **Movement check.** Shotline lists problems under the preview with the time of each one: hips dropping, a leg that looks
  straight while it lifts, a foot sliding, a leg going into an object. Fix every line you can before saying you're done.
- A knee pointing straight at the camera looks like a straight leg. If the check says so, move the camera to the side a little.
- For a guide video that goes to a video AI, put `hide_loose: true` at the top of the film. It leaves out braids, coat tails
  and any object marked `loose_part: true`, because the AI copies them stiff.
- `movement: classic` at the top keeps the older movement. It is only there so films made before stay the same. Don't use it in new films.
- A person can't climb stairs or stand on a higher level yet, and `shape: model` files aren't checked for touching.

### Making it look good

- Give surfaces a `finish` and a `texture`: a wooden barrel `texture: wood, finish: satin`, a sword `finish: chrome`,
  armour `finish: glossy`, clothes `finish: cloth, texture: fabric`, faces and hands `finish: skin`, the ground `texture: grass` or `concrete`.
- Round box edges a little (`round: 0.02` on small props, `0.1` on buildings).
- Use `glow` for anything that gives off light: it blooms softly into the air around it.
- Build creatures, armour, props and anybody `shape: person` can't be from sculpted shapes: `lathe` bodies and heads, `tube` limbs and hair, `mesh` capes and blades.
  Match the person's character sheet: skin tone, hair, outfit colours, and which arm or hand is different.
- Use `shape: model` only for a `.glb` the person has put in `models/` and asked you to use. Don't make, suggest or
  download models. A file Shotline can't find shows as a pink stand-in, with a note under the preview.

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
| `rain` | Optional: how hard it rains, `0`–`1`. Darkens and greys the sky and dims the sun. Number or `[from, to]` (e.g. `[0, 0.9]` for rain that starts mid-shot) |
| `wind` | Optional: wind strength, `0`–`1`. Blows the snow and rain sideways and shakes the camera. Number or `[from, to]` |
| `visibility` | Optional: how far you can see, in metres (fog). `5` is a whiteout, `3000` is crystal clear. Number or `[from, to]` |
| `focus` | Optional: an object `id` (or a distance in metres) to keep sharp. Nearer and further things blur, like a real lens. Best on close shots with 50mm+ lenses |
| `blur` | Optional, with `focus`: how much the rest blurs, `0`–`1`, default `0.5` |
| `camera_to`, `target_to` | Optional: `[x, y, z]`. The camera glides from `camera` to `camera_to`, and its aim from `target` to `target_to`, over the shot. Use for custom moves the named ones can't make |
| `lens_to` | Optional: zooms to this focal length over the shot |
| `glide` | Optional, with the above: `smooth` (default, eases in and out) or `steady` (constant speed, best for fast action) |
| `roll` | Optional: tilts the frame, in degrees. `8` is an uneasy dutch angle. Number or `[from, to]` |
| `shake` | Optional: handheld shake, `0`–`1`. Number or `[from, to]`; `[0.8, 0.1]` is an impact that settles |
| `split` | Optional: splits the frame. The shot's own camera fills the top half and `split: { camera: [x, y, z], target: [x, y, z], lens: 85 }` the bottom half (it may have `camera_to` and `target_to`). Great for a stare between two people |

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
- Rain works the same way. A storm: `rain: [0.2, 1]`, `wind: 0.5`, `visibility: 250`, `lighting: overcast`.

### Effects and action

- Energy blasts, shockwaves and auras: glowing spheres or flattened cylinders (`glow: 2`) that grow from `scale: 0`
  to full size in a fraction of a second, then shrink back to `0`. A ring shockwave is a cylinder `size` wide and
  very thin (`height: 0.2`) growing outwards.
- Lightning: a `tube` with a jagged `path`, `glow: 3`, that appears for 0.1–0.3 s (`scale` 0 → 1 → 0).
- Clouds blowing apart: each puff (a sphere, scaled flat) gets a path that flies outwards and shrinks to `0`.
- Fast moves read better when the camera is close (`follow`, long lens) and the cut lands on the impact.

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
