# Shotline (working name)

Plan camera shots in 3D by chatting with Claude Code or Codex. Shotline watches your project's
`scene.yaml`, and every time the AI saves it the preview, timeline and change list update within
about a second. When you're happy, export an MP4 (1080p or 4K) on your own computer.

## Run it

```
npm install
npm start
```

It opens the sample film **Last Train North** (`projects/last-train-north`).

## Work with an AI

1. Open a terminal in the project folder, e.g. `projects/last-train-north`.
2. Start Claude Code (`claude`) or Codex there. They read `CLAUDE.md` / `AGENTS.md`, which
   explain the scene format.
3. Ask in plain English: "make shot 2 a slow orbit at 85mm", "make it night", "add a wide shot of the mast".
4. Watch Shotline update. Every change appears under **Changes** with an **Undo** button.

You can also click lens, move, length and lighting in the **Shot** tab. Those edits are written
back into `scene.yaml`, keeping your comments.

## What's in version 1

- Live 3D preview (Three.js) with framing guides, play/pause, shot skipping and scrubbing
  (Space plays/pauses, ←/→ step one frame).
- Full screen for the preview and for finished videos: the corner-arrows button, F, or a
  double-click on the preview. Esc leaves it.
- Timeline with shot thumbnails, camera-move labels and a playhead.
- 11 camera moves, real lens focal lengths, 5 lighting presets, objects that move over time,
  and a camera that can follow an object.
- Change history from outside edits, with Undo.
- Clear error messages if `scene.yaml` has a mistake (the last working version stays on screen).
- MP4 export with FFmpeg bundled in, with progress, a live frame preview and an exports list.
- Optional shot info on exported videos: shot number and name, lens, move and timecode in the corners
  (on by default; switch it off in the Export panel).
- A storyboard sheet (Export → Make storyboard): one A4 landscape page with a picture of every shot plus
  its timing, lens, move, lighting and weather, saved as PDF and PNG.
- Updates: installed copies ask GitHub when they open, and every few hours after, whether a newer version is out, and
  show a notice. Update now downloads the installer, checks its SHA-256 fingerprint and starts it. Nothing downloads
  until you click. Click the version number at the top to go back to the version before.
- One shared `Renders` folder (next to the app, e.g. `A:\Shotline\Renders`) for every film's videos and
  storyboards, named after the film (`the-climb_v3.mp4`). The Renders tab lists all of them, newest first.
- A Renders tab that plays each new video and shows each storyboard as soon as it's saved.
- A finished look: surface finishes (matte, satin, glossy, metal, chrome, glass, cloth, skin), surface
  textures drawn by Shotline (rock, concrete, wood, bark, fabric, brushed metal, snow, grass, skin), rounded
  box edges, reflections of the sky, soft shadows that follow the camera's subject, contact shadows (ambient
  occlusion), glow that blooms, and lens focus with background blur. Playback draws quickly; a paused frame,
  exports, thumbnails and storyboards get every effect.
- People who move by themselves (`shape: person`): say what they do and when, and Shotline works out the weight, feet
  and knees. Walking, sitting on a bike and getting off, stepping over walls, fighting, capoeira, and movements you
  download from Mixamo. A movement check gives the time of anything that looks wrong.
- Sculpted shapes for curved and living things: `lathe` (an outline spun round), `tube` (a smooth line with a
  thickness that can taper) and `mesh` (hand-placed triangles), plus `facets: true` for a low-poly look and
  `scale` to stretch any shape. The Lantern Koi project is an example.
- 3D models: `.glb`/`.gltf` files in a project's `models/` folder (`shape: model`), scaled to a height,
  with their own animations played in time with the film (or with the steps of a walking group).

From a terminal, without opening the window:

```powershell
node_modules\electron\dist\electron.exe . --render --project=projects\the-climb
node_modules\electron\dist\electron.exe . --render --project=projects\the-climb --info=0
node_modules\electron\dist\electron.exe . --storyboard --project=projects\the-climb
```

The first renders the MP4 with shot info, the second without it, and the third makes the storyboard.
- Light, Dark and Auto themes. Auto follows sunset and sunrise for your location
  (pin button; it estimates from your time zone until you set one).

## Make it 1080p

