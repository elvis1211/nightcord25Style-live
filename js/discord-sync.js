/**
 * Realtime Discord Avatar, Animated Nitro Banner, Decoration, Presence & Spotify Sync
 *
 * Tier 1: Lanyard WebSocket (wss://api.lanyard.rest/socket) + REST
 *         -> Instant realtime updates when avatar, status, activity, or Spotify changes!
 * Tier 2 (Enrichment & Fallback): dcdn.dstn.to/profile/{id} + japi.rest/discord/v1/user/{id}
 *         -> Fetches realtime Discord Nitro Banner (GIF/WebP) & Avatar Decoration even alongside Lanyard,
 *            and acts as full fallback if user hasn't joined Lanyard yet!
 */
(function () {
  const LANYARD_WS = "wss://api.lanyard.rest/socket";
  const LANYARD_REST = "https://api.lanyard.rest/v1/users/";
  const PROFILE_API_1 = "https://dcdn.dstn.to/profile/";
  const PROFILE_API_2 = "https://japi.rest/discord/v1/user/";

  function buildDiscordAvatarUrl(userId, avatarHash, size = 512) {
    if (!userId) return null;
    if (avatarHash) {
      const isAnimated = avatarHash.startsWith("a_");
      const ext = isAnimated ? "gif" : "webp";
      return `https://cdn.discordapp.com/avatars/${userId}/${avatarHash}.${ext}?size=${size}`;
    }
    try {
      const index = Number((BigInt(userId) >> 22n) % 6n);
      return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
    } catch {
      return `https://cdn.discordapp.com/embed/avatars/0.png`;
    }
  }

  function buildDiscordBannerUrl(userId, bannerHash, size = 1024) {
    if (!userId || !bannerHash) return null;
    const isAnimated = bannerHash.startsWith("a_");
    const ext = isAnimated ? "gif" : "webp";
    return `https://cdn.discordapp.com/banners/${userId}/${bannerHash}.${ext}?size=${size}`;
  }

  function buildDecorationUrl(decorationData) {
    if (!decorationData) return null;
    if (typeof decorationData === "string" && decorationData.startsWith("http")) {
      return decorationData;
    }
    const asset = decorationData.asset || decorationData.asset_id;
    if (!asset) return null;
    return `https://cdn.discordapp.com/avatar-decoration-presets/${asset}.png?size=240&passthrough=true`;
  }

  function normalizeLanyardData(data, extras = {}) {
    const user = data.discord_user || {};
    const userId = user.id;
    const avatarHash = user.avatar || null;
    const avatarUrl = buildDiscordAvatarUrl(userId, avatarHash, 512);
    const decorationUrl = buildDecorationUrl(user.avatar_decoration_data) || extras.decorationUrl || null;

    const activities = Array.isArray(data.activities) ? data.activities : [];
    const customActivity = activities.find((a) => a.type === 4);
    const primaryActivity = activities.find(
      (a) => a.type !== 4 && a.id !== "spotify:1" && a.name !== "Spotify"
    );

    let customStatus = null;
    if (customActivity) {
      let emoji = "";
      if (customActivity.emoji) {
        if (customActivity.emoji.id) {
          const ext = customActivity.emoji.animated ? "gif" : "webp";
          emoji = `<img class="custom-status-emoji" src="https://cdn.discordapp.com/emojis/${customActivity.emoji.id}.${ext}?size=48" alt="">`;
        } else if (customActivity.emoji.name) {
          emoji = customActivity.emoji.name;
        }
      }
      customStatus = {
        emojiHtml: emoji,
        text: customActivity.state || ""
      };
    }

    let spotify = null;
    if (data.listening_to_spotify && data.spotify) {
      spotify = {
        trackId: data.spotify.track_id,
        song: data.spotify.song,
        artist: data.spotify.artist,
        album: data.spotify.album,
        albumArtUrl: data.spotify.album_art_url,
        start: data.spotify.timestamps?.start || null,
        end: data.spotify.timestamps?.end || null
      };
    }

    let activity = null;
    if (primaryActivity) {
      let largeImage = null;
      if (primaryActivity.assets?.large_image) {
        const raw = primaryActivity.assets.large_image;
        if (raw.startsWith("mp:external/")) {
          largeImage = "https://media.discordapp.net/external/" + raw.slice("mp:external/".length);
        } else if (raw.startsWith("http")) {
          largeImage = raw;
        } else if (primaryActivity.application_id) {
          largeImage = `https://cdn.discordapp.com/app-assets/${primaryActivity.application_id}/${raw}.png`;
        }
      }
      activity = {
        name: primaryActivity.name,
        details: primaryActivity.details || "",
        state: primaryActivity.state || "",
        largeImage,
        start: primaryActivity.timestamps?.start || null
      };
    }

    return {
      source: "lanyard",
      live: true,
      userId,
      username: user.username || null,
      displayName: user.global_name || user.display_name || user.username || null,
      avatarHash,
      avatarUrl,
      isAnimatedAvatar: Boolean(avatarHash && avatarHash.startsWith("a_")),
      decorationUrl,
      bannerHash: extras.bannerHash || null,
      bannerUrl: extras.bannerUrl || null,
      status: data.discord_status || "offline",
      customStatus,
      spotify,
      activity,
      syncedAt: Date.now()
    };
  }

  class DiscordRealtimeSync {
    constructor(options = {}) {
      this.userId = (options.userId || "").trim();
      this.pollIntervalMs = (options.pollSeconds || 60) * 1000;
      this.onUpdate = options.onUpdate || (() => {});
      this.onStatusChange = options.onStatusChange || (() => {});

      this.ws = null;
      this.heartbeatTimer = null;
      this.reconnectTimer = null;
      this.pollTimer = null;
      this.bannerPollTimer = null;
      this.reconnectAttempts = 0;
      this.destroyed = false;
      this.lastAvatarHash = null;
      this.lastBannerHash = null;
      this.lastLanyardRaw = null;
      this.profileExtras = { bannerHash: null, bannerUrl: null, decorationUrl: null };
    }

    start(newUserId) {
      this.stop();
      this.destroyed = false;
      if (typeof newUserId === "string") {
        this.userId = newUserId.trim();
      }
      if (!this.userId || !/^\d{17,20}$/.test(this.userId)) {
        this.onStatusChange({
          mode: "demo",
          label: "DEMO MODE",
          detail: "Chưa gắn Discord User ID"
        });
        return;
      }

      this.onStatusChange({
        mode: "connecting",
        label: "SYNCING...",
        detail: "Đang kết nối Discord..."
      });

      this.bootstrap();
    }

    stop() {
      this.destroyed = true;
      if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
      if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
      if (this.pollTimer) clearInterval(this.pollTimer);
      if (this.bannerPollTimer) clearInterval(this.bannerPollTimer);
      this.heartbeatTimer = null;
      this.reconnectTimer = null;
      this.pollTimer = null;
      this.bannerPollTimer = null;
      this.lastLanyardRaw = null;
      this.profileExtras = { bannerHash: null, bannerUrl: null, decorationUrl: null };
      if (this.ws) {
        try {
          this.ws.onclose = null;
          this.ws.onerror = null;
          this.ws.close();
        } catch {}
        this.ws = null;
      }
    }

    async bootstrap() {
      // Kick off profile metadata fetch in parallel to grab Nitro Banner & Avatar Decoration!
      const profileMetaPromise = this.fetchProfileMetadata();

      // 1. Try Lanyard REST immediately for fast paint
      try {
        const res = await fetch(`${LANYARD_REST}${this.userId}`, { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data) {
            this.lastLanyardRaw = json.data;
            this.emitUpdate(normalizeLanyardData(json.data, this.profileExtras));
            this.onStatusChange({
              mode: "lanyard",
              label: "LIVE • LANYARD",
              detail: "Đồng bộ thời gian thực qua WebSocket (Avatar, Banner, Trạng thái & Spotify)"
            });
            this.connectLanyardWS();

            // When banner metadata finishes, re-emit merged update so banner applies immediately
            profileMetaPromise.then((meta) => {
              if (!this.destroyed && meta && this.lastLanyardRaw) {
                this.emitUpdate(normalizeLanyardData(this.lastLanyardRaw, this.profileExtras));
              }
            });

            // Periodically refresh Discord banner in case user changes Nitro banner live!
            this.bannerPollTimer = setInterval(async () => {
              if (this.destroyed) return;
              const prevHash = this.profileExtras.bannerHash;
              const meta = await this.fetchProfileMetadata();
              if (!this.destroyed && meta && meta.bannerHash !== prevHash && this.lastLanyardRaw) {
                this.emitUpdate(normalizeLanyardData(this.lastLanyardRaw, this.profileExtras));
              }
            }, this.pollIntervalMs);
            return;
          }
        }
      } catch (err) {
        console.warn("[DiscordSync] Lanyard REST check failed:", err);
      }

      // 2. Fallback to Public Discord Profile APIs (Avatar + Banner realtime without Lanyard server)
      const meta = await profileMetaPromise;
      if (meta) {
        this.emitFallbackMeta(meta);
        this.onStatusChange({
          mode: "fallback",
          label: "REALTIME SYNC",
          detail: "Tự cập nhật Avatar & Banner mỗi phút"
        });
        this.pollTimer = setInterval(async () => {
          if (this.destroyed) return;
          const updated = await this.fetchProfileMetadata();
          if (!this.destroyed && updated) this.emitFallbackMeta(updated);
        }, this.pollIntervalMs);
      } else {
        this.onStatusChange({
          mode: "error",
          label: "OFFLINE / INVALID ID",
          detail: "Không tìm thấy Discord ID hoặc mất kết nối mạng"
        });
      }
    }

    connectLanyardWS() {
      if (this.destroyed) return;
      try {
        this.ws = new WebSocket(LANYARD_WS);
      } catch {
        return;
      }

      this.ws.onmessage = (event) => {
        if (this.destroyed) return;
        let payload;
        try {
          payload = JSON.parse(event.data);
        } catch {
          return;
        }

        const { op, t, d } = payload;

        if (op === 1 && d?.heartbeat_interval) {
          if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
          this.heartbeatTimer = setInterval(() => {
            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
              this.ws.send(JSON.stringify({ op: 3 }));
            }
          }, d.heartbeat_interval);

          this.ws.send(
            JSON.stringify({
              op: 2,
              d: { subscribe_to_id: this.userId }
            })
          );
          this.reconnectAttempts = 0;
        }

        if (op === 0 && (t === "INIT_STATE" || t === "PRESENCE_UPDATE") && d) {
          this.lastLanyardRaw = d;
          this.emitUpdate(normalizeLanyardData(d, this.profileExtras));
          this.onStatusChange({
            mode: "lanyard",
            label: "LIVE • LANYARD",
            detail: "Đồng bộ thời gian thực qua WebSocket"
          });
        }
      };

      this.ws.onclose = () => {
        if (this.destroyed) return;
        if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
        const delay = Math.min(30000, 2000 * Math.pow(1.6, this.reconnectAttempts++));
        this.reconnectTimer = setTimeout(() => this.connectLanyardWS(), delay);
      };

      this.ws.onerror = () => {
        try {
          this.ws?.close();
        } catch {}
      };
    }

    async fetchProfileMetadata() {
      // Source 1: dcdn.dstn.to/profile/{id} (fast, CORS *, supports Nitro GIF banner + avatar decoration)
      try {
        const res = await fetch(`${PROFILE_API_1}${this.userId}`, { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          const user = json.user || {};
          const userProfile = json.user_profile || {};
          if (user.id) {
            const avatarHash = user.avatar || null;
            const bannerHash = userProfile.banner || user.banner || null;
            const bannerUrl = buildDiscordBannerUrl(user.id, bannerHash, 1024);
            const decorationUrl = buildDecorationUrl(user.avatar_decoration_data);
            this.profileExtras = { bannerHash, bannerUrl, decorationUrl };
            return {
              source: "dcdn",
              userId: user.id,
              username: user.username || null,
              displayName: user.global_name || user.username || null,
              avatarHash,
              avatarUrl: buildDiscordAvatarUrl(user.id, avatarHash, 512),
              isAnimatedAvatar: Boolean(avatarHash && avatarHash.startsWith("a_")),
              decorationUrl,
              bannerHash,
              bannerUrl
            };
          }
        }
      } catch (err) {
        console.warn("[DiscordSync] dcdn.dstn.to failed:", err);
      }

      // Source 2: japi.rest/discord/v1/user/{id}
      try {
        const res = await fetch(`${PROFILE_API_2}${this.userId}`, { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          const data = json.data || json;
          if (data && data.id) {
            const avatarHash = data.avatar || null;
            const bannerHash = data.banner || null;
            const bannerUrl = buildDiscordBannerUrl(data.id, bannerHash, 1024) || data.bannerURL || null;
            const decorationUrl = buildDecorationUrl(data.avatar_decoration_data);
            this.profileExtras = { bannerHash, bannerUrl, decorationUrl };
            return {
              source: "japi",
              userId: data.id,
              username: data.username || null,
              displayName: data.global_name || data.username || null,
              avatarHash,
              avatarUrl: data.avatarURL || buildDiscordAvatarUrl(data.id, avatarHash, 512),
              isAnimatedAvatar: Boolean(avatarHash && avatarHash.startsWith("a_")),
              decorationUrl,
              bannerHash,
              bannerUrl
            };
          }
        }
      } catch (err) {
        console.warn("[DiscordSync] japi.rest failed:", err);
      }

      return null;
    }

    emitFallbackMeta(meta) {
      this.emitUpdate({
        ...meta,
        live: true,
        status: "online",
        customStatus: null,
        spotify: null,
        activity: null,
        syncedAt: Date.now()
      });
    }

    emitUpdate(payload) {
      const avatarChanged =
        this.lastAvatarHash !== null &&
        payload.avatarHash !== null &&
        this.lastAvatarHash !== payload.avatarHash;

      const bannerChanged =
        this.lastBannerHash !== null &&
        payload.bannerHash !== null &&
        this.lastBannerHash !== payload.bannerHash;

      this.lastAvatarHash = payload.avatarHash;
      if (payload.bannerHash) this.lastBannerHash = payload.bannerHash;

      if (avatarChanged && payload.avatarUrl) {
        const sep = payload.avatarUrl.includes("?") ? "&" : "?";
        payload.avatarUrl = `${payload.avatarUrl}${sep}t=${Date.now()}`;
      }
      if (bannerChanged && payload.bannerUrl) {
        const sep = payload.bannerUrl.includes("?") ? "&" : "?";
        payload.bannerUrl = `${payload.bannerUrl}${sep}t=${Date.now()}`;
      }

      payload.avatarChanged = avatarChanged;
      payload.bannerChanged = bannerChanged;
      this.onUpdate(payload);
    }
  }

  window.DiscordRealtimeSync = DiscordRealtimeSync;
})();
