/*
 * Customized Midnight Winter animated ASCII scenes adapted from MIT-licensed
 * ascii-magic-art (https://github.com/kailashsr38/ascii-magic-art)
 * Copyright (c) 2026 ASCII Magic (ascii-magic.com) - MIT License.
 * Adapted with exact periodic phase loops (phase in [0, 1)) and Midnight Winter palette.
 */
import { Grid, palette, gradient, KEYS, fbm, noise2, rng, clamp, lerp, TAU } from "./kit.js";

const HX = new Map();
const hex = (h) => {
  let v = HX.get(h);
  if (!v) {
    v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    HX.set(h, v);
  }
  return v;
};
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const ramp = (stops, t) => {
  t = clamp(t);
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) {
      return mix(hex(stops[i - 1][1]), hex(stops[i][1]), (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0] || 1));
    }
  }
  return hex(stops[stops.length - 1][1]);
};
const toHex = (c) => "#" + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");

function buildPalette(anchors) {
  const pal = [];
  for (const a of anchors) {
    const n = a[a.length - 1], cs = a.slice(0, -1).map(hex);
    for (let i = 0; i < n; i++) {
      const t = (i / Math.max(1, n - 1)) * (cs.length - 1);
      const k = Math.min(cs.length - 2, Math.floor(t));
      pal.push(cs.length === 1 ? cs[0] : mix(cs[k], cs[k + 1], t - k));
    }
  }
  return pal;
}

