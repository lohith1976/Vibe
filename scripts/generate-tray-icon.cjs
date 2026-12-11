const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// Standard CRC32 table & function for PNG chunks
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

function createTrayIconPNG(size = 32) {
  const header = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]); // PNG signature

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); // width
  ihdr.writeUInt32BE(size, 4); // height
  ihdr.writeUInt8(8, 8); // 8-bit depth
  ihdr.writeUInt8(6, 9); // RGBA
  ihdr.writeUInt8(0, 10); // compression
  ihdr.writeUInt8(0, 11); // filter
  ihdr.writeUInt8(0, 12); // interlace
  const ihdrChunk = makeChunk('IHDR', ihdr);

  // Draw 32x32 icon: A clean monochrome music waveform disc
  const scanlines = Buffer.alloc(size * (1 + size * 4));
  const cx = size / 2;
  const cy = size / 2;
  const outerR = size * 0.44;
  const innerR = size * 0.16;

  for (let y = 0; y < size; y++) {
    const rowOffset = y * (1 + size * 4);
    scanlines[rowOffset] = 0; // Filter: None

    for (let x = 0; x < size; x++) {
      const pxOffset = rowOffset + 1 + x * 4;
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      let alpha = 0;

      // Outer ring with smooth edge
      if (dist <= outerR + 0.8 && dist >= innerR - 0.8) {
        // Outer anti-aliasing
        let edgeAlpha = 1.0;
        if (dist > outerR - 0.8) {
          edgeAlpha = Math.max(0, (outerR + 0.8 - dist) / 1.6);
        } else if (dist < innerR + 0.8) {
          edgeAlpha = Math.max(0, (dist - (innerR - 0.8)) / 1.6);
        }

        // Draw 3 vertical audio wave bars inside the disc
        // Bars at x around cx - 5, cx, cx + 5
        const barWidth = 1.8;
        const inBar1 = Math.abs(x + 0.5 - (cx - 5.5)) < barWidth && Math.abs(dy) <= 5.5;
        const inBar2 = Math.abs(x + 0.5 - cx) < barWidth && Math.abs(dy) <= 8.5;
        const inBar3 = Math.abs(x + 0.5 - (cx + 5.5)) < barWidth && Math.abs(dy) <= 5.5;

        // Subtle background circle with full white wave bars
        if (inBar1 || inBar2 || inBar3) {
          alpha = Math.round(255 * edgeAlpha);
        } else {
          // Disc subtle background
          alpha = Math.round(80 * edgeAlpha);
        }
      }

      scanlines[pxOffset] = 255;     // R
      scanlines[pxOffset + 1] = 255; // G
      scanlines[pxOffset + 2] = 255; // B
      scanlines[pxOffset + 3] = alpha; // A
    }
  }

  const compressedData = zlib.deflateSync(scanlines);
  const idatChunk = makeChunk('IDAT', compressedData);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([header, ihdrChunk, idatChunk, iendChunk]);
}

const pngBuf = createTrayIconPNG(32);
const outPathPublic = path.join(__dirname, '../public/tray-icon.png');
const outPathElectron = path.join(__dirname, '../electron/tray-icon.png');

fs.writeFileSync(outPathPublic, pngBuf);
fs.writeFileSync(outPathElectron, pngBuf);

console.log('[Tray Icon] Successfully generated tray icon at:', outPathPublic, outPathElectron);
