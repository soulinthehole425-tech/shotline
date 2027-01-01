## New in {{VERSION}}

- **Updates tell you themselves.** A notice comes up when a new version is out. Click Update now and Shotline does the rest, or click Later.
- **Go back if you're not happy.** Click the version number at the top to return to the version before. Your films, videos and notes stay.
- **From 0.2.0:** a new look with small pictures of your renders, notes pinned to moments, and much quicker opening and switching.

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