/* ── 1. Aurora Cabin Snowfall (192x90 cropped cinematic aspect, periodic phase) ── */
export function createAuroraCabinScene() {
  const W = 192, H = 96;
  const LEVELS = "▁▂▃▄▅▆▇█";
  const ANCHORS = [
    ["#070D16", "#0C192A", "#122A40", "#1E3F5E", "#2C5477", 10],
    ["#F1F8FF", "#CBE8FA", 2],
    ["#184C54", "#369A9B", "#78DFDE", "#92E4B4", "#DFFCF2", 10],
    ["#4B4684", "#7C74B8", "#B1AFDF", 3],
    ["#14253B", "#223A58", "#486C8E", "#87C5EB", 4],
    ["#040911", "#091422", "#102134", 3],
    ["#4A6B8D", "#6F94B9", "#87C5EB", "#CBE8FA", "#F1F8FF", 8],
    ["#231713", "#563C2E", "#75533E", 3],
    ["#FFF2C8", "#E9BD79", "#C4843E", 3],
    ["#B8927B", "#887A8A", 2],
    ["#7A90AC", "#A8BCD6", 2],
  ];
  const PAL = buildPalette(ANCHORS);
  const meta = {
    cols: W, rows: H,
    palette: Object.fromEntries(PAL.map((c, i) => [KEYS[i], toHex(c)])),
  };

  const rgb = new Float32Array(W * H * 3);
  const layer = new Uint8Array(W * H);
  const put = (x, y, c, L) => {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = y * W + x;
    rgb[i * 3] = c[0]; rgb[i * 3 + 1] = c[1]; rgb[i * 3 + 2] = c[2];
    layer[i] = L;
  };
  const SKY = 0, PEAK = 1, PINE = 2, SNOW = 3, CABIN = 4, FORE = 5;

  // Sky + stars
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < W; x++) {
      put(x, y, ramp([[0, "#070D16"], [0.4, "#0C192A"], [0.75, "#122A40"], [1, "#244767"]], y / 62), SKY);
    }
  }
  let sd = 17;
  const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 115; i++) {
    put(Math.floor(r() * W), Math.floor(Math.pow(r(), 1.25) * 52), r() > 0.78 ? hex("#F1F8FF") : hex("#87C5EB"), SKY);
  }
  // Peaks
  const peak = (x) =>
    53 - 11 * Math.max(0, 1 - Math.abs(x - 40) / 34) - 15 * Math.max(0, 1 - Math.abs(x - 132) / 40) -
    8 * Math.max(0, 1 - Math.abs(x - 186) / 22) + 2 * fbm(x / 6, 1, 3, 3);
  for (let x = 0; x < W; x++) {
    for (let y = Math.floor(peak(x)); y < 65; y++) {
      const snowy = y < peak(x) + 6 + 3 * noise2(x / 2, 4) && fbm(x / 3, y / 2, 2, 7) > 0.36;
      const lit = Math.sin(x / 5 + y * 0.3) > 0 ? 1 : 0;
      put(x, y, snowy ? (lit ? hex("#87C5EB") : hex("#486C8E")) : y < peak(x) + 10 ? hex("#223A58") : hex("#14253B"), PEAK);
    }
  }
  // Pine belt
  for (let x = 0; x < W; x++) for (let y = 59; y < 68; y++) put(x, y, hex("#091422"), PINE);
  for (let i = 0; i < 72; i++) {
    const px = Math.floor(r() * W), h = 6 + Math.floor(r() * 8), base = 63 + Math.floor(r() * 4);
    for (let j = 0; j < h; j++) {
      const w = Math.round((h - j) * 0.3);
      for (let x = px - w; x <= px + w; x++) {
        put(x, base - j, j % 3 === 2 && x === px - w ? hex("#486C8E") : hex("#091422"), PINE);
      }
    }
  }
  // Snowfields
  const field = (x) => 66 + 2 * Math.sin(x / 23) + 1.5 * fbm(x / 9, 6, 3, 9);
  for (let x = 0; x < W; x++) {
    for (let y = Math.floor(field(x)); y < H; y++) {
      const k = (y - field(x)) / 30;
      const drift = Math.sin(x / 14 + y * 0.35 + fbm(x / 20, y / 10, 2, 4) * 3);
      let c = ramp([[0, "#4A6B8D"], [0.35, "#6F94B9"], [0.72, "#87C5EB"], [1, "#CBE8FA"]], k);
      if (drift > 0.72) c = mix(c, hex("#F1F8FF"), 0.42);
      else if (drift < -0.78) c = mix(c, hex("#315779"), 0.38);
      put(x, y, c, SNOW);
    }
  }
  // Cabin
  const CX = 74, GY = 79;
  for (let y = 65; y <= GY; y++) {
    for (let x = 52; x <= 96; x++) {
      put(x, y, (y - 65) % 3 === 2 ? hex("#231713") : x < 60 ? hex("#75533E") : hex("#563C2E"), CABIN);
    }
  }
  for (let y = 47; y <= 66; y++) {
    const hw = (y - 47) * 1.35;
    for (let x = Math.round(CX - hw - 3); x <= Math.round(CX + hw + 3); x++) {
      const edge = (y - 47) * 1.35 + 3 - Math.abs(x - CX);
      put(x, y, edge < 4 || y > 63 ? (x < CX ? hex("#F1F8FF") : hex("#CBE8FA")) : (y - 47) % 3 === 2 ? hex("#231713") : hex("#563C2E"), CABIN);
    }
  }
  for (let y = 50; y <= 57; y++) for (let x = 86; x <= 89; x++) put(x, y, y === 50 ? hex("#F1F8FF") : hex("#231713"), CABIN);
  for (let y = 71; y <= GY; y++) for (let x = 72; x <= 77; x++) put(x, y, hex("#231713"), CABIN);
  const windows = [[57, 68], [83, 68]];
  for (const [wx] of windows) {
    for (let y = GY + 1; y < GY + 8; y++) {
      for (let x = wx - 6; x <= wx + 10; x++) {
        const a = clamp(1 - Math.abs(x - wx - 2) / 9) * clamp(1 - (y - GY) / 8) * 0.52;
        if (a > 0) {
          const i = (y * W + x) * 3;
          put(x, y, mix([rgb[i], rgb[i + 1], rgb[i + 2]], hex("#B8927B"), a), SNOW);
        }
      }
    }
  }
  // Foreground pines
  const pine = (px, base, h, w) => {
    for (let j = 0; j < h; j++) {
      const tier = (j % 7) / 7, hw = Math.round((1 - j / h) * w * (0.6 + tier * 0.5));
      for (let x = px - hw; x <= px + hw; x++) {
        put(x, base - j, tier < 0.16 && Math.abs(x - px) > 1 ? hex("#87C5EB") : hex("#040911"), FORE);
      }
    }
    for (let j = 0; j < 4; j++) put(px, base + j, hex("#040911"), FORE);
  };
  pine(10, 92, 58, 13); pine(26, 95, 36, 9); pine(182, 94, 64, 14); pine(166, 95, 32, 8);

  const out = new Float32Array(W * H * 3), cache = new Map();
  const LUM = PAL.map((c) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255);
  const nearest = (r0, g0, b0) => {
    const k = ((r0 >> 3) << 10) | ((g0 >> 3) << 5) | (b0 >> 3);
    let hit = cache.get(k);
    if (hit !== undefined) return hit;
    let best = 0, bd = 1e9;
    for (let i = 0; i < PAL.length; i++) {
      const p = PAL[i], d = (p[0] - r0) ** 2 * 0.3 + (p[1] - g0) ** 2 * 0.59 + (p[2] - b0) ** 2 * 0.11;
      if (d < bd) { bd = d; best = i; }
    }
    cache.set(k, best);
    return best;
  };
  const add = (x, y, c, a, upTo = 255) => {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = y * W + x;
    if (layer[i] > upTo) return;
    out[i * 3] = lerp(out[i * 3], c[0], a);
    out[i * 3 + 1] = lerp(out[i * 3 + 1], c[1], a);
    out[i * 3 + 2] = lerp(out[i * 3 + 2], c[2], a);
  };
  const AUR = ["#184C54", "#369A9B", "#78DFDE", "#92E4B4", "#DFFCF2"].map(hex);
  const LAV = hex("#B1AFDF");
  const flakes = Array.from({ length: 145 }, (_, i) => ({
    x: ((i * 131) % 197) - 2,
    y0: ((i * 71) % H),
    v: 1 + (i % 2), // integer vertical wraps per loop for zero-seam loop
    amp: 1.1 + (i % 3) * 0.7,
    ph: ((i * 53) % 100) / 100,
    big: i % 6 === 0,
  }));
  const ray = new Float32Array(W), base = new Float32Array(W);

  const render = (phase) => {
    out.set(rgb);
    const theta = phase * TAU;
    const cx0 = Math.cos(theta), cy0 = Math.sin(theta);

    for (let x = 0; x < W; x++) {
      base[x] = 27 + 6.5 * Math.sin(x / 38 + theta) + 4 * Math.sin(x / 15 - theta) + 3 * Math.sin(x / 61 + 2);
      ray[x] = clamp(0.32 + clamp(fbm(x / 3.4 + cx0 * 1.4, cy0 * 1.4, 3, 21) * 1.8 - 0.45) * 0.85) * (0.8 + 0.2 * Math.sin(x / 50 + theta + 1));
    }
    for (let x = 0; x < W; x++) {
      const b = base[x], I = ray[x];
      if (I < 0.03) continue;
      for (let y = Math.max(0, Math.floor(b - 28)); y <= b + 2; y++) {
        const up = b - y;
        const a = (up < 0 ? clamp(1 + up / 2.5) : Math.exp(-up / 14)) * I * 1.5;
        if (a < 0.04) continue;
        const c = up < 3 ? AUR[3] : up < 11 ? mix(AUR[3], AUR[2], (up - 3) / 8) : up < 20 ? mix(AUR[2], AUR[1], (up - 11) / 9) : mix(AUR[1], LAV, clamp((up - 20) / 8));
        add(x, y, a > 1.05 && up < 4 ? AUR[4] : c, clamp(a), SKY);
      }
    }
    // Periodic chimney smoke
    for (let j = 0; j < 14; j++) {
      const a = (phase + j / 14) % 1;
      const px = 87.5 + a * 20 + Math.sin(theta * 2 + j) * 1.3 * a;
      const py = 49 - a * 26, rad = 1.2 + a * 3.8;
      for (let y = Math.floor(py - rad); y <= py + rad; y++) {
        for (let x = Math.floor(px - rad); x <= px + rad; x++) {
          const d = Math.hypot(x - px, y - py) / rad;
          if (d < 1) add(x, y, hex("#87C5EB"), (1 - d) * (1 - a * 0.85) * 0.65, PEAK);
        }
      }
    }
    // Warm flickering cabin windows
    windows.forEach(([x, y], idx) => {
      const f = 0.86 + 0.14 * Math.sin(theta * 3 + idx * 2) * Math.sin(theta * 2 + idx);
      for (let yy = y; yy < y + 7; yy++) {
        for (let xx = x; xx < x + 7; xx++) {
          add(xx, yy, xx === x + 3 || yy === y + 3 ? hex("#231713") : mix(hex("#C4843E"), hex("#FFF2C8"), f * 0.85), 1);
        }
      }
    });
    // Periodic falling snow
    for (const fl of flakes) {
      const fy = (fl.y0 + phase * fl.v * H) % H;
      const fx = (fl.x + Math.sin(theta + fl.ph * TAU) * fl.amp + W) % W;
      add(fx, fy, hex("#F1F8FF"), fl.big ? 0.95 : 0.72);
      if (fl.big) add(fx + 1, fy, hex("#CBE8FA"), 0.55);
    }

    const text = [], color = [];
    for (let y = 0; y < H; y++) {
      let tr = "", cr = "";
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 3, r0 = clamp(out[i], 0, 255), g0 = clamp(out[i + 1], 0, 255), b0 = clamp(out[i + 2], 0, 255);
        const k = nearest(r0, g0, b0), Y = (0.2126 * r0 + 0.7152 * g0 + 0.0722 * b0) / 255;
        const lv = Y > 0.86 ? 7 : clamp(Math.round(5 + (Y - LUM[k]) * 12), 3, 6);
        tr += LEVELS[lv]; cr += KEYS[k];
      }
      text.push(tr); color.push(cr);
    }
    return { text: text.join("\n"), color: color.join("\n") };
  };

  return { meta, render };
}

