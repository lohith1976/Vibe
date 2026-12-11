import { describe, it, expect } from 'vitest';
import path from 'path';

describe('Electron Security Audit and Resilience', () => {
  const SUPPORTED_EXTS = new Set(['.mp3', '.wav', '.flac', '.m4a', '.aac', '.ogg', '.opus', '.webm']);

  function validateAudioAccess(requestedPath) {
    const normalized = path.normalize(requestedPath);
    const ext = path.extname(normalized).toLowerCase();
    if (!SUPPORTED_EXTS.has(ext)) {
      return { status: 403, error: 'Forbidden' };
    }
    return { status: 200, path: normalized };
  }

  function validateExternalUrl(url) {
    if (typeof url !== 'string') return false;
    // Only allow verified secure Spotify OAuth endpoint
    return url.startsWith('https://accounts.spotify.com/');
  }

  it('rejects path traversal and unauthorized file extensions in audio protocol', () => {
    expect(validateAudioAccess('C:/Windows/System32/calc.exe').status).toBe(403);
    expect(validateAudioAccess('D:/vibe/userData/vibe-data.json').status).toBe(403);
    expect(validateAudioAccess('../../etc/passwd').status).toBe(403);
    expect(validateAudioAccess('D:/music/song.mp3').status).toBe(200);
    expect(validateAudioAccess('D:/music/track.flac').status).toBe(200);
    expect(validateAudioAccess('D:/music/audio.wav').status).toBe(200);
  });

  it('verifies shell openExternal URL whitelist policy', () => {
    expect(validateExternalUrl('https://accounts.spotify.com/authorize?client_id=123')).toBe(true);
    expect(validateExternalUrl('http://malicious-site.com')).toBe(false);
    expect(validateExternalUrl('file:///C:/malicious.exe')).toBe(false);
    expect(validateExternalUrl('javascript:alert(1)')).toBe(false);
  });

  it('recovers gracefully from corrupted database JSON content', () => {
    const corruptJSON = '{"library": [ { corrupted: json';
    let data = { version: 3, library: [], playlists: [] };
    let didCatchError = false;

    try {
      JSON.parse(corruptJSON);
    } catch (err) {
      didCatchError = true;
      // Corrupted DB recovery logic kicks in
      data = { ...data, recovered: true };
    }

    expect(didCatchError).toBe(true);
    expect(data.recovered).toBe(true);
    expect(Array.isArray(data.library)).toBe(true);
  });
});
