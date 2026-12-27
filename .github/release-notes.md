## New in {{VERSION}}

- **People who move by themselves.** Say what somebody does and when, and Shotline works out the weight, feet, knees and timing: walk, turn, look, sit on a bike and get off it, step over a wall or fence, punch, kick, block, dodge, fall and get up, plus capoeira moves.
- **Movement check.** Shotline tells you when and where something looks wrong: hips dropping, a leg that looks straight while it lifts, a sliding foot, or a leg going through an object.
- **Recorded movements.** Shotline can read movement files you download from Mixamo yourself.
- **Cleaner guide videos.** One line in the film (`hide_loose: true`) leaves out braids and coat tails, which video AIs copy stiff.
- The guide your AI helper reads now explains all of this.

## Which download is mine?

| Your computer | Download this |
|---|---|
| **Windows** (64-bit) | `Shotline-Setup-{{VERSION}}.exe` |
| **Mac with an Apple chip** (M1, M2, M3, M4 or newer) | `Shotline-{{VERSION}}-arm64.dmg` |
| **Mac with an Intel chip** (Core i5, i7, i9…) | `Shotline-{{VERSION}}-x64.dmg` |
| **Linux** (64-bit) | `Shotline-{{VERSION}}-x86_64.AppImage` |

**Not sure which Mac you have?** Click the Apple menu → **About This Mac**. If it says **Chip: Apple M…**, take the `arm64` file. If it says **Processor: Intel…**, take the `x64` file. Shotline needs **macOS 12 (Monterey) or newer**.

## Installing

**Windows:** run the `.exe`. If Windows shows "Windows protected your PC", click **More info → Run anyway** (the app isn't code-signed yet).

**Mac:** open the `.dmg` and drag **Shotline** into **Applications**, then open it. If macOS blocks it, go to **System Settings → Privacy & Security**, scroll down and click **Open Anyway** next to the Shotline message. If it says the app "is damaged", run this in Terminal and open it again:

```
xattr -cr /Applications/Shotline.app
```

**Linux:** make the `.AppImage` executable (right-click → Properties → Allow executing, or `chmod +x Shotline-*.AppImage`) and double-click it.

Your films go in **Documents/Shotline/Projects** (four sample films are added the first time) and your renders in **Documents/Shotline/Renders**.

## Credits

"Make it 1080p" is powered by [Real-ESRGAN](https://github.com/xinntao/Real-ESRGAN) by **Xintao Wang and contributors**, which is included in these installers (BSD 3-Clause and MIT licenses). Shotline also uses three.js, FFmpeg and Electron. [Full credits and licenses](https://github.com/soulinthehole425-tech/shotline/blob/main/THIRD-PARTY.md).
