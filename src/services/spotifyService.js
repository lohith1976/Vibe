/**
 * Spotify Web API integration service with PKCE authentication and token refresh.
 */
class SpotifyService {
  constructor() {
    this.tokens = null;
    this.isAuthorized = false;
    this.device = null;
    this.lastPlaybackData = null;
  }

  async init() {
    if (window.electronAPI?.spotifyLoadTokens) {
      const saved = await window.electronAPI.spotifyLoadTokens();
      if (saved && saved.accessToken) {
        this.tokens = saved;
        this.isAuthorized = true;
      }
    }
  }

  async startAuth(clientId) {
    if (!window.electronAPI?.spotifyStartAuth) {
      return { success: false, error: 'Electron API unavailable' };
    }
    const res = await window.electronAPI.spotifyStartAuth(clientId);
    if (res.success && res.tokenData) {
      this.tokens = res.tokenData;
      this.isAuthorized = true;
    }
    return res;
  }

  async disconnect() {
    this.tokens = null;
    this.isAuthorized = false;
    this.device = null;
    this.lastPlaybackData = null;
    if (window.electronAPI?.spotifyClearTokens) {
      await window.electronAPI.spotifyClearTokens();
    }
  }

  async refreshTokens() {
    if (!this.tokens || !this.tokens.refreshToken || !this.tokens.clientId) {
      this.isAuthorized = false;
      return false;
    }

    try {
      const bodyParams = new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: this.tokens.refreshToken,
        client_id: this.tokens.clientId,
      });

      const res = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: bodyParams.toString(),
      });

      const data = await res.json();
      if (data.access_token) {
        this.tokens.accessToken = data.access_token;
        if (data.refresh_token) {
          this.tokens.refreshToken = data.refresh_token;
        }
        this.tokens.expiresAt = Date.now() + (data.expires_in - 60) * 1000;

        if (window.electronAPI?.spotifySaveTokens) {
          await window.electronAPI.spotifySaveTokens(this.tokens);
        }
        return true;
      }
    } catch (err) {
      console.warn('[SpotifyService] Token refresh failed:', err);
    }

    return false;
  }

  async getValidToken() {
    if (!this.tokens || !this.tokens.accessToken) return null;

    // Check if token expired
    if (Date.now() >= (this.tokens.expiresAt || 0)) {
      const refreshed = await this.refreshTokens();
      if (!refreshed) return null;
    }

    return this.tokens.accessToken;
  }

  async apiRequest(endpoint, method = 'GET', body = null) {
    const token = await this.getValidToken();
    if (!token) {
      throw new Error('Not authorized with Spotify');
    }

    const options = {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    const res = await fetch(`https://api.spotify.com/v1${endpoint}`, options);

    if (res.status === 204) {
      return null;
    }

    if (res.status === 401) {
      // Token might be revoked, try refresh once
      const refreshed = await this.refreshTokens();
      if (refreshed) {
        return this.apiRequest(endpoint, method, body);
      }
      this.isAuthorized = false;
      throw new Error('Spotify authorization expired. Please reconnect.');
    }

    if (res.status === 403) {
      throw new Error('Spotify Premium required for playback commands, or device is restricted.');
    }

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error?.message || `Spotify API error (${res.status})`);
    }

    return await res.json();
  }

  async getCurrentPlayback() {
    if (!this.isAuthorized) return null;

    try {
      const data = await this.apiRequest('/me/player');
      if (!data || !data.item) {
        return {
          isPlaying: false,
          device: data?.device || null,
          item: null,
          isIdle: true,
        };
      }

      const item = data.item;
      const parsed = {
        isPlaying: Boolean(data.is_playing),
        progress: Math.round((data.progress_ms || 0) / 1000),
        duration: Math.round((item.duration_ms || 1) / 1000),
        device: data.device ? {
          name: data.device.name,
          type: data.device.type,
          volume: (data.device.volume_percent || 100) / 100,
        } : null,
        item: {
          id: `spotify-${item.id}`,
          title: item.name,
          artist: item.artists?.map((a) => a.name).join(', ') || 'Unknown Artist',
          album: item.album?.name || 'Spotify Album',
          cover: item.album?.images?.[0]?.url || null,
          duration: Math.round((item.duration_ms || 1) / 1000),
          uri: item.uri,
          isExternal: true,
          source: 'spotify',
        },
      };

      this.lastPlaybackData = parsed;
      this.device = parsed.device;
      return parsed;
    } catch (err) {
      console.warn('[SpotifyService] Playback fetch error:', err.message);
      return { error: err.message, isPlaying: false };
    }
  }

  async play() {
    return this.apiRequest('/me/player/play', 'PUT');
  }

  async pause() {
    return this.apiRequest('/me/player/pause', 'PUT');
  }

  async next() {
    return this.apiRequest('/me/player/next', 'POST');
  }

  async previous() {
    return this.apiRequest('/me/player/previous', 'POST');
  }

  async seek(seconds) {
    const ms = Math.round(seconds * 1000);
    return this.apiRequest(`/me/player/seek?position_ms=${ms}`, 'PUT');
  }

  async setVolume(volume) {
    const pct = Math.max(0, Math.min(100, Math.round(volume * 100)));
    return this.apiRequest(`/me/player/volume?volume_percent=${pct}`, 'PUT');
  }

  async setShuffle(state) {
    return this.apiRequest(`/me/player/shuffle?state=${Boolean(state)}`, 'PUT');
  }

  async setRepeat(mode) {
    // mode: 'off' | 'context' | 'track'
    return this.apiRequest(`/me/player/repeat?state=${mode}`, 'PUT');
  }

  async getUserQueue() {
    if (!this.isAuthorized) return null;

    try {
      const data = await this.apiRequest('/me/player/queue');
      if (!data) return { queue: [], currentlyPlaying: null, isRestricted: false };

      const formatItem = (item) => ({
        id: `spotify-${item.id || Math.random().toString(36).slice(2)}`,
        title: item.name || 'Untitled Track',
        artist: item.artists?.map((a) => a.name).join(', ') || 'Unknown Artist',
        album: item.album?.name || 'Spotify Album',
        cover: item.album?.images?.[0]?.url || null,
        duration: Math.round((item.duration_ms || 180000) / 1000),
        uri: item.uri,
        isExternal: true,
        source: 'spotify',
      });

      return {
        currentlyPlaying: data.currently_playing ? formatItem(data.currently_playing) : null,
        queue: Array.isArray(data.queue) ? data.queue.map(formatItem) : [],
        isRestricted: false,
      };
    } catch (err) {
      const isRestricted = Boolean(
        err.message &&
          (err.message.includes('Premium required') ||
            err.message.includes('Active premium') ||
            err.message.includes('403'))
      );
      return {
        error: err.message,
        isRestricted,
        queue: [],
      };
    }
  }
}

export const spotifyService = new SpotifyService();
