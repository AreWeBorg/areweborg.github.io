(() => {
  "use strict";

  const W = 320;
  const H = 200;
  const PAL = [
    "#000000", "#FFFFFF", "#880000", "#AAFFEE",
    "#CC44CC", "#00CC55", "#0000AA", "#EEEE77",
    "#DD8855", "#664400", "#FF7777", "#333333",
    "#777777", "#AAFF66", "#0088FF", "#BBBBBB",
  ];
  const RGB = PAL.map((h) => [
    parseInt(h.slice(1, 3), 16),
    parseInt(h.slice(3, 5), 16),
    parseInt(h.slice(5, 7), 16),
  ]);

  const canvas = document.getElementById("screen");
  const ctx = canvas.getContext("2d", { alpha: false });
  const img = ctx.createImageData(W, H);
  const pix = img.data;
  const fb = new Uint8Array(W * H);

  const captionEl = document.getElementById("caption");
  const crtEl = document.getElementById("crt");
  const borderEl = document.getElementById("border");
  const btnSound = document.getElementById("btn-sound");
  const btnCrt = document.getElementById("btn-crt");
  const btnBorder = document.getElementById("btn-border");
  const btnReplay = document.getElementById("btn-replay");
  const btnSkip = document.getElementById("btn-skip");
  const modeButtons = [...document.querySelectorAll("[data-mode]")];

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const FONT = buildFont();
  const stars = makeStars(90);
  const cube = { ax: 0.4, ay: 0.6, az: 0.1 };

  const state = {
    phase: "boot",
    mode: "artwork",
    t: 0,
    bootT: 0,
    bootChars: 79,
    bootSkip: false,
    crt: true,
    border: true,
    sound: false,
    pulse: 0,
    pulseX: 160,
    pulseY: 100,
    raster: 0,
    scrollX: 16,
    typed: 0,
    flash: 0,
  };

  const BOOT_LINES = [
    "",
    "    **** COMMODORE 64 BASIC V2 ****",
    "",
    " 64K RAM SYSTEM  38911 BYTES FREE",
    "",
    "READY.",
    "",
    'LOAD "AREWEBORG",8,1',
    "",
    "SEARCHING FOR AREWEBORG",
    "LOADING",
    "",
    "READY.",
    "RUN",
  ];

  const CAPTIONS = {
    artwork: "The screen is a targeting laser. The feed is a hive.",
    assimilation: "Tap the glass. Watch the collective take the remaining pixels.",
    manifesto: "Resistance was a setting. You left it on silent.",
    monitor: "VIC-II reports: phosphor stable. Identity optional.",
  };

  const MANIFESTO = [
    "ARE WE BORG?",
    "",
    "THE CUBE DOES NOT ARRIVE.",
    "IT IS ALREADY IN YOUR PALM.",
    "",
    "A GREEN LIGHT FINDS THE EYE.",
    "A WHITE LIGHT FINDS THE FACE.",
    "BOTH ARE TARGETING SYSTEMS.",
    "",
    "THE HIVE ONCE SPOKE AS ONE.",
    "NOW IT SPEAKS IN BADGES",
    "AND UNREAD COUNTS.",
    "",
    "ASSIMILATION BY CONVENIENCE.",
    "NO DRILL. NO SURGERY.",
    "ONLY THE NEXT REFRESH.",
    "",
    "YOU LOOK DOWN.",
    "THE IMPLANT LOOKS BACK.",
  ];

  const SCROLL =
    "    ARE WE BORG?  ***  THE FEED ASSIMILATES  ***  YOUR FACE IS LIT BY THE SAME LIGHT THAT TARGETS YOU  ***  HIVE MIND / SOCIAL GRAPH  ***  RESISTANCE IS FUTILE  ***  OR MERELY INCONVENIENT  ***  SCROLL  ***  OBEY  ***  REFRESH  ***  THE CUBE FITS IN A POCKET  ***  ";

  const MONITOR_LINES = [
    "**** AREWEBORG MONITOR ****",
    "",
    "PC  IRQ  SR AC XR YR SP",
    ".;C000 EA31 32 00 00 00 F6",
    "",
    "VIC-II  $D000",
    "BORDER  LIGHT BLUE",
    "SCREEN  320X200 HIRES",
    "PALETTE PEPTO 16",
    "",
    "SID     $D400  MUTED",
    "VOICE1  PULSE",
    "VOICE2  TRIANGLE",
    "VOICE3  NOISE",
    "",
    "PRG  AREWEBORG   LOAD *,8,1",
    "STATUS  ASSIMILATING",
  ];

  let audio = null;

  function buildFont() {
    const g = {};
    const put = (ch, rows) => {
      g[ch] = rows.map((r) => parseInt(r, 2));
    };
    put(" ", ["00000000","00000000","00000000","00000000","00000000","00000000","00000000","00000000"]);
    put("!", ["00011000","00011000","00011000","00011000","00011000","00000000","00011000","00000000"]);
    put('"', ["01100110","01100110","01100110","00000000","00000000","00000000","00000000","00000000"]);
    put("#", ["01100110","01100110","11111111","01100110","11111111","01100110","01100110","00000000"]);
    put("$", ["00011000","00111110","01100000","00111100","00000110","01111100","00011000","00000000"]);
    put("%", ["01100010","01100100","00001000","00010000","00100000","01000110","10000110","00000000"]);
    put("&", ["00111100","01100110","00111100","00111000","01100111","01100110","00111111","00000000"]);
    put("'", ["00011000","00011000","00011000","00000000","00000000","00000000","00000000","00000000"]);
    put("(", ["00001100","00011000","00110000","00110000","00110000","00011000","00001100","00000000"]);
    put(")", ["00110000","00011000","00001100","00001100","00001100","00011000","00110000","00000000"]);
    put("*", ["00000000","01100110","00111100","11111111","00111100","01100110","00000000","00000000"]);
    put("+", ["00000000","00011000","00011000","01111110","00011000","00011000","00000000","00000000"]);
    put(",", ["00000000","00000000","00000000","00000000","00000000","00011000","00011000","00110000"]);
    put("-", ["00000000","00000000","00000000","01111110","00000000","00000000","00000000","00000000"]);
    put(".", ["00000000","00000000","00000000","00000000","00000000","00011000","00011000","00000000"]);
    put("/", ["00000010","00000100","00001000","00010000","00100000","01000000","10000000","00000000"]);
    put("0", ["00111100","01100110","01101110","01110110","01100110","01100110","00111100","00000000"]);
    put("1", ["00011000","00111000","00011000","00011000","00011000","00011000","01111110","00000000"]);
    put("2", ["00111100","01100110","00000110","00001100","00110000","01100000","01111110","00000000"]);
    put("3", ["00111100","01100110","00000110","00011100","00000110","01100110","00111100","00000000"]);
    put("4", ["00001100","00011100","00111100","01101100","01111110","00001100","00001100","00000000"]);
    put("5", ["01111110","01100000","01111100","00000110","00000110","01100110","00111100","00000000"]);
    put("6", ["00111100","01100110","01100000","01111100","01100110","01100110","00111100","00000000"]);
    put("7", ["01111110","00000110","00001100","00011000","00110000","00110000","00110000","00000000"]);
    put("8", ["00111100","01100110","01100110","00111100","01100110","01100110","00111100","00000000"]);
    put("9", ["00111100","01100110","01100110","00111110","00000110","01100110","00111100","00000000"]);
    put(":", ["00000000","00011000","00011000","00000000","00000000","00011000","00011000","00000000"]);
    put(";", ["00000000","00011000","00011000","00000000","00000000","00011000","00011000","00110000"]);
    put("<", ["00001100","00011000","00110000","01100000","00110000","00011000","00001100","00000000"]);
    put("=", ["00000000","00000000","01111110","00000000","01111110","00000000","00000000","00000000"]);
    put(">", ["00110000","00011000","00001100","00000110","00001100","00011000","00110000","00000000"]);
    put("?", ["00111100","01100110","00000110","00001100","00011000","00000000","00011000","00000000"]);
    put("@", ["00111100","01100110","01101110","01101110","01100000","01100010","00111100","00000000"]);
    put("A", ["00011000","00111100","01100110","01100110","01111110","01100110","01100110","00000000"]);
    put("B", ["01111100","01100110","01100110","01111100","01100110","01100110","01111100","00000000"]);
    put("C", ["00111100","01100110","01100000","01100000","01100000","01100110","00111100","00000000"]);
    put("D", ["01111000","01101100","01100110","01100110","01100110","01101100","01111000","00000000"]);
    put("E", ["01111110","01100000","01100000","01111100","01100000","01100000","01111110","00000000"]);
    put("F", ["01111110","01100000","01100000","01111100","01100000","01100000","01100000","00000000"]);
    put("G", ["00111100","01100110","01100000","01101110","01100110","01100110","00111100","00000000"]);
    put("H", ["01100110","01100110","01100110","01111110","01100110","01100110","01100110","00000000"]);
    put("I", ["00111100","00011000","00011000","00011000","00011000","00011000","00111100","00000000"]);
    put("J", ["00011110","00001100","00001100","00001100","00001100","01101100","00111000","00000000"]);
    put("K", ["01100110","01101100","01111000","01110000","01111000","01101100","01100110","00000000"]);
    put("L", ["01100000","01100000","01100000","01100000","01100000","01100000","01111110","00000000"]);
    put("M", ["01100011","01110111","01111111","01101011","01100011","01100011","01100011","00000000"]);
    put("N", ["01100110","01110110","01111110","01111110","01101110","01100110","01100110","00000000"]);
    put("O", ["00111100","01100110","01100110","01100110","01100110","01100110","00111100","00000000"]);
    put("P", ["01111100","01100110","01100110","01111100","01100000","01100000","01100000","00000000"]);
    put("Q", ["00111100","01100110","01100110","01100110","01100110","00111100","00001110","00000000"]);
    put("R", ["01111100","01100110","01100110","01111100","01111000","01101100","01100110","00000000"]);
    put("S", ["00111100","01100110","01100000","00111100","00000110","01100110","00111100","00000000"]);
    put("T", ["01111110","00011000","00011000","00011000","00011000","00011000","00011000","00000000"]);
    put("U", ["01100110","01100110","01100110","01100110","01100110","01100110","00111100","00000000"]);
    put("V", ["01100110","01100110","01100110","01100110","01100110","00111100","00011000","00000000"]);
    put("W", ["01100011","01100011","01100011","01101011","01111111","01110111","01100011","00000000"]);
    put("X", ["01100110","01100110","00111100","00011000","00111100","01100110","01100110","00000000"]);
    put("Y", ["01100110","01100110","01100110","00111100","00011000","00011000","00011000","00000000"]);
    put("Z", ["01111110","00000110","00001100","00011000","00110000","01100000","01111110","00000000"]);
    put("[", ["00111100","00110000","00110000","00110000","00110000","00110000","00111100","00000000"]);
    put("]", ["00111100","00001100","00001100","00001100","00001100","00001100","00111100","00000000"]);
    put("_", ["00000000","00000000","00000000","00000000","00000000","00000000","00000000","11111111"]);
    return g;
  }

  function makeStars(n) {
    const out = [];
    for (let i = 0; i < n; i++) {
      out.push({
        x: Math.random() * W,
        y: Math.random() * H,
        z: 0.3 + Math.random() * 1.7,
        c: Math.random() > 0.82 ? 3 : Math.random() > 0.5 ? 15 : 12,
      });
    }
    return out;
  }

  function pset(x, y, c) {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    fb[y * W + x] = c;
  }

  function pget(x, y) {
    if (x < 0 || y < 0 || x >= W || y >= H) return 0;
    return fb[y * W + x];
  }

  function fill(c) {
    fb.fill(c);
  }

  function rect(x, y, w, h, c) {
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) pset(x + i, y + j, c);
    }
  }

  function hline(x, y, w, c) {
    for (let i = 0; i < w; i++) pset(x + i, y, c);
  }

  function vline(x, y, h, c) {
    for (let j = 0; j < h; j++) pset(x, y + j, c);
  }

  function line(x0, y0, x1, y1, c) {
    x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    for (;;) {
      pset(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  }

  function dither(x, y) {
    return ((x + y) & 1) === 0;
  }

  function blitText(text, x, y, color, maxChars, clipL, clipR) {
    const s = String(text).toUpperCase();
    const n = maxChars == null ? s.length : Math.min(s.length, maxChars);
    const left = clipL == null ? 0 : clipL;
    const right = clipR == null ? W : clipR;
    for (let i = 0; i < n; i++) {
      const glyph = FONT[s[i]] || FONT["?"];
      const gx = x + i * 8;
      for (let row = 0; row < 8; row++) {
        const bits = glyph[row];
        for (let col = 0; col < 8; col++) {
          const px = gx + col;
          if (px < left || px >= right) continue;
          if (bits & (0x80 >> col)) pset(px, y + row, color);
        }
      }
    }
  }

  function textWidth(text) {
    return String(text).length * 8;
  }

  function petsciiBorder(t) {
    const colors = [14, 3, 5, 13, 7, 4];
    for (let x = 0; x < 40; x++) {
      const c1 = colors[(x + ((t / 8) | 0)) % colors.length];
      const c2 = colors[(x + 3 + ((t / 8) | 0)) % colors.length];
      drawPetscii(x * 8, 0, (x + ((t / 10) | 0)) % 4, c1);
      drawPetscii(x * 8, 192, (x + 2 + ((t / 10) | 0)) % 4, c2);
    }
    for (let y = 1; y < 24; y++) {
      drawPetscii(0, y * 8, (y + ((t / 12) | 0)) % 4, 12);
      drawPetscii(312, y * 8, (y + 1 + ((t / 12) | 0)) % 4, 12);
    }
  }

  function drawPetscii(x, y, kind, c) {
    if (kind === 0) {
      rect(x, y, 8, 8, c);
      rect(x + 2, y + 2, 4, 4, 0);
    } else if (kind === 1) {
      for (let j = 0; j < 8; j++) {
        for (let i = 0; i < 8; i++) {
          if (((i + j) & 1) === 0) pset(x + i, y + j, c);
        }
      }
    } else if (kind === 2) {
      hline(x, y + 3, 8, c);
      hline(x, y + 4, 8, c);
      vline(x + 3, y, 8, c);
      vline(x + 4, y, 8, c);
    } else {
      rect(x + 1, y + 1, 6, 6, c);
      pset(x + 3, y + 3, 1);
      pset(x + 4, y + 4, 1);
    }
  }

  function drawStars(t, speed) {
    for (const s of stars) {
      const x = (s.x - t * s.z * speed) % W;
      const px = x < 0 ? x + W : x;
      pset(px, s.y, s.c);
      if (s.z > 1.4) pset(px + 1, s.y, s.c);
    }
  }

  function rotateCube(t) {
    if (!reduceMotion) {
      cube.ax += 0.012;
      cube.ay += 0.017;
      cube.az += 0.007;
    }
    const verts = [];
    for (let i = 0; i < 8; i++) {
      let x = i & 1 ? 1 : -1;
      let y = i & 2 ? 1 : -1;
      let z = i & 4 ? 1 : -1;
      let y1 = y * Math.cos(cube.ax) - z * Math.sin(cube.ax);
      let z1 = y * Math.sin(cube.ax) + z * Math.cos(cube.ax);
      let x2 = x * Math.cos(cube.ay) + z1 * Math.sin(cube.ay);
      let z2 = -x * Math.sin(cube.ay) + z1 * Math.cos(cube.ay);
      let x3 = x2 * Math.cos(cube.az) - y1 * Math.sin(cube.az);
      let y3 = x2 * Math.sin(cube.az) + y1 * Math.cos(cube.az);
      const persp = 2.6 / (3.4 + z2);
      verts.push({
        x: 246 + x3 * 24 * persp,
        y: 70 + y3 * 22 * persp,
        z: z2,
      });
    }
    const edges = [
      [0,1],[1,3],[3,2],[2,0],
      [4,5],[5,7],[7,6],[6,4],
      [0,4],[1,5],[2,6],[3,7],
    ];
    for (const [a, b] of edges) {
      const za = (verts[a].z + verts[b].z) / 2;
      const c = za > 0 ? 5 : 13;
      line(verts[a].x, verts[a].y, verts[b].x, verts[b].y, c);
    }
    for (const v of verts) {
      pset(v.x, v.y, 1);
      pset(v.x + 1, v.y, 13);
    }
    // inner lattice
    line(verts[0].x, verts[0].y, verts[7].x, verts[7].y, 11);
    line(verts[1].x, verts[1].y, verts[6].x, verts[6].y, 11);
  }

  function rasterBars(t) {
    const bands = [6, 14, 3, 5, 13, 7, 8, 4, 2, 10];
    const y0 = 22 + Math.round(Math.sin(t * 0.04) * 2);
    for (let i = 0; i < 8; i++) {
      const y = y0 + i;
      const c = bands[(i + ((t / 5) | 0)) % bands.length];
      hline(8, y, 304, c);
    }
  }

  function fillEllipse(cx, cy, rx, ry, c) {
    for (let y = cy - ry; y <= cy + ry; y++) {
      for (let x = cx - rx; x <= cx + rx; x++) {
        if (inEllipse(x, y, cx, cy, rx, ry)) pset(x, y, c);
      }
    }
  }

  function outlineEllipse(cx, cy, rx, ry, c) {
    for (let y = cy - ry - 1; y <= cy + ry + 1; y++) {
      for (let x = cx - rx - 1; x <= cx + rx + 1; x++) {
        if (!inEllipse(x, y, cx, cy, rx, ry)) continue;
        if (
          !inEllipse(x - 1, y, cx, cy, rx, ry) ||
          !inEllipse(x + 1, y, cx, cy, rx, ry) ||
          !inEllipse(x, y - 1, cx, cy, rx, ry) ||
          !inEllipse(x, y + 1, cx, cy, rx, ry)
        ) {
          pset(x, y, c);
        }
      }
    }
  }

  function inEllipse(x, y, cx, cy, rx, ry) {
    const dx = (x - cx) / rx;
    const dy = (y - cy) / ry;
    return dx * dx + dy * dy <= 1;
  }

  function drawPortrait(t, pulse) {
    const cx = 112;
    const cy = 100;
    const phoneGlow = 0.55 + 0.45 * Math.sin(t * 0.08);
    const laserOn = ((t / 6) | 0) % 7 !== 0;
    const split = 118;

    // shoulders
    for (let y = 150; y < 176; y++) {
      for (let x = 58; x < 176; x++) {
        const nx = (x - 116) / 58;
        const ny = (y - 150) / 28;
        if (nx * nx + ny * ny * 0.55 < 1) {
          pset(x, y, x > split ? 11 : 9);
        }
      }
    }
    for (let x = 58; x < 176; x++) {
      for (let y = 150; y < 176; y++) {
        const nx = (x - 116) / 58;
        const ny = (y - 150) / 28;
        if (nx * nx + ny * ny * 0.55 >= 1) continue;
        const edge =
          ((x - 116) / 58) ** 2 + ((y - 149) / 28) ** 2 * 0.55 >= 1 ||
          y === 175;
        if (edge) pset(x, y, 0);
      }
    }

    // neck
    rect(100, 136, 26, 20, 8);
    rect(118, 136, 10, 20, 12);
    vline(99, 136, 20, 0);
    vline(126, 136, 20, 0);
    hline(108, 148, 12, 5);

    // head fill
    for (let y = cy - 50; y <= cy + 50; y++) {
      for (let x = cx - 42; x <= cx + 42; x++) {
        if (!inEllipse(x, y, cx, cy, 40, 48)) continue;
        if (x >= split) {
          pset(x, y, y > 124 ? 11 : 12);
        } else {
          const dx = x - 176;
          const dy = y - 128;
          const light = Math.max(0, 1 - Math.hypot(dx, dy) / 86) * phoneGlow;
          let c = 8;
          if (x < 86) c = 9;
          if (light > 0.62) c = 7;
          else if (light > 0.4) c = 10;
          pset(x, y, c);
        }
      }
    }
    outlineEllipse(cx, cy, 40, 48, 0);

    // hair
    for (let y = 48; y <= 78; y++) {
      for (let x = 72; x <= 150; x++) {
        if (!inEllipse(x, y, 110, 78, 40, 26)) continue;
        if (y > 64 && inEllipse(x, y, cx, cy, 34, 40) && x > 84 && x < 140) continue;
        pset(x, y, x >= split ? 11 : 0);
      }
    }
    for (let x = 84; x < 142; x++) {
      pset(x, 64 + ((x >> 2) & 1), x >= split ? 12 : 11);
    }

    // ear + bud
    fillEllipse(76, 104, 6, 10, 9);
    outlineEllipse(76, 104, 6, 10, 0);
    rect(73, 100, 5, 8, 1);
    rect(74, 101, 3, 6, 15);
    pset(75, 103, 3);
    line(75, 108, 90, 132, 15);
    line(76, 108, 91, 132, 12);

    // human eye, looking toward the phone
    rect(90, 90, 16, 8, 1);
    rect(91, 91, 14, 6, 15);
    rect(96, 91, 6, 6, 0);
    pset(97, 92, 3);
    pset(98, 92, 1);
    hline(89, 88, 18, 0);
    hline(90, 98, 16, 9);

    // borg implant
    rect(122, 86, 26, 18, 0);
    rect(123, 87, 24, 16, 11);
    rect(125, 89, 20, 12, 15);
    rect(130, 91, 10, 8, 5);
    rect(133, 93, 4, 4, 13);
    pset(134, 94, 1);
    pset(124, 88, 1);
    pset(145, 88, 1);
    pset(124, 101, 1);
    pset(145, 101, 1);
    hline(124, 108, 24, 5);
    hline(126, 116, 22, 13);
    vline(140, 108, 22, 5);
    for (let y = 108; y < 132; y += 4) hline(128, y, 18, 11);

    if (laserOn) {
      for (let x = 148; x < 236; x++) {
        pset(x, 95, x & 1 ? 5 : 13);
      }
    }

    // nose / mouth
    vline(112, 98, 14, 9);
    pset(111, 111, 8);
    hline(108, 113, 10, 0);
    hline(104, 122, 18, 2);
    hline(106, 123, 14, 10);
    pset(112, 123, 7);

    // hand
    fillEllipse(168, 150, 18, 14, 8);
    fillEllipse(154, 142, 8, 9, 10);
    outlineEllipse(168, 150, 18, 14, 0);
    rect(180, 136, 8, 4, 8);
    rect(182, 144, 8, 4, 10);
    rect(181, 152, 8, 4, 8);
    hline(180, 136, 8, 0);
    hline(182, 148, 8, 0);
    hline(181, 156, 8, 0);

    // phone
    const px = 164;
    const py = 112;
    rect(px, py, 24, 42, 0);
    rect(px + 1, py + 1, 22, 40, 11);
    rect(px + 3, py + 4, 18, 30, phoneGlow > 0.72 ? 3 : 14);
    const feed = (t / 4) | 0;
    for (let i = 0; i < 6; i++) {
      const fy = py + 7 + ((i * 4 + feed) % 24);
      if (fy > py + 5 && fy < py + 32) {
        hline(px + 5, fy, 9 + (i % 3) * 2, i % 2 ? 6 : 5);
        pset(px + 17, fy, 1);
      }
    }
    rect(px + 9, py + 36, 6, 2, 15);

    for (let y = py - 8; y < py + 50; y++) {
      for (let x = px - 10; x < px + 32; x++) {
        if (x >= px && x < px + 24 && y >= py && y < py + 42) continue;
        const d = Math.hypot(x - (px + 12), y - (py + 20));
        if (d < 24 && dither(x, y) && pget(x, y) === 0) pset(x, y, d < 14 ? 14 : 6);
      }
    }

    drawConduit(176, 154, 118, 168, t, 5);
    drawConduit(148, 96, 214, 68, t + 20, 13);
    drawConduit(186, 132, 236, 154, t + 40, 3);
    drawConduit(76, 108, 36, 156, t + 10, 14);

    for (let y = 56; y < 148; y += 6) {
      for (let x = split; x < 152; x++) {
        if (inEllipse(x, y, cx, cy, 40, 48) && ((x + ((t / 3) | 0)) % 6 === 0)) {
          pset(x, y, pulse > 0.4 ? 13 : 5);
        }
      }
    }

    drawNotif(220, 74 + Math.sin(t * 0.05) * 3, "1", t);
    drawNotif(238, 112 + Math.sin(t * 0.04 + 1) * 4, "7", t + 10);
    drawNotif(206, 150 + Math.sin(t * 0.06 + 2) * 3, "3", t + 20);

    rect(150, 164, 18, 6, 0);
    rect(151, 165, 16, 4, 12);
    rect(155, 166, 8, 2, 5);

    if (pulse > 0.02) {
      const r = (1 - pulse) * 90;
      for (let a = 0; a < 64; a++) {
        const ang = (a / 64) * Math.PI * 2;
        pset(state.pulseX + Math.cos(ang) * r, state.pulseY + Math.sin(ang) * r, 13);
      }
    }
  }

  function drawConduit(x0, y0, x1, y1, t, c) {
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = x0 + (x1 - x0) * u;
      const y = y0 + (y1 - y0) * u + Math.sin(u * 8 + t * 0.08) * 3;
      pset(x, y, c);
      if (i % 4 === ((t / 3) | 0) % 4) {
        pset(x, y - 1, 1);
        pset(x + 1, y, 13);
      }
    }
  }

  function drawNotif(x, y, n, t) {
    x |= 0; y |= 0;
    rect(x, y, 18, 12, 11);
    rect(x + 1, y + 1, 16, 10, 6);
    hline(x + 3, y + 4, 8, 3);
    hline(x + 3, y + 7, 6, 14);
    rect(x + 13, y - 3, 7, 7, 2);
    blitText(n, x + 13, y - 4, 1);
  }

  function drawScroller(t) {
    rect(8, 176, 304, 16, 0);
    hline(8, 176, 304, 5);
    hline(8, 191, 304, 5);
    const text = SCROLL + SCROLL;
    const offset = reduceMotion ? 16 : state.scrollX;
    blitText(text, offset, 180, 13, null, 8, 312);
    if (!reduceMotion) {
      state.scrollX -= 1;
      if (state.scrollX < -textWidth(SCROLL)) state.scrollX = 16;
    }
  }

  function drawTitle() {
    blitText("ARE WE BORG?", 112, 12, 3);
    blitText("AREWEBORG", 8, 12, 14);
  }

  function drawArtwork(t) {
    fill(0);
    drawStars(t, 0.35);
    rasterBars(t);
    rotateCube(t);
    // distant assimilation lattice
    for (let y = 24; y < 170; y += 10) {
      for (let x = 200; x < 310; x += 10) {
        if (((x + y + t) / 10 | 0) % 3 === 0) pset(x, y, 11);
      }
    }
    drawPortrait(t, state.pulse);
    drawTitle();
    petsciiBorder(t);
    drawScroller(t);
  }

  function drawAssimilation(t) {
    fill(0);
    drawStars(t, 0.2);
    const nodes = [];
    const cols = 8;
    const rows = 6;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const x = 28 + i * 36 + Math.sin(t * 0.03 + i) * 2;
        const y = 28 + j * 24 + Math.cos(t * 0.025 + j) * 2;
        nodes.push({ x, y, i, j });
      }
    }
    for (let a = 0; a < nodes.length; a++) {
      for (let b = a + 1; b < nodes.length; b++) {
        const dx = nodes[a].x - nodes[b].x;
        const dy = nodes[a].y - nodes[b].y;
        const d = Math.hypot(dx, dy);
        if (d < 42) {
          const on = ((t / 4 + a + b) | 0) % 5 !== 0;
          line(nodes[a].x, nodes[a].y, nodes[b].x, nodes[b].y, on ? 5 : 11);
        }
      }
    }
    for (const n of nodes) {
      const pulse = ((t / 5 + n.i * 3 + n.j) | 0) % 8;
      const c = pulse < 2 ? 13 : pulse < 4 ? 5 : 12;
      rect(n.x - 2, n.y - 2, 5, 5, c);
      pset(n.x, n.y, 1);
    }
    // central face glyph
    rect(140, 84, 40, 32, 0);
    blitText("HIVE", 144, 88, 13);
    blitText("=FEED", 140, 100, 3);
    petsciiBorder(t);
    blitText("COLLECTIVE NODES ONLINE", 64, 176, 5);
    if (state.pulse > 0.02) {
      const r = (1 - state.pulse) * 80;
      for (let a = 0; a < 48; a++) {
        const ang = (a / 48) * Math.PI * 2;
        pset(state.pulseX + Math.cos(ang) * r, state.pulseY + Math.sin(ang) * r, 7);
      }
    }
  }

  function drawManifesto(t) {
    fill(6);
    rect(8, 8, 304, 184, 0);
    petsciiBorder(t);
    const start = 18;
    const visible = Math.min(MANIFESTO.length, 1 + ((state.typed / 6) | 0));
    for (let i = 0; i < visible; i++) {
      const line = MANIFESTO[i];
      const col = i === 0 ? 3 : i > 14 ? 13 : 14;
      const x = Math.max(2, ((40 - line.length) / 2) | 0) * 8;
      blitText(line, x, start + i * 8, col, null, 16, 304);
    }
    if (!reduceMotion) state.typed += 1;
    else state.typed = MANIFESTO.length * 8;
    if (((t / 16) | 0) % 2 === 0) {
      const y = start + Math.min(visible, MANIFESTO.length) * 8;
      if (y < 180) rect(160, y, 8, 8, 14);
    }
  }

  function drawMonitor(t) {
    fill(6);
    petsciiBorder(t);
    const lines = MONITOR_LINES.slice();
    if (state.sound) lines[10] = "SID     $D400  LIVE";
    for (let i = 0; i < lines.length; i++) {
      blitText(lines[i], 24, 18 + i * 8, i === 0 ? 3 : 14, null, 16, 304);
    }
    for (let i = 0; i < 16; i++) {
      rect(24 + i * 16, 168, 14, 12, i);
    }
    if (((t / 20) | 0) % 2 === 0) blitText("_", 24 + textWidth("STATUS  ASSIMILATING"), 18 + 16 * 8, 14);
  }

  function bootFullText() {
    return BOOT_LINES.join("\n");
  }

  function drawBoot() {
    fill(6);
    const full = bootFullText();
    const shown = full.slice(0, state.bootChars);
    const lines = shown.split("\n");
    for (let i = 0; i < lines.length; i++) {
      blitText(lines[i], 8, 8 + i * 8, 14);
    }
    const last = lines[lines.length - 1] || "";
    const cx = 8 + last.length * 8;
    const cy = 8 + (lines.length - 1) * 8;
    if (((state.bootT / 16) | 0) % 2 === 0) rect(cx, cy, 8, 8, 14);

    // loading bars after SEARCHING
    if (state.bootChars > full.indexOf("LOADING") && full.indexOf("LOADING") >= 0) {
      const p = Math.min(1, (state.bootChars - full.indexOf("LOADING")) / 18);
      rect(8, 148, 200, 8, 14);
      rect(9, 149, Math.max(0, (198 * p) | 0), 6, 5);
    }
  }

  function blit() {
    for (let i = 0, p = 0; i < fb.length; i++, p += 4) {
      const c = RGB[fb[i]];
      pix[p] = c[0];
      pix[p + 1] = c[1];
      pix[p + 2] = c[2];
      pix[p + 3] = 255;
    }
    if (state.flash > 0) {
      const a = state.flash;
      for (let p = 0; p < pix.length; p += 4) {
        pix[p] = Math.min(255, pix[p] + a * 180);
        pix[p + 1] = Math.min(255, pix[p + 1] + a * 220);
        pix[p + 2] = Math.min(255, pix[p + 2] + a * 180);
      }
      state.flash *= 0.82;
      if (state.flash < 0.02) state.flash = 0;
    }
    ctx.putImageData(img, 0, 0);
  }

  function startArtwork() {
    state.phase = "art";
    state.flash = 1;
    btnSkip.hidden = true;
    captionEl.textContent = CAPTIONS[state.mode];
  }

  function replayBoot() {
    state.phase = "boot";
    state.bootT = 0;
    state.bootChars = 79;
    state.bootSkip = false;
    btnSkip.hidden = false;
    captionEl.textContent = "LOADING AREWEBORG FROM DEVICE 8.";
  }

  function setMode(mode) {
    state.mode = mode;
    if (mode === "manifesto") state.typed = 0;
    captionEl.textContent = CAPTIONS[mode];
    for (const b of modeButtons) {
      const on = b.dataset.mode === mode;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    }
    if (state.phase === "boot") startArtwork();
  }

  function canvasPoint(ev) {
    const r = canvas.getBoundingClientRect();
    const src = ev.touches ? ev.touches[0] : ev;
    return {
      x: ((src.clientX - r.left) / r.width) * W,
      y: ((src.clientY - r.top) / r.height) * H,
    };
  }

  function pulseAt(ev) {
    const p = canvasPoint(ev);
    state.pulse = 1;
    state.pulseX = p.x;
    state.pulseY = p.y;
    if (state.phase === "boot") {
      startArtwork();
      return;
    }
  }

  function ensureAudio() {
    if (audio) return audio;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    const ac = new AC();
    const master = ac.createGain();
    master.gain.value = 0.0;
    master.connect(ac.destination);

    const filter = ac.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1400;
    filter.Q.value = 6;
    filter.connect(master);

    audio = { ac, master, filter, timer: null, step: 0, next: 0 };
    return audio;
  }

  function midi(n) {
    return 440 * Math.pow(2, (n - 69) / 12);
  }

  function playTone(ac, dest, type, freq, t, dur, gain, duty) {
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(dest);
    if (type === "noise") {
      const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const src = ac.createBufferSource();
      src.buffer = buffer;
      src.connect(g);
      src.start(t);
      src.stop(t + dur);
      return;
    }
    const osc = ac.createOscillator();
    osc.type = type === "pulse" ? "square" : "triangle";
    osc.frequency.setValueAtTime(freq, t);
    if (type === "pulse") {
      osc.frequency.setValueAtTime(freq * (duty || 1), t);
    }
    osc.connect(g);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  const BASS = [33, 33, 36, 31, 33, 33, 40, 31];
  const ARP = [57, 60, 64, 67, 64, 60, 55, 60];
  const LEAD = [69, 0, 67, 64, 0, 60, 64, 67, 72, 0, 67, 64, 60, 0, 55, 57];

  function scheduleSid() {
    if (!audio || !state.sound) return;
    const ac = audio.ac;
    const now = ac.currentTime;
    if (audio.next < now) audio.next = now + 0.05;
    while (audio.next < now + 0.2) {
      const s = audio.step;
      const t = audio.next;
      const bass = BASS[s % BASS.length];
      playTone(ac, audio.filter, "triangle", midi(bass), t, 0.22, 0.18);
      playTone(ac, audio.filter, "pulse", midi(ARP[s % ARP.length]), t, 0.12, 0.07, 1);
      const lead = LEAD[s % LEAD.length];
      if (lead) playTone(ac, audio.filter, "pulse", midi(lead), t, 0.16, 0.06, 1);
      if (s % 2 === 0) playTone(ac, audio.master, "noise", 0, t, 0.04, 0.03);
      audio.step++;
      audio.next += 0.18;
    }
  }

  async function setSound(on) {
    state.sound = on;
    btnSound.setAttribute("aria-pressed", on ? "true" : "false");
    btnSound.textContent = on ? "SOUND: ON" : "SOUND: OFF";
    if (!on) {
      if (audio) {
        audio.master.gain.setTargetAtTime(0.0001, audio.ac.currentTime, 0.03);
        if (audio.timer) {
          clearInterval(audio.timer);
          audio.timer = null;
        }
      }
      return;
    }
    const a = ensureAudio();
    if (!a) return;
    if (a.ac.state === "suspended") await a.ac.resume();
    a.master.gain.setTargetAtTime(0.22, a.ac.currentTime, 0.05);
    a.next = a.ac.currentTime + 0.05;
    if (!a.timer) a.timer = setInterval(scheduleSid, 40);
  }

  function tick() {
    state.t++;
    if (state.pulse > 0) state.pulse *= 0.94;

    document.body.classList.toggle("booting", state.phase === "boot");

    if (state.phase === "boot") {
      state.bootT++;
      const full = bootFullText();
      const speed = reduceMotion ? 4 : 1;
      if (state.bootT % (reduceMotion ? 1 : 2) === 0) {
        state.bootChars = Math.min(full.length, state.bootChars + speed);
      }
      drawBoot();
      if (state.bootChars >= full.length && state.bootT > full.length * 2 + 50) {
        startArtwork();
      }
    } else if (state.mode === "artwork") {
      drawArtwork(state.t);
    } else if (state.mode === "assimilation") {
      drawAssimilation(state.t);
    } else if (state.mode === "manifesto") {
      drawManifesto(state.t);
    } else {
      drawMonitor(state.t);
    }
    blit();
    requestAnimationFrame(tick);
  }

  // UI
  modeButtons.forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
  btnCrt.addEventListener("click", () => {
    state.crt = !state.crt;
    crtEl.classList.toggle("crt-off", !state.crt);
    btnCrt.setAttribute("aria-pressed", state.crt ? "true" : "false");
    btnCrt.textContent = state.crt ? "CRT: ON" : "CRT: OFF";
  });
  btnBorder.addEventListener("click", () => {
    state.border = !state.border;
    borderEl.classList.toggle("is-off", !state.border);
    btnBorder.setAttribute("aria-pressed", state.border ? "true" : "false");
    btnBorder.textContent = state.border ? "BORDER: ON" : "BORDER: OFF";
    document.documentElement.style.setProperty("--border", state.border ? "#0088ff" : "#000000");
  });
  btnSound.addEventListener("click", () => setSound(!state.sound));
  btnReplay.addEventListener("click", replayBoot);
  btnSkip.addEventListener("click", startArtwork);

  canvas.addEventListener("pointerdown", pulseAt);
  window.addEventListener("keydown", (e) => {
    if (e.key === "F1") { e.preventDefault(); setMode("artwork"); }
    if (e.key === "F3") { e.preventDefault(); setMode("assimilation"); }
    if (e.key === "F5") { e.preventDefault(); setMode("manifesto"); }
    if (e.key === "F7") { e.preventDefault(); setMode("monitor"); }
    if (e.key === "Escape" || e.key === " ") {
      if (state.phase === "boot") {
        e.preventDefault();
        startArtwork();
      }
    }
    if (e.key === "s" || e.key === "S") setSound(!state.sound);
  });

  captionEl.textContent = "LOADING AREWEBORG FROM DEVICE 8.";
  btnSkip.hidden = false;
  requestAnimationFrame(tick);
})();
