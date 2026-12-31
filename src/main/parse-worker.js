// Reads a film's scene.yaml away from the window, so a big one never freezes Shotline while it opens.
const { parentPort, workerData } = require('worker_threads');
const { parseScene } = require('./scene');
parentPort.postMessage(parseScene(workerData));
