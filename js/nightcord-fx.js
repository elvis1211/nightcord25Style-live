/**
 * ============================================================
 *  25時、ナイトコードで。(NIGHTCORD AT 25:00) — SIGNATURE FX & AUDIO
 *  1. Ambient Canvas: Luminous Silver Marionette Strings,
 *     Fractured Monochrome Glass Shards & Crimson-Violet Petals
 *  2. Liquid Dual-Ribbon Soundwave Oscilloscope (#daw-spectrum-canvas)
 *  3. Seekable 4-Track 25-ji OST Engine + 9 Official JP Game Voices
 * ============================================================
 */
(function () {
  const MOOD_RGB = {
    kanade: "187, 102, 136",
    mafuyu: "136, 136, 204",
    ena:    "204, 170, 136",
    mizuki: "221, 170, 204"
  };

  /* --------------------------------------------------------------
   * 1. CHARACTER-SPECIFIC AMBIENT WORLDS (5 DISTINCT SIGNATURES):
   *    • Kanade : Pale Pond Water Ripples + Fine Rain + Silver Mist Ribbons
   *    • Mafuyu : Floating Translucent Piano Keys + Black Lily Petals + Marionette Strings
   *    • Ena    : Warm Golden-Peach Sunbeams + Sunset Sakura Petals + Gold Bokeh Dust
   *    • Mizuki : Lush Blush-Pink Sakura Swirl + Glowing Bokeh Rings + 4-Point Star Sparkles
   *    • Empty  : Monochrome Fractured Glass Triangles + Silent Silver Void Strings
   * -------------------------------------------------------------- */
  class NightcordAmbientCanvas {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.isEmpty = false;
      this.member = "kanade";
      this.audio = null;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = 0;
      this.h = 0;
      this.t = 0;
      this.mx = -9999;
      this.my = -9999;
      this.lastTrailX = -9999;
      this.lastTrailY = -9999;

      // Per-world particle pools
      this.strings = [];
      this.shards = [];
      this.rain = [];
      this.pondRipples = [];
      this.mistMotes = [];
      this.pianoKeys = [];
      this.darkPetals = [];
      this.sakura = [];
      this.bokeh = [];
      this.sparkles = [];
      this.trails = [];
      this.ripples = [];
      this.sweep = 0;

      this.resize();
      window.addEventListener("resize", () => this.resize());
      window.addEventListener("pointermove", (e) => this.onPointerMove(e.clientX, e.clientY), { passive: true });
      window.addEventListener("pointerdown", (e) => this.spawnClickBurst(e.clientX, e.clientY), { passive: true });
    }

    attachAudio(audioEngine) { this.audio = audioEngine; }
    setEmptySekai(flag) { this.isEmpty = Boolean(flag); this.triggerMoodBurst(); }
    setMember(id) {
      if (MOOD_RGB[id] && this.member !== id) {
        this.member = id;
        this.triggerMoodBurst();
      } else if (MOOD_RGB[id]) {
        this.member = id;
      }
    }

    getActiveMode() {
      return this.isEmpty ? "empty" : (this.member || "kanade");
    }

    onPointerMove(x, y) {
      this.mx = x;
      this.my = y;
      const dist = Math.hypot(x - this.lastTrailX, y - this.lastTrailY);
      if (dist > 15) {
        this.lastTrailX = x;
        this.lastTrailY = y;
        const mode = this.getActiveMode();
        if (this.trails.length < 75) {
          const kind =
            mode === "kanade" ? "drop" :
            mode === "ena" || mode === "mizuki" ? (Math.random() > 0.45 ? "sakura" : "star") :
            mode === "mafuyu" ? (Math.random() > 0.5 ? "diamond" : "tri") :
            "tri";
          this.trails.push({
            x: x + (Math.random() - 0.5) * 8,
            y: y + (Math.random() - 0.5) * 8,
            vx: (Math.random() - 0.5) * 26,
            vy: mode === "kanade" ? (10 + Math.random() * 18) : (-14 - Math.random() * 24),
            size: 3.5 + Math.random() * 5.5,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 3.2,
            life: 1,
            decay: 1.1 + Math.random() * 0.65,
            kind
          });
        }
      }
    }

    spawnClickBurst(x, y) {
      const mode = this.getActiveMode();
      if (mode === "kanade") {
        // Triple serene water-pond ripple
        this.pondRipples.push({ x, y, r: 4, maxR: 96, life: 1, squash: 0.42 });
        this.pondRipples.push({ x, y, r: 2, maxR: 58, life: 0.85, squash: 0.42 });
      } else {
        this.ripples.push({ x, y, r: 6, maxR: 132, life: 1, lw: 1.8 });
        this.ripples.push({ x, y, r: 2, maxR: 84, life: 0.9, lw: 1.0 });
      }

      const kind =
        mode === "kanade" ? "drop" :
        mode === "ena" || mode === "mizuki" ? "sakura" :
        mode === "mafuyu" ? "diamond" : "tri";

      for (let i = 0; i < 11; i++) {
        const a = (Math.PI * 2 * i) / 11 + (Math.random() - 0.5) * 0.35;
        const spd = 44 + Math.random() * 88;
        this.trails.push({
          x, y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: 4 + Math.random() * 6,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 6,
          life: 1,
          decay: 1.2 + Math.random() * 0.55,
          kind: (mode === "mizuki" && i % 2 === 0) ? "star" : kind
        });
      }
    }

    triggerMoodBurst() {
      this.sweep = 1.0;
      const cx = this.w * 0.62;
      const cy = this.h * 0.48;
      this.ripples.push({ x: cx, y: cy, r: 16, maxR: Math.max(this.w, this.h) * 0.55, life: 1, lw: 2.0 });
      const mode = this.getActiveMode();
      const kind = mode === "ena" || mode === "mizuki" ? "sakura" : mode === "kanade" ? "drop" : "tri";
      for (let i = 0; i < 16; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * 140;
        this.trails.push({
          x: cx + (Math.random() - 0.5) * 140,
          y: cy + (Math.random() - 0.5) * 120,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: 5 + Math.random() * 7.5,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 5,
          life: 1,
          decay: 0.9 + Math.random() * 0.55,
          kind
        });
      }
    }

    resize() {
      this.w = window.innerWidth;
      this.h = window.innerHeight;
      this.canvas.width = Math.floor(this.w * this.dpr);
      this.canvas.height = Math.floor(this.h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.seed();
    }

    seed() {
      // 1. Marionette Strings (Mafuyu & Empty SEKAI)
      this.strings = Array.from({ length: 12 }, (_, i) => ({
        x: this.w * (0.08 + (i / 11) * 0.86) + (Math.random() - 0.5) * 26,
        len: this.h * (0.4 + Math.random() * 0.56),
        sway: 10 + Math.random() * 18,
        phase: Math.random() * Math.PI * 2,
        spd: 0.55 + Math.random() * 0.65,
        alpha: 0.1 + Math.random() * 0.15,
        bend: 0,
        vbend: 0
      }));

      // 2. Fractured Monochrome Glass Triangles (Empty SEKAI)
      const shardCount = Math.min(34, Math.max(18, Math.floor(this.w / 42)));
      this.shards = Array.from({ length: shardCount }, () => ({
        x: Math.random() * this.w,
        y: Math.random() * this.h,
        vx: (Math.random() - 0.5) * 12,
        vy: -(8 + Math.random() * 16),
        size: 9 + Math.random() * 22,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.55,
        alpha: 0.16 + Math.random() * 0.28,
        phase: Math.random() * Math.PI * 2
      }));

      // 3. Kanade — Fine Silver Raindrops + Pale Mist Motes + Pond Ripples
      this.rain = Array.from({ length: 34 }, () => ({
        x: Math.random() * this.w,
        y: Math.random() * this.h,
        len: 16 + Math.random() * 28,
        vy: 155 + Math.random() * 130,
        vx: -18 - Math.random() * 16,
        alpha: 0.12 + Math.random() * 0.22,
        splashY: this.h * (0.72 + Math.random() * 0.24)
      }));
      this.pondRipples = Array.from({ length: 5 }, () => ({
        x: this.w * (0.35 + Math.random() * 0.58),
        y: this.h * (0.74 + Math.random() * 0.22),
        r: 4 + Math.random() * 24,
        maxR: 54 + Math.random() * 58,
        life: 0.3 + Math.random() * 0.7,
        squash: 0.34
      }));
      this.mistMotes = Array.from({ length: 32 }, () => ({
        x: Math.random() * this.w,
        y: Math.random() * this.h,
        vx: (Math.random() - 0.5) * 14,
        vy: -(6 + Math.random() * 14),
        r: 1.4 + Math.random() * 3.2,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.18 + Math.random() * 0.34
      }));

      // 4. Mafuyu — Floating Translucent Piano Keys + Obsidian-Violet Lily Petals
      this.pianoKeys = Array.from({ length: 18 }, (_, i) => ({
        x: Math.random() * this.w,
        y: Math.random() * this.h,
        w: i % 3 === 0 ? (9 + Math.random() * 4) : (14 + Math.random() * 8),
        h: i % 3 === 0 ? (34 + Math.random() * 16) : (52 + Math.random() * 28),
        isBlack: i % 3 === 0,
        vx: (Math.random() - 0.5) * 14,
        vy: -(7 + Math.random() * 15),
        rot: (Math.random() - 0.5) * 0.75,
        vrot: (Math.random() - 0.5) * 0.22,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.14 + Math.random() * 0.24
      }));
      this.darkPetals = Array.from({ length: 22 }, () => ({
        x: Math.random() * this.w,
        y: Math.random() * this.h,
        vx: -14 + Math.random() * 24,
        vy: 16 + Math.random() * 26,
        rx: 6 + Math.random() * 6,
        ry: 2.6 + Math.random() * 3.2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 1.5,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.34 + Math.random() * 0.38
      }));

      // 5. Ena & Mizuki — Authentic Sakura Petals + Warm/Pink Bokeh + 4-Point Sparkles
      this.sakura = Array.from({ length: 34 }, () => ({
        x: Math.random() * this.w,
        y: Math.random() * this.h,
        vx: -28 - Math.random() * 34,
        vy: 16 + Math.random() * 28,
        size: 6 + Math.random() * 8.5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 2.1,
        flipPhase: Math.random() * Math.PI * 2,
        flipSpd: 1.8 + Math.random() * 2.2,
        alpha: 0.32 + Math.random() * 0.45,
        tint: Math.random()
      }));
      this.bokeh = Array.from({ length: 20 }, () => ({
        x: Math.random() * this.w,
        y: Math.random() * this.h,
        vx: -8 + Math.random() * 16,
        vy: -(5 + Math.random() * 12),
        r: 12 + Math.random() * 30,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.06 + Math.random() * 0.14,
        ring: Math.random() > 0.45
      }));
      this.sparkles = Array.from({ length: 24 }, () => ({
        x: Math.random() * this.w,
        y: Math.random() * this.h,
        size: 3 + Math.random() * 6.5,
        phase: Math.random() * Math.PI * 2,
        spd: 1.8 + Math.random() * 2.4
      }));
    }

    drawSakuraPetal(ctx, sz, fillStyle, strokeStyle) {
      ctx.beginPath();
      ctx.moveTo(0, sz * 0.72);
      ctx.bezierCurveTo(sz * 0.78, sz * 0.35, sz * 0.75, -sz * 0.58, sz * 0.22, -sz * 0.75);
      ctx.lineTo(0, -sz * 0.42); // classic cherry blossom notch!
      ctx.lineTo(-sz * 0.22, -sz * 0.75);
      ctx.bezierCurveTo(-sz * 0.75, -sz * 0.58, -sz * 0.78, sz * 0.35, 0, sz * 0.72);
      ctx.closePath();
      ctx.fillStyle = fillStyle;
      ctx.fill();
      if (strokeStyle) {
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = 0.6;
        ctx.stroke();
      }
    }

    drawFourPointStar(ctx, sz, fillStyle) {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? sz : sz * 0.26;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = fillStyle;
      ctx.fill();
    }

    drawStrings(ctx, dt, rgb, isEmpty, pulseBoost) {
      for (const st of this.strings) {
        const dx = this.mx - st.x;
        if (Math.abs(dx) < 88 && this.my > 0 && this.my < st.len) {
          const push = (1 - Math.abs(dx) / 88) * (dx > 0 ? -34 : 34);
          st.vbend += (push - st.bend) * dt * 16;
        }
        st.vbend += -st.bend * 22 * dt;
        st.vbend *= Math.pow(0.08, dt);
        st.bend += st.vbend * dt;

        const sway = Math.sin(this.t * st.spd + st.phase) * st.sway;
        const tipX = st.x + sway + st.bend * 0.45;
        const midX = st.x + sway * 0.55 + st.bend * 1.15;
        const g = ctx.createLinearGradient(st.x, 0, tipX, st.len);
        const a = st.alpha * (1 + Math.min(1.2, Math.abs(st.bend) / 28) + pulseBoost * 0.25);
        if (isEmpty) {
          g.addColorStop(0, `rgba(92, 74, 136, ${Math.min(0.6, a * 1.4)})`);
          g.addColorStop(1, "rgba(92, 74, 136, 0)");
        } else {
          g.addColorStop(0, `rgba(235, 230, 255, ${Math.min(0.65, a * 1.45)})`);
          g.addColorStop(0.55, `rgba(${rgb}, ${Math.min(0.58, a)})`);
          g.addColorStop(1, "rgba(255, 255, 255, 0)");
        }
        ctx.strokeStyle = g;
        ctx.lineWidth = 0.85 + Math.min(0.9, Math.abs(st.bend) / 36);
        ctx.beginPath();
        ctx.moveTo(st.x, 0);
        ctx.quadraticCurveTo(midX, st.len * 0.5, tipX, st.len);
        ctx.stroke();
      }
    }

    renderKanadeWorld(ctx, dt, beat, playing) {
      // 1. Subtle Pale Silver-White Ethereal Mist Ribbons drifting vertically
      for (let i = 0; i < 3; i++) {
        const rx = this.w * (0.48 + i * 0.18) + Math.sin(this.t * 0.4 + i * 1.9) * 28;
        const grad = ctx.createLinearGradient(rx, 0, rx + 24, this.h);
        grad.addColorStop(0, "rgba(225, 236, 255, 0)");
        grad.addColorStop(0.45, `rgba(225, 236, 255, ${0.06 + beat * 0.03})`);
        grad.addColorStop(1, "rgba(210, 222, 245, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(rx - 14, 0);
        ctx.quadraticCurveTo(rx + Math.sin(this.t * 0.7 + i) * 32, this.h * 0.5, rx - 8, this.h);
        ctx.lineTo(rx + 18, this.h);
        ctx.quadraticCurveTo(rx + 28 + Math.sin(this.t * 0.7 + i) * 32, this.h * 0.5, rx + 14, 0);
        ctx.closePath();
        ctx.fill();
      }

      // 2. Fine Silver Raindrop Filaments falling softly into the pale water pond
      ctx.lineCap = "round";
      for (const r of this.rain) {
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        if (r.y >= r.splashY) {
          if (this.pondRipples.length < 18 && Math.random() < 0.55) {
            this.pondRipples.push({
              x: r.x,
              y: r.splashY,
              r: 2,
              maxR: 42 + Math.random() * 52,
              life: 1,
              squash: 0.34
            });
          }
          r.y = -20 - Math.random() * 80;
          r.x = Math.random() * (this.w + 120);
          r.splashY = this.h * (0.72 + Math.random() * 0.25);
        }
        const g = ctx.createLinearGradient(r.x, r.y - r.len, r.x + r.vx * 0.08, r.y);
        g.addColorStop(0, "rgba(225, 235, 255, 0)");
        g.addColorStop(1, `rgba(225, 235, 255, ${r.alpha})`);
        ctx.strokeStyle = g;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(r.x, r.y - r.len);
        ctx.lineTo(r.x + r.vx * 0.08, r.y);
        ctx.stroke();
      }

      // 3. Expanding Serene Elliptical Water Ripples across the pond floor
      for (let i = this.pondRipples.length - 1; i >= 0; i--) {
        const pr = this.pondRipples[i];
        pr.life -= dt * 0.58;
        if (pr.life <= 0) { this.pondRipples.splice(i, 1); continue; }
        const prog = Math.max(0, Math.min(1, 1 - pr.life));
        const rad = Math.max(1, pr.r + (pr.maxR - pr.r) * (1 - Math.pow(1 - prog, 2.5)));
        ctx.save();
        ctx.translate(pr.x, pr.y);
        ctx.scale(1, pr.squash);
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(224, 234, 255, ${pr.life * 0.42})`;
        ctx.lineWidth = 1.2 * pr.life;
        ctx.stroke();
        ctx.restore();
      }

      // 4. Drifting Luminous Silver-Blue Dew Motes
      for (const m of this.mistMotes) {
        m.phase += dt * 1.4;
        m.x += (m.vx + Math.sin(m.phase) * 8) * dt;
        m.y += m.vy * (playing ? 1.15 : 1) * dt;
        if (m.y < -12) { m.y = this.h + 12; m.x = Math.random() * this.w; }
        if (m.x < -12) m.x = this.w + 12;
        if (m.x > this.w + 12) m.x = -12;
        const glow = 0.55 + 0.45 * Math.sin(this.t * 2.6 + m.phase);
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(228, 238, 255, ${m.alpha * glow})`;
        ctx.fill();
      }
    }

    renderMafuyuWorld(ctx, dt, rgb, beat, playing, pulseBoost) {
      // 1. Taut Interactive Silver Marionette Strings
      this.drawStrings(ctx, dt, rgb, false, pulseBoost);

      // 2. Floating Translucent Glowing Piano Keys (direct motif of Mafuyu's card!)
      for (const k of this.pianoKeys) {
        k.phase += dt * 0.9;
        let pushX = 0, pushY = 0;
        const mdx = k.x - this.mx;
        const mdy = k.y - this.my;
        const md = Math.hypot(mdx, mdy);
        if (md < 125 && md > 1) {
          const f = (1 - md / 125) * 58;
          pushX = (mdx / md) * f;
          pushY = (mdy / md) * f;
        }
        k.x += (k.vx + Math.sin(k.phase) * 7 + pushX) * dt;
        k.y += (k.vy * (playing ? 1.2 : 1) + pushY) * dt;
        k.rot += k.vrot * dt;
        if (k.y < -80) { k.y = this.h + 70; k.x = Math.random() * this.w; }
        if (k.x < -60) k.x = this.w + 50;
        if (k.x > this.w + 60) k.x = -50;

        const shimmer = 0.72 + 0.28 * Math.sin(this.t * 2.4 + k.phase) + (playing ? beat * 0.18 : 0);
        ctx.save();
        ctx.translate(k.x, k.y);
        ctx.rotate(k.rot);
        ctx.globalAlpha = Math.min(0.65, k.alpha * shimmer);
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(-k.w / 2, -k.h / 2, k.w, k.h, 3);
        else ctx.rect(-k.w / 2, -k.h / 2, k.w, k.h);
        if (k.isBlack) {
          ctx.fillStyle = "rgba(18, 16, 36, 0.78)";
          ctx.strokeStyle = "rgba(155, 160, 235, 0.65)";
        } else {
          ctx.fillStyle = "rgba(218, 224, 255, 0.22)";
          ctx.strokeStyle = "rgba(232, 236, 255, 0.68)";
        }
        ctx.fill();
        ctx.lineWidth = 1.0;
        ctx.stroke();
        ctx.restore();
      }

      // 3. Slow Falling Obsidian-Black & Deep-Violet Lily Petals
      for (const p of this.darkPetals) {
        p.phase += dt * 1.4;
        p.x += (p.vx + Math.sin(p.phase) * 16) * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        if (p.y > this.h + 24) { p.y = -20; p.x = Math.random() * this.w; }
        if (p.x < -24) p.x = this.w + 20;
        if (p.x > this.w + 24) p.x = -20;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.moveTo(-p.rx, 0);
        ctx.quadraticCurveTo(0, -p.ry * 1.45, p.rx, 0);
        ctx.quadraticCurveTo(0, p.ry * 1.15, -p.rx, 0);
        ctx.closePath();
        ctx.fillStyle = "rgba(24, 20, 44, 0.9)";
        ctx.strokeStyle = "rgba(154, 154, 230, 0.72)";
        ctx.lineWidth = 0.85;
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    renderEnaWorld(ctx, dt, beat, playing) {
      // 1. Warm Golden-Peach Diagonal Sunset Rays from Upper Right
      for (let i = 0; i < 3; i++) {
        const bx = this.w * (0.52 + i * 0.2) + Math.sin(this.t * 0.35 + i) * 22;
        const g = ctx.createLinearGradient(bx, 0, bx - this.w * 0.32, this.h * 0.95);
        g.addColorStop(0, `rgba(255, 214, 178, ${0.11 + beat * 0.04})`);
        g.addColorStop(0.55, "rgba(245, 190, 168, 0.045)");
        g.addColorStop(1, "rgba(255, 200, 175, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(bx - 42, 0);
        ctx.lineTo(bx + 54, 0);
        ctx.lineTo(bx - this.w * 0.24, this.h);
        ctx.lineTo(bx - this.w * 0.38, this.h);
        ctx.closePath();
        ctx.fill();
      }

      // 2. Warm Sunset Gold-Peach Bokeh Orbs
      for (const b of this.bokeh) {
        b.phase += dt * 0.9;
        b.x += (b.vx + Math.sin(b.phase) * 6) * dt;
        b.y += b.vy * dt;
        if (b.y < -45) { b.y = this.h + 45; b.x = Math.random() * this.w; }
        if (b.x < -45) b.x = this.w + 45;
        if (b.x > this.w + 45) b.x = -45;
        const pulse = 0.7 + 0.3 * Math.sin(this.t * 1.8 + b.phase);
        const rad = b.r * (0.92 + (playing ? beat * 0.14 : 0));
        const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, rad);
        g.addColorStop(0, `rgba(255, 224, 190, ${b.alpha * pulse * 1.4})`);
        g.addColorStop(0.6, `rgba(235, 180, 155, ${b.alpha * pulse * 0.55})`);
        g.addColorStop(1, "rgba(255, 210, 180, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Detailed Double-Notched Peach-Pink Sakura Petals in Warm Breeze
      for (const s of this.sakura) {
        s.flipPhase += dt * s.flipSpd;
        let pushX = 0, pushY = 0;
        const mdx = s.x - this.mx;
        const mdy = s.y - this.my;
        const md = Math.hypot(mdx, mdy);
        if (md < 110 && md > 1) {
          pushX = (mdx / md) * (1 - md / 110) * 75;
          pushY = (mdy / md) * (1 - md / 110) * 75;
        }
        s.x += (s.vx * 0.8 + Math.sin(s.flipPhase * 0.7) * 18 + pushX) * dt;
        s.y += (s.vy * 0.9 + pushY) * dt;
        s.rot += s.vrot * dt;
        if (s.y > this.h + 24 || s.x < -28) {
          s.x = Math.random() * (this.w + 220);
          s.y = -18 - Math.random() * 40;
        }
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.scale(1, 0.45 + 0.55 * Math.abs(Math.cos(s.flipPhase)));
        ctx.globalAlpha = s.alpha;
        const fill = s.tint > 0.5 ? "rgba(255, 214, 206, 0.92)" : "rgba(255, 232, 214, 0.88)";
        this.drawSakuraPetal(ctx, s.size, fill, "rgba(230, 175, 152, 0.45)");
        ctx.restore();
      }
    }

    renderMizukiWorld(ctx, dt, beat, playing) {
      // 1. Soft Luminous Blush-Pink & White Lens Bokeh Rings
      for (const b of this.bokeh) {
        b.phase += dt * 1.1;
        b.x += (b.vx + Math.cos(b.phase) * 8) * dt;
        b.y += b.vy * 1.15 * dt;
        if (b.y < -45) { b.y = this.h + 45; b.x = Math.random() * this.w; }
        if (b.x < -45) b.x = this.w + 45;
        if (b.x > this.w + 45) b.x = -45;
        const pulse = 0.72 + 0.28 * Math.sin(this.t * 2.2 + b.phase);
        const rad = b.r * (0.9 + (playing ? beat * 0.16 : 0));
        ctx.save();
        ctx.beginPath();
        ctx.arc(b.x, b.y, rad, 0, Math.PI * 2);
        if (b.ring) {
          ctx.strokeStyle = `rgba(255, 206, 235, ${b.alpha * pulse * 1.8})`;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        } else {
          const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, rad);
          g.addColorStop(0, `rgba(255, 224, 244, ${b.alpha * pulse * 1.5})`);
          g.addColorStop(1, "rgba(255, 184, 224, 0)");
          ctx.fillStyle = g;
          ctx.fill();
        }
        ctx.restore();
      }

      // 2. Twinkling 4-Point Star Sparkles (✦) in the Sakura Breeze
      for (const sp of this.sparkles) {
        const tw = Math.max(0, Math.sin(this.t * sp.spd + sp.phase));
        if (tw < 0.08) continue;
        ctx.save();
        ctx.translate(sp.x, sp.y);
        ctx.rotate(this.t * 0.4 + sp.phase);
        ctx.globalAlpha = tw * 0.78;
        this.drawFourPointStar(ctx, sp.size * (0.55 + tw * 0.55), "rgba(255, 238, 250, 0.95)");
        ctx.restore();
      }

      // 3. Lush Joyful Blush-Pink & White Sakura Shower
      for (const s of this.sakura) {
        s.flipPhase += dt * (s.flipSpd * 1.15);
        let pushX = 0, pushY = 0;
        const mdx = s.x - this.mx;
        const mdy = s.y - this.my;
        const md = Math.hypot(mdx, mdy);
        if (md < 120 && md > 1) {
          pushX = (mdx / md) * (1 - md / 120) * 85;
          pushY = (mdy / md) * (1 - md / 120) * 85;
        }
        s.x += (s.vx * 1.15 + Math.sin(s.flipPhase * 0.8) * 24 + pushX) * dt;
        s.y += (s.vy * 0.85 + pushY) * dt;
        s.rot += s.vrot * 1.2 * dt;
        if (s.y > this.h + 24 || s.x < -30) {
          s.x = Math.random() * (this.w + 260);
          s.y = -18 - Math.random() * 50;
        }
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.scale(1, 0.4 + 0.6 * Math.abs(Math.cos(s.flipPhase)));
        ctx.globalAlpha = Math.min(0.9, s.alpha * 1.12);
        const fill = s.tint > 0.45 ? "rgba(255, 198, 230, 0.94)" : "rgba(255, 240, 248, 0.92)";
        this.drawSakuraPetal(ctx, s.size * 1.08, fill, "rgba(240, 155, 205, 0.48)");
        ctx.restore();
      }
    }

    renderEmptyWorld(ctx, dt, beat, playing, pulseBoost) {
      // 1. Silent Pale-Violet Void Strings
      this.drawStrings(ctx, dt, "120, 96, 174", true, pulseBoost);

      // 2. Weightless Floating Monochrome Fractured Glass Triangles
      for (const s of this.shards) {
        s.phase += dt * 1.2;
        let pushX = 0, pushY = 0;
        const mdx = s.x - this.mx;
        const mdy = s.y - this.my;
        const md = Math.hypot(mdx, mdy);
        if (md < 120 && md > 1) {
          pushX = (mdx / md) * (1 - md / 120) * 65;
          pushY = (mdy / md) * (1 - md / 120) * 65;
        }
        s.x += (s.vx + Math.sin(s.phase) * 7 + pushX) * dt;
        s.y += (s.vy * (playing ? 1.15 : 1) + pushY) * dt;
        s.rot += s.vrot * dt;
        if (s.y < -30) { s.y = this.h + 26; s.x = Math.random() * this.w; }
        if (s.x < -30) s.x = this.w + 26;
        if (s.x > this.w + 30) s.x = -26;

        const glint = 0.72 + 0.28 * Math.sin(this.t * 2.8 + s.phase) + (playing ? beat * 0.18 : 0);
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.globalAlpha = Math.min(0.88, s.alpha * glint * 1.4);
        ctx.beginPath();
        ctx.moveTo(0, -s.size * 0.68);
        ctx.lineTo(s.size * 0.58, s.size * 0.44);
        ctx.lineTo(-s.size * 0.48, s.size * 0.48);
        ctx.closePath();
        ctx.fillStyle = "rgba(104, 86, 144, 0.22)";
        ctx.strokeStyle = "rgba(84, 68, 122, 0.56)";
        ctx.fill();
        ctx.lineWidth = 0.95;
        ctx.stroke();
        ctx.restore();
      }
    }

    start() {
      let last = performance.now();
      const loop = (now) => {
        const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
        last = now;
        this.t += dt;
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.w, this.h);

        const mode = this.getActiveMode();
        const rgb = MOOD_RGB[this.member] || MOOD_RGB.kanade;
        const playing = Boolean(this.audio && this.audio.isPlaying);
        const tr = this.audio && this.audio.getCurrentTrack ? this.audio.getCurrentTrack() : null;
        const bpmNum = tr && tr.bpm ? parseInt(tr.bpm, 10) || 126 : 126;
        const beatHz = bpmNum / 60;
        const beat = playing ? (0.5 + 0.5 * Math.sin(this.t * Math.PI * 2 * beatHz)) : (0.5 + 0.5 * Math.sin(this.t * 1.4));
        const pulseBoost = playing ? 0.55 + beat * 0.65 : 0.35;

        // 0. Flowing BPM-Synced Horizon Soundwave Silk Ribbon
        const waveY = this.h * 0.78;
        const waveAmp = playing ? (16 + beat * 15) : 7;
        for (let r = 0; r < 2; r++) {
          ctx.save();
          ctx.strokeStyle = this.isEmpty
            ? `rgba(110, 84, 163, ${0.14 - r * 0.05})`
            : `rgba(${rgb}, ${0.22 - r * 0.08})`;
          ctx.lineWidth = r === 0 ? 1.4 : 0.85;
          ctx.beginPath();
          for (let x = 0; x <= this.w; x += 22) {
            const y = waveY +
              Math.sin(x * (0.0045 + r * 0.002) + this.t * (1.2 + r * 0.7)) * waveAmp +
              Math.cos(x * 0.009 - this.t * 1.6) * (waveAmp * 0.42);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
          ctx.restore();
        }

        // 1. Render Active Character's Unique Signature World!
        if (mode === "empty") this.renderEmptyWorld(ctx, dt, beat, playing, pulseBoost);
        else if (mode === "kanade") this.renderKanadeWorld(ctx, dt, beat, playing);
        else if (mode === "mafuyu") this.renderMafuyuWorld(ctx, dt, rgb, beat, playing, pulseBoost);
        else if (mode === "ena") this.renderEnaWorld(ctx, dt, beat, playing);
        else if (mode === "mizuki") this.renderMizukiWorld(ctx, dt, beat, playing);

        // 2. Diagonal Refraction Sweep on Mood / SEKAI Switch
        if (this.sweep > 0.01) {
          this.sweep = Math.max(0, this.sweep - dt * 1.9);
          const sx = (1 - this.sweep) * (this.w + 460) - 230;
          const sg = ctx.createLinearGradient(sx - 180, 0, sx + 180, this.h);
          sg.addColorStop(0, "rgba(255,255,255,0)");
          sg.addColorStop(0.5, this.isEmpty ? `rgba(130, 102, 184, ${this.sweep * 0.28})` : `rgba(${rgb}, ${this.sweep * 0.34})`);
          sg.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = sg;
          ctx.fillRect(0, 0, this.w, this.h);
        }

        // 3. Click & Mood Shockwave Ripples
        for (let i = this.ripples.length - 1; i >= 0; i--) {
          const rp = this.ripples[i];
          rp.life -= dt * 1.55;
          if (rp.life <= 0) { this.ripples.splice(i, 1); continue; }
          const prog = Math.max(0, Math.min(1, 1 - rp.life));
          const r = Math.max(0.5, rp.r + (rp.maxR - rp.r) * (1 - Math.pow(1 - prog, 3)));
          ctx.save();
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, r, 0, Math.PI * 2);
          ctx.strokeStyle = this.isEmpty
            ? `rgba(110, 84, 163, ${rp.life * 0.55})`
            : `rgba(${rgb}, ${rp.life * 0.65})`;
          ctx.lineWidth = rp.lw * rp.life;
          ctx.stroke();
          ctx.restore();
        }

        // 4. Character-Matched Cursor Trail & Click Burst Particles
        for (let i = this.trails.length - 1; i >= 0; i--) {
          const tp = this.trails[i];
          tp.life -= dt * tp.decay;
          if (tp.life <= 0) { this.trails.splice(i, 1); continue; }
          tp.x += tp.vx * dt;
          tp.y += tp.vy * dt;
          tp.vx *= Math.pow(0.25, dt);
          tp.vy *= Math.pow(0.25, dt);
          tp.rot += tp.vrot * dt;

          ctx.save();
          ctx.translate(tp.x, tp.y);
          ctx.rotate(tp.rot);
          ctx.globalAlpha = tp.life * 0.85;
          const sz = tp.size * (0.45 + tp.life * 0.65);

          if (tp.kind === "sakura") {
            const fill = mode === "ena" ? "rgba(255, 220, 206, 0.9)" : "rgba(255, 202, 232, 0.92)";
            this.drawSakuraPetal(ctx, sz * 1.1, fill, "rgba(255, 245, 250, 0.65)");
          } else if (tp.kind === "star") {
            this.drawFourPointStar(ctx, sz * 1.05, "rgba(255, 238, 250, 0.95)");
          } else if (tp.kind === "drop") {
            ctx.beginPath();
            ctx.arc(0, 0, sz * 0.52, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(225, 236, 255, 0.82)";
            ctx.fill();
          } else {
            ctx.beginPath();
            if (tp.kind === "tri") {
              ctx.moveTo(0, -sz);
              ctx.lineTo(sz * 0.85, sz * 0.65);
              ctx.lineTo(-sz * 0.85, sz * 0.65);
            } else {
              ctx.moveTo(0, -sz);
              ctx.lineTo(sz * 0.65, 0);
              ctx.lineTo(0, sz);
              ctx.lineTo(-sz * 0.65, 0);
            }
            ctx.closePath();
            ctx.fillStyle = this.isEmpty ? "rgba(110, 84, 163, 0.45)" : `rgba(${rgb}, 0.55)`;
            ctx.strokeStyle = this.isEmpty ? "rgba(92, 74, 136, 0.8)" : "rgba(255, 245, 255, 0.85)";
            ctx.lineWidth = 0.8;
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }

        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
  }

  /* --------------------------------------------------------------
   * 2. LIQUID DUAL-RIBBON SOUNDWAVE OSCILLOSCOPE (#daw-spectrum-canvas)
   * -------------------------------------------------------------- */
  class DawVisualizer {
    constructor(canvas, audioEngine) {
      this.canvas = canvas;
      this.ctx = canvas ? canvas.getContext("2d") : null;
      this.audio = audioEngine;
      this.t = 0;
    }

    start() {
      if (!this.canvas || !this.ctx) return;
      let last = performance.now();
      const draw = (now) => {
        const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
        last = now;
        this.t += dt;
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;
        const mid = h * 0.5;
        ctx.clearRect(0, 0, w, h);

        const isEmpty = document.body.getAttribute("data-sekai") === "empty";
        const mem = document.body.getAttribute("data-member") || "kanade";
        const rgb = MOOD_RGB[mem] || MOOD_RGB.kanade;
        const playing = this.audio && this.audio.isPlaying;
        const amp = playing ? h * 0.34 : h * 0.08;

        // Center hairline axis
        ctx.strokeStyle = isEmpty ? "rgba(96, 74, 138, 0.18)" : "rgba(255, 255, 255, 0.12)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, mid);
        ctx.lineTo(w, mid);
        ctx.stroke();

        // Draw 3 flowing layered liquid sine ribbons
        const waves = [
          { freq: 0.014, spd: 3.4, mul: 1.0, col: isEmpty ? "rgba(110, 84, 163, 0.85)" : `rgba(${rgb}, 0.92)`, lw: 2.2 },
          { freq: 0.022, spd: -4.6, mul: 0.65, col: isEmpty ? "rgba(162, 128, 214, 0.55)" : "rgba(221, 170, 204, 0.58)", lw: 1.5 },
          { freq: 0.009, spd: 2.1, mul: 0.45, col: isEmpty ? "rgba(136, 136, 204, 0.45)" : "rgba(136, 136, 204, 0.5)", lw: 1.2 }
        ];

        for (const wv of waves) {
          ctx.save();
          ctx.strokeStyle = wv.col;
          ctx.lineWidth = wv.lw;
          ctx.shadowBlur = 12;
          ctx.shadowColor = wv.col;
          ctx.beginPath();
          for (let x = 0; x <= w; x += 6) {
            const env = Math.sin((x / w) * Math.PI); // taper smoothly at ends
            const y =
              mid +
              Math.sin(x * wv.freq + this.t * wv.spd) * amp * wv.mul * env +
              Math.cos(x * wv.freq * 2.1 - this.t * (wv.spd * 1.3)) * amp * 0.28 * wv.mul * env;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
          ctx.restore();
        }

        requestAnimationFrame(draw);
      };
      requestAnimationFrame(draw);
    }
  }

  /* --------------------------------------------------------------
   * 3. SEEKABLE 4-TRACK 25-JI OST + 9 OFFICIAL JP GAME VOICES
   * -------------------------------------------------------------- */
  class NightcordAudioEngine {
    constructor(config = {}) {
      this.playlist = Array.isArray(config.playlist) ? config.playlist : [];
      this.trackIndex = (config.startRandomTrack !== false && this.playlist.length > 1)
        ? Math.floor(Math.random() * this.playlist.length)
        : 0;
      let savedVol = null;
      try {
        const raw = localStorage.getItem("niigo_volume_v1");
        if (raw !== null) {
          const parsed = parseFloat(raw);
          if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) savedVol = parsed;
        }
      } catch {}
      this.volume = savedVol !== null ? savedVol : (typeof config.defaultVolume === "number" ? config.defaultVolume : 0.45);
      this.lastNonZeroVolume = this.volume > 0.02 ? this.volume : 0.45;
      this.isMuted = this.volume <= 0.001;
      this.onVolumeChange = () => {};
      this.onPlayStateChange = () => {};
      this.isPlaying = false;
      this.isLoadingTrack = false;
      this._retryAfterError = false;
      this._pendingResumeSec = null;
      this.shuffle = false;
      this.repeatOne = false;
      this.uiSounds = true;
      this.ctx = null;
      this.clipRaw = new Map();
      this.clipBuffers = new Map();
      this.clipDecodeStarted = false;
      this.activeVoiceSrc = null;
      this.pendingSeekPct = null;
      this.onTrackChange = () => {};

      this.voiceFiles = {
        kanade1: "assets/voices/kanade-1.mp3",
        kanade2: "assets/voices/kanade-2.mp3",
        mafuyu1: "assets/voices/mafuyu-1.mp3",
        mafuyu2: "assets/voices/mafuyu-2.mp3",
        ena1: "assets/voices/ena-1.mp3",
        ena2: "assets/voices/ena-2.mp3",
        mizuki1: "assets/voices/mizuki-1.mp3",
        mizuki2: "assets/voices/mizuki-2.mp3",
        miku1: "assets/voices/miku-1.mp3",
        miku2: "assets/voices/miku-2.mp3",
        miku3: "assets/voices/miku-3.mp3",
        miku4: "assets/voices/miku-4.mp3",
        miku5: "assets/voices/miku-5.mp3",
        mk_k1: "assets/voices/mk_k1.mp3",
        mk_un: "assets/voices/mk_un.mp3",
        mk_mi1: "assets/voices/mk_mi1.mp3",
        mk_half: "assets/voices/mk_half.mp3",
        mk_ma1: "assets/voices/mk_ma1.mp3",
        mk_alone: "assets/voices/mk_alone.mp3",
        mk_e1: "assets/voices/mk_e1.mp3",
        sc1_k1: "assets/voices/sc1_k1.mp3",
        sc1_mi1: "assets/voices/sc1_mi1.mp3",
        sc1_e1: "assets/voices/sc1_e1.mp3",
        sc1_k2: "assets/voices/sc1_k2.mp3",
        sc1_mi2: "assets/voices/sc1_mi2.mp3",
        sc2_ma1: "assets/voices/sc2_ma1.mp3",
        sc2_ma2: "assets/voices/sc2_ma2.mp3",
        sc2_e1: "assets/voices/sc2_e1.mp3",
        sc2_k1: "assets/voices/sc2_k1.mp3",
        sc2_mi1: "assets/voices/sc2_mi1.mp3",
        sc3_e1: "assets/voices/sc3_e1.mp3",
        sc3_k1: "assets/voices/sc3_k1.mp3",
        sc3_mi1: "assets/voices/sc3_mi1.mp3",
        sc3_ma1: "assets/voices/sc3_ma1.mp3",
        sc3_e2: "assets/voices/sc3_e2.mp3",
        sc4_mi1: "assets/voices/sc4_mi1.mp3",
        sc4_k1: "assets/voices/sc4_k1.mp3",
        sc4_e1: "assets/voices/sc4_e1.mp3",
        sc4_k2: "assets/voices/sc4_k2.mp3",
        sc4_mk1: "assets/voices/sc4_mk1.mp3",
        sc5_k1: "assets/voices/sc5_k1.mp3",
        sc5_ma1: "assets/voices/sc5_ma1.mp3"
      };
      this.voicePlayToken = 0;
      this.clipLoading = new Map();
      // Preload core voices lightly; dialogue clips load on demand & cache cleanly
      ["kanade2", "mafuyu1", "ena1", "mizuki1", "miku1", "sc1_k1", "sc1_mi1"].forEach((k) => {
        this.clipRaw.set(k, fetch(this.voiceFiles[k]).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null));
      });

      this.audioEl = document.createElement("audio");
      this.audioEl.preload = "auto";
      this.audioEl.playsInline = true;
      this.audioEl.setAttribute("playsinline", "");
      this.audioEl.setAttribute("webkit-playsinline", "");
      this.audioEl.volume = this.volume;
      this.blobUrlCache = new Map();
      this.loadedTrackUrl = "";
      this.trackLoadToken = 0;
      this.wantPlay = false;

      const onMediaReady = () => {
        const curTr = this.playlist[this.trackIndex];
        if (curTr && Number.isFinite(this.audioEl.duration) && this.audioEl.duration >= 20) {
          curTr.durationSec = this.audioEl.duration;
        }
        if (this._pendingResumeSec !== null && this.isAudioSeekable()) {
          const targetSec = this._pendingResumeSec;
          this._pendingResumeSec = null;
          try {
            const dur = this.getDuration();
            this.audioEl.currentTime = Math.max(0, Math.min(Math.max(0, dur - 0.5), targetSec));
          } catch {}
        }
        this.applyPendingSeek();
      };
      this.audioEl.addEventListener("loadedmetadata", onMediaReady);
      this.audioEl.addEventListener("durationchange", onMediaReady);
      this.audioEl.addEventListener("canplay", onMediaReady);
      this.audioEl.addEventListener("playing", () => {
        this._retryAfterError = false;
        if (!this.isPlaying) {
          this.isPlaying = true;
          this.onPlayStateChange(true);
        }
      });
      this.audioEl.addEventListener("pause", () => {
        if (!this.wantPlay && !this.isLoadingTrack && !this.audioEl.ended && this.isPlaying) {
          this.isPlaying = false;
          this.onPlayStateChange(false);
        }
      });
      this.audioEl.addEventListener("error", () => {
        if (this.isLoadingTrack) return;
        const tr = this.getCurrentTrack();
        if (!tr || !tr.url) return;
        // Fallback for iOS Safari AVFoundation ignoring <meta name="referrer" content="no-referrer">:
        // fetch() with explicit referrerPolicy:"no-referrer" + CORS cleanly bypasses CDN 403!
        if (!this._retryAfterError && !this.isLocalAudioUrl(tr.url)) {
          this._retryAfterError = true;
          this.loadRemoteViaNoReferrerBlob(tr.url, this.wantPlay);
          return;
        }
        if (this.wantPlay && !this._fallbackTried) {
          this._fallbackTried = true;
          const localIdx = this.playlist.findIndex((t) => t && this.isLocalAudioUrl(t.url));
          if (localIdx >= 0 && localIdx !== this.trackIndex) {
            this.selectTrack(localIdx, true);
          }
        }
      });
      this.audioEl.addEventListener("ended", () => {
        if (this.repeatOne) {
          this.audioEl.currentTime = 0;
          this.play();
          return;
        }
        this.nextTrack(true);
      });

      if (this.playlist.length) {
        this.loadTrackSource(this.playlist[this.trackIndex].url, false);
      }
    }

    isLocalAudioUrl(url) {
      return Boolean(url) && !/^https?:\/\//i.test(url) && !/^blob:/i.test(url);
    }

    needsLocalBlobForSeek(url) {
      if (!this.isLocalAudioUrl(url)) return false;
      const h = (window.location && window.location.hostname) || "";
      return h === "127.0.0.1" || h === "localhost" || h === "";
    }

    loadRemoteViaNoReferrerBlob(url, autoPlay = false) {
      if (!url) return;
      const token = ++this.trackLoadToken;
      this.isLoadingTrack = true;
      this.wantPlay = Boolean(autoPlay);
      const cached = this.blobUrlCache.get(url);
      if (cached) {
        this.audioEl.src = cached;
        this.audioEl.load();
        this.isLoadingTrack = false;
        if (this.wantPlay) this.play(true);
        return;
      }
      fetch(url, { referrerPolicy: "no-referrer" })
        .then((res) => (res.ok ? res.blob() : null))
        .then((blob) => {
          if (token !== this.trackLoadToken) return;
          if (!blob) {
            this.isLoadingTrack = false;
            return;
          }
          const blobUrl = URL.createObjectURL(blob);
          this.blobUrlCache.set(url, blobUrl);
          this.audioEl.src = blobUrl;
          this.audioEl.load();
          this.isLoadingTrack = false;
          if (this.wantPlay) this.play(true);
        })
        .catch(() => {
          if (token === this.trackLoadToken) this.isLoadingTrack = false;
        });
    }

    unlockForMobile() {
      this.ensureContext();
      if (this._mobileUnlocked) return;
      this._mobileUnlocked = true;
      // Only prime silently if play() isn't about to run immediately
      try {
        if (!this.audioEl.src && this.playlist.length) {
          this.audioEl.src = this.playlist[this.trackIndex].url;
        }
      } catch {
        this._mobileUnlocked = false;
      }
    }

    loadTrackSource(url, autoPlay = false, resumeAtSec = 0) {
      if (!url) return;
      const token = ++this.trackLoadToken;
      this.loadedTrackUrl = url;
      this._retryAfterError = false;
      this._fallbackTried = false;
      this.wantPlay = Boolean(autoPlay);
      this.isLoadingTrack = true;
      this._pendingResumeSec = (Number.isFinite(resumeAtSec) && resumeAtSec > 0.25) ? resumeAtSec : null;

      try { this.audioEl.pause(); } catch {}

      if (!this.wantPlay && this.isPlaying) {
        this.isPlaying = false;
        this.onPlayStateChange(false);
      } else if (this.wantPlay && !this.isPlaying) {
        this.isPlaying = true;
        this.onPlayStateChange(true);
      }

      const assignAndPlay = (srcUrl) => {
        if (token !== this.trackLoadToken) return;
        this.audioEl.src = srcUrl;
        this.audioEl.load();
        this.isLoadingTrack = false;
        try { this.audioEl.currentTime = 0; } catch {}
        if (this.wantPlay) this.play(true);
      };

      // Only convert local MP3 -> Blob URL on localhost (python -m http.server lacks HTTP 206 Range).
      // On HTTPS hosts like GitHub Pages, assign src synchronously so iOS Safari streams & plays inside the tap gesture!
      if (this.needsLocalBlobForSeek(url)) {
        const cached = this.blobUrlCache.get(url);
        if (cached) {
          assignAndPlay(cached);
          return;
        }
        fetch(url)
          .then((res) => (res.ok ? res.blob() : null))
          .then((blob) => {
            if (!blob) { assignAndPlay(url); return; }
            const blobUrl = URL.createObjectURL(blob);
            this.blobUrlCache.set(url, blobUrl);
            assignAndPlay(blobUrl);
          })
          .catch(() => assignAndPlay(url));
        return;
      }

      assignAndPlay(url);
    }

    ensureContext() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      if (!this.clipDecodeStarted) {
        this.clipDecodeStarted = true;
        this.clipRaw.forEach((p, key) => {
          p.then((buf) => {
            if (!buf || !this.ctx) return;
            this.ctx.decodeAudioData(buf.slice(0)).then((dec) => this.clipBuffers.set(key, dec)).catch(() => {});
          });
        });
      }
      return this.ctx;
    }

    getCurrentTrack() {
      return this.playlist[this.trackIndex] || {
        title: "アイディスマイル (IDSMILE)",
        artist: "25時、ナイトコードで。",
        bpm: "126 BPM",
        durationSec: 184.73,
        cover: "assets/members/mizuki.webp"
      };
    }

    play(fromLoad = false) {
      if (!this.playlist.length) return;
      this.wantPlay = true;
      this.ensureContext();
      this.audioEl.muted = this.isMuted;
      this.audioEl.volume = this.isMuted ? 0 : this.volume;
      const tr = this.getCurrentTrack();
      if (!fromLoad && (!this.audioEl.src || this.audioEl.error)) {
        this.isPlaying = true;
        this.onPlayStateChange(true);
        if (tr && tr.url && !this.isLoadingTrack) {
          this.loadTrackSource(tr.url, true);
        }
        return;
      }
      if (!fromLoad && (this.audioEl.ended || (Number.isFinite(this.audioEl.duration) && this.audioEl.duration > 1 && this.audioEl.currentTime >= this.audioEl.duration - 0.2))) {
        if (this.repeatOne) {
          try { this.audioEl.currentTime = 0; } catch {}
        } else {
          this.nextTrack(true);
          return;
        }
      }
      const p = this.audioEl.play();
      this.isPlaying = true;
      this.onPlayStateChange(true);
      if (p && p.catch) {
        p.catch((err) => {
          if (!this.wantPlay) {
            this.isPlaying = false;
            this.onPlayStateChange(false);
            return;
          }
          if (err && err.name === "NotAllowedError") {
            // Browser/iOS Safari blocked autoplay -> mark unlocked false so next tap immediately starts audio!
            this._mobileUnlocked = false;
            return;
          }
          if (!fromLoad && err && err.name !== "AbortError" && !this._retryAfterError && tr && tr.url) {
            this._retryAfterError = true;
            const resumeAt = Number.isFinite(this.audioEl.currentTime) ? this.audioEl.currentTime : 0;
            this.loadTrackSource(tr.url, true, resumeAt);
          }
        });
      }
    }

    pause() {
      this.wantPlay = false;
      this.isPlaying = false;
      try { this.audioEl.pause(); } catch {}
      this.onPlayStateChange(false);
    }
    toggle() { if (this.isPlaying) { this.pause(); return false; } this.play(); return true; }
    setVolume(v) {
      const clamped = Math.max(0, Math.min(1, Number(v) || 0));
      this.volume = clamped;
      if (clamped > 0.001) {
        this.lastNonZeroVolume = clamped;
        this.isMuted = false;
      } else {
        this.isMuted = true;
      }
      this.audioEl.muted = this.isMuted;
      this.audioEl.volume = this.isMuted ? 0 : this.volume;
      try { localStorage.setItem("niigo_volume_v1", clamped.toFixed(3)); } catch {}
      if (typeof this.onVolumeChange === "function") this.onVolumeChange(this.volume, this.isMuted);
      return this.volume;
    }

    toggleMute() {
      if (this.isMuted) {
        this.isMuted = false;
        if (this.volume <= 0.001) this.volume = this.lastNonZeroVolume || 0.45;
      } else {
        this.isMuted = true;
      }
      this.audioEl.muted = this.isMuted;
      this.audioEl.volume = this.isMuted ? 0 : this.volume;
      if (typeof this.onVolumeChange === "function") this.onVolumeChange(this.volume, this.isMuted);
      return this.isMuted;
    }

    selectTrack(idx, autoPlay = true) {
      if (!this.playlist.length) return;
      const nextIdx = ((idx % this.playlist.length) + this.playlist.length) % this.playlist.length;
      const changed = nextIdx !== this.trackIndex;
      this.trackIndex = nextIdx;
      this.pendingSeekPct = null;
      const tr = this.playlist[this.trackIndex];
      if (changed || this.loadedTrackUrl !== tr.url) {
        this.loadTrackSource(tr.url, autoPlay);
      } else if (autoPlay) {
        this.play();
      }
      this.onTrackChange(this.trackIndex, tr);
    }

    nextTrack(autoPlay = true) {
      if (this.shuffle && this.playlist.length > 1) {
        let rand = Math.floor(Math.random() * this.playlist.length);
        if (rand === this.trackIndex) rand = (rand + 1) % this.playlist.length;
        this.selectTrack(rand, autoPlay);
        return;
      }
      this.selectTrack(this.trackIndex + 1, autoPlay);
    }
    prevTrack(autoPlay = true) {
      if (this.getCurrentTime() > 3) {
        this.seekPercent(0);
        if (autoPlay && !this.isPlaying) this.play();
        return;
      }
      this.selectTrack(this.trackIndex - 1, autoPlay);
    }

    isAudioSeekable() {
      try {
        const sk = this.audioEl.seekable;
        return this.audioEl.readyState >= 1 && sk && sk.length > 0 && sk.end(sk.length - 1) > 1;
      } catch {
        return false;
      }
    }

    applyPendingSeek() {
      if (this.pendingSeekPct === null) return;
      if (!this.isAudioSeekable()) return;
      const pct = this.pendingSeekPct;
      this.pendingSeekPct = null;
      this.seekPercent(pct);
    }

    seekPercent(pct) {
      const clamped = Math.max(0, Math.min(1, Number(pct) || 0));
      const dur = this.getDuration();
      if (!this.isAudioSeekable() || dur <= 0) {
        this.pendingSeekPct = clamped;
        return;
      }
      let maxSeek = dur - 0.15;
      try {
        const sk = this.audioEl.seekable;
        const skEnd = sk.end(sk.length - 1);
        if (Number.isFinite(skEnd) && skEnd > 1) maxSeek = Math.min(maxSeek, skEnd - 0.1);
      } catch {}
      const target = Math.max(0, Math.min(Math.max(0, maxSeek), clamped * dur));
      try {
        this.audioEl.currentTime = target;
        if (Math.abs(this.audioEl.currentTime - target) > 2.5) {
          this.pendingSeekPct = clamped;
        } else {
          this.pendingSeekPct = null;
        }
      } catch {
        this.pendingSeekPct = clamped;
      }
    }

    getDuration() {
      const d = this.audioEl.duration;
      if (Number.isFinite(d) && d >= 20) return d;
      return Number(this.getCurrentTrack().durationSec) || (Number.isFinite(d) ? d : 0);
    }

    getCurrentTime() {
      if (this.pendingSeekPct !== null) {
        return this.pendingSeekPct * this.getDuration();
      }
      const t = this.audioEl.currentTime;
      return Number.isFinite(t) ? t : 0;
    }

    playChime(freqs = [523.25, 659.25], dur = 0.18, vol = 0.032) {
      if (!this.uiSounds || this.isMuted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, now + i * 0.055);
        g.gain.setValueAtTime(0.0001, now + i * 0.055);
        g.gain.linearRampToValueAtTime(vol, now + i * 0.055 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.055 + dur);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + i * 0.055);
        osc.stop(now + i * 0.055 + dur + 0.03);
      });
    }

    playSekaiShift() { this.playChime([587.33, 880, 1174.66, 1318.5], 0.55, 0.038); }

    stopVoice() {
      this.voicePlayToken += 1;
      if (this.activeVoiceSrc) {
        try { this.activeVoiceSrc.onended = null; this.activeVoiceSrc.stop(); } catch {}
        this.activeVoiceSrc = null;
      }
      if (!this.isMuted) this.audioEl.volume = this.volume;
    }

    async loadVoiceBuffer(key) {
      if (this.clipBuffers.has(key)) return this.clipBuffers.get(key);
      const url = this.voiceFiles[key];
      if (!url) return null;
      const ctx = this.ensureContext();
      if (!ctx) return null;
      if (this.clipLoading.has(key)) return this.clipLoading.get(key);

      const promise = (async () => {
        try {
          let raw = null;
          if (this.clipRaw.has(key)) {
            raw = await this.clipRaw.get(key);
            this.clipRaw.delete(key);
          } else {
            const res = await fetch(url);
            if (res.ok) raw = await res.arrayBuffer();
          }
          if (!raw) return null;
          const buf = await ctx.decodeAudioData(raw.slice(0));
          this.clipBuffers.set(key, buf);
          return buf;
        } catch {
          return null;
        } finally {
          this.clipLoading.delete(key);
        }
      })();

      this.clipLoading.set(key, promise);
      return promise;
    }

    playVoice(key, onFinish = null, onDuration = null) {
      this.stopVoice();
      const token = this.voicePlayToken;
      if (!this.uiSounds || this.isMuted) {
        if (typeof onDuration === "function") onDuration(2.8);
        setTimeout(() => {
          if (this.voicePlayToken === token && typeof onFinish === "function") onFinish();
        }, 2800);
        return 2.8;
      }
      const ctx = this.ensureContext();
      if (!ctx) return 0;
      if (!this.isMuted) this.audioEl.volume = Math.max(0.08, this.volume * 0.28);

      const startBuffer = (buf) => {
        if (this.voicePlayToken !== token) return 0;
        if (!buf) {
          this.playChime([659.25, 880], 0.14, 0.03);
          if (typeof onDuration === "function") onDuration(2.4);
          setTimeout(() => {
            if (this.voicePlayToken === token) {
              if (!this.isMuted) this.audioEl.volume = this.volume;
              if (typeof onFinish === "function") onFinish();
            }
          }, 2400);
          return 2.4;
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const g = ctx.createGain();
        g.gain.value = 0.86;
        src.connect(g);
        g.connect(ctx.destination);
        this.activeVoiceSrc = src;
        if (typeof onDuration === "function") onDuration(buf.duration);
        src.onended = () => {
          if (this.activeVoiceSrc === src) {
            this.activeVoiceSrc = null;
            if (!this.isMuted) this.audioEl.volume = this.volume;
            if (this.voicePlayToken === token && typeof onFinish === "function") onFinish();
          }
        };
        src.start(0);
        return buf.duration;
      };

      const cached = this.clipBuffers.get(key);
      if (cached) return startBuffer(cached);

      this.loadVoiceBuffer(key).then((buf) => startBuffer(buf));
      return 3.2;
    }
  }

  window.NightcordAmbientCanvas = NightcordAmbientCanvas;
  window.DawVisualizer = DawVisualizer;
  window.NightcordAudioEngine = NightcordAudioEngine;
})();
