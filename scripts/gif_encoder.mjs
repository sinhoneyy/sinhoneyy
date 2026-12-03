/*
 * Zero-dependency GIF89a animated encoder with 256-color quantization (k-means/octree-bucket)
 * and LZW compression + frame-diff bounding-box optimization for small file sizes.
 */
import fs from "node:fs";
import path from "node:path";

function buildPalette(rgbaFrames, maxColors = 128) {
  // Sample pixels across frames into a 5-bit RGB histogram (32x32x32)
  const counts = new Map();
  for (const buf of rgbaFrames) {
    const step = buf.length > 400000 ? 16 : 4;
    for (let i = 0; i < buf.length; i += 4 * step) {
      const r = buf[i] >> 3;
      const g = buf[i + 1] >> 3;
      const b = buf[i + 2] >> 3;
      const key = (r << 10) | (g << 5) | b;
      counts.set(key, (counts.get(key) || 0) + 1);
    }
  }
  const boxes = [{ items: [...counts.entries()] }];
  const expandBox = (items) => {
    let rMin = 31, rMax = 0, gMin = 31, gMax = 0, bMin = 31, bMax = 0;
    for (const [k] of items) {
      const r = (k >> 10) & 31, g = (k >> 5) & 31, b = k & 31;
      if (r < rMin) rMin = r; if (r > rMax) rMax = r;
      if (g < gMin) gMin = g; if (g > gMax) gMax = g;
      if (b < bMin) bMin = b; if (b > bMax) bMax = b;
    }
    return { items, rMin, rMax, gMin, gMax, bMin, bMax };
  };
  let boxList = [expandBox(boxes[0].items)];
  // Reserve index maxColors-1 for transparency
  const target = Math.min(255, maxColors);
  while (boxList.length < target) {
    boxList.sort((a, b) =>
      Math.max(b.rMax - b.rMin, b.gMax - b.gMin, b.bMax - b.bMin) -
      Math.max(a.rMax - a.rMin, a.gMax - a.gMin, a.bMax - a.bMin)
    );
    const top = boxList[0];
    if (!top || top.items.length < 2) break;
    const dr = top.rMax - top.rMin, dg = top.gMax - top.gMin, db = top.bMax - top.bMin;
    if (dr === 0 && dg === 0 && db === 0) break;
    const shift = dr >= dg && dr >= db ? 10 : dg >= db ? 5 : 0;
    top.items.sort((x, y) => ((x[0] >> shift) & 31) - ((y[0] >> shift) & 31));
    const mid = Math.floor(top.items.length / 2);
    boxList.shift();
    boxList.push(expandBox(top.items.slice(0, mid)), expandBox(top.items.slice(mid)));
  }

  const pal = new Uint8Array(256 * 3);
  const palLen = Math.min(255, boxList.length);
  for (let i = 0; i < palLen; i++) {
    let rs = 0, gs = 0, bs = 0, tot = 0;
    for (const [k, cnt] of boxList[i].items) {
      rs += (((k >> 10) & 31) * 255 / 31) * cnt;
      gs += (((k >> 5) & 31) * 255 / 31) * cnt;
      bs += ((k & 31) * 255 / 31) * cnt;
      tot += cnt;
    }
    pal[i * 3] = Math.round(rs / (tot || 1));
    pal[i * 3 + 1] = Math.round(gs / (tot || 1));
    pal[i * 3 + 2] = Math.round(bs / (tot || 1));
  }
  return { pal, count: palLen, transIdx: 255 };
}

function quantizeFrame(rgba, pal, count, cache) {
  const n = rgba.length / 4;
  const idx = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    const r = rgba[o], g = rgba[o + 1], b = rgba[o + 2];
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    let hit = cache.get(key);
    if (hit === undefined) {
      let best = 0, bestD = 1e9;
      for (let j = 0; j < count; j++) {
        const po = j * 3;
        const dr = pal[po] - r, dg = pal[po + 1] - g, db = pal[po + 2] - b;
        const d = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11;
        if (d < bestD) { bestD = d; best = j; }
      }
      hit = best;
      cache.set(key, hit);
    }
    idx[i] = hit;
  }
  return idx;
}

