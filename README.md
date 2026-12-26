# AreWeBorg

Static site for [areweborg.online](https://areweborg.online): a global anonymized relay map and an anonymized compute resource matrix.

GitHub Pages serves this repository from the `main` branch root. The custom domain is set in `CNAME`.

Open `index.html` locally, or serve the folder with any static file server. No build step is required.

Relay locations and open-source iperf3 WAN results live in `hubs.json`. Compute resource and benchmark rows live in `minds.json`. Both files use anonymized identifiers only. The map and tables read those files on load, so serve the folder over HTTP.

GPU cells show VRAM count plus FP16 TFLOPS and VRAM bandwidth, and the GPU column sorts by `gpuFp16Tflops`.
