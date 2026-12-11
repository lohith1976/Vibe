/**
 * High-speed Artwork Resolver Service
 * Automatically fetches high-resolution (600x600) album artwork
 * from iTunes Search API without requiring authentication or API keys.
 * Includes intelligent multi-candidate queries to resolve truncated titles (e.g. "Kaadhal Yaathiriy... rudh")
 */
class ArtworkService {
  constructor() {
    this.cache = new Map();
    this.pending = new Map();
  }

  getCacheKey(title, artist) {
    return `${(title || '').trim().toLowerCase()}:::${(artist || '').trim().toLowerCase()}`;
  }

  async fetchArtwork(title, artist) {
    if (!title || title === 'Spotify' || title === 'Windows Media') return null;

    const key = this.getCacheKey(title, artist);
    if (this.cache.has(key)) {
      return this.cache.get(key);
    }

    if (this.pending.has(key)) {
      return this.pending.get(key);
    }

    const promise = (async () => {
      try {
        // Clean up title and artist
        const clean = (str) =>
          (str || '')
            .replace(/[\.…]/g, ' ')
            .replace(/\s*\(feat\..*?\)/i, '')
            .replace(/\s*\[feat\..*?\]/i, '')
            .replace(/\s*-\s*remaster(ed)?/i, '')
            .replace(/\s*\(from\s+".*?"\)/i, '')
            .replace(/\s+/g, ' ')
            .trim();

        const cleanT = clean(title);
        const cleanA = (artist || '')
          .replace(/[\.…]/g, ' ')
          .replace(/\s*,.*$/, '')
          .replace(/\s*feat\..*$/i, '')
          .replace(/\s+/g, ' ')
          .trim();

        const words = cleanT.split(' ').filter(Boolean);

        // Multi-candidate resilient search:
        // 1. Full clean title + artist
        // 2. Title without truncated last word + artist (handles mid-word truncations like "Kaadhal Yaathiriy... rudh")
        // 3. First 2 words of title + artist
        // 4. Just clean title
        const candidates = [
          `${cleanT} ${cleanA}`.trim(),
          words.length > 1 ? `${words.slice(0, -1).join(' ')} ${cleanA}`.trim() : null,
          words.length >= 2 ? `${words.slice(0, 2).join(' ')} ${cleanA}`.trim() : null,
          cleanT,
        ].filter(Boolean);

        for (const q of candidates) {
          if (!q) continue;
          try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 2500);

            const res = await fetch(
              `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=1`,
              { signal: controller.signal }
            );
            clearTimeout(timeout);

            if (res.ok) {
              const data = await res.json();
              if (data.results && data.results.length > 0 && data.results[0]?.artworkUrl100) {
                // Upgrade 100x100 to 600x600 for crystal-clear retina album artwork
                const highResArtwork = data.results[0].artworkUrl100.replace(
                  '100x100bb',
                  '600x600bb'
                );
                this.cache.set(key, highResArtwork);
                return highResArtwork;
              }
            }
          } catch (err) {
            // continue to next query variant
          }
        }

        this.cache.set(key, null);
        return null;
      } catch (err) {
        console.warn('[ArtworkService] Could not resolve artwork:', err.message);
        this.cache.set(key, null);
        return null;
      } finally {
        this.pending.delete(key);
      }
    })();

    this.pending.set(key, promise);
    return promise;
  }
}

export const artworkService = new ArtworkService();
export default artworkService;
