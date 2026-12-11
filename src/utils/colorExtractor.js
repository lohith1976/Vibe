/**
 * High-performance dominant color extraction for dynamic glassmorphism backdrop.
 * Samples a 32x32 thumbnail canvas to extract dominant and accent colors in <2ms.
 */

const colorCache = new Map();

export async function extractPaletteFromImage(imageSrc) {
  if (!imageSrc) return null;
  if (colorCache.has(imageSrc)) {
    return colorCache.get(imageSrc);
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 32;
        canvas.height = 32;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          return resolve(null);
        }

        ctx.drawImage(img, 0, 0, 32, 32);
        const data = ctx.getImageData(0, 0, 32, 32).data;

        const buckets = [];
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];

          if (a < 128) continue;

          // Convert RGB to HSL to measure saturation & brightness
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const l = (max + min) / 510;
          const delta = (max - min) / 255;
          const s = l <= 0.5 ? delta / (l * 2) : delta / (2 - l * 2);

          // Ignore extreme blacks, extreme whites, and desaturated grays
          if (l < 0.12 || l > 0.92 || s < 0.22) continue;

          buckets.push({ r, g, b, s, l, score: s * 1.5 + (0.5 - Math.abs(l - 0.5)) });
        }

        if (buckets.length === 0) {
          // Fallback to average color
          let rSum = 0, gSum = 0, bSum = 0, count = 0;
          for (let i = 0; i < data.length; i += 4) {
            rSum += data[i];
            gSum += data[i + 1];
            bSum += data[i + 2];
            count++;
          }
          const primary = `rgb(${Math.round(rSum / count)}, ${Math.round(gSum / count)}, ${Math.round(bSum / count)})`;
          const result = { primary, secondary: primary, accent: primary };
          colorCache.set(imageSrc, result);
          return resolve(result);
        }

        // Sort by vibrance score
        buckets.sort((a, b) => b.score - a.score);

        const primaryObj = buckets[0];
        const primary = `rgb(${primaryObj.r}, ${primaryObj.g}, ${primaryObj.b})`;

        // Find a secondary color with distinct hue/contrast
        let secondaryObj = primaryObj;
        for (let i = 1; i < buckets.length; i++) {
          const c = buckets[i];
          const diff = Math.abs(c.r - primaryObj.r) + Math.abs(c.g - primaryObj.g) + Math.abs(c.b - primaryObj.b);
          if (diff > 100) {
            secondaryObj = c;
            break;
          }
        }
        const secondary = `rgb(${secondaryObj.r}, ${secondaryObj.g}, ${secondaryObj.b})`;

        // Find accent color
        let accentObj = secondaryObj;
        for (let i = buckets.length - 1; i >= 0; i--) {
          const c = buckets[i];
          const diff1 = Math.abs(c.r - primaryObj.r) + Math.abs(c.g - primaryObj.g) + Math.abs(c.b - primaryObj.b);
          const diff2 = Math.abs(c.r - secondaryObj.r) + Math.abs(c.g - secondaryObj.g) + Math.abs(c.b - secondaryObj.b);
          if (diff1 > 80 && diff2 > 80) {
            accentObj = c;
            break;
          }
        }
        const accent = `rgb(${accentObj.r}, ${accentObj.g}, ${accentObj.b})`;

        const result = { primary, secondary, accent };
        colorCache.set(imageSrc, result);
        resolve(result);
      } catch (e) {
        resolve(null);
      }
    };

    img.onerror = () => resolve(null);
    img.src = imageSrc;
  });
}