Renders tab, open a video, **Make it 1080p**. It sharpens a smaller video (a 480p Kling draft, say) on this computer for free,
keeps the sound, and saves a new file. **Compare one picture first** shows before and after; **Just a part** does only the seconds you pick.
It uses the best graphics card it finds and moves to the next one if that card stops. **Add a video…** copies a video in from anywhere.
The sharpening is done by [Real-ESRGAN](https://github.com/xinntao/Real-ESRGAN) by Xintao Wang and contributors, which comes inside the installers. Running from this folder? `npm run upscaler` adds it, or unzip it into `Tools/Real-ESRGAN` beside the `Renders` folder.
It only sharpens: it can't redraw a face or hand that came out wrong.

## Check my pictures

**Check** tab, **Choose pictures…**. An AI on this computer looks at each one before you pay to animate it. It says what the picture shows and
flags extra or missing heads, arms, legs and fingers, and too many people if you set **People in each**. Click a result to see the picture big.
If Menace or Mara is in all of them, tap the name (a tick shows it's on) to check their own rules too: his metal arm is the right one, her right hand has only three digits.
It needs [Ollama](https://ollama.com/download) and a picture-reading model: Shotline uses `qwen3.8:27b` (18 GB, the best in our tests), or `qwen4:35b` if that is the only one you have.
If Ollama is closed, Shotline opens it and closes it again after. If an AI is already open in Ollama, Shotline asks before interrupting it. It can miss things, so look at each picture yourself too.
Character rules live in `src/main/check.js`. The AI only reports what it sees; the code works out the character's own left and right.

Not yet: Kling enhancement, audio tracks.

## Credits

**"Make it 1080p" is powered by [Real-ESRGAN](https://github.com/xinntao/Real-ESRGAN)**, by **Xintao Wang and contributors** (BSD 3-Clause), run through
[Real-ESRGAN-ncnn-vulkan](https://github.com/xinntao/Real-ESRGAN-ncnn-vulkan) (MIT), which builds on [realsr-ncnn-vulkan](https://github.com/nihui/realsr-ncnn-vulkan) by nihui (MIT)
and [ncnn](https://github.com/Tencent/ncnn) by Tencent (BSD 3-Clause).

Shotline also uses [three.js](https://threejs.org), [FFmpeg](https://ffmpeg.org), [Electron](https://www.electronjs.org) and [yaml](https://github.com/eemeli/yaml).
The full list and the licenses are in [THIRD-PARTY.md](THIRD-PARTY.md).

## Self-test

```
npm run smoke
```

Loads the sample, renders frames, simulates an outside edit, captures light/dark screenshots and
exports a 2-second MP4 into `smoke-output/`. Add `-- --bench` to time a full 1080p export instead.

## Layout

- `src/main/main.js`: window, project folder watching, saving, FFmpeg export
- `src/main/scene.js`: reads and checks `scene.yaml`, lists what changed
- `src/renderer/stage.js`: builds the 3D scene, camera moves, lighting
- `src/renderer/app.js`: the editor screen
- `projects/last-train-north/`: sample film plus the AI instructions (`AGENTS.md`, `CLAUDE.md`)

## Installing on other computers

- **Windows:** run `npm run dist:win`. The installer appears as `dist\Shotline-Setup-<version>.exe`. Copy it to any
  Windows PC and run it; it adds Start-menu and desktop shortcuts.
- **Mac and Linux:** each system has to build its own installer (FFmpeg is different on each), so the
  `.github/workflows/build.yml` workflow builds them on GitHub (Windows, Mac with Apple chip, Mac with Intel chip, Linux): open the repo's **Actions** tab, pick
  **Build installers**, then **Run workflow**, and download the files when it finishes. Pushing a tag such as
  `v0.1.0` also attaches them to a GitHub Release.
- When installed, films live in **Documents/Shotline/Projects** (the four sample films are copied there on first
  run) and renders go to **Documents/Shotline/Renders**.
- The installers aren't code-signed yet. Windows shows a SmartScreen warning ("More info" → "Run anyway").
  On a Mac, right-click the app → **Open** the first time; if macOS says it's damaged, run
  `xattr -cr /Applications/Shotline.app` in Terminal.
