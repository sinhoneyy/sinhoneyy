/*
 * Render genuine multi-frame seamless animated GIFs for Midnight Winter:
 *   - hero:          assets/hero/winter-hero.gif + winter-hero-static.png
 *   - ascii:         assets/ascii/aurora-cabin-winter.gif
 *   - divider:       assets/dividers/aurora-stars-divider.gif
 *   - contributions: assets/contributions/winter-fox-contributions.gif
 *   - footer:        assets/footer/winter-footer.gif
 *
 * Uses local Chromium CDP + ffmpeg palettegen/paletteuse (zero npm installs).
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { writeAnimatedGif } from "./gif_encoder.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function findBinary(candidates, fallbackCmd) {
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  return fallbackCmd;
}

const CHROME = findBinary([
  process.env.CHROME_BIN,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Users\\sinho\\AppData\\Local\\ms-playwright\\chromium-1254\\chrome-win64\\chrome.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
], "google-chrome");

const args = process.argv.slice(2);
const onlyIdx = args.indexOf("--only");
const ONLY = onlyIdx !== -1 && args[onlyIdx + 1]
  ? new Set(args[onlyIdx + 1].split(",").map((s) => s.trim().toLowerCase()))
  : new Set(["hero", "ascii", "divider", "contributions", "footer"]);

const profileCache = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "profile_cache.json"), "utf8"));

const HARNESS_HTML = `<!DOCTYPE html>
<html><head><meta charset="utf-8"/></head>
<body style="margin:0;background:#070D16;">
<canvas id="c"></canvas>
<script type="module">
import { paint } from "/scripts/ascii_engine/canvas.js";
import {
  createAuroraCabinScene,
  createStarsDividerScene,
  createWinterFoxScene,
  createNorthernLightsFooterScene
} from "/scripts/ascii_engine/scenes.js";

const TAU = Math.PI * 2;
const canvas = document.getElementById("c");
const ctx = canvas.getContext("2d");

let heroImg = null;
function loadImage(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });
}

const auroraCabin = createAuroraCabinScene();
const starsDivider = createStarsDividerScene();
const winterFox = createWinterFoxScene();
const footerScene = createNorthernLightsFooterScene();

// Deterministic flakes for Hero
const heroFlakes = Array.from({ length: 135 }, (_, i) => ({
  x: ((i * 173 + 29) % 1080),
  y0: ((i * 97 + 13) % 410),
  layer: i % 3, // 0 far, 1 mid, 2 near
  v: 1 + (i % 3),
  sway: 6 + (i % 4) * 3,
  ph: ((i * 41) % 100) / 100 * TAU,
  ascii: i % 7 === 0 ? (i % 2 === 0 ? "*" : "·") : null,
}));

const heroStars = Array.from({ length: 58 }, (_, i) => ({
  x: 34 + ((i * 197 + 41) % 1012),
  y: 16 + ((i * 61 + 19) % 158),
  ph: ((i * 37) % 100) / 100 * TAU,
  sp: 1 + (i % 3),
  r: 0.9 + (i % 3) * 0.45,
})).filter(s => !(s.x < 480 && s.y > 70 && s.y < 235));

function roundRectClip(w, h, r) {
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, r);
  ctx.clip();
}

function paintCleanAscii(frame, palette, cw, ch, defaultInk) {
  const textRows = frame.text.split("\\n");
  const colorRows = frame.color.split("\\n");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = \`\${Math.round(Math.min(cw * 1.45, ch * 0.92))}px Consolas, 'Courier New', monospace\`;
  for (let r = 0; r < textRows.length; r++) {
    const tr = textRows[r], cr = colorRows[r] || "";
    const y = r * ch;
    for (let c = 0; c < tr.length; c++) {
      const ch0 = tr[c];
      if (!ch0 || ch0 === " ") continue;
      const col = (cr[c] && cr[c] !== " " && palette[cr[c]]) || defaultInk;
      const x = c * cw;
      if (ch0 === "█") {
        ctx.fillStyle = col;
        ctx.fillRect(x, y, cw + 0.6, ch + 0.6);
      } else if (ch0 === "▀") {
        ctx.fillStyle = col;
        ctx.fillRect(x, y, cw + 0.6, ch * 0.55);
      } else if (ch0 === "▄") {
        ctx.fillStyle = col;
        ctx.fillRect(x, y + ch * 0.45, cw + 0.6, ch * 0.55);
      } else if (ch0 === "▓" || ch0 === "▒" || ch0 === "░") {
        ctx.save();
        ctx.globalAlpha = ch0 === "▓" ? 0.80 : ch0 === "▒" ? 0.55 : 0.30;
        ctx.fillStyle = col;
        ctx.fillRect(x, y, cw + 0.4, ch + 0.4);
        ctx.restore();
      } else {
        ctx.fillStyle = col;
        ctx.fillText(ch0, x + cw * 0.5, y + ch * 0.52);
      }
    }
  }
  ctx.textAlign = "left";
}

function exportCanvasPayload(includePng) {
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const chunks = [];
  for (let i = 0; i < imgData.length; i += 32768) {
    chunks.push(String.fromCharCode(...imgData.subarray(i, i + 32768)));
  }
  return {
    width: canvas.width,
    height: canvas.height,
    rgbaB64: btoa(chunks.join("")),
    pngUrl: includePng ? canvas.toDataURL("image/png") : null,
  };
}

window.initHero = async () => {
  if (!heroImg) heroImg = await loadImage("/data/hero_ascii_base.png");
  return true;
};

window.renderHeroFrame = async (phase, includePng = false) => {
  await window.initHero();
  const W = 1080, H = 410;
  canvas.width = W; canvas.height = H;
  ctx.save();
  roundRectClip(W, H, 12);

  // Draw ASCII Magic MCP characters backdrop (cropped cleanly to frame sky, aurora, moon, peaks, pines, cabin, lake)
  // Source is 1376x768; map horizontally 1080 and vertically slice sky-to-lake comfortably
  ctx.fillStyle = "#070D16";
  ctx.fillRect(0, 0, W, H);
  const srcY = 58, srcH = 665;
  ctx.drawImage(heroImg, 0, srcY, heroImg.width, srcH, 0, 0, W, H);

  // Dark subtle readability vignette on upper-left behind sinhoneyy
  const vig = ctx.createRadialGradient(220, 145, 20, 220, 145, 360);
  vig.addColorStop(0, "rgba(7, 13, 22, 0.72)");
  vig.addColorStop(1, "rgba(7, 13, 22, 0)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 580, 310);

  const theta = phase * TAU;

  // Flowing Aurora curtains over upper-right sky (soft blur removes sharp vector seam)
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  ctx.filter = "blur(10px)";
  for (let b = 0; b < 2; b++) {
    ctx.beginPath();
    const yBase = b === 0 ? 115 : 148;
    ctx.moveTo(390, yBase + 45);
    for (let x = 390; x <= W; x += 24) {
      const y = yBase + Math.sin(x * 0.0085 + theta + b * 1.9) * 20 + Math.cos(x * 0.017 - theta) * 10;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, yBase - 85);
    for (let x = W; x >= 390; x -= 24) {
      const y = yBase - 68 + Math.sin(x * 0.0085 + theta + b * 1.9) * 16;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    const ag = ctx.createLinearGradient(420, yBase - 60, W, yBase + 40);
    ag.addColorStop(0, "rgba(120, 223, 222, 0)");
    ag.addColorStop(0.35, b === 0 ? "rgba(120, 223, 222, 0.19)" : "rgba(177, 175, 223, 0.16)");
    ag.addColorStop(0.7, b === 0 ? "rgba(146, 228, 180, 0.17)" : "rgba(120, 223, 222, 0.14)");
    ag.addColorStop(1, "rgba(177, 175, 223, 0)");
    ctx.fillStyle = ag;
    ctx.fill();
  }
  ctx.restore();

  // Twinkling stars in upper sky
  for (const st of heroStars) {
    const b = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(theta * st.sp + st.ph));
    ctx.fillStyle = \`rgba(241, 248, 255, \${b.toFixed(2)})\`;
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r, 0, TAU);
    ctx.fill();
  }

  // Drifting mist along distant valley/lake horizon (y ~ 260..300)
  const mistX = Math.sin(theta) * 28;
  const mist = ctx.createLinearGradient(0, 250, 0, 305);
  mist.addColorStop(0, "rgba(135, 197, 235, 0)");
  mist.addColorStop(0.5, \`rgba(135, 197, 235, \${(0.06 + 0.03 * Math.sin(theta)).toFixed(3)})\`);
  mist.addColorStop(1, "rgba(135, 197, 235, 0)");
  ctx.fillStyle = mist;
  ctx.fillRect(mistX - 40, 250, W + 80, 55);

  // Warm flickering cabin window glow + lake reflection pulse (cabin sits around x=972, y=274)
  const cabPulse = 0.75 + 0.25 * Math.sin(theta * 3) * Math.cos(theta * 2);
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const cg = ctx.createRadialGradient(972, 274, 2, 972, 274, 38);
  cg.addColorStop(0, \`rgba(233, 189, 121, \${(0.36 * cabPulse).toFixed(2)})\`);
  cg.addColorStop(1, "rgba(233, 189, 121, 0)");
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(972, 274, 38, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Subtle lake shimmer bars under moon (x ~ 890)
  for (let row = 0; row < 7; row++) {
    const ry = 315 + row * 12;
    const shift = Math.sin(theta * 2 + row * 1.1) * 5;
    const op = (0.14 + 0.1 * Math.sin(theta * 2 + row)) * (1 - row * 0.08);
    ctx.fillStyle = \`rgba(203, 232, 250, \${Math.max(0.04, op).toFixed(2)})\`;
    ctx.fillRect(855 + shift, ry, 58 - row * 5, 1.8);
  }

  // Large, striking username typography ("sinhoneyy") with soft travelling frost-light shimmer
  const tx = 64, ty = 172;
  ctx.save();
  ctx.font = "700 84px 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.shadowColor = "rgba(7, 13, 22, 0.85)";
  ctx.shadowBlur = 18;
  const shimmerPos = -0.25 + phase * 1.5;
  const tg = ctx.createLinearGradient(tx, ty - 70, tx + 430, ty);
  const s0 = Math.max(0, Math.min(1, shimmerPos - 0.18));
  const s1 = Math.max(0, Math.min(1, shimmerPos));
  const s2 = Math.max(0, Math.min(1, shimmerPos + 0.18));
  tg.addColorStop(0, "#CBE8FA");
  if (s0 > 0) tg.addColorStop(s0, "#CBE8FA");
  tg.addColorStop(s1, "#FFFFFF");
  if (s2 < 1) tg.addColorStop(s2, "#87C5EB");
  tg.addColorStop(1, "#CBE8FA");
  ctx.fillStyle = tg;
  ctx.fillText("sinhoneyy", tx, ty);

  // Clean readable subtitle (23px, zero microtext)
  ctx.font = "400 22px 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillStyle = "#CBE8FA";
  ctx.fillText("Rohan  ·  software & developer tools", tx + 4, ty + 42);
  ctx.restore();

  // Multi-layer swaying snowfall (drawn cleanly, softer opacity over the title zone)
  for (const fl of heroFlakes) {
    const fy = (fl.y0 + phase * fl.v * H) % H;
    const fx = (fl.x + Math.sin(theta + fl.ph) * fl.sway + W) % W;
    const inTitle = fx > 48 && fx < 490 && fy > 85 && fy < 232;
    const alpha = (fl.layer === 0 ? 0.35 : fl.layer === 1 ? 0.62 : 0.88) * (inTitle ? 0.28 : 1);
    ctx.fillStyle = \`rgba(241, 248, 255, \${alpha.toFixed(2)})\`;
    if (fl.ascii) {
      ctx.font = \`\${11 + fl.layer * 2}px Consolas, monospace\`;
      ctx.fillText(fl.ascii, fx, fy);
    } else {
      const r = fl.layer === 0 ? 1.0 : fl.layer === 1 ? 1.6 : 2.3;
      ctx.beginPath();
      ctx.arc(fx, fy, r, 0, TAU);
      ctx.fill();
    }
  }

  ctx.restore();
  return exportCanvasPayload(includePng);
};

window.renderAsciiCabinFrame = (phase) => {
  const W = 960, H = 480;
  canvas.width = W; canvas.height = H;
  ctx.save();
  roundRectClip(W, H, 12);
  ctx.fillStyle = "#070D16";
  ctx.fillRect(0, 0, W, H);
  const frame = auroraCabin.render(phase);
  const cw = W / auroraCabin.meta.cols;
  const ch = H / auroraCabin.meta.rows;
  paint(ctx, frame, auroraCabin.meta.palette, { x: 0, y: 0, cw, ch, mode: "text", ink: "#F1F8FF" });
  ctx.restore();
  return exportCanvasPayload(false);
};

window.renderStarsDividerFrame = (phase) => {
  const W = 960, H = 45;
  canvas.width = W; canvas.height = H;
  ctx.save();
  roundRectClip(W, H, 10);
  ctx.fillStyle = "#070D16";
  ctx.fillRect(0, 0, W, H);
  const frame = starsDivider.render(phase);
  const cw = W / starsDivider.meta.cols;
  const ch = H / starsDivider.meta.rows;
  paint(ctx, frame, starsDivider.meta.palette, { x: 0, y: 0, cw, ch, mode: "text", ink: "#CBE8FA" });
  ctx.restore();
  return exportCanvasPayload(false);
};

window.renderFoxContribFrame = (phase, profile) => {
  const W = 960, H = 372;
  const FOX_H = 180;
  canvas.width = W; canvas.height = H;
  ctx.save();
  roundRectClip(W, H, 12);

  // Smooth midnight gradient sky behind fox
  const bgSky = ctx.createLinearGradient(0, 0, 0, FOX_H);
  bgSky.addColorStop(0, "#070D16");
  bgSky.addColorStop(0.65, "#0C192A");
  bgSky.addColorStop(1, "#122A40");
  ctx.fillStyle = bgSky;
  ctx.fillRect(0, 0, W, FOX_H);
  ctx.fillStyle = "#070D16";
  ctx.fillRect(0, FOX_H, W, H - FOX_H);

  // Top half: Winter Fox trotting through midnight pine snowfield
  const foxFrame = winterFox.render(phase);
  const cw = W / winterFox.meta.cols;
  const ch = FOX_H / winterFox.meta.rows;
  paintCleanAscii(foxFrame, winterFox.meta.palette, cw, ch, "#F1F8FF");

  // Soft snow-terrain transition into the contribution matrix
  const grad = ctx.createLinearGradient(0, FOX_H - 10, 0, FOX_H + 18);
  grad.addColorStop(0, "rgba(7, 13, 22, 0)");
  grad.addColorStop(1, "#070D16");
  ctx.fillStyle = grad;
  ctx.fillRect(0, FOX_H - 10, W, 28);

  // Lower half: Real 53-week GitHub Contribution Calendar
  const contribs = profile.contributions || {};
  const days = contribs.days || [];
  const total = contribs.total_last_year || 0;
  const activeDays = (contribs.metrics || {}).active_days || 0;

  // Group into Sunday-start weeks
  const weeks = [];
  if (days.length) {
    const firstDt = new Date(days[0].date + "T00:00:00Z");
    const dow = firstDt.getUTCDay();
    let cur = new Array(dow).fill(null);
    for (const d of days) {
      cur.push(d);
      if (cur.length === 7) { weeks.push(cur); cur = []; }
    }
    if (cur.length) {
      while (cur.length < 7) cur.push(null);
      weeks.push(cur);
    }
  }
  const recent = weeks.slice(-53);
  const cell = 12, gap = 4, step = 16;
  const gx = 74, gy = 212;
  const levels = ["#101F33", "#1E4364", "#36729E", "#78DFDE", "#92E4B4"];
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  let lastM = -1, lastX = -100;

  ctx.font = "500 12px 'Segoe UI', -apple-system, sans-serif";
  recent.forEach((wk, wi) => {
    const wx = gx + wi * step;
    const first = wk.find(Boolean);
    if (first && wi < recent.length - 1) {
      const m = new Date(first.date + "T00:00:00Z").getUTCMonth();
      if (m !== lastM && wx - lastX >= 40) {
        ctx.fillStyle = "#8BA3BA";
        ctx.fillText(months[m], wx, gy - 10);
        lastX = wx;
        lastM = m;
      } else if (m !== lastM) {
        lastM = m;
      }
    }
    wk.forEach((d, di) => {
      if (!d) return;
      const wy = gy + di * step;
      const lvl = Math.max(0, Math.min(4, d.level || 0));
      ctx.fillStyle = levels[lvl];
      ctx.beginPath();
      ctx.roundRect(wx, wy, cell, cell, 2.5);
      ctx.fill();

      if (lvl === 4) {
        const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(phase * TAU * 2 + wi * 0.4));
        ctx.strokeStyle = \`rgba(146, 228, 180, \${pulse.toFixed(2)})\`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.roundRect(wx - 1.5, wy - 1.5, cell + 3, cell + 3, 3.5);
        ctx.stroke();
      }
    });
  });

  ctx.fillStyle = "#8BA3BA";
  ctx.textAlign = "right";
  ctx.fillText("Mon", gx - 10, gy + 1 * step + 10);
  ctx.fillText("Wed", gx - 10, gy + 3 * step + 10);
  ctx.fillText("Fri", gx - 10, gy + 5 * step + 10);
  ctx.textAlign = "left";

  ctx.font = "500 14px 'Segoe UI', -apple-system, sans-serif";
  ctx.fillStyle = "#CBE8FA";
  ctx.fillText(\`\${total} contributions across \${activeDays} active days in the past year\`, gx, 350);

  const lx = W - 180;
  ctx.font = "500 12px 'Segoe UI', -apple-system, sans-serif";
  ctx.fillStyle = "#8BA3BA";
  ctx.fillText("Less", lx - 36, 349);
  levels.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(lx + i * 16, 338, 12, 12, 2.5);
    ctx.fill();
  });
  ctx.fillStyle = "#8BA3BA";
  ctx.fillText("More", lx + 86, 349);

  ctx.restore();
  return exportCanvasPayload(false);
};

window.renderFooterFrame = (phase) => {
  const W = 1080, H = 260;
  canvas.width = W; canvas.height = H;
  ctx.save();
  roundRectClip(W, H, 12);
  const fBg = ctx.createLinearGradient(0, 0, 0, H);
  fBg.addColorStop(0, "#070D16");
  fBg.addColorStop(0.7, "#0C192A");
  fBg.addColorStop(1, "#070D16");
  ctx.fillStyle = fBg;
  ctx.fillRect(0, 0, W, H);
  const frame = footerScene.render(phase);
  const cw = W / footerScene.meta.cols;
  const ch = H / footerScene.meta.rows;
  paintCleanAscii(frame, footerScene.meta.palette, cw, ch, "#CBE8FA");

  // Serene closing phrase
  ctx.font = "400 24px 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.shadowColor = "rgba(7, 13, 22, 0.92)";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#F1F8FF";
  ctx.fillText("until the next snowfall.", W / 2, 54);
  ctx.restore();
  return exportCanvasPayload(false);
};
</script>
</body></html>`;

const MIME = { ".html": "text/html", ".js": "application/javascript", ".png": "image/png", ".json": "application/json" };
const server = http.createServer((req, res) => {
  const u = (req.url || "/").split("?")[0];
  if (u === "/harness.html") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(HARNESS_HTML);
  }
  const fp = path.join(ROOT, u.replace(/^\/+/, ""));
  if (!fp.startsWith(ROOT) || !fs.existsSync(fp)) { res.writeHead(404); return res.end("404"); }
  res.writeHead(200, { "Content-Type": MIME[path.extname(fp)] || "application/octet-stream" });
  fs.createReadStream(fp).pipe(res);
});

await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;
const base = `http://127.0.0.1:${port}`;
const udir = fs.mkdtempSync(path.join(os.tmpdir(), "gif-cdp-"));

const chrome = spawn(CHROME, [
  "--headless=new", "--disable-gpu", "--no-sandbox", "--remote-debugging-port=0", `--user-data-dir=${udir}`, "about:blank"
], { stdio: ["ignore", "pipe", "pipe"] });

const wsUrl = await new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error("Chrome timeout")), 15000);
  chrome.stderr.on("data", (d) => {
    const m = d.toString().match(/DevTools listening on (ws:\/\/\S+)/);
    if (m) { clearTimeout(timer); resolve(m[1]); }
  });
});

class CDP {
  constructor(url) {
    this.ws = new WebSocket(url);
    this.id = 0; this.pending = new Map(); this.events = new Map();
    this.ready = new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = rej; });
    this.ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { res, rej } = this.pending.get(msg.id); this.pending.delete(msg.id);
        msg.error ? rej(new Error(msg.error.message)) : res(msg.result);
      } else if (msg.method && this.events.has(msg.method)) {
        const list = this.events.get(msg.method); this.events.delete(msg.method);
        list.forEach((fn) => fn(msg.params));
      }
    };
  }
  send(method, params = {}, sessionId) {
    const id = ++this.id;
    this.ws.send(JSON.stringify(sessionId ? { id, method, params, sessionId } : { id, method, params }));
    return new Promise((res, rej) => this.pending.set(id, { res, rej }));
  }
  once(method) {
    return new Promise((res) => { const a = this.events.get(method) || []; a.push(res); this.events.set(method, a); });
  }
  close() { this.ws.close(); }
}

const cdp = new CDP(wsUrl);
await cdp.ready;
const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
await cdp.send("Page.enable", {}, sessionId);
await cdp.send("Runtime.enable", {}, sessionId);

const loaded = cdp.once("Page.loadEventFired");
await cdp.send("Page.navigate", { url: `${base}/harness.html` }, sessionId);
await loaded;
await new Promise((r) => setTimeout(r, 400));

async function renderGif({ name, frames, fps, maxColors, outGif, staticPng, renderExprFn }) {
  const rgbaFrames = [];
  let width = 0, height = 0;
  for (let f = 0; f < frames; f++) {
    const phase = f / frames;
    const needPng = Boolean(staticPng && f === Math.floor(frames / 2));
    const expr = renderExprFn(phase, needPng);
    const { result } = await cdp.send("Runtime.evaluate", {
      expression: expr,
      awaitPromise: true,
      returnByValue: true,
    }, sessionId);
    const payload = result.value;
    width = payload.width;
    height = payload.height;
    rgbaFrames.push(new Uint8Array(Buffer.from(payload.rgbaB64, "base64")));
    if (needPng && payload.pngUrl) {
      fs.mkdirSync(path.dirname(staticPng), { recursive: true });
      fs.writeFileSync(staticPng, Buffer.from(payload.pngUrl.split(",")[1], "base64"));
    }
  }
  const delayCs = Math.max(2, Math.round(100 / fps));
  const sz = writeAnimatedGif(outGif, width, height, rgbaFrames, { delayCs, maxColors });
  console.log(`Rendered ${path.relative(ROOT, outGif)} (${width}x${height}, ${frames}f @ ${fps}fps -> ${(sz / 1024).toFixed(1)} KB)`);
}

try {
  if (ONLY.has("hero")) {
    await renderGif({
      name: "hero",
      frames: 22,
      fps: 10,
      maxColors: 96,
      outGif: path.join(ROOT, "assets", "hero", "winter-hero.gif"),
      staticPng: path.join(ROOT, "assets", "hero", "winter-hero-static.png"),
      renderExprFn: (p, needPng) => `window.renderHeroFrame(${p}, ${needPng})`,
    });
  }
  if (ONLY.has("ascii")) {
    await renderGif({
      name: "ascii",
      frames: 18,
      fps: 10,
      maxColors: 44,
      outGif: path.join(ROOT, "assets", "ascii", "aurora-cabin-winter.gif"),
      renderExprFn: (p) => `window.renderAsciiCabinFrame(${p})`,
    });
  }
  if (ONLY.has("divider")) {
    await renderGif({
      name: "divider",
      frames: 24,
      fps: 12,
      maxColors: 32,
      outGif: path.join(ROOT, "assets", "dividers", "aurora-stars-divider.gif"),
      renderExprFn: (p) => `window.renderStarsDividerFrame(${p})`,
    });
  }
  if (ONLY.has("contributions")) {
    const profJson = JSON.stringify(profileCache);
    await renderGif({
      name: "contributions",
      frames: 24,
      fps: 10,
      maxColors: 64,
      outGif: path.join(ROOT, "assets", "contributions", "winter-fox-contributions.gif"),
      renderExprFn: (p) => `window.renderFoxContribFrame(${p}, ${profJson})`,
    });
  }
  if (ONLY.has("footer")) {
    await renderGif({
      name: "footer",
      frames: 24,
      fps: 10,
      maxColors: 48,
      outGif: path.join(ROOT, "assets", "footer", "winter-footer.gif"),
      renderExprFn: (p) => `window.renderFooterFrame(${p})`,
    });
  }
} finally {
  cdp.close();
  chrome.kill();
  server.close();
  try { fs.rmSync(udir, { recursive: true, force: true }); } catch {}
}