/* ── 2. Twinkling Stars Divider (96x5, periodic phase) ── */
export function createStarsDividerScene() {
  const W = gradient(["#122A40", "#315779", "#87C5EB", "#F1F8FF"], 6);
  const C = gradient(["#12424A", "#359699", "#78DFDE", "#D9FCFA"], 6);
  const P = gradient(["#262448", "#5A5692", "#B1AFDF", "#F0EEFF"], 6);
  const cols = 96, rows = 5;
  const g = new Grid(cols, rows);
  const r = rng(42);
  const small = Array.from({ length: 115 }, () => {
    const y = Math.floor(r() * rows);
    return [Math.floor(r() * cols), y, r() * TAU, 1 + Math.floor(r() * 3), Math.floor(r() * 3) * 6, y === 2 ? 1 : y === 0 || y === 4 ? 0.55 : 0.82];
  });
  const big = [10, 26, 42, 58, 74, 88].map((x, i) => [x, 2, i * 1.1, 1 + (i % 2), (i % 3) * 6]);
  const meta = { cols, rows, palette: palette([...W, ...C, ...P]) };

  const render = (phase) => {
    g.clear();
    const t = phase * TAU;
    for (const [x, y, ph, sp, fam, w] of small) {
      const b = (0.5 + 0.5 * Math.sin(t * sp + ph)) * w;
      if (b < 0.14) continue;
      const ch = b > 0.82 ? "*" : b > 0.56 ? "+" : b > 0.34 ? "•" : "·";
      g.set(x, y, ch, KEYS[fam + Math.min(5, Math.floor(b * 6))]);
    }
    for (const [x, y, ph, sp, fam] of big) {
      const b = (0.5 + 0.5 * Math.sin(t * sp + ph));
      if (b < 0.2) continue;
      const k = KEYS[fam + Math.min(5, Math.floor(b * 6))];
      g.set(x, y, b > 0.65 ? "✦" : "+", k);
      if (b > 0.62) {
        g.set(x - 1, y, "·", KEYS[fam + 2]);
        g.set(x + 1, y, "·", KEYS[fam + 2]);
      }
    }
    return g.frame();
  };
  return { meta, render };
}

