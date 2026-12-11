const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// CRC32 table for PNG chunk generation
const crcTable = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const typeAndData = Buffer.concat([typeBuf, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData), 0);
  return Buffer.concat([len, typeAndData, crc]);
}

function createMonochromeVibePNG(size = 256) {
  const header = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr.writeUInt8(8, 8); // 8-bit depth
  ihdr.writeUInt8(6, 9); // RGBA
  ihdr.writeUInt8(0, 10);
  ihdr.writeUInt8(0, 11);
  ihdr.writeUInt8(0, 12);
  const ihdrChunk = makeChunk('IHDR', ihdr);

  const scanlines = Buffer.alloc(size * (1 + size * 4));
  const cx = size / 2;
  const cy = size / 2;
  const outerR = size * 0.44;
  const innerR = size * 0.14;

  for (let y = 0; y < size; y++) {
    const rowOffset = y * (1 + size * 4);
    scanlines[rowOffset] = 0; // Filter: None

    for (let x = 0; x < size; x++) {
      const pxOffset = rowOffset + 1 + x * 4;
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      let alpha = 0;
      let r = 255;
      let g = 255;
      let b = 255;

      if (dist <= outerR + 1.0 && dist >= innerR - 1.0) {
        // Anti-aliased outer and inner boundary
        let edgeAlpha = 1.0;
        if (dist > outerR - 1.0) {
          edgeAlpha = Math.max(0, (outerR + 1.0 - dist) / 2.0);
        } else if (dist < innerR + 1.0) {
          edgeAlpha = Math.max(0, (dist - (innerR - 1.0)) / 2.0);
        }

        // Concentric vinyl grooves
        const groovePhase = Math.sin((dist / size) * 90);
        const grooveFactor = groovePhase > 0.6 ? 0.35 : 0.85;

        // Waveform vertical bars in the center
        const barSpacing = size * 0.08;
        const barWidth = Math.max(2, size * 0.035);

        const inBarCenter = Math.abs(dx) <= barWidth && Math.abs(dy) <= size * 0.28;
        const inBarLeft1 = Math.abs(dx + barSpacing) <= barWidth && Math.abs(dy) <= size * 0.20;
        const inBarRight1 = Math.abs(dx - barSpacing) <= barWidth && Math.abs(dy) <= size * 0.20;
        const inBarLeft2 = Math.abs(dx + barSpacing * 2) <= barWidth && Math.abs(dy) <= size * 0.12;
        const inBarRight2 = Math.abs(dx - barSpacing * 2) <= barWidth && Math.abs(dy) <= size * 0.12;

        if (inBarCenter || inBarLeft1 || inBarRight1 || inBarLeft2 || inBarRight2) {
          alpha = Math.round(255 * edgeAlpha);
        } else {
          // Disc background body
          alpha = Math.round(110 * grooveFactor * edgeAlpha);
        }
      }

      scanlines[pxOffset] = r;
      scanlines[pxOffset + 1] = g;
      scanlines[pxOffset + 2] = b;
      scanlines[pxOffset + 3] = alpha;
    }
  }

  const compressedData = zlib.deflateSync(scanlines);
  const idatChunk = makeChunk('IDAT', compressedData);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([header, ihdrChunk, idatChunk, iendChunk]);
}

function buildICO(pngList) {
  // ICONDIR header
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: 1 for .ico
  header.writeUInt16LE(pngList.length, 4); // count

  const dirEntries = [];
  let currentOffset = 6 + pngList.length * 16;

  for (const item of pngList) {
    const { size, buffer } = item;
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size === 256 ? 0 : size, 0); // width (0 = 256)
    entry.writeUInt8(size === 256 ? 0 : size, 1); // height (0 = 256)
    entry.writeUInt8(0, 2); // color count
    entry.writeUInt8(0, 3); // reserved
    entry.writeUInt16LE(1, 4); // planes
    entry.writeUInt16LE(32, 6); // bit count
    entry.writeUInt32LE(buffer.length, 8); // bytes in resource
    entry.writeUInt32LE(currentOffset, 12); // image offset

    dirEntries.push(entry);
    currentOffset += buffer.length;
  }

  return Buffer.concat([header, ...dirEntries, ...pngList.map((p) => p.buffer)]);
}

// Generate resolutions: 256, 128, 64, 48, 32, 16
const sizes = [256, 128, 64, 48, 32, 16];
const pngList = sizes.map((sz) => ({
  size: sz,
  buffer: createMonochromeVibePNG(sz),
}));

const icoBuffer = buildICO(pngList);
const buildDir = path.join(__dirname, '../build');
if (!fs.existsSync(buildDir)) {
  fs.mkdirSync(buildDir, { recursive: true });
}

const iconIcoPath = path.join(buildDir, 'icon.ico');
const iconPngPath = path.join(buildDir, 'icon.png');
const publicIcoPath = path.join(__dirname, '../public/icon.ico');
const publicPngPath = path.join(__dirname, '../public/icon.png');
const electronIcoPath = path.join(__dirname, '../electron/icon.ico');
const electronPngPath = path.join(__dirname, '../electron/icon.png');

fs.writeFileSync(iconIcoPath, icoBuffer);
fs.writeFileSync(publicIcoPath, icoBuffer);
fs.writeFileSync(electronIcoPath, icoBuffer);

// Save 256x256 master PNG
const masterPNG = pngList.find((p) => p.size === 256).buffer;
fs.writeFileSync(iconPngPath, masterPNG);
fs.writeFileSync(publicPngPath, masterPNG);
fs.writeFileSync(electronPngPath, masterPNG);

console.log('[Branding] Successfully generated Windows multi-resolution icon:');
console.log(' -', iconIcoPath, `(${icoBuffer.length} bytes)`);
console.log(' -', iconPngPath, `(${masterPNG.length} bytes)`);
console.log(' -', electronIcoPath);