function lzwEncode(indices, minCodeSize = 8) {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  const out = [];
  let curByte = 0, curBits = 0;

  const writeBits = (code, bits) => {
    curByte |= (code << curBits);
    curBits += bits;
    while (curBits >= 8) {
      out.push(curByte & 0xff);
      curByte >>= 8;
      curBits -= 8;
    }
  };

  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  let table = new Map();

  const reset = () => {
    table = new Map();
    codeSize = minCodeSize + 1;
    nextCode = eoiCode + 1;
    writeBits(clearCode, codeSize);
  };

  // Emit clear code first
  writeBits(clearCode, codeSize);
  let prefix = indices[0];
  for (let i = 1; i < indices.length; i++) {
    const c = indices[i];
    const key = (prefix << 12) | c;
    const hit = table.get(key);
    if (hit !== undefined) {
      prefix = hit;
    } else {
      writeBits(prefix, codeSize);
      if (nextCode < 4096) {
        table.set(key, nextCode++);
        if (nextCode > (1 << codeSize) && codeSize < 12) codeSize++;
      } else {
        writeBits(clearCode, codeSize);
        table = new Map();
        codeSize = minCodeSize + 1;
        nextCode = eoiCode + 1;
      }
      prefix = c;
    }
  }
  writeBits(prefix, codeSize);
  writeBits(eoiCode, codeSize);
  if (curBits > 0) out.push(curByte & 0xff);

  // Sub-block chunking (max 255 bytes per block)
  const blocks = [minCodeSize];
  for (let i = 0; i < out.length; i += 255) {
    const end = Math.min(out.length, i + 255);
    blocks.push(end - i);
    for (let j = i; j < end; j++) blocks.push(out[j]);
  }
  blocks.push(0);
  return Buffer.from(blocks);
}

export function writeAnimatedGif(outPath, width, height, rgbaFrames, { delayCs = 8, maxColors = 128 } = {}) {
  const { pal, count, transIdx } = buildPalette(rgbaFrames, maxColors);
  const cache = new Map();
  const indexed = rgbaFrames.map((f) => quantizeFrame(f, pal, count, cache));

  const chunks = [];
  // Header + Logical Screen Descriptor (256-entry Global Color Table: 0xF7)
  const hdr = Buffer.alloc(13);
  hdr.write("GIF89a", 0, "ascii");
  hdr.writeUInt16LE(width, 6);
  hdr.writeUInt16LE(height, 8);
  hdr[10] = 0xf7;
  hdr[11] = 0;
  hdr[12] = 0;
  chunks.push(hdr, Buffer.from(pal));

  // Netscape 2.0 infinite loop extension
  chunks.push(Buffer.from([
    0x21, 0xff, 0x0b,
    0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30,
    0x03, 0x01, 0x00, 0x00, 0x00,
  ]));

  for (let f = 0; f < indexed.length; f++) {
    const cur = indexed[f];
    let x0 = 0, y0 = 0, x1 = width - 1, y1 = height - 1;
    let framePixels = cur;
    let useTrans = false;

    if (f > 0) {
      const prev = indexed[f - 1];
      let minX = width, maxX = -1, minY = height, maxY = -1;
      for (let y = 0; y < height; y++) {
        const rowOff = y * width;
        for (let x = 0; x < width; x++) {
          if (cur[rowOff + x] !== prev[rowOff + x]) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX < minX) {
        // Identical frame: encode 1x1 transparent pixel
        x0 = 0; y0 = 0; x1 = 0; y1 = 0;
        framePixels = new Uint8Array([transIdx]);
        useTrans = true;
      } else {
        x0 = minX; y0 = minY; x1 = maxX; y1 = maxY;
        const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
        framePixels = new Uint8Array(bw * bh);
        useTrans = true;
        for (let y = 0; y < bh; y++) {
          const srcRow = (y0 + y) * width + x0;
          const dstRow = y * bw;
          for (let x = 0; x < bw; x++) {
            const c = cur[srcRow + x];
            framePixels[dstRow + x] = c === prev[srcRow + x] ? transIdx : c;
          }
        }
      }
    }

    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    // Graphic Control Extension (disposal=1 keep previous, transparent flag if f>0)
    const gce = Buffer.alloc(8);
    gce[0] = 0x21; gce[1] = 0xf9; gce[2] = 0x04;
    gce[3] = (1 << 2) | (useTrans ? 1 : 0);
    gce.writeUInt16LE(delayCs, 4);
    gce[6] = useTrans ? transIdx : 0;
    gce[7] = 0x00;

    // Image Descriptor
    const imgDesc = Buffer.alloc(10);
    imgDesc[0] = 0x2c;
    imgDesc.writeUInt16LE(x0, 1);
    imgDesc.writeUInt16LE(y0, 3);
    imgDesc.writeUInt16LE(bw, 5);
    imgDesc.writeUInt16LE(bh, 7);
    imgDesc[9] = 0x00;

    chunks.push(gce, imgDesc, lzwEncode(framePixels, 8));
  }

  chunks.push(Buffer.from([0x3b]));
  const full = Buffer.concat(chunks);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, full);
  return full.length;
}
