# AreWeBorg

Static Commodore 64 artistic homepage for [areweborg.online](https://areweborg.online).

GitHub Pages serves this repository from the `main` branch root. The custom domain is set in `CNAME`.

Open `index.html` locally, or serve the folder with any static file server. No build step is required.

HiveMind resource and benchmark rows live in `minds.json`. Add a new mind object or fill pending `null` fields after a run; the table reads that file on load. GPU cells show VRAM count plus FP16 TFLOPS and VRAM bandwidth, and the GPU column sorts by `gpuFp16Tflops`. Serve the folder over HTTP so the browser can fetch the JSON.
