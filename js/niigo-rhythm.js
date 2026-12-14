/**
 * ============================================================
 *  25時、ナイトコードで。— OFFICIAL PROJECT SEKAI .SUS RHYTHM ENGINE
 *  • Parses REAL official SEGA/Colorful Palette .sus beatmaps (Normal / Hard / Expert / Master)
 *  • True 12-Lane Project SEKAI 3D Perspective Playfield (6 visual columns: S D F J K L + Touch/Drag)
 *  • Variable-Width Notes (1–12 lanes), Gold Criticals, Curved Ease-In/Out Slide Ribbons,
 *    Diamond Relay Ticks, Directional Flicks (▲ / ↖ / ↗), Simultaneous Guide Lines
 *  • Millisecond Audio Sync to Official SEGA MP3 (fillerSec + #WAVEOFFSET + user offset)
 *  • Real Official Skill Trigger Timestamps -> 04 UNIT Member Skill Cut-Ins!
 * ============================================================
 */
(function () {
  const LANE_KEYS = ["KeyS", "KeyD", "KeyF", "KeyJ", "KeyK", "KeyL"];
  const LANE_LABELS = ["S", "D", "F", "J", "K", "L"];
  const JUDGE_WINDOWS = {
    perfect: 0.055,
    great:   0.105,
    good:    0.155,
    bad:     0.205
  };

  function formatScore(n) {
    return String(Math.max(0, Math.round(n))).padStart(8, "0");
  }

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  /* --------------------------------------------------------------
   * OFFICIAL PROJECT SEKAI .SUS PARSER (100% susToUSC-Faithful!)
   * Supports:
   *  • Sticky #MMM02 time signatures & #MMM08 BPM changes
   *  • Exact `${rawLane}-${tick}` modifier matching (matching official PRSK/Sonolus)
   *  • Channel 1: Tap (1), Critical (2), Attach/TickRemove (3), Skill (lane 0 type 4),
   *    Trace (5), Critical Trace (6), Hidden Slide Start/End (7 & 8)
   *  • Channel 5: Directional Flicks (1=up, 3=left, 4=right) & Ease Curves (2=in, 5/6=out)
   *  • Channel 3: Active Curved Slides + Anchor/Attach Ticks + End Critical/Flick/Trace
   *  • Channel 9: Passive Translucent Guide Ribbons
   * -------------------------------------------------------------- */
  function evalAnchorCurve(anchors, t) {
    if (!anchors || !anchors.length) return { lane: 5, width: 2 };
    if (t <= anchors[0].time) return { lane: anchors[0].lane, width: anchors[0].width };
    const last = anchors[anchors.length - 1];
    if (t >= last.time) return { lane: last.lane, width: last.width };
    for (let i = 0; i < anchors.length - 1; i++) {
      const a = anchors[i];
      const b = anchors[i + 1];
      if (t >= a.time && t <= b.time) {
        const span = Math.max(0.0001, b.time - a.time);
        let f = (t - a.time) / span;
        if (a.ease === "in") f = f * f;
        else if (a.ease === "out") f = 1 - (1 - f) * (1 - f);
        return {
          lane: a.lane + (b.lane - a.lane) * f,
          width: a.width + (b.width - a.width) * f
        };
      }
    }
    return { lane: last.lane, width: last.width };
  }

  function parseSusChart(text) {
    const lines = String(text || "").split(/\r?\n/);
    let ticksPerBeat = 480;
    let waveOffset = 0;
    let measureOffset = 0;

    const bpmDefs = {};
    const barLengths = {};
    const rawBpmChanges = [];
    const rawTaps = [];
    const rawDirs = [];
    const rawStreams = new Map(); // `${ch}-${streamType}` -> { streamType: 3|9, items: [] }

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line.startsWith("#")) continue;

      if (line.startsWith("#REQUEST")) {
        const m = /ticks_per_beat\s+(\d+)/i.exec(line);
        if (m) ticksPerBeat = parseInt(m[1], 10) || 480;
        continue;
      }
      if (line.startsWith("#WAVEOFFSET")) {
        const val = parseFloat(line.slice(11).trim());
        if (Number.isFinite(val)) waveOffset = val;
        continue;
      }
      if (line.startsWith("#MEASUREBS")) {
        const val = parseInt(line.slice(10).trim(), 10);
        if (Number.isFinite(val)) measureOffset = val;
        continue;
      }

      const colon = line.indexOf(":");
      if (colon < 0) continue;
      const head = line.slice(1, colon).trim();
      const body = line.slice(colon + 1).trim();

      if (head.length === 5 && head.startsWith("BPM")) {
        const id = head.slice(3).trim();
        const v = parseFloat(body);
        if (id && Number.isFinite(v) && v > 0) bpmDefs[id] = v;
        continue;
      }

      // Measure commands: #MMM02 (sticky time sig), #MMM08 (BPM change)
      if (/^\d{3}02$/.test(head)) {
        const m = parseInt(head.slice(0, 3), 10) + measureOffset;
        const beats = parseFloat(body);
        if (Number.isFinite(beats) && beats > 0) barLengths[m] = beats;
        continue;
      }
      if (/^\d{3}08$/.test(head)) {
        const m = parseInt(head.slice(0, 3), 10) + measureOffset;
        rawBpmChanges.push({ m, data: body.replace(/\s+/g, "") });
        continue;
      }

      // Tap / Trace / Modifier / Skill channel: #MMM1L:data
      if (/^\d{3}1[0-9a-zA-Z]$/.test(head)) {
        const m = parseInt(head.slice(0, 3), 10) + measureOffset;
        const rawLane = parseInt(head[4], 36);
        rawTaps.push({ m, rawLane, data: body.replace(/\s+/g, "") });
        continue;
      }

      // Directional flick / slide ease channel: #MMM5L:data
      if (/^\d{3}5[0-9a-zA-Z]$/.test(head)) {
        const m = parseInt(head.slice(0, 3), 10) + measureOffset;
        const rawLane = parseInt(head[4], 36);
        rawDirs.push({ m, rawLane, data: body.replace(/\s+/g, "") });
        continue;
      }

      // Slide (3) & Passive Guide (9) streams: #MMM3LC:data or #MMM9LC:data
      if (/^\d{3}[39][0-9a-zA-Z][0-9a-zA-Z]$/.test(head)) {
        const m = parseInt(head.slice(0, 3), 10) + measureOffset;
        const streamType = parseInt(head[3], 10);
        const rawLane = parseInt(head[4], 36);
        const key = `${head[5]}-${streamType}`;
        if (!rawStreams.has(key)) rawStreams.set(key, { streamType, items: [] });
        rawStreams.get(key).items.push({ m, rawLane, data: body.replace(/\s+/g, "") });
        continue;
      }
    }

    // Determine max measure index
    let maxM = 1;
    const bumpM = (m) => { if (m > maxM) maxM = m; };
    Object.keys(barLengths).forEach((k) => bumpM(parseInt(k, 10)));
    rawBpmChanges.forEach((x) => bumpM(x.m));
    rawTaps.forEach((x) => bumpM(x.m));
    rawDirs.forEach((x) => bumpM(x.m));
    rawStreams.forEach((st) => st.items.forEach((x) => bumpM(x.m)));

    // Sticky Bar Lengths (matching official analyze.ts getToTick!)
    const mStartTick = new Array(maxM + 3).fill(0);
    const mTicks = new Array(maxM + 3).fill(4 * ticksPerBeat);
    let currentBarLen = 4;
    for (let m = 0; m <= maxM + 1; m++) {
      if (barLengths[m] !== undefined) currentBarLen = barLengths[m];
      mTicks[m] = Math.round(currentBarLen * ticksPerBeat);
      mStartTick[m + 1] = mStartTick[m] + mTicks[m];
    }

    const unpackData = (m, data, cb) => {
      const count = Math.floor(data.length / 2);
      if (!count) return;
      const base = mStartTick[m] || 0;
      const span = mTicks[m] || (4 * ticksPerBeat);
      for (let i = 0; i < count; i++) {
        const pair = data.slice(i * 2, i * 2 + 2);
        if (pair === "00") continue;
        const tick = Math.round(base + (i * span) / count);
        cb(tick, pair);
      }
    };

    // Build BPM timeline
    const bpmEvents = [];
    for (const bc of rawBpmChanges) {
      unpackData(bc.m, bc.data, (tick, id) => {
        const bpm = bpmDefs[id];
        if (bpm) bpmEvents.push({ tick, bpm });
      });
    }
    bpmEvents.sort((a, b) => a.tick - b.tick);
    const defaultBpm = Object.values(bpmDefs)[0] || 130;
    if (!bpmEvents.length || bpmEvents[0].tick > 0) {
      bpmEvents.unshift({ tick: 0, bpm: bpmEvents[0] ? bpmEvents[0].bpm : defaultBpm });
    }
    const bpmSegs = [];
    for (const ev of bpmEvents) {
      if (bpmSegs.length && bpmSegs[bpmSegs.length - 1].tick === ev.tick) {
        bpmSegs[bpmSegs.length - 1].bpm = ev.bpm;
      } else {
        const prev = bpmSegs[bpmSegs.length - 1];
        const prevTime = prev ? prev.time + ((ev.tick - prev.tick) / ticksPerBeat) * (60 / prev.bpm) : 0;
        bpmSegs.push({ tick: ev.tick, time: prevTime, bpm: ev.bpm });
      }
    }

    const tickToSec = (tick) => {
      let seg = bpmSegs[0];
      for (let i = 1; i < bpmSegs.length; i++) {
        if (bpmSegs[i].tick <= tick) seg = bpmSegs[i];
        else break;
      }
      return seg.time + ((tick - seg.tick) / ticksPerBeat) * (60 / seg.bpm) - waveOffset;
    };

    // Exact official key matching: `${rawLane}-${tick}`
    const getKey = (rawLane, tick) => `${rawLane}-${tick}`;

    const flickMods = new Map();
    const easeMods = new Map();
    const criticalMods = new Set();
    const traceMods = new Set();
    const tickRemoveMods = new Set();
    const slideStartEndRemoveMods = new Set();

    // 1. Parse Channel 5 (Flick Directions & Slide Ease Curves)
    for (const d of rawDirs) {
      unpackData(d.m, d.data, (tick, pair) => {
        const type = parseInt(pair[0], 36);
        const key = getKey(d.rawLane, tick);
        if (type === 1) flickMods.set(key, "up");
        else if (type === 3) flickMods.set(key, "left");
        else if (type === 4) flickMods.set(key, "right");
        else if (type === 2) easeMods.set(key, "in");
        else if (type === 5 || type === 6) easeMods.set(key, "out");
      });
    }

    // 2. Parse Channel 1 (Taps, Criticals, Traces, Tick-Remove, Slide Start/End Remove, Skills)
    const tapList = [];
    const skillTimes = [];
    for (const rt of rawTaps) {
      unpackData(rt.m, rt.data, (tick, pair) => {
        const type = parseInt(pair[0], 36);
        const width = parseInt(pair[1], 36);
        if (rt.rawLane === 0 && type === 4) {
          skillTimes.push(tickToSec(tick));
          return;
        }
        const key = getKey(rt.rawLane, tick);
        if (type === 2) criticalMods.add(key);
        else if (type === 5) traceMods.add(key);
        else if (type === 6) { traceMods.add(key); criticalMods.add(key); }
        else if (type === 3) tickRemoveMods.add(key);
        else if (type === 7) slideStartEndRemoveMods.add(key);
        else if (type === 8) { criticalMods.add(key); slideStartEndRemoveMods.add(key); }

        if (rt.rawLane >= 2 && rt.rawLane <= 13 && (type === 1 || type === 2 || type === 5 || type === 6)) {
          tapList.push({
            tick,
            time: tickToSec(tick),
            rawLane: rt.rawLane,
            lane: rt.rawLane - 2,
            width,
            trace: type === 5 || type === 6,
            critical: type === 2 || type === 6,
            key
          });
        }
      });
    }
    skillTimes.sort((a, b) => a - b);

    // 3. Parse Channel 3 (Active Slides) & Channel 9 (Passive Guide Slides)
    const slides = [];
    const preventSingles = new Set();
    const dedupeActiveSlides = new Map();

    rawStreams.forEach(({ streamType, items }) => {
      const pts = [];
      for (const rs of items) {
        if (rs.rawLane < 2 || rs.rawLane > 13) continue;
        unpackData(rs.m, rs.data, (tick, pair) => {
          const type = parseInt(pair[0], 36);
          const width = parseInt(pair[1], 36);
          if (type >= 1 && type <= 5) {
            pts.push({
              tick,
              time: tickToSec(tick),
              rawLane: rs.rawLane,
              lane: rs.rawLane - 2,
              width,
              type,
              key: getKey(rs.rawLane, tick)
            });
          }
        });
      }
      pts.sort((a, b) => a.tick - b.tick || a.type - b.type);

      // Split stream into individual slides (starts at type 1 or first note, closes at type 2)
      let cur = null;
      const chunks = [];
      for (const pt of pts) {
        if (!cur) {
          cur = [pt];
          chunks.push(cur);
        } else {
          cur.push(pt);
        }
        if (pt.type === 2) cur = null;
      }

      const isActive = streamType === 3;

      for (const chunk of chunks) {
        const startNote = chunk.find((p) => p.type === 1 || p.type === 2);
        if (!startNote || chunk.length < 2) continue;

        if (isActive) {
          for (const p of chunk) {
            if (p.type === 1 || p.type === 2 || p.type === 3 || p.type === 5) {
              preventSingles.add(p.key);
            }
          }
        }

        const slideCritical = criticalMods.has(startNote.key);
        const anchors = [];
        const rawTicks = [];
        let startType = "normal";
        let endType = "normal";
        let endCritical = slideCritical;
        let endFlick = null;

        for (const p of chunk) {
          const key = p.key;
          const ease = easeMods.get(key) || "linear";
          const isTrace = traceMods.has(key);
          const isCrit = slideCritical || criticalMods.has(key);

          if (p.type === 1) {
            startType = (!isActive || slideStartEndRemoveMods.has(key)) ? "ignore" : (isTrace ? "trace" : "normal");
            anchors.push({ tick: p.tick, time: p.time, lane: p.lane, width: p.width, ease, role: "start", trace: isTrace, critical: isCrit });
          } else if (p.type === 2) {
            endType = (!isActive || slideStartEndRemoveMods.has(key)) ? "ignore" : (isTrace ? "trace" : "normal");
            endCritical = isCrit;
            endFlick = (isActive && !slideStartEndRemoveMods.has(key)) ? (flickMods.get(key) || null) : null;
            anchors.push({ tick: p.tick, time: p.time, lane: p.lane, width: p.width, ease, role: "end", trace: isTrace, critical: isCrit });
          } else if (p.type === 3) {
            if (tickRemoveMods.has(key)) {
              // Official `attach` tick: does NOT bend the ribbon; rides smoothly ON the eased anchor curve!
              if (isActive) {
                rawTicks.push({ tick: p.tick, time: p.time, attach: true, trace: false, critical: isCrit, hit: false, missed: false });
              }
            } else {
              anchors.push({ tick: p.tick, time: p.time, lane: p.lane, width: p.width, ease, role: "tick", trace: isTrace, critical: isCrit });
              if (isActive) {
                rawTicks.push({ tick: p.tick, time: p.time, lane: p.lane, width: p.width, attach: false, trace: isTrace, critical: isCrit, hit: false, missed: false });
              }
            }
          } else if (p.type === 5) {
            if (tickRemoveMods.has(key)) continue;
            anchors.push({ tick: p.tick, time: p.time, lane: p.lane, width: p.width, ease, role: "ignore", trace: false, critical: isCrit });
          }
        }

        if (anchors.length < 2) continue;

        // Project every `attach` tick smoothly onto the exact eased `anchors` curve!
        const ticks = rawTicks.map((tk) => {
          if (tk.attach) {
            const pos = evalAnchorCurve(anchors, tk.time);
            return { ...tk, lane: pos.lane, width: pos.width };
          }
          return tk;
        });

        const slideObj = {
          id: slides.length,
          active: isActive, // true = playable Channel 3 slide, false = translucent Channel 9 passive guide!
          startTime: anchors[0].time,
          endTime: anchors[anchors.length - 1].time,
          critical: slideCritical,
          startType,   // "normal" | "trace" | "ignore"
          endType,     // "normal" | "trace" | "ignore"
          endCritical,
          endFlick,
          anchors,
          ticks,
          started: !isActive,
          holding: false,
          dropTimer: 0,
          completed: false,
          missed: false
        };

        if (isActive) {
          const prev = dedupeActiveSlides.get(startNote.key);
          if (prev) {
            const idx = slides.indexOf(prev);
            if (idx >= 0) slides.splice(idx, 1);
          }
          dedupeActiveSlides.set(startNote.key, slideObj);
        }
        slides.push(slideObj);
      }
    });

    // 4. Build final Single Notes (Tap, Critical, Flick, Critical Flick, Trace, Critical Trace, Trace Flick)
    const taps = [];
    const seenTapKey = new Set();
    for (const tp of tapList) {
      if (preventSingles.has(tp.key)) continue;
      if (seenTapKey.has(tp.key)) continue;
      seenTapKey.add(tp.key);
      taps.push({
        id: taps.length,
        tick: tp.tick,
        time: tp.time,
        lane: tp.lane,
        width: tp.width,
        trace: tp.trace,
        critical: tp.critical,
        flick: flickMods.get(tp.key) || null,
        hit: false,
        missed: false
      });
    }
    taps.sort((a, b) => a.time - b.time || a.lane - b.lane);
    slides.sort((a, b) => a.startTime - b.startTime);

    // 5. Simultaneous-note luminous white connector lines (excludes passive guides & hidden ignore caps)
    const byTick = new Map();
    const addSim = (tick, time, lane, width) => {
      if (!byTick.has(tick)) byTick.set(tick, []);
      byTick.get(tick).push({ time, left: lane, right: lane + width });
    };
    taps.forEach((n) => addSim(n.tick, n.time, n.lane, n.width));
    slides.forEach((s) => {
      if (!s.active) return;
      const st = s.anchors[0];
      const en = s.anchors[s.anchors.length - 1];
      if (s.startType !== "ignore") addSim(st.tick, st.time, st.lane, st.width);
      if (s.endType !== "ignore") addSim(en.tick, en.time, en.lane, en.width);
    });
    const simLines = [];
    byTick.forEach((arr) => {
      if (arr.length < 2) return;
      let minL = 12, maxR = 0;
      for (const a of arr) {
        if (a.left < minL) minL = a.left;
        if (a.right > maxR) maxR = a.right;
      }
      simLines.push({ time: arr[0].time, left: minL, right: maxR });
    });
    simLines.sort((a, b) => a.time - b.time);

    // 6. Total judgeable actions for S-rank scaling
    let totalJudgements = taps.length;
    for (const s of slides) {
      if (!s.active) continue;
      if (s.startType !== "ignore") totalJudgements += 1;
      if (s.endType !== "ignore") totalJudgements += 1;
      totalJudgements += s.ticks.length;
    }

    const lastNoteTime = Math.max(
      taps.length ? taps[taps.length - 1].time : 0,
      slides.length ? slides[slides.length - 1].endTime : 0
    );

    return {
      taps,
      slides,
      simLines,
      skillTimes,
      totalJudgements: Math.max(1, totalJudgements),
      lastNoteTime,
      initialBpm: bpmSegs[0].bpm
    };
  }

  /* --------------------------------------------------------------
   * REAL PROJECT SEKAI OFFICIAL ASSETS (SFX + SKIN ATLAS + PARTICLES)
   * -------------------------------------------------------------- */
  const SEKAI_SFX_FILES = {
    perfect:        "assets/live/sfx/se_live_perfect.mp3",
    great:          "assets/live/sfx/se_live_great.mp3",
    good:           "assets/live/sfx/se_live_good.mp3",
    tap:            "assets/live/sfx/se_live_tap.mp3",
    flick:          "assets/live/sfx/se_live_flick.mp3",
    critical:       "assets/live/sfx/se_live_critical.mp3",
    flick_critical: "assets/live/sfx/se_live_flick_critical.mp3",
    trace:          "assets/live/sfx/se_live_trace.mp3",
    trace_critical: "assets/live/sfx/se_live_trace_critical.mp3",
    tick:           "assets/live/sfx/se_live_connect.mp3",
    tick_critical:  "assets/live/sfx/se_live_connect_critical.mp3",
    hold:           "assets/live/sfx/se_live_long.mp3",
    hold_critical:  "assets/live/sfx/se_live_long_critical.mp3"
  };

  // Verified sprite rectangles inside assets/live/particles/particles.png (1024x1024)
  const PARTICLE_RECTS = {
    cyanRing:       [863, 597, 128, 128],
    cyanDiamond:    [165, 203, 120, 150],
    cyanOutline:    [254, 749, 122, 122],
    goldRing:       [1,   749, 127, 127],
    goldDiamond:    [653, 203, 120, 150],
    goldOutline:    [130, 749, 122, 123],
    pinkRing:       [733, 597, 128, 128],
    pinkDiamond:    [897, 203, 120, 150],
    pinkTall:       [1,   1,   120, 200],
    greenRing:      [502, 749, 120, 120],
    greenDiamond:   [287, 203, 120, 150],
    greenOutline:   [378, 749, 122, 122],
    holdGreenOrb:   [111, 878, 112, 114],
    holdGoldOrb:    [339, 878, 112, 112],
    flickLanceRed:  [1,   203, 80,  240],
    flickLanceGold: [83,  203, 80,  240],
    flickFlare:     [1,   878, 108, 133],
    laneLinear:     [686, 749, 54,  92],
    critFlickLane:  [624, 749, 60,  95],
    sparkCyan:      [487, 131, 50,  50],
    sparkGreen:     [907, 1,   58,  58],
    sparkGold:      [718, 1,   61,  58],
    sparkPink:      [539, 131, 50,  50],
    starGreen:      [735, 131, 38,  40],
    starRed:        [775, 131, 38,  40],
    starBlue:       [815, 131, 38,  40],
    starGold:       [855, 131, 38,  40]
  };

  /* --------------------------------------------------------------
   * PROJECT SEKAI 12-LANE LIVE PLAYER
   * -------------------------------------------------------------- */
  class SekaiRhythmLive {
    constructor(opts = {}) {
      this.audioEngine = opts.audioEngine;
      this.getUnitInfo = opts.getUnitInfo || (() => ({ power: 155000, cards: [] }));
      this.onToast = opts.onToast || (() => {});

      this.difficulty = "EXPERT"; // NORMAL | HARD | EXPERT | MASTER
      this.noteSpeed = 9.0;       // 6.0 .. 11.5
      this.offsetMs = 0;          // -100 .. +100 ms
      this.autoPlay = false;
      this.mvEnabled = true;      // Official YouTube 3DMV / 2DMV Background Mode!

      this.active = false;
      this.paused = false;
      this.finished = false;
      this.rotateBlocked = false;
      this.audioStartedForRun = false;
      this.startAudioAt = 0;
      this.loading = false;
      this.rafId = null;
      this.canvas = null;
      this.ctx = null;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      // Dedicated <audio> for official SEGA game-size MP3 (synced cleanly to .sus + fillerSec!)
      this.liveAudio = document.createElement("audio");
      this.liveAudio.preload = "auto";
      this.liveAudio.playsInline = true;
      this.liveAudio.setAttribute("playsinline", "");
      this.liveAudio.setAttribute("webkit-playsinline", "");
      this.liveBlobCache = new Map();
      this._liveAudioErrUrl = "";
      this.liveAudio.addEventListener("error", () => {
        const rawUrl = this.track ? (this.track.liveUrl || this.track.url) : "";
        if (!rawUrl || !/^https?:\/\//i.test(rawUrl) || this._liveAudioErrUrl === rawUrl) return;
        this._liveAudioErrUrl = rawUrl;
        const cached = this.liveBlobCache.get(rawUrl);
        const applyBlob = (blobUrl) => {
          if (!this.track || (this.track.liveUrl || this.track.url) !== rawUrl) return;
          this.liveAudio.src = blobUrl;
          this.liveAudio.load();
          if (this.active && !this.paused && !this.rotateBlocked && this.audioStartedForRun) {
            const tok = this.runToken;
            const onBlobReady = () => {
              if (!this.active || this.paused || this.rotateBlocked || tok !== this.runToken) return;
              if (this.tryStartLiveAudioAtCurrentElapsed(tok)) {
                this.liveAudio.removeEventListener("loadedmetadata", onBlobReady);
                this.liveAudio.removeEventListener("durationchange", onBlobReady);
                this.liveAudio.removeEventListener("canplay", onBlobReady);
              }
            };
            if (!this.tryStartLiveAudioAtCurrentElapsed(tok)) {
              this.liveAudio.addEventListener("loadedmetadata", onBlobReady);
              this.liveAudio.addEventListener("durationchange", onBlobReady);
              this.liveAudio.addEventListener("canplay", onBlobReady);
            }
          }
        };
        if (cached) { applyBlob(cached); return; }
        fetch(rawUrl, { referrerPolicy: "no-referrer" })
          .then((r) => (r.ok ? r.blob() : null))
          .then((blob) => {
            if (!blob) return;
            const blobUrl = URL.createObjectURL(blob);
            this.liveBlobCache.set(rawUrl, blobUrl);
            applyBlob(blobUrl);
          })
          .catch(() => {});
      });

      // Official YouTube IFrame MV Background Player (always muted; audio stays 100% locked to SEGA MP3!)
      this.ytApiPromise = null;
      this.ytPlayer = null;
      this.ytReady = false;
      this.mvActive = false;
      this.mvStarted = false;
      this.mvVideoId = "";
      this.mvBaseOffset = 0;
      this.mvLastCheckAt = -99;
      this.mvLastSeekAt = -99;
      this.mvInitialLocked = false;
      this.userMvOffsets = {};
      try {
        const saved = JSON.parse(localStorage.getItem("niigo_mv_offsets_v1") || "{}");
        if (saved && typeof saved === "object") this.userMvOffsets = saved;
      } catch {}

      // Official Project SEKAI Skin & Particle Texture Atlases
      this.skinImg = new Image();
      this.skinReady = false;
      this.skinSprites = new Map();
      this.partImg = new Image();
      this.partReady = false;

      // Official Project SEKAI WebAudio SFX Buffers + Continuous Slide Hold Loops
      this.sfxBuffers = new Map();
      this.sfxLoading = false;
      this.sfxLastPlay = new Map();
      this.holdLoops = { normal: null, critical: null };

      this.chart = null;
      this.particles = [];
      this.hitEffects = [];
      this.slotFlashes = [];
      this.colFlash = [0, 0, 0, 0, 0, 0];
      this.colHeld = [false, false, false, false, false, false];
      this.pointerCols = new Map();

      this.track = null;
      this.fillerSec = 9.0;
      this.songDuration = 135;
      this.leadInSec = 2.0;
      this.elapsed = -2.0;
      this.audioReady = false;
      this.wasBgmPlaying = false;

      this.score = 0;
      this.maxPossibleScore = 1000000;
      this.life = 1000;
      this._lastRank = "D";
      this._lastLife = 1000;
      this._dmgTimer = null;
      this.combo = 0;
      this.maxCombo = 0;
      this.comboPop = 0;
      this.counts = { perfect: 0, great: 0, good: 0, bad: 0, miss: 0 };
      this.judgePopup = { text: "", kind: "", timing: "", timer: 0, maxTimer: 0.52 };
      this.unitSnapshot = { power: 155000, cards: [] };
      this.nextSkillIdx = 0;
      this.skillBonusUntil = 0;
      this.holdSparkAccum = 0;

      this._onKeyDown = (e) => this.handleKeyDown(e);
      this._onKeyUp = (e) => this.handleKeyUp(e);
      this._onResize = () => {
        this.resizeCanvas();
        this.syncOrientationGate();
      };
    }

    init() {
      this.canvas = document.getElementById("live-canvas");
      if (this.canvas) this.ctx = this.canvas.getContext("2d");
      this.preloadVisualAtlases();
      this.bindPrepUI();
      this.bindLiveControls();
      this.syncPrepUI();
    }

    preloadVisualAtlases() {
      this.skinImg.onload = () => { this.skinReady = true; };
      this.skinImg.src = "assets/live/skin/skin.png";
      this.partImg.onload = () => { this.partReady = true; };
      this.partImg.src = "assets/live/particles/particles.png";

      fetch("assets/live/skin/skin.json")
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!data || !Array.isArray(data.sprites)) return;
          for (const sp of data.sprites) {
            this.skinSprites.set(sp.name, sp);
          }
        })
        .catch(() => {});
    }

    async ensureSfxLoaded() {
      if (this.sfxLoading || this.sfxBuffers.size >= Object.keys(SEKAI_SFX_FILES).length) return;
      const ctx = this.audioEngine && this.audioEngine.ensureContext();
      if (!ctx) return;
      this.sfxLoading = true;
      await Promise.all(
        Object.entries(SEKAI_SFX_FILES).map(async ([key, url]) => {
          if (this.sfxBuffers.has(key)) return;
          try {
            const res = await fetch(url);
            if (!res.ok) return;
            const arr = await res.arrayBuffer();
            const buf = await ctx.decodeAudioData(arr);
            this.sfxBuffers.set(key, buf);
          } catch {}
        })
      );
      this.sfxLoading = false;
    }

    bindPrepUI() {
      document.querySelectorAll("#live-diff-tabs .live-diff-pill").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.difficulty = btn.dataset.diff || "EXPERT";
          document.querySelectorAll("#live-diff-tabs .live-diff-pill").forEach((b) => b.classList.toggle("active", b === btn));
          this.audioEngine?.playChime([659.25], 0.07, 0.02);
          this.syncPrepUI();
        });
      });

      const spdSlider = document.getElementById("live-speed-slider");
      const spdVal = document.getElementById("live-speed-val");
      if (spdSlider) {
        spdSlider.value = String(this.noteSpeed);
        if (spdVal) spdVal.textContent = this.noteSpeed.toFixed(1);
        spdSlider.addEventListener("input", (e) => {
          this.noteSpeed = parseFloat(e.target.value) || 9.0;
          if (spdVal) spdVal.textContent = this.noteSpeed.toFixed(1);
        });
      }

      const mvBtn = document.getElementById("live-mv-toggle");
      if (mvBtn) {
        mvBtn.addEventListener("click", () => {
          this.mvEnabled = !this.mvEnabled;
          mvBtn.classList.toggle("active", this.mvEnabled);
          mvBtn.setAttribute("aria-pressed", String(this.mvEnabled));
          mvBtn.textContent = this.mvEnabled ? "MV BG: ON" : "MV BG: OFF";
          this.audioEngine?.playChime(this.mvEnabled ? [659.25, 987.77] : [440], 0.08, 0.02);
        });
      }

      const autoBtn = document.getElementById("live-auto-toggle");
      if (autoBtn) {
        autoBtn.addEventListener("click", () => {
          this.autoPlay = !this.autoPlay;
          autoBtn.classList.toggle("active", this.autoPlay);
          autoBtn.setAttribute("aria-pressed", String(this.autoPlay));
          autoBtn.textContent = this.autoPlay ? "AUTO: ON" : "AUTO: OFF";
          this.audioEngine?.playChime(this.autoPlay ? [587.33, 880] : [440], 0.08, 0.02);
        });
      }

      const prevSongBtn = document.getElementById("live-song-prev");
      const nextSongBtn = document.getElementById("live-song-next");
      if (prevSongBtn) prevSongBtn.addEventListener("click", () => {
        if (!this.audioEngine) return;
        const keepPlaying = Boolean(this.audioEngine.isPlaying || this.audioEngine.wantPlay);
        this.audioEngine.selectTrack(this.audioEngine.trackIndex - 1, keepPlaying);
        this.syncPrepUI();
      });
      if (nextSongBtn) nextSongBtn.addEventListener("click", () => {
        if (!this.audioEngine) return;
        const keepPlaying = Boolean(this.audioEngine.isPlaying || this.audioEngine.wantPlay);
        this.audioEngine.selectTrack(this.audioEngine.trackIndex + 1, keepPlaying);
        this.syncPrepUI();
      });

      const startBtn = document.getElementById("live-start-btn");
      if (startBtn) startBtn.addEventListener("click", () => this.startLive(false));
    }

    bindLiveControls() {
      const pauseBtn = document.getElementById("live-pause-btn");
      const resumeBtn = document.getElementById("live-resume-btn");
      const retryPauseBtn = document.getElementById("live-pause-retry-btn");
      const quitPauseBtn = document.getElementById("live-pause-quit-btn");
      const retryResBtn = document.getElementById("live-res-retry-btn");
      const exitResBtn = document.getElementById("live-res-exit-btn");

      if (pauseBtn) pauseBtn.addEventListener("click", () => this.togglePause());
      if (resumeBtn) resumeBtn.addEventListener("click", () => this.togglePause(false));
      if (retryPauseBtn) retryPauseBtn.addEventListener("click", () => { this.stopLive(false); this.startLive(true); });
      if (quitPauseBtn) quitPauseBtn.addEventListener("click", () => this.stopLive(true));
      if (retryResBtn) retryResBtn.addEventListener("click", () => { this.stopLive(false); this.startLive(true); });
      if (exitResBtn) exitResBtn.addEventListener("click", () => this.stopLive(true));

      const rotateFsBtn = document.getElementById("live-rotate-fs-btn");
      const rotateExitBtn = document.getElementById("live-rotate-exit-btn");
      if (rotateFsBtn) {
        rotateFsBtn.addEventListener("click", async () => {
          this.unlockLiveAudioForMobile();
          await this.requestLiveFullscreen(true);
          try {
            if (screen.orientation && typeof screen.orientation.lock === "function") {
              await screen.orientation.lock("landscape");
            }
          } catch {
            this.onToast("Vui lòng xoay ngang điện thoại (tắt khóa xoay màn hình)");
          }
          setTimeout(() => { this.resizeCanvas(); this.syncOrientationGate(); }, 180);
        });
      }
      if (rotateExitBtn) rotateExitBtn.addEventListener("click", () => this.stopLive(true));

      const pauseVol = document.getElementById("live-pause-vol");
      const pauseVolVal = document.getElementById("live-pause-vol-val");
      if (pauseVol) {
        pauseVol.addEventListener("input", (e) => {
          const pct = Math.max(0, Math.min(100, parseInt(e.target.value, 10) || 0));
          if (this.audioEngine && typeof this.audioEngine.setVolume === "function") {
            this.audioEngine.setVolume(pct / 100);
          }
          this.liveAudio.muted = pct === 0;
          this.liveAudio.volume = Math.min(0.85, (pct / 100));
          if (pauseVolVal) pauseVolVal.textContent = `${pct}%`;
          const topSlider = document.getElementById("vol-slider");
          const topPct = document.getElementById("vol-pct");
          if (topSlider) topSlider.value = String(pct);
          if (topPct) topPct.textContent = `${pct}%`;
        });
      }

      const mvSyncSlider = document.getElementById("live-pause-mv-sync");
      const mvSyncVal = document.getElementById("live-pause-mv-sync-val");
      if (mvSyncSlider) {
        mvSyncSlider.addEventListener("input", (e) => {
          const v = parseFloat(e.target.value) || 0;
          if (this.track && this.track.id) {
            this.userMvOffsets[String(this.track.id)] = v;
            try { localStorage.setItem("niigo_mv_offsets_v1", JSON.stringify(this.userMvOffsets)); } catch {}
          }
          if (mvSyncVal) mvSyncVal.textContent = `${v >= 0 ? "+" : ""}${v.toFixed(2)}s`;
          this.mvInitialLocked = false;
          this.mvLastSeekAt = -99;
        });
      }

      // Direct Touch / Pointer Drag + Swipe Flick Across All 12 Sub-Lanes (6 Visual Columns)
      if (this.canvas) {
        const subLaneFromX = (clientX) => {
          const rect = this.canvas.getBoundingClientRect();
          const geom = this.getHighwayGeom(rect.width, rect.height);
          const norm = (clientX - rect.left - geom.botLeft) / Math.max(1, geom.botRight - geom.botLeft);
          if (norm < -0.10 || norm > 1.10) return -1;
          return Math.min(11.99, Math.max(0, norm * 12));
        };

        this.canvas.addEventListener("pointerdown", (e) => {
          if (!this.active || this.paused) return;
          if (this.audioStartedForRun && this.liveAudio && this.liveAudio.paused && !this.rotateBlocked) {
            this._needsLiveAudioTapResume = false;
            this.tryStartLiveAudioAtCurrentElapsed(this.runToken);
          }
          const sl = subLaneFromX(e.clientX);
          if (sl < 0) return;
          const col = Math.min(5, Math.floor(sl / 2));
          this.pointerCols.set(e.pointerId, { col, sl, x: e.clientX, y: e.clientY, lastFlickMs: 0 });
          this.triggerColPress(col, sl);
        });

        this.canvas.addEventListener("pointermove", (e) => {
          if (!this.active || this.paused) return;
          const prev = this.pointerCols.get(e.pointerId);
          if (!prev) return;
          const sl = subLaneFromX(e.clientX);
          if (sl < 0) return;
          const col = Math.min(5, Math.floor(sl / 2));
          const dx = e.clientX - prev.x;
          const dy = e.clientY - prev.y;
          const dist = Math.hypot(dx, dy);

          if (col !== prev.col) {
            this.colHeld[prev.col] = false;
            this.colHeld[col] = true;
            this.colFlash[col] = 0.72;
            prev.col = col;
          }
          prev.sl = sl;

          // Real Project SEKAI Swipe-Flick detection (works mid-slide into a Flick End too!)
          const nowMs = performance.now();
          if (dist >= 14 && nowMs - prev.lastFlickMs > 85) {
            prev.lastFlickMs = nowMs;
            prev.x = e.clientX;
            prev.y = e.clientY;
            this.triggerFlickInput(sl);
          }
        });

        const releasePtr = (e) => {
          const prev = this.pointerCols.get(e.pointerId);
          if (!prev) return;
          this.pointerCols.delete(e.pointerId);
          this.triggerColRelease(prev.col, prev.sl);
        };
        this.canvas.addEventListener("pointerup", releasePtr);
        this.canvas.addEventListener("pointercancel", releasePtr);
      }
    }

    syncPrepUI() {
      if (!this.audioEngine) return;
      const tr = this.audioEngine.getCurrentTrack();
      const unit = this.getUnitInfo();
      const jacket = document.getElementById("live-prep-jacket");
      const title = document.getElementById("live-prep-title");
      const artist = document.getElementById("live-prep-artist");
      const lv = document.getElementById("live-prep-lv");
      const power = document.getElementById("live-prep-power");

      if (jacket) {
        const fb = tr.fallbackCover || "assets/members/kanade.webp";
        jacket.onerror = () => { jacket.onerror = null; jacket.src = fb; };
        jacket.src = tr.cover || fb;
      }
      if (title) title.textContent = tr.title || "アイディスマイル (IDSMILE)";
      if (artist) artist.textContent = tr.composer ? `${tr.artist} • ${tr.composer}` : (tr.artist || "25時、ナイトコードで。");

      const dKey = this.difficulty.toLowerCase();
      const realLv = (tr.levels && tr.levels[dKey]) || { normal: 13, hard: 18, expert: 25, master: 29 }[dKey];
      if (lv) {
        lv.textContent = `${this.difficulty} Lv.${realLv}`;
        lv.className = `lp-lv-chip diff-${dKey}`;
      }
      const mvBadge = document.getElementById("live-prep-mv-badge");
      if (mvBadge) {
        if (tr.mv && tr.mv.ytId) {
          mvBadge.textContent = tr.mv.kind === "3DMV" ? "▶ 3DMV" : "▶ 2DMV";
          mvBadge.className = `lp-mv-chip ${tr.mv.kind === "3DMV" ? "has-3dmv" : "has-2dmv"}`;
          mvBadge.title = tr.mv.title || "Official YouTube MV";
        } else {
          mvBadge.textContent = "NO MV";
          mvBadge.className = "lp-mv-chip";
          mvBadge.title = "Bài này không có MV chính thức — dùng nền 4★";
        }
      }
      if (power) power.textContent = `${(unit.power || 155000).toLocaleString("en-US")}`;

      const miniUnit = document.getElementById("live-prep-unit-icons");
      if (miniUnit && Array.isArray(unit.cards)) {
        miniUnit.innerHTML = unit.cards.map((c) =>
          `<img class="lp-unit-av" src="${c.thumbUrl}" alt="${escapeHtml(c.title)}" title="${escapeHtml(c.charJp)} — ${escapeHtml(c.title)}" />`
        ).join("");
      }
      // Warm up liveAudio metadata in the background when browsing 05 LIVE (after mobile unlock)
      if (!this.active && !this.loading && this._liveAudioUnlocked && tr) {
        const rawUrl = tr.liveUrl || tr.url;
        const targetSrc = (rawUrl && this.liveBlobCache.get(rawUrl)) || rawUrl;
        if (targetSrc && (!this.liveAudio.src || (!this.liveAudio.src.endsWith(targetSrc) && this.liveAudio.src !== targetSrc))) {
          this.liveAudio.src = targetSrc;
          this.liveAudio.load();
        }
      }
    }

    playHitSfx(sfxKey = "perfect") {
      if (!this.audioEngine || this.audioEngine.isMuted) return;
      const ctx = this.audioEngine.ensureContext();
      if (!ctx) return;
      if (ctx.state === "suspended") ctx.resume().catch(() => {});

      const nowMs = performance.now();
      const prevMs = this.sfxLastPlay.get(sfxKey) || 0;
      if (nowMs - prevMs < 14) return; // Prevent simultaneous-note clipping
      this.sfxLastPlay.set(sfxKey, nowMs);

      const buf = this.sfxBuffers.get(sfxKey) || this.sfxBuffers.get("perfect");
      if (buf) {
        const src = ctx.createBufferSource();
        const gain = ctx.createGain();
        src.buffer = buf;
        const volMap = {
          perfect:        0.52,
          great:          0.48,
          good:           0.44,
          tap:            0.22,
          flick:          0.56,
          critical:       0.58,
          flick_critical: 0.62,
          trace:          0.46,
          trace_critical: 0.52,
          tick:           0.40,
          tick_critical:  0.46
        };
        const masterScale = Math.max(0.05, Math.min(1.25, (this.audioEngine.volume || 0.45) / 0.45));
        gain.gain.value = (volMap[sfxKey] || 0.48) * masterScale;
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start(0);
        return;
      }

      // Fallback WebAudio synth only if MP3 buffers are still decoding
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(sfxKey.includes("flick") ? 1100 : 760, now);
      osc.frequency.exponentialRampToValueAtTime(sfxKey.includes("flick") ? 1850 : 420, now + 0.05);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    }

    updateHoldLoops(hasNormalHold, hasCritHold) {
      if (!this.audioEngine || this.audioEngine.isMuted || !this.active || this.paused) {
        this.stopHoldLoops();
        return;
      }
      const ctx = this.audioEngine.ensureContext();
      if (!ctx) return;

      const syncOne = (slot, bufKey, want, targetVol) => {
        const cur = this.holdLoops[slot];
        if (want && !cur) {
          const buf = this.sfxBuffers.get(bufKey);
          if (!buf) return;
          const src = ctx.createBufferSource();
          const gain = ctx.createGain();
          src.buffer = buf;
          src.loop = true;
          gain.gain.setValueAtTime(0.001, ctx.currentTime);
          gain.gain.linearRampToValueAtTime(targetVol, ctx.currentTime + 0.035);
          src.connect(gain);
          gain.connect(ctx.destination);
          src.start(0);
          this.holdLoops[slot] = { src, gain };
        } else if (!want && cur) {
          this.holdLoops[slot] = null;
          try {
            const t = ctx.currentTime;
            cur.gain.gain.cancelScheduledValues(t);
            cur.gain.gain.setValueAtTime(cur.gain.gain.value, t);
            cur.gain.gain.linearRampToValueAtTime(0.0001, t + 0.045);
            cur.src.stop(t + 0.055);
          } catch {}
        }
      };

      const masterScale = Math.max(0.05, Math.min(1.25, (this.audioEngine.volume || 0.45) / 0.45));
      syncOne("normal", "hold", hasNormalHold, 0.34 * masterScale);
      syncOne("critical", "hold_critical", hasCritHold, 0.38 * masterScale);
    }

    stopHoldLoops() {
      const ctx = this.audioEngine && this.audioEngine.ctx;
      for (const slot of ["normal", "critical"]) {
        const cur = this.holdLoops[slot];
        if (!cur) continue;
        this.holdLoops[slot] = null;
        try {
          if (ctx) {
            cur.gain.gain.cancelScheduledValues(ctx.currentTime);
            cur.gain.gain.setValueAtTime(0.0001, ctx.currentTime);
          }
          cur.src.stop();
        } catch {}
      }
    }

    /* --------------------------------------------------------------
     * OFFICIAL YOUTUBE 3DMV / 2DMV BACKGROUND SYNC CONTROLLER
     * -------------------------------------------------------------- */
    ensureYouTubeApi() {
      if (window.YT && typeof window.YT.Player === "function") {
        return Promise.resolve(window.YT);
      }
      if (this.ytApiPromise) return this.ytApiPromise;

      this.ytApiPromise = new Promise((resolve) => {
        const timeout = setTimeout(() => resolve(null), 6500);
        const prevReady = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
          clearTimeout(timeout);
          if (typeof prevReady === "function") {
            try { prevReady(); } catch {}
          }
          resolve(window.YT || null);
        };
        if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
          const tag = document.createElement("script");
          tag.src = "https://www.youtube.com/iframe_api";
          tag.async = true;
          tag.onerror = () => { clearTimeout(timeout); resolve(null); };
          document.head.appendChild(tag);
        }
      });
      return this.ytApiPromise;
    }

    getUserMvOffset() {
      if (!this.track || !this.track.id) return 0;
      const v = Number(this.userMvOffsets[String(this.track.id)]);
      return Number.isFinite(v) ? v : 0;
    }

    getMvSegIndex(t = this.elapsed) {
      if (!Array.isArray(this.mvMap) || this.mvMap.length < 2) return 0;
      let idx = 0;
      for (let i = 1; i < this.mvMap.length; i++) {
        if (t >= this.mvMap[i][0]) idx = i;
        else break;
      }
      return idx;
    }

    getTargetMvTime() {
      // Game-size edits skip sections of the full MV -> piecewise offset map (song time -> MV time)
      const segOff = (Array.isArray(this.mvMap) && this.mvMap.length > 1)
        ? Number(this.mvMap[this.getMvSegIndex(this.elapsed)][1]) || 0
        : this.mvBaseOffset;
      return this.elapsed + segOff + this.getUserMvOffset();
    }

    async prepareLiveMv(mv) {
      const layer = document.getElementById("live-mv-layer");
      const hudMv = document.getElementById("live-hud-mv");
      this.mvActive = false;
      this.mvStarted = false;
      this.mvVideoId = "";
      this.mvBaseOffset = 0;
      this.mvMap = null;
      this.mvSegIdx = 0;
      this.mvLastCheckAt = -99;
      this.mvLastSeekAt = -99;
      this.mvInitialLocked = false;

      if (!this.mvEnabled || !mv || !mv.ytId || !layer) {
        if (layer) { layer.classList.remove("is-ready"); layer.hidden = true; }
        if (hudMv) hudMv.hidden = true;
        return;
      }

      this.mvActive = true;
      this.mvVideoId = mv.ytId;
      this.mvBaseOffset = Number.isFinite(Number(mv.offsetSec)) ? Number(mv.offsetSec) : 0;
      this.mvMap = Array.isArray(mv.map) && mv.map.length > 1 ? mv.map : null;
      this.mvSegIdx = 0;
      layer.classList.remove("is-ready");
      layer.hidden = false;
      if (hudMv) {
        hudMv.textContent = mv.kind || "MV";
        hudMv.hidden = false;
      }

      const YT = await this.ensureYouTubeApi();
      if (!YT || !this.active || !this.mvActive || this.mvVideoId !== mv.ytId) {
        if (!YT && layer) { layer.hidden = true; if (hudMv) hudMv.hidden = true; this.mvActive = false; }
        return;
      }

      const targetNow = this.getTargetMvTime();
      const startAt = Math.max(0, targetNow);
      this.pendingMv = { ytId: mv.ytId, startAt };

      if (!this.ytPlayer) {
        this.ytReady = false;
        // Pre-create iframe with explicit strict-origin-when-cross-origin so YouTube embeds work even with page-level no-referrer (for sekai.best CDN)!
        const mountEl = document.getElementById("live-yt-player");
        if (mountEl && mountEl.tagName !== "IFRAME") {
          const iframe = document.createElement("iframe");
          iframe.id = "live-yt-player";
          iframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
          iframe.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture");
          iframe.setAttribute("allowfullscreen", "false");
          iframe.width = "100%";
          iframe.height = "100%";
          const q = new URLSearchParams({
            enablejsapi: "1",
            autoplay: "1",
            controls: "0",
            disablekb: "1",
            fs: "0",
            iv_load_policy: "3",
            modestbranding: "1",
            playsinline: "1",
            rel: "0",
            mute: "1",
            start: String(Math.floor(startAt)),
            origin: window.location.origin
          });
          iframe.src = `https://www.youtube.com/embed/${encodeURIComponent(mv.ytId)}?${q.toString()}`;
          mountEl.replaceWith(iframe);
        }
        this.ytPlayer = new YT.Player("live-yt-player", {
          events: {
            onReady: (ev) => {
              this.ytReady = true;
              try {
                ev.target.mute();
                const targetId = this.pendingMv ? this.pendingMv.ytId : mv.ytId;
                const tNow = this.getTargetMvTime();
                if (this.active && this.mvActive && !this.paused && targetId) {
                  if (targetId !== mv.ytId) {
                    ev.target.loadVideoById({ videoId: targetId, startSeconds: Math.max(0, tNow) });
                  }
                  if (tNow < 0) {
                    ev.target.seekTo(0, true);
                    ev.target.pauseVideo();
                  } else {
                    ev.target.seekTo(Math.max(0, tNow + 0.14), true);
                    ev.target.playVideo();
                    this.mvStarted = true;
                    this.mvLastSeekAt = this.elapsed;
                  }
                } else {
                  ev.target.pauseVideo();
                }
              } catch {}
            },
            onStateChange: (ev) => {
              const l = document.getElementById("live-mv-layer");
              if (!l) return;
              if (ev.data === 1 && this.active && this.mvActive && !this.paused && this.getTargetMvTime() >= -0.08) {
                try { ev.target.mute(); } catch {}
                l.classList.add("is-ready");
              } else if (ev.data === 0) {
                l.classList.remove("is-ready");
              }
            },
            onError: () => {
              if (this.active && this.mvActive) {
                this.onToast("MV YouTube bị hạn chế nhúng — dùng nền 4★");
              }
              this.stopLiveMv();
            }
          }
        });
      } else if (this.ytReady) {
        try {
          this.ytPlayer.mute();
          this.ytPlayer.loadVideoById({ videoId: mv.ytId, startSeconds: startAt });
          if (targetNow < 0) {
            this.ytPlayer.pauseVideo();
          } else {
            this.ytPlayer.playVideo();
            this.mvStarted = true;
            this.mvLastSeekAt = this.elapsed;
          }
        } catch {
          this.stopLiveMv();
        }
      }
    }

    syncLiveMv() {
      if (!this.mvActive || !this.ytPlayer || !this.ytReady) return;
      try {
        const targetYt = this.getTargetMvTime();

        // Start playback the exact moment targetYt reaches >= -0.05s (includes pre-roll during 3..2..1 if offsetSec > 0!)
        if (!this.mvStarted && targetYt >= -0.05) {
          this.mvStarted = true;
          this.ytPlayer.mute();
          this.ytPlayer.seekTo(Math.max(0, targetYt + 0.14), true);
          this.ytPlayer.playVideo();
          this.mvLastCheckAt = this.elapsed;
          this.mvLastSeekAt = this.elapsed;
          return;
        }

        if (!this.mvStarted) return;

        // Section jump (game-size cut) -> seek MV instantly to the matching section
        const segIdx = this.getMvSegIndex(this.elapsed);
        if (segIdx !== this.mvSegIdx) {
          this.mvSegIdx = segIdx;
          this.ytPlayer.seekTo(Math.max(0, targetYt + 0.14), true);
          this.mvLastSeekAt = this.elapsed;
          this.mvLastCheckAt = this.elapsed;
          this.mvInitialLocked = false;
          return;
        }

        const st = typeof this.ytPlayer.getPlayerState === "function" ? this.ytPlayer.getPlayerState() : -1;
        if (st === 1 && targetYt >= -0.08) {
          const l = document.getElementById("live-mv-layer");
          if (l && !l.classList.contains("is-ready")) l.classList.add("is-ready");
        }

        // Tight real-time drift monitor (checks every 0.6s, seeks cleanly with 2.0s cooldown + 0.14s seek-latency compensation)
        if ((this.elapsed - this.mvLastCheckAt) >= 0.6) {
          this.mvLastCheckAt = this.elapsed;
          if (st === 1) {
            const ytCur = typeof this.ytPlayer.getCurrentTime === "function" ? this.ytPlayer.getCurrentTime() : targetYt;
            const mvDur = typeof this.ytPlayer.getDuration === "function" ? this.ytPlayer.getDuration() : 999;
            if (targetYt >= 0.2 && targetYt < mvDur - 1.5) {
              const drift = Math.abs(ytCur - targetYt);
              const threshold = this.mvInitialLocked ? 0.38 : 0.25;
              const cooldown = this.mvInitialLocked ? 2.2 : 1.0;
              if (drift > threshold && (this.elapsed - this.mvLastSeekAt) >= cooldown) {
                this.ytPlayer.seekTo(Math.max(0, targetYt + 0.14), true);
                this.mvLastSeekAt = this.elapsed;
              } else if (drift <= 0.25) {
                this.mvInitialLocked = true;
              }
            }
          } else if ((st === 2 || st === 5 || st === -1) && !this.paused && targetYt >= 0) {
            this.ytPlayer.playVideo();
          }
        }
      } catch {}
    }

    pauseLiveMv() {
      if (!this.mvActive || !this.ytPlayer || !this.ytReady) return;
      try { this.ytPlayer.pauseVideo(); } catch {}
    }

    resumeLiveMv() {
      if (!this.mvActive || !this.ytPlayer || !this.ytReady) return;
      try {
        this.ytPlayer.mute();
        this.mvSegIdx = this.getMvSegIndex(this.elapsed);
        const targetYt = this.getTargetMvTime();
        if (targetYt >= 0) {
          this.ytPlayer.seekTo(Math.max(0, targetYt + 0.14), true);
          this.ytPlayer.playVideo();
          this.mvStarted = true;
          this.mvLastSeekAt = this.elapsed;
        }
      } catch {}
    }

    stopLiveMv() {
      this.mvActive = false;
      this.mvStarted = false;
      this.mvVideoId = "";
      this.mvMap = null;
      this.mvSegIdx = 0;
      const layer = document.getElementById("live-mv-layer");
      const hudMv = document.getElementById("live-hud-mv");
      if (layer) { layer.classList.remove("is-ready"); layer.hidden = true; }
      if (hudMv) hudMv.hidden = true;
      if (this.ytPlayer && this.ytReady) {
        try { this.ytPlayer.stopVideo(); } catch {}
      }
    }

    isMobileDevice() {
      const isCoarse = Boolean(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
      return isCoarse || Math.min(window.innerWidth, window.innerHeight) <= 920;
    }

    isIosBrowserTab() {
      const ua = navigator.userAgent || "";
      const isIos = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      const isStandalone = Boolean(window.navigator.standalone || (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || (window.matchMedia && window.matchMedia("(display-mode: fullscreen)").matches));
      return isIos && !isStandalone;
    }

    requestLiveFullscreen(force = false) {
      if (!force && !this.isMobileDevice()) return Promise.resolve();
      const el = document.documentElement;
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      if (fsEl) return Promise.resolve();
      try {
        const req = el.requestFullscreen || el.webkitRequestFullscreen;
        if (typeof req === "function") {
          const res = req.call(el, { navigationUI: "hide" });
          if (res && typeof res.then === "function") {
            return res.then(() => {
              try {
                if (screen.orientation && typeof screen.orientation.lock === "function") {
                  screen.orientation.lock("landscape").catch(() => {});
                }
              } catch {}
            }).catch(() => {});
          }
        }
      } catch {}
      // Nudge mobile Safari to collapse its address bar if fullscreen API is unavailable
      try { window.scrollTo(0, 1); } catch {}
      return Promise.resolve();
    }

    exitLiveFullscreen() {
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      if (!fsEl) return;
      try {
        const exitFn = document.exitFullscreen || document.webkitExitFullscreen;
        if (typeof exitFn === "function") {
          const p = exitFn.call(document);
          if (p && p.catch) p.catch(() => {});
        }
      } catch {}
    }

    unlockLiveAudioForMobile() {
      // Unlock liveAudio instantaneously (<1ms, zero network wait!) using a 44-byte inline silent WAV inside a user tap.
      // Never mutates liveAudio.muted=true on a real song, eliminating first-song silent race conditions on iOS Safari!
      if (this._liveAudioUnlocked || this.active) return;
      const SILENT_WAV = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
      try {
        this.liveAudio.muted = false;
        this.liveAudio.volume = 0.01;
        this.liveAudio.src = SILENT_WAV;
        const p = this.liveAudio.play();
        if (p && p.then) {
          p.then(() => {
            this._liveAudioUnlocked = true;
            try { this.liveAudio.pause(); } catch {}
            this.liveAudio.muted = this.audioEngine ? this.audioEngine.isMuted : false;
            this.liveAudio.volume = (this.audioEngine && !this.audioEngine.isMuted) ? Math.min(0.85, this.audioEngine.volume) : 0;
            // If user is already on 05 LIVE prep screen, immediately preload the selected song's metadata!
            if (!this.active && !this.loading && this.audioEngine) {
              const tr = this.audioEngine.getCurrentTrack();
              const rawUrl = tr && (tr.liveUrl || tr.url);
              const targetSrc = (rawUrl && this.liveBlobCache.get(rawUrl)) || rawUrl;
              if (targetSrc) {
                this.liveAudio.src = targetSrc;
                this.liveAudio.load();
              }
            }
          }).catch(() => {});
        } else {
          this._liveAudioUnlocked = true;
        }
      } catch {}
    }

    async startLive(isRetry = false) {
      if (!this.audioEngine || this.loading) return;
      const overlay = document.getElementById("sekai-live-overlay");
      if (!overlay) return;

      this.loading = true;
      this.finished = false;
      this.runToken = (this.runToken || 0) + 1;
      this._needsLiveAudioTapResume = false;
      this._audioWaitSec = 0;
      this._liveAudioErrUrl = "";
      // Request fullscreen synchronously inside the PLAY tap gesture on mobile so browser chrome hides automatically!
      this.requestLiveFullscreen(false);
      this.track = this.audioEngine.getCurrentTrack();
      this.unitSnapshot = this.getUnitInfo();
      if (!isRetry) {
        this.wasBgmPlaying = Boolean(this.audioEngine.isPlaying || this.audioEngine.wantPlay);
      }
      this.fillerSec = typeof this.track.fillerSec === "number" ? this.track.fillerSec : 9.0;

      // Prepare liveAudio src BEFORE async chart fetch; if not yet unlocked (e.g. intro disabled), unlock cleanly right inside PLAY tap
      const rawLiveUrl = this.track.liveUrl || this.track.url;
      const preLiveSrc = (rawLiveUrl && this.liveBlobCache.get(rawLiveUrl)) || rawLiveUrl;
      if (!this._liveAudioUnlocked) {
        const SILENT_WAV = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
        try {
          this.liveAudio.muted = false;
          this.liveAudio.volume = 0.01;
          this.liveAudio.src = SILENT_WAV;
          const up = this.liveAudio.play();
          if (up && up.then) {
            up.then(() => {
              this._liveAudioUnlocked = true;
              try { this.liveAudio.pause(); } catch {}
              if (preLiveSrc && this.liveAudio.src !== preLiveSrc && !this.liveAudio.src.endsWith(preLiveSrc)) {
                this.liveAudio.src = preLiveSrc;
                this.liveAudio.load();
              }
            }).catch(() => {
              if (preLiveSrc) {
                this.liveAudio.src = preLiveSrc;
                this.liveAudio.load();
              }
            });
          } else {
            this._liveAudioUnlocked = true;
            if (preLiveSrc) {
              this.liveAudio.src = preLiveSrc;
              this.liveAudio.load();
            }
          }
        } catch {
          if (preLiveSrc) {
            this.liveAudio.src = preLiveSrc;
            this.liveAudio.load();
          }
        }
      } else {
        const sameSrc = Boolean(preLiveSrc && this.liveAudio.src && (this.liveAudio.src === preLiveSrc || this.liveAudio.src.endsWith(preLiveSrc)));
        if (preLiveSrc && (!sameSrc || this.liveAudio.error)) {
          this.liveAudio.src = preLiveSrc;
          this.liveAudio.load();
        } else if (this.liveAudio.ended) {
          try { this.liveAudio.currentTime = 0; } catch {}
          this.liveAudio.load();
        }
      }

      // Decode real Project SEKAI SFX MP3 buffers in parallel with chart loading!
      this.audioEngine.ensureContext();
      const sfxPromise = this.ensureSfxLoaded();

      const pad4 = this.track.chartId || String(this.track.id || 116).padStart(4, "0");
      const diffKey = this.difficulty.toLowerCase();
      const chartUrl = `assets/charts/${pad4}/${diffKey}.txt`;

      try {
        const [res] = await Promise.all([fetch(chartUrl), sfxPromise]);
        if (!res.ok) throw new Error(`Chart HTTP ${res.status}`);
        const susText = await res.text();
        this.chart = parseSusChart(susText);
      } catch (err) {
        this.loading = false;
        this.onToast(`Không tải được chart chính thức (${chartUrl})`);
        return;
      }

      this.loading = false;
      this.particles = [];
      this.hitEffects = [];
      this.slotFlashes = [];
      this.colFlash = [0, 0, 0, 0, 0, 0];
      this.colHeld = [false, false, false, false, false, false];
      this.pointerCols.clear();
      this.stopHoldLoops();

      this.score = 0;
      this.life = 1000;
      this._lastRank = "D";
      this._lastLife = 1000;
      this.combo = 0;
      this.maxCombo = 0;
      this.comboPop = 0;
      this.counts = { perfect: 0, great: 0, good: 0, bad: 0, miss: 0 };
      this.judgePopup = { text: "", kind: "", timing: "", timer: 0, maxTimer: 0.52 };
      this.nextSkillIdx = 0;
      this.skillBonusUntil = -99;
      this.holdSparkAccum = 0;

      const powerFactor = Math.max(0.75, (this.unitSnapshot.power || 155000) / 145000);
      this.maxPossibleScore = Math.max(120000, Math.round(this.chart.totalJudgements * 1900 * powerFactor));
      this.songDuration = Math.max(45, this.chart.lastNoteTime + 3.0);

      // Update Live HUD header
      const songTitle = document.getElementById("live-hud-song");
      const diffBadge = document.getElementById("live-hud-diff");
      const autoChip = document.getElementById("live-hud-auto");
      const realLv = (this.track.levels && this.track.levels[diffKey]) || "";
      if (songTitle) songTitle.textContent = this.track.title;
      if (diffBadge) {
        diffBadge.textContent = realLv ? `${this.difficulty} ${realLv}` : this.difficulty;
        diffBadge.className = `lh-diff diff-${diffKey}`;
      }
      if (autoChip) autoChip.hidden = !this.autoPlay;

      document.getElementById("live-pause-modal").hidden = true;
      document.getElementById("live-results-modal").hidden = true;
      document.getElementById("live-skill-cutin").hidden = true;

      // Pause profile BGM & start official SEGA game-size MP3 cleanly at fillerSec - leadInSec!
      this.audioEngine.pause();

      const rawAfterChart = this.track.liveUrl || this.track.url;
      const liveAudioSrc = (rawAfterChart && this.liveBlobCache.get(rawAfterChart)) || rawAfterChart;
      this.liveAudio.muted = this.audioEngine.isMuted;
      this.liveAudio.volume = this.audioEngine.isMuted ? 0 : Math.min(0.85, this.audioEngine.volume);

      const startAudioAt = Math.max(0, this.fillerSec - this.leadInSec);
      this.startAudioAt = startAudioAt;
      this.audioStartedForRun = false;
      this.elapsed = startAudioAt - this.fillerSec; // e.g. -2.0s lead-in!
      this.audioReady = false;

      // On mobile portrait, attempt landscape orientation lock first
      if (this.isPortraitBlocked()) {
        try {
          if (screen.orientation && typeof screen.orientation.lock === "function") {
            screen.orientation.lock("landscape").catch(() => {});
          }
        } catch {}
      }

      const sameAfterChart = Boolean(liveAudioSrc && this.liveAudio.src && (this.liveAudio.src === liveAudioSrc || this.liveAudio.src.endsWith(liveAudioSrc)));
      if (liveAudioSrc && (!sameAfterChart || this.liveAudio.error)) {
        this.liveAudio.src = liveAudioSrc;
        this.liveAudio.load();
      }

      overlay.hidden = false;
      document.body.classList.add("live-active");
      this.active = true;
      this.paused = false;
      this.rotateBlocked = false;

      this.resizeCanvas();
      this.updateHudDOM();

      window.addEventListener("keydown", this._onKeyDown);
      window.addEventListener("keyup", this._onKeyUp);
      window.addEventListener("resize", this._onResize);
      window.addEventListener("orientationchange", this._onResize);
      if (window.visualViewport) {
        window.visualViewport.addEventListener("resize", this._onResize);
      }
      const iosTip = document.getElementById("lrg-ios-tip");
      if (iosTip) iosTip.hidden = !this.isIosBrowserTab();

      // Gate mobile portrait BEFORE launching live audio & YouTube MV!
      if (this.syncOrientationGate()) {
        this.render();
      } else {
        this.beginLiveMedia();
      }

      let last = performance.now();
      const tick = (now) => {
        if (!this.active) return;
        const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
        last = now;
        if (!this.paused && !this.rotateBlocked) {
          this.update(dt);
          this.render();
        }
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    isPortraitBlocked() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (h <= w) return false;
      const isCoarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
      return isCoarse || w <= 920;
    }

    tryStartLiveAudioAtCurrentElapsed(token) {
      if (!this.active || this.paused || this.rotateBlocked || token !== this.runToken) return false;
      if (this._livePlayInFlight) return false;
      const targetAt = Math.max(0, this.elapsed + this.fillerSec);
      const dur = this.liveAudio.duration;
      const durValid = Number.isFinite(dur) && dur > targetAt + 5;
      if (this.liveAudio.readyState < 1 || !durValid) return false;
      if (this.liveAudio.ended) {
        try { this.liveAudio.currentTime = targetAt; } catch {}
      } else if (Math.abs((this.liveAudio.currentTime || 0) - targetAt) > 0.25) {
        try { this.liveAudio.currentTime = targetAt; } catch {}
      }
      this.liveAudio.muted = this.audioEngine ? this.audioEngine.isMuted : false;
      this.liveAudio.volume = (this.audioEngine && !this.audioEngine.isMuted) ? Math.min(0.85, this.audioEngine.volume) : 0;
      this._livePlayInFlight = true;
      const p = this.liveAudio.play();
      if (p && p.then) {
        p.then(() => {
          this._livePlayInFlight = false;
          if (!this.active || this.paused || this.rotateBlocked || token !== this.runToken) {
            try { this.liveAudio.pause(); } catch {}
            return;
          }
          this.liveAudio.muted = this.audioEngine ? this.audioEngine.isMuted : false;
          this.liveAudio.volume = (this.audioEngine && !this.audioEngine.isMuted) ? Math.min(0.85, this.audioEngine.volume) : 0;
          if (!this.liveAudio.ended) {
            this.audioReady = true;
            this._needsLiveAudioTapResume = false;
          }
        }).catch(() => {
          this._livePlayInFlight = false;
          if (token === this.runToken) {
            this.audioReady = false;
            this._needsLiveAudioTapResume = true;
          }
        });
      } else {
        this._livePlayInFlight = false;
        if (!this.liveAudio.ended) {
          this.audioReady = true;
          this._needsLiveAudioTapResume = false;
        }
      }
      return true;
    }

    beginLiveMedia() {
      if (!this.active || this.audioStartedForRun) return;
      this.audioStartedForRun = true;
      const token = this.runToken;
      const onReady = () => {
        if (!this.active || this.paused || this.rotateBlocked || token !== this.runToken) return;
        if (this.tryStartLiveAudioAtCurrentElapsed(token)) {
          this.liveAudio.removeEventListener("loadedmetadata", onReady);
          this.liveAudio.removeEventListener("durationchange", onReady);
          this.liveAudio.removeEventListener("canplay", onReady);
        }
      };
      if (!this.tryStartLiveAudioAtCurrentElapsed(token)) {
        this.liveAudio.addEventListener("loadedmetadata", onReady);
        this.liveAudio.addEventListener("durationchange", onReady);
        this.liveAudio.addEventListener("canplay", onReady);
      }
      this.prepareLiveMv(this.track ? (this.track.mv || null) : null);
    }

    syncOrientationGate() {
      const gate = document.getElementById("live-rotate-gate");
      if (!this.active || this.finished) {
        this.rotateBlocked = false;
        if (gate) gate.hidden = true;
        return false;
      }
      const needRotate = this.isPortraitBlocked();
      if (needRotate) {
        if (!this.rotateBlocked) {
          this.rotateBlocked = true;
          this.paused = true;
          this.stopHoldLoops();
          this.pauseLiveMv();
          try { this.liveAudio.pause(); } catch {}
        }
        if (gate) gate.hidden = false;
        return true;
      }

      // Now in Landscape!
      try { window.scrollTo(0, 1); } catch {}
      if (this.rotateBlocked) {
        this.rotateBlocked = false;
        if (gate) gate.hidden = true;
        if (!this.audioStartedForRun) {
          this.paused = false;
          this.beginLiveMedia();
        } else {
          // Was mid-song when rotated -> present Pause modal so player can resume cleanly
          const modal = document.getElementById("live-pause-modal");
          if (modal) modal.hidden = false;
        }
      } else if (gate) {
        gate.hidden = true;
      }
      return false;
    }

    stopLive(restoreBgm = true) {
      this.runToken = (this.runToken || 0) + 1;
      this.active = false;
      this.paused = false;
      this.finished = false;
      this.rotateBlocked = false;
      this.audioStartedForRun = false;
      this.audioReady = false;
      this._livePlayInFlight = false;
      this._needsLiveAudioTapResume = false;
      this.stopHoldLoops();
      this.stopLiveMv();
      if (this.rafId) cancelAnimationFrame(this.rafId);
      this.rafId = null;
      try { this.liveAudio.pause(); } catch {}
      window.removeEventListener("keydown", this._onKeyDown);
      window.removeEventListener("keyup", this._onKeyUp);
      window.removeEventListener("resize", this._onResize);
      window.removeEventListener("orientationchange", this._onResize);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener("resize", this._onResize);
      }

      const gate = document.getElementById("live-rotate-gate");
      if (gate) gate.hidden = true;
      const overlay = document.getElementById("sekai-live-overlay");
      if (overlay) overlay.hidden = true;
      document.body.classList.remove("live-active");

      if (restoreBgm) {
        this.exitLiveFullscreen();
      }

      try {
        if (screen.orientation && typeof screen.orientation.unlock === "function") {
          screen.orientation.unlock();
        }
      } catch {}

      if (restoreBgm && this.audioEngine) {
        if (this.wasBgmPlaying) this.audioEngine.play();
        else this.audioEngine.pause();
      }
      this.syncPrepUI();
    }

    togglePause(forceState = null) {
      if (!this.active || this.finished || this.rotateBlocked) return;
      const next = forceState === null ? !this.paused : Boolean(forceState);
      if (next === this.paused) return;
      this.paused = next;
      const modal = document.getElementById("live-pause-modal");
      if (modal) {
        modal.hidden = !this.paused;
        if (this.paused && this.audioEngine) {
          const pct = this.audioEngine.isMuted ? 0 : Math.round(this.audioEngine.volume * 100);
          const pv = document.getElementById("live-pause-vol");
          const pvv = document.getElementById("live-pause-vol-val");
          if (pv) pv.value = String(pct);
          if (pvv) pvv.textContent = `${pct}%`;

          const mvRow = document.getElementById("live-pause-mv-sync-row");
          const mvSl = document.getElementById("live-pause-mv-sync");
          const mvSv = document.getElementById("live-pause-mv-sync-val");
          if (mvRow) mvRow.hidden = !this.mvActive;
          if (this.mvActive) {
            const uOff = this.getUserMvOffset();
            if (mvSl) mvSl.value = String(uOff);
            if (mvSv) mvSv.textContent = `${uOff >= 0 ? "+" : ""}${uOff.toFixed(2)}s`;
          }
        }
      }
      if (this.paused) {
        this.stopHoldLoops();
        this.pauseLiveMv();
        try { this.liveAudio.pause(); } catch {}
      } else {
        this.resumeLiveMv();
        const p = this.liveAudio.play();
        if (p && p.catch) p.catch(() => {});
      }
    }

    resizeCanvas() {
      if (!this.canvas || !this.ctx) return;
      const vv = window.visualViewport;
      const w = Math.round((vv && vv.width) || window.innerWidth);
      const h = Math.round((vv && vv.height) || window.innerHeight);
      this.canvas.width = Math.floor(w * this.dpr);
      this.canvas.height = Math.floor(h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    handleKeyDown(e) {
      if (!this.active || this.finished) return;
      if (e.code === "Escape") { this.togglePause(); return; }
      if (this.paused || e.repeat) return;
      const col = LANE_KEYS.indexOf(e.code);
      if (col >= 0) {
        e.preventDefault();
        this.triggerColPress(col, col * 2 + 0.5);
      }
    }

    handleKeyUp(e) {
      if (!this.active) return;
      const col = LANE_KEYS.indexOf(e.code);
      if (col >= 0) {
        e.preventDefault();
        this.triggerColRelease(col);
      }
    }

    // Check if column (covering sub-lanes [col*2, col*2+2]) overlaps note [lane, lane+width] with crisp forgiveness
    colOverlaps(col, lane, width, pad = 0.65) {
      const cMin = col * 2 - pad;
      const cMax = col * 2 + 2 + pad;
      return (lane + width) > cMin && lane < cMax;
    }

    subLaneOverlaps(sl, lane, width, pad = 0.95) {
      return sl >= (lane - pad) && sl <= (lane + width + pad);
    }

    anyInputCovers(lane, width) {
      for (let c = 0; c < 6; c++) {
        if (this.colHeld[c] && this.colOverlaps(c, lane, width, 0.85)) return true;
      }
      for (const p of this.pointerCols.values()) {
        if (this.subLaneOverlaps(p.sl, lane, width, 1.05)) return true;
      }
      return false;
    }

    triggerFlickInput(sl) {
      if (this.autoPlay || !this.chart) return;
      // 1. Check active slides with a Flick End near judgement line
      for (const s of this.chart.slides) {
        if (!s.active || !s.started || s.completed || s.missed || !s.endFlick) continue;
        const end = s.anchors[s.anchors.length - 1];
        const diff = Math.abs(this.elapsed - end.time);
        if (diff <= JUDGE_WINDOWS.good + 0.04 && this.subLaneOverlaps(sl, end.lane, end.width, 1.35)) {
          s.holding = false;
          s.completed = true;
          const g = diff <= JUDGE_WINDOWS.perfect + 0.03 ? "perfect" : "great";
          this.registerJudgement(g, {
            lane: end.lane,
            width: end.width,
            flickDir: s.endFlick,
            critical: Boolean(s.endCritical),
            isSlide: true,
            isTrace: s.endType === "trace",
            isTick: false,
            timing: ""
          });
          return;
        }
      }
      // 2. Check standalone Flick / Trace-Flick notes
      for (const n of this.chart.taps) {
        if (n.hit || n.missed || !n.flick) continue;
        const diff = Math.abs(this.elapsed - n.time);
        if (diff <= JUDGE_WINDOWS.great + 0.03 && this.subLaneOverlaps(sl, n.lane, n.width, 1.25)) {
          n.hit = true;
          const g = diff <= JUDGE_WINDOWS.perfect + 0.02 ? "perfect" : "great";
          this.registerJudgement(g, {
            lane: n.lane,
            width: n.width,
            flickDir: n.flick,
            critical: Boolean(n.critical),
            isSlide: false,
            isTrace: Boolean(n.trace),
            isTick: false,
            timing: ""
          });
          return;
        }
      }
    }

    triggerColPress(col, exactSl = null) {
      this.colHeld[col] = true;
      this.colFlash[col] = 1.0;
      if (this.autoPlay || !this.chart) return;

      const overlaps = (lane, width) =>
        exactSl !== null ? this.subLaneOverlaps(exactSl, lane, width, 0.95) : this.colOverlaps(col, lane, width);

      // Find closest unhit tap/flick/trace, slide start, OR keyboard flick slide-end overlapping this input
      let bestKind = null;
      let bestItem = null;
      let bestAbs = JUDGE_WINDOWS.bad;
      let bestSigned = 0;

      for (const n of this.chart.taps) {
        if (n.hit || n.missed) continue;
        const signed = this.elapsed - n.time;
        const diff = Math.abs(signed);
        if (diff <= bestAbs && overlaps(n.lane, n.width)) {
          bestAbs = diff;
          bestSigned = signed;
          bestKind = "tap";
          bestItem = n;
        }
      }

      for (const s of this.chart.slides) {
        if (!s.active || s.completed || s.missed) continue;
        if (!s.started && s.startType !== "ignore") {
          const st = s.anchors[0];
          const signed = this.elapsed - st.time;
          const diff = Math.abs(signed);
          if (diff <= bestAbs && overlaps(st.lane, st.width)) {
            bestAbs = diff;
            bestSigned = signed;
            bestKind = "slideStart";
            bestItem = s;
          }
        } else if (s.started && s.endFlick) {
          const end = s.anchors[s.anchors.length - 1];
          const signed = this.elapsed - end.time;
          const diff = Math.abs(signed);
          if (diff <= bestAbs && overlaps(end.lane, end.width)) {
            bestAbs = diff;
            bestSigned = signed;
            bestKind = "slideEndFlick";
            bestItem = s;
          }
        }
      }

      if (!bestItem) {
        this.playHitSfx("tap");
        return;
      }
      const grade =
        bestAbs <= JUDGE_WINDOWS.perfect ? "perfect" :
        bestAbs <= JUDGE_WINDOWS.great   ? "great" :
        bestAbs <= JUDGE_WINDOWS.good    ? "good" : "bad";
      const timing = grade === "perfect" ? "" : (bestSigned < 0 ? "FAST" : "LATE");

      if (bestKind === "tap") {
        bestItem.hit = true;
        this.registerJudgement(grade, {
          lane: bestItem.lane,
          width: bestItem.width,
          flickDir: bestItem.flick || null,
          critical: Boolean(bestItem.critical),
          isSlide: false,
          isTrace: Boolean(bestItem.trace),
          isTick: false,
          timing
        });
      } else if (bestKind === "slideStart") {
        bestItem.started = true;
        bestItem.holding = true;
        bestItem.dropTimer = 0;
        const st = bestItem.anchors[0];
        this.registerJudgement(grade, {
          lane: st.lane,
          width: st.width,
          flickDir: null,
          critical: Boolean(bestItem.critical),
          isSlide: true,
          isTrace: bestItem.startType === "trace",
          isTick: false,
          timing
        });
      } else if (bestKind === "slideEndFlick") {
        bestItem.holding = false;
        bestItem.completed = true;
        const end = bestItem.anchors[bestItem.anchors.length - 1];
        this.registerJudgement(grade, {
          lane: end.lane,
          width: end.width,
          flickDir: bestItem.endFlick,
          critical: Boolean(bestItem.endCritical),
          isSlide: true,
          isTrace: bestItem.endType === "trace",
          isTick: false,
          timing
        });
      }
    }

    triggerColRelease(col, exactSl = null) {
      this.colHeld[col] = false;
      if (this.autoPlay || !this.chart) return;

      const overlaps = (lane, width) =>
        exactSl !== null ? this.subLaneOverlaps(exactSl, lane, width, 1.15) : this.colOverlaps(col, lane, width, 0.85);

      for (const s of this.chart.slides) {
        if (!s.active || !s.started || s.completed || s.missed || s.endType === "ignore") continue;
        const end = s.anchors[s.anchors.length - 1];
        const signed = this.elapsed - end.time;
        const diff = Math.abs(signed);
        if (diff <= JUDGE_WINDOWS.good + 0.04 && overlaps(end.lane, end.width)) {
          s.holding = false;
          s.completed = true;
          const g = diff <= JUDGE_WINDOWS.perfect + 0.03 ? "perfect" : diff <= JUDGE_WINDOWS.great + 0.03 ? "great" : "good";
          this.registerJudgement(g, {
            lane: end.lane,
            width: end.width,
            flickDir: s.endFlick || null,
            critical: Boolean(s.endCritical),
            isSlide: true,
            isTrace: s.endType === "trace",
            isTick: false,
            timing: g === "perfect" ? "" : (signed < 0 ? "FAST" : "LATE")
          });
        }
      }
    }

    pickSfxKey(grade, info) {
      if (grade === "miss" || grade === "bad") return null;
      if (info.isTick) return info.critical ? "tick_critical" : "tick";
      if (info.flickDir) return info.critical ? "flick_critical" : "flick";
      if (info.isTrace) return info.critical ? "trace_critical" : "trace";
      if (info.critical && (grade === "perfect" || grade === "great")) return "critical";
      if (grade === "perfect") return "perfect";
      if (grade === "great") return "great";
      return "good";
    }

    registerJudgement(grade, info, silentPopup = false) {
      this.counts[grade] += 1;
      const isSkillActive = this.elapsed < this.skillBonusUntil;
      const skillMul = isSkillActive ? 1.8 : 1.0;
      const powerMul = Math.max(0.75, (this.unitSnapshot.power || 155000) / 145000);
      const comboMul = 1 + Math.min(0.45, Math.floor(this.combo / 50) * 0.05);

      const basePts = { perfect: 1850, great: 1300, good: 800, bad: 250, miss: 0 }[grade] || 0;
      const goldMul = info.critical ? 1.5 : 1.0;
      this.score += Math.round(basePts * powerMul * comboMul * skillMul * goldMul);

      if (grade === "perfect" || grade === "great") {
        this.combo += 1;
        this.comboPop = 1.0;
        if (this.combo > this.maxCombo) this.maxCombo = this.combo;
        this.life = Math.min(1000, this.life + (grade === "perfect" ? 4 : 1));
      } else {
        this.combo = 0;
        if (grade === "bad") this.life = Math.max(0, this.life - 40);
        if (grade === "miss") this.life = Math.max(0, this.life - 70);
      }

      const sfxKey = this.pickSfxKey(grade, info);
      if (sfxKey) this.playHitSfx(sfxKey);

      if (!silentPopup) {
        this.judgePopup = {
          text: grade.toUpperCase(),
          kind: grade,
          timing: info.timing || "",
          timer: 0.50,
          maxTimer: 0.50
        };
      }
      if (grade !== "miss") this.spawnSekaiHitEffect(info);
      this.updateHudDOM();
    }

    spawnSekaiHitEffect(info) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const geom = this.getHighwayGeom(w, h);
      const lane = Math.max(0, Math.min(11, info.lane ?? 5));
      const width = Math.max(1, Math.min(12 - lane, info.width ?? 2));
      const span = geom.botRight - geom.botLeft;
      const cx = geom.botLeft + (span * (lane + width * 0.5)) / 12;
      const cy = geom.yJudge;

      const theme = info.critical
        ? (info.flickDir ? "goldFlick" : "gold")
        : info.flickDir
          ? "flick"
          : info.isSlide
            ? "green"
            : "cyan";

      // 1. Exact-Width Judgement Slot Flash & Upward Light Column
      if (!info.isTick) {
        this.slotFlashes.push({
          lane,
          width,
          theme,
          life: 1.0,
          maxLife: info.critical ? 0.34 : 0.26
        });
      }

      // 2. Signature Project SEKAI Expanding Faceted Diamond Shockwave + Ring
      this.hitEffects.push({
        kind: info.isTick ? "tick" : "burst",
        theme,
        x: cx,
        y: cy,
        widthPx: Math.max(48, (span * width) / 12),
        flickDir: info.flickDir || null,
        t: 0,
        dur: info.isTick ? 0.24 : (info.critical ? 0.42 : 0.34)
      });

      // 3. Flick Upward Glowing Spear Lance (tilted left/right for directional flicks!)
      if (info.flickDir) {
        this.hitEffects.push({
          kind: "flickLance",
          theme: info.critical ? "gold" : "flick",
          x: cx,
          y: cy,
          flickDir: info.flickDir,
          t: 0,
          dur: info.critical ? 0.38 : 0.32
        });
      }

      // 4. Crisp Translucent Diamond & 4-Point Star Particles (authentic PRSK radial scatter!)
      const sparkRect =
        theme === "gold" || theme === "goldFlick" ? PARTICLE_RECTS.sparkGold :
        theme === "flick" ? PARTICLE_RECTS.sparkPink :
        theme === "green" ? PARTICLE_RECTS.sparkGreen :
        PARTICLE_RECTS.sparkCyan;
      const count = info.isTick ? 4 : (info.critical ? 12 : 8);

      for (let i = 0; i < count; i++) {
        const spread = info.flickDir
          ? (-Math.PI * 0.5 + (info.flickDir === "left" ? -0.35 : info.flickDir === "right" ? 0.35 : 0) + (Math.random() - 0.5) * 0.72)
          : (-Math.PI * (0.08 + Math.random() * 0.84));
        const spd = (info.flickDir ? 220 : 120) + Math.random() * 240;
        const useStar = info.critical && i % 2 === 0;
        const starSet = [PARTICLE_RECTS.starGold, PARTICLE_RECTS.starBlue, PARTICLE_RECTS.starRed, PARTICLE_RECTS.starGreen];
        this.particles.push({
          x: cx + (Math.random() - 0.5) * Math.min(64, (span * width) / 14),
          y: cy + (Math.random() - 0.5) * 8,
          vx: Math.cos(spread) * spd,
          vy: Math.sin(spread) * spd,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 6,
          size: (useStar ? 18 : 14) + Math.random() * 14,
          life: 1.0,
          decay: info.isTick ? 3.8 : 2.6 + Math.random() * 0.8,
          rect: useStar ? starSet[i % starSet.length] : sparkRect
        });
      }
    }

    spawnHoldTrailSpark(cx, cy, critical) {
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 34,
        y: cy + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 65,
        vy: -(110 + Math.random() * 150),
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 4,
        size: 13 + Math.random() * 11,
        life: 0.92,
        decay: 2.8,
        rect: critical ? PARTICLE_RECTS.sparkGold : PARTICLE_RECTS.sparkGreen
      });
    }

    triggerSkillCutIn(idx) {
      const cards = this.unitSnapshot.cards || [];
      if (!cards.length) return;
      const card = cards[idx % cards.length];
      const box = document.getElementById("live-skill-cutin");
      const img = document.getElementById("lsc-img");
      const name = document.getElementById("lsc-name");
      const desc = document.getElementById("lsc-desc");
      if (!box || !img) return;

      const isHeal = this.life < 680;
      if (isHeal) this.life = Math.min(1000, this.life + 250);
      else this.skillBonusUntil = this.elapsed + 5.5;

      img.src = card.cutoutUrl || card.thumbUrl;
      name.textContent = `${card.charJp} — ${card.title}`;
      desc.textContent = isHeal ? "SKILL // LIFE +250 RECOVERY!" : "SKILL // SCORE UP +180% (5.5s)";
      box.hidden = false;
      box.classList.remove("show");
      void box.offsetWidth;
      box.classList.add("show");
      setTimeout(() => {
        if (box) { box.classList.remove("show"); box.hidden = true; }
      }, 2600);
    }

    evalSlidePosAt(slide, t) {
      return evalAnchorCurve(slide.anchors, t);
    }

    update(dt) {
      if (!this.chart) return;

      // Sync master chart clock directly to the official SEGA MP3 minus fillerSec!
      if (
        this.audioReady &&
        !this.liveAudio.paused &&
        !this.liveAudio.seeking &&
        !this.liveAudio.ended &&
        Number.isFinite(this.liveAudio.currentTime)
      ) {
        const audioElapsed = this.liveAudio.currentTime - this.fillerSec + (this.offsetMs / 1000);
        if (this.elapsed < 2.0 && audioElapsed > 12.0) {
          // Guard against iOS Safari stale currentTime right after seek/retry
          try { this.liveAudio.currentTime = Math.max(0, this.elapsed + this.fillerSec); } catch {}
          this.elapsed += dt;
        } else {
          this.elapsed = audioElapsed;
        }
      } else if (this.audioStartedForRun && !this.audioReady && this.elapsed >= -0.35 && (this._audioWaitSec || 0) < 2.0 && this.liveAudio && !this.liveAudio.error) {
        // Hold briefly near the end of lead-in while first MP3 buffer finishes so notes never rush ahead silently!
        this._audioWaitSec = (this._audioWaitSec || 0) + dt;
        this.tryStartLiveAudioAtCurrentElapsed(this.runToken);
      } else {
        this.elapsed += dt;
      }

      for (let i = 0; i < 6; i++) {
        this.colFlash[i] = Math.max(this.colHeld[i] ? 0.45 : 0, this.colFlash[i] - dt * 5.2);
      }
      if (this.judgePopup.timer > 0) this.judgePopup.timer = Math.max(0, this.judgePopup.timer - dt);
      if (this.comboPop > 0) {
        this.comboPop = Math.max(0, this.comboPop - dt * 7.5);
        const cbVal = document.getElementById("live-combo-val");
        if (cbVal) cbVal.style.transform = `scale(${(1 + this.comboPop * 0.16).toFixed(3)})`;
      }

      // Official .sus Skill Trigger Cut-Ins!
      const skTimes = this.chart.skillTimes || [];
      while (this.nextSkillIdx < skTimes.length && this.elapsed >= skTimes[this.nextSkillIdx]) {
        this.triggerSkillCutIn(this.nextSkillIdx);
        this.nextSkillIdx += 1;
      }

      // Process Tap, Flick, Trace & Trace-Flick Notes
      for (const n of this.chart.taps) {
        if (n.hit || n.missed) continue;
        const autoHit = this.autoPlay && this.elapsed >= n.time;
        // Official Trace Note mechanic: touching/holding/gliding across lane auto-hits PERFECT with zero tap needed!
        const traceAutoHit = !this.autoPlay && n.trace && !n.flick && this.elapsed >= n.time - 0.045 && this.elapsed <= n.time + 0.08 && this.anyInputCovers(n.lane, n.width);
        if (autoHit || traceAutoHit) {
          n.hit = true;
          const col = Math.min(5, Math.max(0, Math.floor((n.lane + n.width * 0.5) / 2)));
          this.colFlash[col] = 0.82;
          this.registerJudgement("perfect", {
            lane: n.lane,
            width: n.width,
            flickDir: n.flick || null,
            critical: Boolean(n.critical),
            isSlide: false,
            isTrace: Boolean(n.trace),
            isTick: false,
            timing: ""
          });
        } else if (this.elapsed - n.time > JUDGE_WINDOWS.bad) {
          n.missed = true;
          this.registerJudgement("miss", { lane: n.lane, width: n.width, critical: Boolean(n.critical) });
        }
      }

      // Process Curved Slide Ribbons (Start + Real Hold/Drop/Re-Grab + Anchor/Attach Ticks + End) & Passive Guides
      let hasNormalHold = false;
      let hasCritHold = false;
      this.holdSparkAccum += dt;
      const emitHoldSpark = this.holdSparkAccum >= 0.05;
      if (emitHoldSpark) this.holdSparkAccum = 0;

      const geom = this.getHighwayGeom(window.innerWidth, window.innerHeight);
      const botSpan = geom.botRight - geom.botLeft;

      for (const s of this.chart.slides) {
        if (s.completed) continue;
        if (!s.active) {
          if (this.elapsed > s.endTime + 0.25) s.completed = true;
          continue;
        }

        const start = s.anchors[0];
        const end = s.anchors[s.anchors.length - 1];

        // 1. Slide Start
        if (!s.started) {
          if (s.startType === "ignore" && this.elapsed >= start.time) {
            s.started = true;
            s.holding = this.autoPlay || this.anyInputCovers(start.lane, start.width);
            s.dropTimer = s.holding ? 0 : 0.2;
          } else if (this.autoPlay && this.elapsed >= start.time) {
            s.started = true;
            s.holding = true;
            s.dropTimer = 0;
            this.registerJudgement("perfect", {
              lane: start.lane,
              width: start.width,
              flickDir: null,
              critical: Boolean(s.critical),
              isSlide: true,
              isTrace: s.startType === "trace",
              isTick: false,
              timing: ""
            });
          } else if (s.startType === "trace" && this.elapsed >= start.time - 0.045 && this.elapsed <= start.time + 0.08 && this.anyInputCovers(start.lane, start.width)) {
            s.started = true;
            s.holding = true;
            s.dropTimer = 0;
            this.registerJudgement("perfect", {
              lane: start.lane,
              width: start.width,
              flickDir: null,
              critical: Boolean(s.critical),
              isSlide: true,
              isTrace: true,
              isTick: false,
              timing: ""
            });
          } else if (this.elapsed - start.time > JUDGE_WINDOWS.bad) {
            // Missed slide start: register MISS, still allow re-catching mid-slide (authentic PRSK behavior!)
            s.started = true;
            s.holding = false;
            s.dropTimer = 0.5;
            if (s.startType !== "ignore") {
              this.registerJudgement("miss", { lane: start.lane, width: start.width, critical: Boolean(s.critical) });
            }
          }
        }

        // 2. Active Hold Tracking + Early-Release Drop + Seamless Re-Grab!
        if (s.started && !s.completed) {
          const curPos = this.evalSlidePosAt(s, Math.min(end.time, Math.max(start.time, this.elapsed)));
          const covered = this.autoPlay || this.anyInputCovers(curPos.lane, curPos.width);

          if (covered) {
            s.holding = true;
            s.dropTimer = 0;
          } else {
            s.dropTimer += dt;
            if (s.dropTimer >= 0.06) s.holding = false;
          }

          if (s.holding && this.elapsed <= end.time) {
            if (s.critical) hasCritHold = true;
            else hasNormalHold = true;

            const col = Math.min(5, Math.max(0, Math.floor((curPos.lane + curPos.width * 0.5) / 2)));
            this.colFlash[col] = Math.max(this.colFlash[col], 0.55);

            if (emitHoldSpark) {
              const cx = geom.botLeft + (botSpan * (curPos.lane + curPos.width * 0.5)) / 12;
              this.spawnHoldTrailSpark(cx, geom.yJudge, Boolean(s.critical));
            }
          }

          // 3. Anchor & Curve-Attached Relay Ticks (with 140ms key-switching grace)
          for (const tk of s.ticks) {
            if (tk.hit || tk.missed) continue;
            if (this.elapsed >= tk.time) {
              if (this.autoPlay || s.holding || s.dropTimer < 0.14 || this.anyInputCovers(tk.lane, tk.width)) {
                tk.hit = true;
                this.registerJudgement("perfect", {
                  lane: tk.lane,
                  width: tk.width,
                  flickDir: null,
                  critical: Boolean(tk.critical),
                  isSlide: true,
                  isTrace: Boolean(tk.trace),
                  isTick: true,
                  timing: ""
                }, true);
              } else {
                tk.missed = true;
                this.registerJudgement("miss", { lane: tk.lane, width: tk.width, critical: Boolean(tk.critical) });
              }
            }
          }

          // 4. Slide End Resolution
          if (s.endType === "ignore") {
            if (this.elapsed >= end.time) {
              s.holding = false;
              s.completed = true;
            }
          } else if (this.autoPlay && this.elapsed >= end.time) {
            s.holding = false;
            s.completed = true;
            this.registerJudgement("perfect", {
              lane: end.lane,
              width: end.width,
              flickDir: s.endFlick || null,
              critical: Boolean(s.endCritical),
              isSlide: true,
              isTrace: s.endType === "trace",
              isTick: false,
              timing: ""
            });
          } else if (!this.autoPlay) {
            if (s.endType === "trace" && !s.endFlick && this.elapsed >= end.time && (s.holding || s.dropTimer < 0.14 || this.anyInputCovers(end.lane, end.width))) {
              s.holding = false;
              s.completed = true;
              this.registerJudgement("perfect", {
                lane: end.lane,
                width: end.width,
                flickDir: null,
                critical: Boolean(s.endCritical),
                isSlide: true,
                isTrace: true,
                isTick: false,
                timing: ""
              });
            } else if (!s.endFlick && this.elapsed >= end.time + 0.10 && (s.holding || this.anyInputCovers(end.lane, end.width))) {
              // Keyboard-friendly hold-through release if still held past end (scored GREAT, whereas timely release scores PERFECT!)
              s.holding = false;
              s.completed = true;
              this.registerJudgement("great", {
                lane: end.lane,
                width: end.width,
                flickDir: null,
                critical: Boolean(s.endCritical),
                isSlide: true,
                isTrace: false,
                isTick: false,
                timing: "LATE"
              });
            } else if (this.elapsed > end.time + JUDGE_WINDOWS.bad) {
              s.holding = false;
              s.completed = true;
              this.registerJudgement("miss", { lane: end.lane, width: end.width, critical: Boolean(s.endCritical) });
            }
          }
        }
      }

      this.updateHoldLoops(hasNormalHold, hasCritHold);

      // Update Slot Flashes
      for (let i = this.slotFlashes.length - 1; i >= 0; i--) {
        const sf = this.slotFlashes[i];
        sf.life -= dt / sf.maxLife;
        if (sf.life <= 0) this.slotFlashes.splice(i, 1);
      }

      // Update Layered Project SEKAI Hit Effects (Diamond Shockwaves + Flick Lances)
      for (let i = this.hitEffects.length - 1; i >= 0; i--) {
        const ef = this.hitEffects[i];
        ef.t += dt;
        if (ef.t >= ef.dur) this.hitEffects.splice(i, 1);
      }

      // Update Translucent Diamond & Star Particles (snappy ease-out drag!)
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt * p.decay;
        if (p.life <= 0) { this.particles.splice(i, 1); continue; }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.08, dt);
        p.vy *= Math.pow(0.14, dt);
        p.rot += p.vrot * dt;
      }

      // Sync official YouTube 3DMV / 2DMV background video smoothly to master clock
      this.syncLiveMv();

      // Progress bar
      const prog = document.getElementById("live-song-progress");
      if (prog && this.songDuration > 0) {
        prog.style.width = `${Math.max(0, Math.min(100, (this.elapsed / this.songDuration) * 100)).toFixed(2)}%`;
      }

      // Finish Live -> Results (never allow premature iOS Safari `ended` before the end of the chart!)
      const minFinishElapsed = Math.max(20, this.chart.lastNoteTime - 8);
      const chartFinished = this.elapsed >= this.chart.lastNoteTime + 2.2;
      const audioTrulyEnded = this.audioReady && this.liveAudio.ended && this.elapsed >= minFinishElapsed;
      if (chartFinished || audioTrulyEnded) {
        this.stopHoldLoops();
        this.pauseLiveMv();
        this.showResults();
      }
    }

    getGradeLetter() {
      const ratio = this.score / Math.max(1, this.maxPossibleScore);
      if (ratio >= 0.78) return "S";
      if (ratio >= 0.56) return "A";
      if (ratio >= 0.36) return "B";
      if (ratio >= 0.18) return "C";
      return "D";
    }

    getScoreGaugePct() {
      // Exact visual mapping to Project SEKAI's C(43%), B(58%), A(73%), S(88%) pin positions!
      const r = this.score / Math.max(1, this.maxPossibleScore);
      if (r <= 0.18) return (r / 0.18) * 43;
      if (r <= 0.36) return 43 + ((r - 0.18) / 0.18) * 15;
      if (r <= 0.56) return 58 + ((r - 0.36) / 0.20) * 15;
      if (r <= 0.78) return 73 + ((r - 0.56) / 0.22) * 15;
      return Math.min(100, 88 + ((r - 0.78) / 0.22) * 12);
    }

    updateHudDOM() {
      const scEl = document.getElementById("live-score-val");
      const rkEl = document.getElementById("live-rank-badge");
      const scHud = document.getElementById("live-score-hud");
      const scFill = document.getElementById("live-score-fill");
      const lifeHud = document.getElementById("live-life-hud");
      const lifeFill = document.getElementById("live-life-fill");
      const lifeDmg = document.getElementById("live-life-dmg");
      const lifeNum = document.getElementById("live-life-num");
      const cbBox = document.getElementById("live-combo-box");
      const cbVal = document.getElementById("live-combo-val");

      if (scEl) scEl.textContent = formatScore(this.score);

      const g = this.getGradeLetter();
      const gLow = g.toLowerCase();
      const gaugePct = Math.max(0, Math.min(100, this.getScoreGaugePct()));
      if (scFill) scFill.style.width = `${gaugePct.toFixed(1)}%`;
      if (scHud) scHud.className = `prsk-score-hud rank-${gLow}`;
      if (rkEl) {
        const upgraded = g !== this._lastRank;
        rkEl.textContent = g;
        rkEl.className = `lh-rank prsk-rank-letter rank-${gLow}`;
        if (upgraded && g !== "D") {
          void rkEl.offsetWidth;
          rkEl.classList.add("rank-pop");
        }
      }
      this._lastRank = g;

      document.querySelectorAll(".prsk-score-marks .ps-mark").forEach((m) => {
        const mk = m.dataset.rank;
        const reached =
          (mk === "c" && gaugePct >= 43) ||
          (mk === "b" && gaugePct >= 58) ||
          (mk === "a" && gaugePct >= 73) ||
          (mk === "s" && gaugePct >= 88);
        m.classList.toggle("reached", reached);
      });

      const pct = Math.max(0, Math.min(100, (this.life / 1000) * 100));
      const hpState = pct < 30 ? "low" : pct < 55 ? "mid" : "high";
      if (lifeFill) {
        lifeFill.style.width = `${pct.toFixed(1)}%`;
        lifeFill.classList.toggle("is-low", pct < 30);
      }
      if (lifeDmg) {
        lifeDmg.style.width = `${pct.toFixed(1)}%`;
      }
      if (lifeHud) {
        lifeHud.setAttribute("data-hp-state", hpState);
        if (this.life < this._lastLife) {
          lifeHud.classList.remove("is-damaged");
          void lifeHud.offsetWidth;
          lifeHud.classList.add("is-damaged");
          clearTimeout(this._dmgTimer);
          this._dmgTimer = setTimeout(() => lifeHud.classList.remove("is-damaged"), 360);
        }
      }
      this._lastLife = this.life;
      if (lifeNum) lifeNum.textContent = String(Math.round(this.life));

      if (cbBox && cbVal) {
        if (this.combo >= 2) {
          cbBox.hidden = false;
          cbVal.textContent = String(this.combo);
          const isAp = this.counts.great === 0 && this.counts.good === 0 && this.counts.bad === 0 && this.counts.miss === 0;
          const isFc = this.counts.good === 0 && this.counts.bad === 0 && this.counts.miss === 0;
          cbBox.classList.toggle("is-ap", isAp);
          cbBox.classList.toggle("is-fc", !isAp && isFc);
        } else {
          cbBox.hidden = true;
        }
      }
    }

    showResults() {
      this.paused = true;
      this.finished = true;
      try { this.liveAudio.pause(); } catch {}
      const modal = document.getElementById("live-results-modal");
      if (!modal) return;

      const isAp = this.counts.great === 0 && this.counts.good === 0 && this.counts.bad === 0 && this.counts.miss === 0 && this.counts.perfect > 0;
      const isFc = this.counts.good === 0 && this.counts.bad === 0 && this.counts.miss === 0 && (this.counts.perfect + this.counts.great) > 0;
      const bannerText = isAp ? "ALL PERFECT!" : isFc ? "FULL COMBO!" : "LIVE CLEAR";
      const rank = this.getGradeLetter();

      document.getElementById("res-banner-text").textContent = bannerText;
      document.getElementById("res-banner-text").className = `res-banner ${isAp ? "is-ap" : isFc ? "is-fc" : ""}`;
      document.getElementById("res-song-title").textContent = this.track.title;
      document.getElementById("res-diff").textContent = this.difficulty;
      document.getElementById("res-diff").className = `lh-diff diff-${this.difficulty.toLowerCase()}`;
      const jk = document.getElementById("res-jacket");
      if (jk) jk.src = this.track.cover || "assets/members/kanade.webp";
      document.getElementById("res-score").textContent = formatScore(this.score);
      document.getElementById("res-rank").textContent = rank;
      document.getElementById("res-rank").className = `res-rank rank-${rank.toLowerCase()}`;
      document.getElementById("res-max-combo").textContent = String(this.maxCombo);
      document.getElementById("res-perfect").textContent = String(this.counts.perfect);
      document.getElementById("res-great").textContent = String(this.counts.great);
      document.getElementById("res-good").textContent = String(this.counts.good);
      document.getElementById("res-bad").textContent = String(this.counts.bad);
      document.getElementById("res-miss").textContent = String(this.counts.miss);

      const strip = document.getElementById("res-unit-strip");
      if (strip) {
        strip.innerHTML = (this.unitSnapshot.cards || []).map((c) =>
          `<img class="res-unit-av" src="${c.thumbUrl}" alt="${escapeHtml(c.title)}" />`
        ).join("");
      }

      modal.hidden = false;
    }

    getHighwayGeom(w, h) {
      // Exact pixel-aligned geometry matching Official `Sekai Stage` (2048 x 1176)
      // Center of purple Judgement Bar is at sy = 802.5 / 1176, lanes span [313..1735] / 2048!
      // Scaled generously (+30% on mobile landscape, +16% on desktop) to match real Project SEKAI playfield proportions!
      const mobileLand = h <= 540 && w > h;
      const stageAspect = 2048 / 1176;
      let stageH = h * (mobileLand ? 1.24 : 1.08);
      let stageW = Math.min(w * (mobileLand ? 1.38 : 1.15), stageH * stageAspect);
      stageH = stageW / stageAspect;

      const stageX = (w - stageW) * 0.5;
      const yJudge = h * (mobileLand ? 0.815 : 0.825);
      const stageY = yJudge - stageH * (802.5 / 1176);

      const yTop = stageY + stageH * (46 / 1176);
      const yBot = stageY + stageH;
      const topLeft = stageX + stageW * (941.9 / 2048);
      const topRight = stageX + stageW * (1106.1 / 2048);
      const botLeft = stageX + stageW * (313 / 2048);
      const botRight = stageX + stageW * (1735 / 2048);

      return {
        stageX, stageY, stageW, stageH,
        topLeft, topRight,
        botLeft, botRight,
        yTop, yJudge, yBot
      };
    }

    projectTime(dtAhead, geom) {
      const approach = Math.max(0.45, 2.38 - this.noteSpeed * 0.155);
      const u = 1 - dtAhead / approach;
      if (u < -0.02 || u > 1.18) return null;
      const persp = u <= 1
        ? Math.pow(Math.max(0, u), 2.85)
        : 1 + (u - 1) * 2.85;
      const y = geom.yTop + (geom.yJudge - geom.yTop) * persp;
      const left = geom.topLeft + (geom.botLeft - geom.topLeft) * persp;
      const right = geom.topRight + (geom.botRight - geom.topRight) * persp;
      const scale = Math.max(0.11, (right - left) / Math.max(1, geom.botRight - geom.botLeft));
      return { y, scale, left, right, persp };
    }

    drawSkinSprite(ctx, name, dx, dy, dw, dh) {
      if (!this.skinReady) return false;
      const sp = this.skinSprites.get(name);
      if (!sp) return false;
      ctx.drawImage(this.skinImg, sp.x, sp.y, sp.w, sp.h, dx, dy, dw, dh);
      return true;
    }

    drawParticleSprite(ctx, rect, cx, cy, dw, dh, rot = 0, alpha = 1) {
      if (!this.partReady || !rect || alpha <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.translate(cx, cy);
      if (rot) ctx.rotate(rot);
      ctx.drawImage(this.partImg, rect[0], rect[1], rect[2], rect[3], -dw * 0.5, -dh * 0.5, dw, dh);
      ctx.restore();
    }

    drawNoteBar(ctx, p, lane, width, style, flickDir = null, isTrace = false) {
      const span = p.right - p.left;
      const nx = p.left + (span * lane) / 12;
      const nw = Math.max(10, (span * width) / 12);

      // Authentic Project SEKAI 3-Slice Note & Trace Texture Rendering
      const colorName =
        style === "gold" || style === "goldFlick" ? "Yellow" :
        style === "flick" ? "Red" :
        style === "slide" || isTrace ? "Green" : "Cyan";

      const prefix = isTrace ? `Sekai Trace Note ${colorName}` : `Sekai Note ${colorName}`;
      const spL = this.skinReady ? this.skinSprites.get(`${prefix} Left`) : null;
      const spM = this.skinReady ? this.skinSprites.get(`${prefix} Middle`) : null;
      const spR = this.skinReady ? this.skinSprites.get(`${prefix} Right`) : null;

      // Bold authentic Project SEKAI proportions: chunky notes & centered 3D Trace Diamond!
      const nh = Math.max(isTrace ? 16 : 20, (isTrace ? 56 : 72) * p.scale);
      const padX = Math.max(3.0, (isTrace ? 11.5 : 14.0) * p.scale);
      const drawX = nx - padX;
      const drawW = nw + padX * 2;
      const drawY = p.y - nh * 0.5;

      if (spL && spM && spR) {
        const capW = Math.min(drawW * 0.44, nh * (spL.w / spL.h));
        const midW = Math.max(0, drawW - capW * 2);
        ctx.drawImage(this.skinImg, spL.x, spL.y, spL.w, spL.h, drawX, drawY, capW + 0.6, nh);
        if (midW > 0.4) {
          ctx.drawImage(this.skinImg, spM.x, spM.y, spM.w, spM.h, drawX + capW, drawY, midW + 0.6, nh);
        }
        ctx.drawImage(this.skinImg, spR.x, spR.y, spR.w, spR.h, drawX + capW + midW, drawY, capW + 0.6, nh);
      } else {
        const fill = colorName === "Yellow" ? "#FFD95A" : colorName === "Red" ? "#FF5CA8" : colorName === "Green" ? "#34F5B8" : "#3BE8FF";
        const vh = Math.max(5, 16 * p.scale);
        ctx.fillStyle = fill;
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = Math.max(1, 1.8 * p.scale);
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(nx, p.y - vh * 0.5, nw, vh, 4 * p.scale);
        else ctx.rect(nx, p.y - vh * 0.5, nw, vh);
        ctx.fill();
        ctx.stroke();
      }

      // Centered 3D Trace Diamond (`Sekai Trace Diamond Green / Red / Yellow`)
      if (isTrace) {
        const tdCol = colorName === "Yellow" ? "Yellow" : colorName === "Red" ? "Red" : "Green";
        const tdSz = Math.max(17, 42 * p.scale);
        const cx = nx + nw * 0.5;
        this.drawSkinSprite(ctx, `Sekai Trace Diamond ${tdCol}`, cx - tdSz * 0.5, p.y - tdSz * 0.5, tdSz, tdSz);
      }

      // Authentic Project SEKAI 3D Directional Flick Arrow (▲ Up, ↖ Left, ↗ Right)
      // Sits tightly flush over the note bar & glides smoothly along its directional vector!
      if (flickDir) {
        const arrowCol = (style === "goldFlick" || style === "gold") ? "Yellow" : "Red";
        const sizeTier = Math.max(1, Math.min(6, Math.round(width)));
        const isDiag = flickDir === "left" || flickDir === "right";
        const arrowName = isDiag
          ? `Sekai Flick Arrow ${arrowCol} Up Left ${sizeTier}`
          : `Sekai Flick Arrow ${arrowCol} Up ${sizeTier}`;
        const spA = this.skinReady ? this.skinSprites.get(arrowName) : null;

        const cx = nx + nw * 0.5;
        // Authentic Project SEKAI repeating directional swipe-glide animation!
        const phase = ((this.elapsed * 2.15) % 1 + 1) % 1;
        const glide = Math.sin(phase * Math.PI * 0.5) * 15 * p.scale;
        const dxGlide = flickDir === "left" ? -glide * 0.48 : flickDir === "right" ? glide * 0.48 : 0;
        const dyGlide = -glide * (isDiag ? 0.86 : 1.0);
        const arrowAlpha = phase > 0.78 ? Math.max(0.32, 1 - ((phase - 0.78) / 0.22) * 0.68) : 1.0;

        if (spA) {
          // Proportional authentic PRSK arrow sizing (matches note width nicely from 1-lane to 12-lane!)
          const aw = Math.max(28 * p.scale, Math.min(nw * 1.04, (spA.w * 0.90) * p.scale));
          const ah = aw * (spA.h / spA.w);
          const ay = p.y - nh * 0.14 - ah * 0.88;
          ctx.save();
          ctx.globalAlpha = arrowAlpha;
          ctx.translate(cx + dxGlide, ay + ah * 0.5 + dyGlide);
          if (flickDir === "right") ctx.scale(-1, 1);
          ctx.drawImage(this.skinImg, spA.x, spA.y, spA.w, spA.h, -aw * 0.5, -ah * 0.5, aw, ah);
          ctx.restore();
        } else {
          const ch = Math.max(9, 20 * p.scale);
          const tilt = flickDir === "left" ? -ch * 0.55 : flickDir === "right" ? ch * 0.55 : 0;
          ctx.save();
          ctx.globalAlpha = arrowAlpha;
          ctx.beginPath();
          ctx.moveTo(cx + dxGlide + tilt, p.y - nh * 0.2 - ch + dyGlide);
          ctx.lineTo(cx + dxGlide + ch * 0.78, p.y - nh * 0.2 + dyGlide);
          ctx.lineTo(cx + dxGlide - ch * 0.78, p.y - nh * 0.2 + dyGlide);
          ctx.closePath();
          ctx.fillStyle = arrowCol === "Yellow" ? "#FFE47A" : "#FF7AB8";
          ctx.fill();
          ctx.restore();
        }
      }
    }

    drawCurvedSlide(ctx, s, geom, approach) {
      const anchors = s.anchors;
      const isCrit = Boolean(s.critical);
      const isActivePlayable = Boolean(s.active);
      const isHeld = isActivePlayable && Boolean(s.holding);
      const isDropped = isActivePlayable && s.started && !s.holding;
      const clipAtJudge = isActivePlayable && s.started;

      // Adaptively subdivided left/right polygon along anchor ease curves (100% smooth, zero kinks!)
      const leftPts = [];
      const rightPts = [];

      for (let i = 0; i < anchors.length - 1; i++) {
        const a = anchors[i];
        const b = anchors[i + 1];
        const segStart = Math.max(a.time, clipAtJudge ? this.elapsed : a.time);
        const segEnd = Math.min(b.time, this.elapsed + approach);
        if (segEnd <= segStart) continue;

        const slices = Math.max(14, Math.min(36, Math.ceil((segEnd - segStart) * 44)));
        const totalSpan = Math.max(0.0001, b.time - a.time);

        for (let k = (leftPts.length === 0 ? 0 : 1); k <= slices; k++) {
          const tt = segStart + ((segEnd - segStart) * k) / slices;
          const p = this.projectTime(tt - this.elapsed, geom);
          if (!p) continue;

          let f = (tt - a.time) / totalSpan;
          if (a.ease === "in") f = f * f;
          else if (a.ease === "out") f = 1 - (1 - f) * (1 - f);
          const lane = a.lane + (b.lane - a.lane) * f;
          const width = a.width + (b.width - a.width) * f;
          const sp = p.right - p.left;
          const inset = 3.2 * p.scale;

          leftPts.push({ x: p.left + (sp * lane) / 12 + inset, y: p.y });
          rightPts.push({ x: p.left + (sp * (lane + width)) / 12 - inset, y: p.y });
        }
      }

      if (leftPts.length >= 2) {
        const pulse = isHeld ? (0.90 + Math.sin(this.elapsed * 24) * 0.10) : 1.0;
        const opacityMul = !isActivePlayable ? 0.44 : isDropped ? 0.50 : isHeld ? 1.05 : 0.86;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(leftPts[0].x, leftPts[0].y);
        for (let i = 1; i < leftPts.length; i++) ctx.lineTo(leftPts[i].x, leftPts[i].y);
        for (let i = rightPts.length - 1; i >= 0; i--) ctx.lineTo(rightPts[i].x, rightPts[i].y);
        ctx.closePath();

        // Translucent Glassy Project SEKAI Slide Ribbon (soft feathered luminosity, zero flat cartoon walls!)
        const yMin = Math.min(leftPts[0].y, leftPts[leftPts.length - 1].y);
        const yMax = Math.max(leftPts[0].y, leftPts[leftPts.length - 1].y);
        const grad = ctx.createLinearGradient(0, yMin, 0, yMax);
        if (isCrit) {
          grad.addColorStop(0,   `rgba(255, 224, 96, ${(0.22 * opacityMul * pulse).toFixed(3)})`);
          grad.addColorStop(0.5, `rgba(255, 240, 148, ${(0.56 * opacityMul * pulse).toFixed(3)})`);
          grad.addColorStop(1,   `rgba(255, 218, 86, ${(0.64 * opacityMul * pulse).toFixed(3)})`);
        } else {
          grad.addColorStop(0,   `rgba(46, 232, 178, ${(0.22 * opacityMul * pulse).toFixed(3)})`);
          grad.addColorStop(0.5, `rgba(104, 255, 214, ${(0.54 * opacityMul * pulse).toFixed(3)})`);
          grad.addColorStop(1,   `rgba(56, 244, 188, ${(0.62 * opacityMul * pulse).toFixed(3)})`);
        }
        ctx.fillStyle = grad;
        ctx.fill();

        // Inner luminous center sheen + delicate feathered outer glow rails (NOT heavy opaque white strokes!)
        if (isHeld) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          ctx.fillStyle = isCrit ? "rgba(255, 236, 130, 0.22)" : "rgba(110, 255, 215, 0.20)";
          ctx.fill();
          ctx.restore();
        }

        ctx.strokeStyle = isCrit
          ? `rgba(255, 248, 196, ${(0.58 * opacityMul).toFixed(3)})`
          : `rgba(180, 255, 234, ${(0.55 * opacityMul).toFixed(3)})`;
        ctx.lineWidth = isHeld ? 1.6 : 1.15;
        ctx.beginPath();
        ctx.moveTo(leftPts[0].x, leftPts[0].y);
        for (let i = 1; i < leftPts.length; i++) ctx.lineTo(leftPts[i].x, leftPts[i].y);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(rightPts[0].x, rightPts[0].y);
        for (let i = 1; i < rightPts.length; i++) ctx.lineTo(rightPts[i].x, rightPts[i].y);
        ctx.stroke();
        ctx.restore();
      }

      if (!isActivePlayable) return;

      // Real 3D Faceted Project SEKAI Relay Diamonds (`Sekai Diamond Green / Yellow`)
      // Drawn cleanly on BOTH explicit anchor ticks AND curve-attached `attach` ticks!
      for (const tk of s.ticks) {
        if (tk.hit || tk.missed) continue;
        const p = this.projectTime(tk.time - this.elapsed, geom);
        if (!p) continue;
        if (tk.trace) {
          this.drawNoteBar(ctx, p, tk.lane, tk.width, tk.critical ? "gold" : "slide", null, true);
        } else {
          const cx = p.left + ((p.right - p.left) * (tk.lane + tk.width * 0.5)) / 12;
          const ds = Math.max(16, 44 * p.scale);
          const diaName = tk.critical ? "Sekai Diamond Yellow" : "Sekai Diamond Green";
          this.drawSkinSprite(ctx, diaName, cx - ds * 0.5, p.y - ds * 0.5, ds, ds);
        }
      }

      // Slide Start Cap (hidden if `startType === "ignore"`!) & Slide End Cap (supports `endCritical`, `endFlick`, `trace`, or hidden `ignore`!)
      const start = anchors[0];
      const end = anchors[anchors.length - 1];
      if (!s.started && s.startType !== "ignore") {
        const ps = this.projectTime(start.time - this.elapsed, geom);
        if (ps) this.drawNoteBar(ctx, ps, start.lane, start.width, isCrit ? "gold" : "slide", null, s.startType === "trace");
      }
      if (s.endType !== "ignore") {
        const pe = this.projectTime(end.time - this.elapsed, geom);
        if (pe) {
          const endCrit = Boolean(s.endCritical);
          const endStyle = s.endFlick ? (endCrit ? "goldFlick" : "flick") : (endCrit ? "gold" : "slide");
          this.drawNoteBar(ctx, pe, end.lane, end.width, endStyle, s.endFlick, s.endType === "trace");
        }
      }

      // LIVE SLIDING CAP + VERTICAL SLOT HOLD BEAM + PULSING HOLD AURA ON JUDGEMENT BAR
      if (isHeld && this.elapsed <= end.time) {
        const curPos = this.evalSlidePosAt(s, this.elapsed);
        const span = geom.botRight - geom.botLeft;
        const sx = geom.botLeft + (span * curPos.lane) / 12;
        const sw = (span * curPos.width) / 12;
        const cx = sx + sw * 0.5;
        const pulse = 1.0 + Math.sin(this.elapsed * 26) * 0.12;

        // Vertical glowing hold light column rising from Judgement Bar
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.55;
        this.drawSkinSprite(
          ctx,
          isCrit ? "Sekai Slot Glow Yellow Slider Hold" : "Sekai Slot Glow Green Slider Hold",
          sx,
          geom.yJudge - 135,
          sw,
          135
        );
        ctx.restore();

        // Sliding 3-slice Green/Yellow Note Cap right inside the Purple Judgement Bar
        const pNow = { y: geom.yJudge, scale: 1.0, left: geom.botLeft, right: geom.botRight, persp: 1.0 };
        this.drawNoteBar(ctx, pNow, curPos.lane, curPos.width, isCrit ? "gold" : "slide");

        const orbSize = 118 * pulse;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        this.drawParticleSprite(
          ctx,
          isCrit ? PARTICLE_RECTS.holdGoldOrb : PARTICLE_RECTS.holdGreenOrb,
          cx,
          geom.yJudge,
          orbSize,
          orbSize * 0.72,
          0,
          0.90
        );
        this.drawParticleSprite(
          ctx,
          isCrit ? PARTICLE_RECTS.goldOutline : PARTICLE_RECTS.greenOutline,
          cx,
          geom.yJudge,
          86 * (1.2 - (pulse - 1)),
          58 * (1.2 - (pulse - 1)),
          0,
          0.65
        );
        ctx.restore();
      }
    }

    renderHitEffects(ctx, geom) {
      if (!this.slotFlashes.length && !this.hitEffects.length && !this.particles.length) return;
      const span = geom.botRight - geom.botLeft;

      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      // 1. Exact-Width Judgement Slot Flashes & Upward Light Beams (`Sekai Slot ...` + `Sekai Slot Glow ...`)
      for (const sf of this.slotFlashes) {
        const alpha = Math.max(0, sf.life);
        const sx = geom.botLeft + (span * sf.lane) / 12;
        const sw = (span * sf.width) / 12;
        const slotColor =
          sf.theme === "gold" || sf.theme === "goldFlick" ? "Yellow" :
          sf.theme === "flick" ? "Red" :
          sf.theme === "green" ? "Green" : "Cyan";

        // Vertical Slot Glow Beam rising upward from Judgement Bar
        const beamH = (sf.theme === "gold" || sf.theme === "goldFlick" ? 210 : 148) * (0.65 + 0.35 * (1 - alpha));
        const glowName = sf.theme === "goldFlick" ? "Sekai Slot Glow Yellow Flick" : `Sekai Slot Glow ${slotColor}`;
        ctx.save();
        ctx.globalAlpha = alpha * 0.72;
        if (!this.drawSkinSprite(ctx, glowName, sx, geom.yJudge - beamH, sw, beamH)) {
          const g = ctx.createLinearGradient(0, geom.yJudge - beamH, 0, geom.yJudge);
          g.addColorStop(0, "rgba(124,242,255,0)");
          g.addColorStop(1, "rgba(124,242,255,0.5)");
          ctx.fillStyle = g;
          ctx.fillRect(sx, geom.yJudge - beamH, sw, beamH);
        }
        // Impact Slot Pad right on Judgement Bar
        ctx.globalAlpha = alpha * 0.92;
        this.drawSkinSprite(ctx, `Sekai Slot ${slotColor}`, sx - 6, geom.yJudge - 22, sw + 12, 44);
        ctx.restore();
      }

      // 2. Signature Project SEKAI Diamond Shockwaves, Rings & Flick Upward Spear Lances
      for (const ef of this.hitEffects) {
        const u = Math.max(0, Math.min(1, ef.t / ef.dur));
        const easeOut = 1 - Math.pow(1 - u, 3);
        const alpha = Math.pow(1 - u, 1.45);

        if (ef.kind === "flickLance") {
          const lanceRect = ef.theme === "gold" ? PARTICLE_RECTS.flickLanceGold : PARTICLE_RECTS.flickLanceRed;
          const tilt = ef.flickDir === "left" ? -0.34 : ef.flickDir === "right" ? 0.34 : 0;
          const rise = 26 + easeOut * 145;
          const lw = 74 * (1 - u * 0.25);
          const lh = 225 * (0.72 + easeOut * 0.55);
          ctx.save();
          ctx.translate(ef.x, ef.y);
          ctx.rotate(tilt);
          this.drawParticleSprite(ctx, PARTICLE_RECTS.flickFlare, 0, -14, 128 * (0.6 + easeOut * 0.7), 90 * (0.6 + easeOut * 0.5), 0, alpha * 0.85);
          this.drawParticleSprite(ctx, lanceRect, 0, -rise, lw, lh, 0, alpha * 0.96);
          ctx.restore();
          continue;
        }

        const isTick = ef.kind === "tick";
        const baseSz = isTick ? 78 : Math.min(215, Math.max(136, ef.widthPx * 1.25));
        const ringSz = baseSz * (0.45 + easeOut * 1.15);
        const diaSz = baseSz * (0.35 + easeOut * 1.38);

        let ringRect = PARTICLE_RECTS.cyanRing;
        let diaRect = PARTICLE_RECTS.cyanDiamond;
        let outRect = PARTICLE_RECTS.cyanOutline;

        if (ef.theme === "gold" || ef.theme === "goldFlick") {
          ringRect = PARTICLE_RECTS.goldRing;
          diaRect = PARTICLE_RECTS.goldDiamond;
          outRect = PARTICLE_RECTS.goldOutline;
        } else if (ef.theme === "flick") {
          ringRect = PARTICLE_RECTS.pinkRing;
          diaRect = PARTICLE_RECTS.pinkDiamond;
          outRect = PARTICLE_RECTS.pinkTall;
        } else if (ef.theme === "green") {
          ringRect = PARTICLE_RECTS.greenRing;
          diaRect = PARTICLE_RECTS.greenDiamond;
          outRect = PARTICLE_RECTS.greenOutline;
        }

        // Soft glowing circular ring compressed slightly for 3D perspective on the Judgement Bar
        this.drawParticleSprite(ctx, ringRect, ef.x, ef.y, ringSz, ringSz * 0.68, 0, alpha * 0.85);
        // Crisp Project SEKAI Faceted Diamond Flash!
        this.drawParticleSprite(ctx, diaRect, ef.x, ef.y - 4, diaSz * 0.86, diaSz * 0.96, 0, alpha * 0.95);
        // Fast outer diamond ripple outline
        this.drawParticleSprite(ctx, outRect, ef.x, ef.y, diaSz * 1.24, diaSz * 0.84, 0, alpha * 0.62);
      }

      // 3. Rotating Translucent Diamond & 4-Point Star Sparkles
      for (const pt of this.particles) {
        const sz = pt.size * (0.45 + pt.life * 0.65);
        this.drawParticleSprite(ctx, pt.rect, pt.x, pt.y, sz, sz, pt.rot, pt.life * 0.95);
      }

      ctx.restore();
    }

    render() {
      const ctx = this.ctx;
      if (!ctx || !this.chart) return;
      const vv = window.visualViewport;
      const w = Math.round((vv && vv.width) || window.innerWidth);
      const h = Math.round((vv && vv.height) || window.innerHeight);
      ctx.clearRect(0, 0, w, h);

      const geom = this.getHighwayGeom(w, h);
      const extFactor = (geom.yBot - geom.yTop) / Math.max(1, geom.yJudge - geom.yTop);
      const extLeft = geom.topLeft + (geom.botLeft - geom.topLeft) * extFactor;
      const extRight = geom.topRight + (geom.botRight - geom.topRight) * extFactor;

      // 1. Dark Translucent Stage Backing Trapezoid (keeps notes ultra-crisp over bright 25-ji character BG!)
      const hwGrad = ctx.createLinearGradient(0, geom.yTop, 0, geom.yBot);
      hwGrad.addColorStop(0, "rgba(10, 8, 22, 0.08)");
      hwGrad.addColorStop(0.14, "rgba(10, 8, 22, 0.68)");
      hwGrad.addColorStop(0.75, "rgba(8, 6, 20, 0.82)");
      hwGrad.addColorStop(1, "rgba(8, 6, 20, 0.62)");

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(geom.topLeft, geom.yTop);
      ctx.lineTo(geom.topRight, geom.yTop);
      ctx.lineTo(extRight, geom.yBot);
      ctx.lineTo(extLeft, geom.yBot);
      ctx.closePath();
      ctx.fillStyle = hwGrad;
      ctx.fill();

      // 2. Official Project SEKAI Stage Texture (`Sekai Stage` — Authentic Purple Judgement Bar + Rails!)
      if (!this.drawSkinSprite(ctx, "Sekai Stage", geom.stageX, geom.stageY, geom.stageW, geom.stageH)) {
        for (let i = 0; i <= 6; i++) {
          const tx = geom.topLeft + ((geom.topRight - geom.topLeft) * i) / 6;
          const bx = extLeft + ((extRight - extLeft) * i) / 6;
          ctx.beginPath();
          ctx.moveTo(tx, geom.yTop);
          ctx.lineTo(bx, geom.yBot);
          ctx.strokeStyle = (i === 0 || i === 6) ? "rgba(155, 138, 255, 0.8)" : "rgba(255, 255, 255, 0.16)";
          ctx.lineWidth = (i === 0 || i === 6) ? 2.4 : 1.0;
          ctx.stroke();
        }
      }

      // 3. Active Column Press Beams (6 visual columns S D F J K L)
      for (let i = 0; i < 6; i++) {
        const fl = this.colFlash[i];
        if (fl <= 0.02) continue;
        const tl = geom.topLeft + ((geom.topRight - geom.topLeft) * i) / 6;
        const tr = geom.topLeft + ((geom.topRight - geom.topLeft) * (i + 1)) / 6;
        const bl = geom.botLeft + ((geom.botRight - geom.botLeft) * i) / 6;
        const br = geom.botLeft + ((geom.botRight - geom.botLeft) * (i + 1)) / 6;
        const lg = ctx.createLinearGradient(0, geom.yTop, 0, geom.yJudge);
        lg.addColorStop(0, "rgba(130, 215, 255, 0)");
        lg.addColorStop(0.55, `rgba(130, 215, 255, ${(fl * 0.08).toFixed(3)})`);
        lg.addColorStop(1, `rgba(165, 232, 255, ${(fl * 0.28).toFixed(3)})`);
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(tl, geom.yTop);
        ctx.lineTo(tr, geom.yTop);
        ctx.lineTo(br, geom.yJudge);
        ctx.lineTo(bl, geom.yJudge);
        ctx.closePath();
        ctx.fill();
      }

      // 4. Subtle Key Cap Labels below the Purple Judgement Bar (hidden on touch/mobile so playfield looks 1:1 like phone!)
      const isTouch = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
      if (!isTouch && h > 520) {
        const colBotW = (geom.botRight - geom.botLeft) / 6;
        ctx.font = "700 13px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (let i = 0; i < 6; i++) {
          const kx = geom.botLeft + colBotW * (i + 0.5);
          const ky = geom.yJudge + 38;
          ctx.fillStyle = this.colHeld[i] ? "#8CEEFF" : "rgba(255, 255, 255, 0.52)";
          ctx.fillText(LANE_LABELS[i], kx, ky);
        }
      }

      const approach = Math.max(0.45, 2.38 - this.noteSpeed * 0.155);

      // 5. Simultaneous-Note Luminous White Connector Lines (`#SIMULTANEOUS_CONNECTION_CYAN`)
      for (const sl of this.chart.simLines) {
        const dtA = sl.time - this.elapsed;
        if (dtA < -0.02 || dtA > approach) continue;
        const p = this.projectTime(dtA, geom);
        if (!p) continue;
        const span = p.right - p.left;
        const x1 = p.left + (span * sl.left) / 12;
        const x2 = p.left + (span * sl.right) / 12;
        const lh = Math.max(4, 14 * p.scale);
        if (!this.drawSkinSprite(ctx, "#SIMULTANEOUS_CONNECTION_CYAN", x1, p.y - lh * 0.5, Math.max(2, x2 - x1), lh)) {
          ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
          ctx.lineWidth = Math.max(1.2, 2.4 * p.scale);
          ctx.beginPath();
          ctx.moveTo(x1, p.y);
          ctx.lineTo(x2, p.y);
          ctx.stroke();
        }
      }

      // 6. Seamless Curved Slide Ribbons (Passive Channel 9 Guides FIRST, then Active Slides on top!)
      for (const s of this.chart.slides) {
        if (s.completed || s.active) continue;
        if (s.startTime - this.elapsed > approach || s.endTime - this.elapsed < -0.2) continue;
        this.drawCurvedSlide(ctx, s, geom, approach);
      }
      for (const s of this.chart.slides) {
        if (s.completed || !s.active) continue;
        if (s.startTime - this.elapsed > approach || s.endTime - this.elapsed < -0.2) continue;
        this.drawCurvedSlide(ctx, s, geom, approach);
      }

      // 7. Variable-Width 3-Slice Notes (Cyan Taps, Gold Criticals, Trace Notes, Pink/Gold Directional Flicks)
      for (const n of this.chart.taps) {
        if (n.hit || n.missed) continue;
        const dtA = n.time - this.elapsed;
        if (dtA < -0.18 || dtA > approach) continue;
        const p = this.projectTime(dtA, geom);
        if (!p) continue;
        const style = n.flick
          ? (n.critical ? "goldFlick" : "flick")
          : (n.critical ? "gold" : (n.trace ? "slide" : "tap"));
        this.drawNoteBar(ctx, p, n.lane, n.width, style, n.flick, Boolean(n.trace));
      }

      // 8. Official Project SEKAI Layered Additive Hit Animations (Diamond Shockwaves + Flick Lances + Stars!)
      this.renderHitEffects(ctx, geom);

      // 9. Lead-In Countdown ("3 · 2 · 1") OR Authentic Project SEKAI Iridescent Judgement Text
      if (this.elapsed < 0) {
        const sec = Math.ceil(-this.elapsed);
        ctx.save();
        ctx.font = "800 58px 'Shippori Mincho', serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#FFFFFF";
        ctx.shadowBlur = 24;
        ctx.shadowColor = "#7CF2FF";
        ctx.fillText(sec > 0 ? String(sec) : "LIVE!", w * 0.5, h * 0.46);
        ctx.restore();
      } else if (this.judgePopup.timer > 0) {
        const j = this.judgePopup;
        const age = j.maxTimer - j.timer;
        const popScale = age < 0.07 ? (0.76 + (age / 0.07) * 0.36) : Math.max(1.0, 1.12 - (age - 0.07) * 0.9);
        const fade = Math.min(1, j.timer * 3.8);

        ctx.save();
        ctx.translate(w * 0.5, geom.yJudge - 88);
        ctx.scale(popScale, popScale);
        ctx.globalAlpha = fade;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        // Micro FAST / LATE tag above judgement for manual play
        if (j.timing) {
          ctx.font = "800 12px 'JetBrains Mono', monospace";
          ctx.fillStyle = j.timing === "FAST" ? "#7AD7FF" : "#FF96B8";
          ctx.strokeStyle = "rgba(16, 12, 32, 0.92)";
          ctx.lineWidth = 3;
          ctx.strokeText(j.timing, 0, -28);
          ctx.fillText(j.timing, 0, -28);
        }

        ctx.font = "900 italic 35px 'Inter', sans-serif";
        ctx.strokeStyle = "rgba(18, 12, 36, 0.92)";
        ctx.lineWidth = 5.5;
        ctx.lineJoin = "round";
        ctx.strokeText(j.text, 0, 0);

        if (j.kind === "perfect") {
          // Signature Project SEKAI Iridescent Cyan -> Violet -> Gold PERFECT Gradient!
          const pg = ctx.createLinearGradient(-72, -16, 72, 16);
          pg.addColorStop(0.0, "#7CF7FF");
          pg.addColorStop(0.35, "#FFFFFF");
          pg.addColorStop(0.68, "#FFB3EC");
          pg.addColorStop(1.0, "#FFF199");
          ctx.fillStyle = pg;
          ctx.shadowBlur = 18;
          ctx.shadowColor = "rgba(124, 247, 255, 0.78)";
        } else {
          const jCol =
            j.kind === "great" ? "#FF84CE" :
            j.kind === "good"  ? "#6BB7FF" :
            j.kind === "bad"   ? "#B58BFF" : "#9FA8BC";
          ctx.fillStyle = jCol;
          ctx.shadowBlur = 14;
          ctx.shadowColor = jCol;
        }
        ctx.fillText(j.text, 0, 0);
        ctx.restore();
      }

      ctx.restore();
    }
  }

  window.SekaiRhythmLive = SekaiRhythmLive;
})();