/* ── 3. Midnight Winter Fox Header (96x18, natural monospace aspect, periodic loop) ── */
export function createWinterFoxScene() {
  const P = [];
  const add = (c) => { const o = P.length; P.push(...c); return o; };
  const SKY = add(gradient(["#070D16", "#0C192A", "#122A40"], 6));
  const AUR = add(gradient(["#134A4E", "#48B5B2", "#78DFDE", "#92E4B4"], 6));
  const MTN = add(gradient(["#14253B", "#223A58", "#315779"], 4));
  const PINE = add(gradient(["#050C15", "#0C1C2D", "#152E44", "#21435E"], 6));
  const SNOW = add(gradient(["#1E3A56", "#315779", "#5C8AB2", "#87C5EB", "#CBE8FA", "#F1F8FF"], 10));
  const FOX = add(gradient(["#7C391E", "#B65B2A", "#E99B58", "#E9BD79", "#F7DCB0"], 8));
  const WHITE = add(["#F1F8FF", "#CBE8FA"]);
  const DARK = add(["#0A0D14", "#221814"]);
  const EYE = add(["#070D16", "#F1F8FF"]);
  const PRINT = add(["#315779", "#5A85AB"]);

  const cols = 96, rows = 18;
  const GROUND = 11;
  const g = new Grid(cols, rows);
  const R = rng(9);
  const flakes = Array.from({ length: 64 }, () => [R() * cols, R() * rows, 1 + Math.floor(R() * 2), R() * TAU]);
  const stars = Array.from({ length: 28 }, () => [Math.floor(R() * cols), Math.floor(R() * 7), R() * TAU]);
  const meta = { cols, rows, palette: palette(P) };

  const fill = (cx, cy, rx, ry, fn) => {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) fn(x, y, dx, dy);
      }
    }
  };
  const pine = (x, base, h, k) => {
    for (let j = 0; j < h; j++) {
      const w = (j / h) * h * 0.42 + 0.5;
      const y = base - h + j;
      for (let i = Math.floor(x - w); i <= x + w; i++) {
        const tier = (j % 2) === 0;
        const snowy = tier && Math.abs(i - x) < w - 0.4;
        g.set(i, y, snowy ? "▀" : "█", snowy ? KEYS[SNOW + 8] : KEYS[PINE + k + (i < x ? 0 : 1)]);
      }
    }
    g.set(x, base, "█", KEYS[DARK + 1]);
  };

  // Seamless world-loop period = 96 columns
  const PERIOD = 96;
  const render = (phase) => {
    const t = phase * TAU;
    const cam = phase * PERIOD;
    g.clear();

    // Clean starry night sky + soft aurora ribbon (leave dark sky transparent/solid without grid blocks)
    for (let y = 0; y < GROUND; y++) {
      for (let x = 0; x < cols; x++) {
        const a = Math.max(0, Math.sin((x + cam * 0.25) * 0.1 + t) * 0.5 + 0.3) * Math.exp(-Math.abs(y - 2.6) / 2.2);
        if (a > 0.42 && y < 6) g.set(x, y, a > 0.65 ? "▒" : "░", KEYS[AUR + Math.min(5, Math.floor(a * 6))]);
      }
    }
    for (const [sx, sy, sph] of stars) {
      const tw = Math.sin(t + sph);
      if (tw > -0.2 && !g.ch[sx + sy * cols].trim()) {
        g.set(sx, sy, tw > 0.55 ? "+" : "·", KEYS[WHITE]);
      }
    }
    // Periodic mountain silhouette
    for (let x = 0; x < cols; x++) {
      const wx = (x + cam * 0.25) % PERIOD;
      const h = 4 + Math.sin((wx / PERIOD) * TAU * 2) * 2.0 + Math.cos((wx / PERIOD) * TAU * 3) * 1.1;
      for (let y = Math.floor(GROUND - h); y < GROUND; y++) {
        const capped = y < GROUND - h + 1.3;
        g.set(x, y, capped ? "█" : "▓", KEYS[capped ? SNOW + 7 : MTN + Math.min(2, Math.floor((y - (GROUND - h)) / 2))]);
      }
    }
    // Periodic pines along horizon (spacing 16 divides 96 cleanly)
    for (let k = -1; k < 7; k++) {
      const worldX = k * 16;
      const x = ((worldX - cam * 0.5) % PERIOD + PERIOD) % PERIOD - 4;
      const hh = 4 + (Math.abs(k * 5) % 4);
      pine(Math.round(x), GROUND, hh, 1);
    }
    // Snowfield ground
    for (let y = GROUND; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const wx = ((x + cam) % PERIOD);
        const drift = 0.5 + 0.45 * Math.sin((wx / PERIOD) * TAU * 3 + y * 0.7);
        const v = clamp(0.84 - (y - GROUND) * 0.05 - drift * 0.24 + (y === GROUND ? 0.14 : 0));
        g.set(x, y, drift > 0.7 ? "▓" : "█", KEYS[SNOW + Math.min(9, Math.floor(v * 10))]);
      }
    }

    // Trotting Winter Fox (compact crisp silhouette in 96x18)
    const ph = phase * TAU * 3;
    const bx = 46, by = 13.0 + Math.sin(ph * 2) * 0.25;
    const foot = 16.4;

    // Paw prints behind fox
    for (let k = 0; k < 12; k++) {
      const px = Math.round(((k * 8 - cam + 40) % PERIOD + PERIOD) % PERIOD);
      if (px < bx - 6) g.text(px, 16 + (k % 2), "·", KEYS[PRINT + (k % 2)]);
    }
    fill(bx, 16.5, 7, 0.8, (x, y) => g.set(x, y, "▓", KEYS[SNOW + 2]));

    // Tail
    const sway = Math.sin(ph * 0.5) * 0.7;
    for (let i = 0; i <= 16; i++) {
      const u = i / 16;
      const x = bx - 6 - u * 9;
      const y = by - 0.5 - Math.sin(u * 2.1) * 1.4 + sway * u + u * u * 0.9;
      const rad = 0.75 + Math.sin(Math.PI * Math.min(1, u * 1.05)) * 1.15;
      fill(x, y, rad * 1.25, rad * 0.75, (cx, cy, dx, dy) => {
        const tip = u > 0.76;
        g.set(cx, cy, dy > 0.55 ? "▓" : "█", tip ? KEYS[WHITE + (dy > 0.4 ? 1 : 0)] : KEYS[FOX + 3 + Math.min(4, Math.floor((0.7 - dy * 0.4) * 5))]);
      });
    }
    // Legs
    const legs = [[-4.5, 0, 0.6], [4, Math.PI, 0.6], [-3, Math.PI, 1], [5.5, 0, 1]];
    for (const [ox, off, near] of legs) {
      const s = Math.sin(ph + off);
      const lift = Math.max(0, Math.cos(ph + off)) * 0.85;
      const hx = bx + ox, hy = by + 0.9;
      const fx = hx + s * 1.8, fy = foot - lift;
      const kx = (hx + fx) / 2 + 0.5, ky = (hy + fy) / 2;
      g.line(hx, hy, kx, ky, "█", KEYS[near > 0.8 ? FOX + 4 : FOX + 1]);
      g.line(kx, ky, fx, fy, "█", KEYS[DARK + (near > 0.8 ? 1 : 0)]);
      g.text(Math.round(fx), Math.round(fy), "▀▀", KEYS[DARK]);
    }
    // Body & Head
    fill(bx, by, 6.2, 2.0, (x, y, dx, dy) => {
      const belly = dy > 0.4 && dx > -0.2;
      g.set(x, y, "█", belly ? KEYS[WHITE] : KEYS[FOX + Math.min(7, 2 + Math.floor(clamp(0.75 - dy * 0.45) * 6))]);
    });
    const hx = bx + 6.8, hy = by - 2.0 + Math.sin(ph * 2 + 0.5) * 0.18;
    fill(bx + 5, by - 0.9, 2.5, 1.6, (x, y, dx, dy) => g.set(x, y, "█", dy > 0.2 && dx > 0 ? KEYS[WHITE] : KEYS[FOX + 5]));
    fill(hx, hy, 2.8, 1.7, (x, y, dx, dy) => g.set(x, y, "█", dy > 0.25 ? KEYS[WHITE] : KEYS[FOX + 5]));
    for (let x = Math.floor(hx + 2); x <= hx + 5; x++) {
      g.set(x, Math.round(hy + 0.2), "█", KEYS[FOX + 6]);
    }
    g.set(Math.round(hx + 5.2), Math.round(hy + 0.2), "●", KEYS[EYE]);
    for (const ex of [-1.1, 0.7]) {
      g.set(Math.round(hx + ex), Math.round(hy - 2.1), "▲", KEYS[FOX + 3]);
    }
    g.set(Math.round(hx + 1.2), Math.round(hy - 0.4), "●", KEYS[EYE]);

    // Falling snow
    for (const [sx, sy, sp, ph2] of flakes) {
      const fy = (sy + phase * sp * rows) % rows;
      const fx = (sx - phase * 14 + Math.sin(t + ph2) * 1.2 + cols * 2) % cols;
      g.set(fx, fy, sp > 1 ? "*" : "·", KEYS[SNOW + 9]);
    }
    return g.frame();
  };
  return { meta, render };
}

