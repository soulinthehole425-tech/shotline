# Credits

Shotline is built on other people's work. Thank you to all of them.

## Real-ESRGAN: the sharpening behind "Make it 1080p"

- **[Real-ESRGAN](https://github.com/xinntao/Real-ESRGAN)** by **Xintao Wang** and contributors, BSD 3-Clause License. Shotline includes its `realesr-animevideov3` model.
- **[Real-ESRGAN-ncnn-vulkan](https://github.com/xinntao/Real-ESRGAN-ncnn-vulkan)** by **Xintao Wang**, MIT License. This is the program Shotline runs, unchanged.
- It is based on **[realsr-ncnn-vulkan](https://github.com/nihui/realsr-ncnn-vulkan)** by **nihui**, MIT License, and uses
  **[ncnn](https://github.com/Tencent/ncnn)** by **Tencent**, BSD 3-Clause License, and **[libwebp](https://github.com/webmproject/libwebp)** by **Google**, BSD 3-Clause License.

The research: *Real-ESRGAN: Training Real-World Blind Super-Resolution with Pure Synthetic Data*, by Xintao Wang, Liangbin Xie, Chao Dong
and Ying Shan, ICCV Workshops 2021 ([paper](https://arxiv.org/abs/2107.10833)).

## Also inside Shotline

- **[three.js](https://threejs.org)**, MIT License: the 3D view.
- **[FFmpeg](https://ffmpeg.org)**, GPL version 3 or later, through [ffmpeg-static](https://github.com/eugeneware/ffmpeg-static): makes and reads the videos. It runs as a separate program.
- **[Electron](https://www.electronjs.org)**, MIT License: the app window.
- **[yaml](https://github.com/eemeli/yaml)**, ISC License: reads and saves `scene.yaml`.
- **[js-yaml](https://github.com/nodeca/js-yaml)**, MIT License: reads big `scene.yaml` files quickly.

## Used if you have them, not included

- **[Ollama](https://ollama.com)** and **[Qwen](https://github.com/QwenLM)** by Alibaba Cloud: read the pictures in the Check tab.

The full license texts for the sharpening parts are in the [`licenses`](licenses) folder, which is also inside every installed copy. The other parts keep
their own license files next to them. None of these projects endorse Shotline.