/* ── 4. Northern Lights Horizon Footer (136x20, crisp monospace proportion, periodic loop) ── */
export function createNorthernLightsFooterScene() {
  const P = [];
  const grp = (hexes) => {
    const o = P.length, n = hexes.length;
    P.push(...hexes);
    return (v) => KEYS[o + (v <= 0 ? 0 : v >= 1 ? n - 1 : Math.floor(v * n))];
  };
  const AUR = grp(gradient(["#134A4E", "#369A9B", "#78DFDE", "#92E4B4"], 8));
  const AURTOP = grp(gradient(["#242858", "#5B5496", "#B1AFDF"], 5));
  const STAR = grp(["#87C5EB", "#F1F8FF"]);
  const SNOW = grp(gradient(["#254463", "#4A7298", "#87C5EB", "#CBE8FA"], 6));
  const PINE = grp(["#040810", "#0A1726", "#4A7298"]);
  const ICE = grp(gradient(["#091423", "#122A40", "#21435E"], 5));
  const ICEAUR = grp(["#134A4E", "#2C8E8A", "#78DFDE"]);
  const CABIN = grp(["#563C2E", "#E9BD79", "#FFF2C8"]);

  const cols = 136, rows = 20;
  const SHORE = 14, LAKE = 15;
  const g = new Grid(cols, rows);
  const r = rng(5);
  const stars = Array.from({ length: 60 }, () => [Math.floor(r() * cols), Math.floor(r() * 11), r() * TAU]);
  const flakes = Array.from({ length: 42 }, () => [r() * cols, r() * rows, 1 + Math.floor(r() * 2), r() * TAU]);
  const pines = [];
  for (let x = -2; x < cols + 2; x += 6 + Math.floor(r() * 5)) {
    if (x >= 106 && x <= 120) continue;
    pines.push([x, 4 + Math.floor(r() * 5)]);
  }
  const treeMask = new Int8Array(cols * rows);
  for (const [px, h] of pines) {
    for (let j = 0; j < h; j++) {
      const y = SHORE - j, half = Math.floor((h - j) * 0.38);
      for (let i = -half; i <= half; i++) {
        const x = px + i;
        if (x < 0 || x >= cols || y < 0) continue;
        const snowy = ((h - j) % 3 === 1 && Math.abs(i) === half && half > 0) || j === h - 1;
        if (treeMask[x + y * cols] !== 1) treeMask[x + y * cols] = snowy ? 2 : 1;
      }
    }
  }
  const aur = new Float32Array(cols * rows), aurH = new Float32Array(cols * rows);
  const SH = "·░▒▓";
  const sh = (v) => SH[v <= 0 ? 0 : v >= 1 ? 3 : Math.floor(v * 4)];
  const meta = { cols, rows, palette: palette(P) };

  const render = (phase) => {
    g.clear();
    aur.fill(0);
    const t = phase * TAU;
    const cx0 = Math.cos(t), cy0 = Math.sin(t);

    for (let c = 0; c < 2; c++) {
      for (let x = 0; x < cols; x++) {
        const base = 6 + c * 2.5 + 2.8 * (fbm(x * 0.022 + cx0 * 0.7 + c * 9, c * 3 + cy0 * 0.7, 3, c) - 0.5) * 2 + Math.sin(x * 0.06 + t + c * 2) * 1.4;
        const rays = Math.pow(fbm(x * 0.25 + cx0 * 1.1 * (c % 2 ? -1 : 1), cy0 * 1.1 + c * 7, 2, 11 + c), 1.5) * 2.0;
        const str = (0.55 + 0.45 * Math.sin(x * 0.045 - t + c)) * (c === 1 ? 1 : 0.75);
        for (let y = 0; y < SHORE; y++) {
          const up = base - y;
          const f = up >= 0 ? Math.exp(-up / (3.8 + c)) : Math.exp(up * 1.3);
          const v = f * rays * str;
          const i = x + y * cols;
          if (v > aur[i]) { aur[i] = v; aurH[i] = clamp(up / 8); }
        }
      }
    }
    // Keep empty midnight sky clean (no noisy static background glyphs)
    for (let y = 0; y < SHORE; y++) {
      for (let x = 0; x < cols; x++) {
        const a = aur[x + y * cols];
        if (a > 0.22) {
          g.set(x, y, sh(a), aurH[x + y * cols] > 0.55 ? AURTOP(clamp(a * 0.9 + 0.1)) : AUR(clamp(a * 0.85)));
        }
      }
    }
    for (const [x, y, ph] of stars) {
      if (aur[x + y * cols] > 0.26) continue;
      const tw = Math.sin(t + ph);
      if (tw > -0.3) g.set(x, y, tw > 0.65 ? "+" : tw > 0 ? "·" : ".", STAR(tw > 0.65 ? 1 : 0));
    }
    for (let y = SHORE; y < LAKE; y++) {
      for (let x = 0; x < cols; x++) {
        g.set(x, y, "▀", SNOW(0.55));
      }
    }
    for (let y = 0; y <= SHORE; y++) {
      for (let x = 0; x < cols; x++) {
        const m = treeMask[x + y * cols];
        if (!m) continue;
        g.set(x, y, m === 2 ? "▓" : "█", PINE(m === 2 ? 2 : ((x + y) % 4 === 0 ? 0.5 : 0)));
      }
    }
    // Distant cozy cabin silhouette
    for (let x = 110; x <= 116; x++) g.set(x, SHORE - 2, "▄", SNOW(0.9));
    for (let x = 111; x <= 115; x++) g.set(x, SHORE - 1, "█", CABIN(0));
    const flicker = Math.sin(t * 3) > -0.6 ? 2 : 1;
    g.set(112, SHORE - 1, "■", CABIN(flicker));
    g.set(114, SHORE - 1, "■", CABIN(flicker));

    for (let y = LAKE; y < rows; y++) {
      const d = (y - LAKE) / (rows - LAKE);
      for (let x = 0; x < cols; x++) {
        const sy = 2 * LAKE - y - 3;
        const a = sy >= 0 ? aur[x + sy * cols] : 0;
        if ((x === 112 || x === 114) && Math.sin(t * 2 + y) > 0) {
          g.set(x, y, "·", CABIN(1));
          continue;
        }
        if (a > 0.30 && noise2(x * 0.4 + cx0 * 0.3, y * 1.5 + cy0 * 0.3, 8) > 0.35) {
          g.set(x, y, a > 0.65 ? "▒" : "·", ICEAUR(clamp(a * 0.8)));
        } else {
          g.set(x, y, "─", ICE(clamp(0.2 + d * 0.45)));
        }
      }
    }
    for (const [sx, sy, sp, ph2] of flakes) {
      const fy = Math.floor((sy + phase * sp * rows) % rows);
      const fx = Math.floor((sx - phase * 12 + Math.sin(t + ph2) + cols * 2) % cols);
      g.set(fx, fy, sp > 1 ? "*" : "·", STAR(1));
    }
    return g.frame();
  };
  return { meta, render };
}
