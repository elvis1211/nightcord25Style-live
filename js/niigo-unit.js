/**
 * ============================================================
 *  25時、ナイトコードで。— PROJECT SEKAI 5-MEMBER UNIT BUILDER
 *  • Authentic in-game 5-card deck (Leader / Sub-Leader / Total Power)
 *  • 5 Saveable Unit Presets (01–05) in localStorage + Auto Recommend
 *  • Complete 267-Card Catalog (Launch 2020 -> Latest 2026: 25-ji + Empty SEKAI VS)
 *  • In-Game Card Picker Modal with Character / Rarity / Attribute / Search / Trained Toggle
 *  • 1-Click "Set as Stage BG" for any of the 267 official cards!
 * ============================================================
 */
(function () {
  const ASSETS = "https://storage.sekai.best/sekai-jp-assets";
  const STORAGE_KEY = "niigo_sekai_units_v1";

  const CHAR_META = {
    17: { name: "Kanade", jp: "宵崎 奏", short: "奏", color: "#BB6688", icon: "assets/members/kanade.webp" },
    18: { name: "Mafuyu", jp: "朝比奈 まふゆ", short: "まふゆ", color: "#8888CC", icon: "assets/members/mafuyu.webp" },
    19: { name: "Ena", jp: "東雲 絵名", short: "絵名", color: "#CCAA88", icon: "assets/members/ena.webp" },
    20: { name: "Mizuki", jp: "暁山 瑞希", short: "瑞希", color: "#DDAACC", icon: "assets/members/mizuki.webp" },
    21: { name: "Miku", jp: "初音ミク", short: "ミク", color: "#33CCBB", icon: "assets/members/miku.webp" },
    22: { name: "Rin", jp: "鏡音リン", short: "リン", color: "#FFCC11", icon: "assets/members/miku.webp" },
    23: { name: "Len", jp: "鏡音レン", short: "レン", color: "#FFEE11", icon: "assets/members/miku.webp" },
    24: { name: "Luka", jp: "巡音ルカ", short: "ルカ", color: "#FFBBCC", icon: "assets/members/miku.webp" },
    25: { name: "MEIKO", jp: "MEIKO", short: "MEIKO", color: "#DD4444", icon: "assets/members/miku.webp" },
    26: { name: "KAITO", jp: "KAITO", short: "KAITO", color: "#3366CC", icon: "assets/members/miku.webp" }
  };

  const ATTR_META = {
    mysterious: { label: "Mysterious", color: "#8B54D9", img: "assets/sekai-ui/icon_attribute_mysterious.png" },
    cute:       { label: "Cute",       color: "#FF5E9C", img: "assets/sekai-ui/icon_attribute_cute.png" },
    cool:       { label: "Cool",       color: "#3E92F5", img: "assets/sekai-ui/icon_attribute_cool.png" },
    pure:       { label: "Pure",       color: "#36C26B", img: "assets/sekai-ui/icon_attribute_pure.png" },
    happy:      { label: "Happy",      color: "#FF922B", img: "assets/sekai-ui/icon_attribute_happy.png" }
  };

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  function cardThumbUrl(card, trained) {
    const suffix = (card.trOnly || (trained && card.tr)) ? "after_training" : "normal";
    return `${ASSETS}/thumbnail/chara/${card.ab}_${suffix}.webp`;
  }

  function cardCutoutUrl(card, trained) {
    const suffix = (card.trOnly || (trained && card.tr)) ? "after_training" : "normal";
    return `${ASSETS}/character/member_cutout/${card.ab}/${suffix}.webp`;
  }

  function cardArtUrl(card, trained, hiRes = false) {
    const suffix = (card.trOnly || (trained && card.tr)) ? "after_training" : "normal";
    const folder = hiRes ? "member" : "member_small";
    return `${ASSETS}/character/${folder}/${card.ab}/card_${suffix}.webp`;
  }

  function renderStarsHtml(rarity, isTrained = true) {
    if (rarity === "b") {
      return `<img class="sk-star-bd-img" src="assets/sekai-ui/rarity_birthday.png" alt="Birthday" draggable="false" />`;
    }
    const n = parseInt(rarity, 10) || 1;
    const starSrc = (isTrained && n >= 3)
      ? "assets/sekai-ui/rarity_star_afterTraining.png"
      : "assets/sekai-ui/rarity_star_normal.png";
    return Array.from({ length: n }, () => `<img class="sk-star-img" src="${starSrc}" alt="★" draggable="false" />`).join("");
  }

  class SekaiUnitBuilder {
    constructor(opts = {}) {
      this.cards = Array.isArray(window.NIIGO_CARDS) ? window.NIIGO_CARDS : [];
      this.cardById = new Map(this.cards.map((c) => [c.id, c]));
      this.onSetStageBg = opts.onSetStageBg || null;
      this.onChime = opts.onChime || (() => {});
      this.onToast = opts.onToast || (() => {});

      this.activeUnitIdx = 0; // 0..4 (Unit 01..05)
      this.trained = true;
      this.selectedSlot = 0;
      this.pickerSlot = 0;
      this.pickerOpen = false;
      this.filters = { char: "all", rarity: "all", attr: "all", q: "" };
      this.units = this.loadUnits();
    }

    buildDefaultUnits() {
      const findId = (id, fallbackChar) => {
        if (this.cardById.has(id)) return id;
        const found = this.cards.find((c) => c.c === fallbackChar && c.r === "4") || this.cards.find((c) => c.c === fallbackChar);
        return found ? found.id : (this.cards[0] ? this.cards[0].id : 0);
      };
      const vs4 = this.cards.find((c) => c.c >= 21 && c.r === "4") || this.cards.find((c) => c.c >= 21);
      const u1 = [
        findId(949, 17),  // Kanade BloomFes
        findId(511, 18),  // Mafuyu Piano
        findId(1039, 19), // Ena Ena5
        findId(1040, 20), // Mizuki Ena5
        vs4 ? vs4.id : findId(1491, 24)
      ];
      // Build 4 more varied presets using newest & iconic 4* cards
      const presets = [u1];
      for (let p = 1; p < 5; p++) {
        const pick = [];
        const chars = [18, 17, 20, 19, 21 + (p % 5)];
        for (const ch of chars) {
          const pool = this.cards.filter((c) => c.c === ch && (c.r === "4" || c.r === "b" || c.r === "3"));
          const chosen = pool[p % Math.max(1, pool.length)] || this.cards.find((c) => c.c === ch) || this.cards[0];
          if (chosen) pick.push(chosen.id);
        }
        presets.push(pick.slice(0, 5));
      }
      return presets;
    }

    loadUnits() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length === 5 && parsed.every((u) => Array.isArray(u) && u.length === 5)) {
            // Ensure every saved ID exists in current catalog
            const valid = parsed.every((u) => u.every((id) => this.cardById.has(id)));
            if (valid) return parsed;
          }
        }
      } catch {}
      return this.buildDefaultUnits();
    }

    saveUnits() {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.units)); } catch {}
    }

    getCurrentDeck() {
      return this.units[this.activeUnitIdx] || this.units[0];
    }

    getLiveSnapshot() {
      const deck = this.getCurrentDeck();
      let power = 0;
      const cards = [];
      for (const id of deck) {
        const c = this.cardById.get(id);
        if (!c) continue;
        power += c.pw || 0;
        const ch = CHAR_META[c.c] || CHAR_META[17];
        cards.push({
          id: c.id,
          title: c.t,
          charJp: ch.jp,
          thumbUrl: cardThumbUrl(c, this.trained),
          cutoutUrl: cardCutoutUrl(c, this.trained)
        });
      }
      return { power: power || 155000, cards };
    }

    init() {
      if (!this.cards.length) return;
      this.bindControls();
      this.renderUnitTabs();
      this.renderDeck();
    }

    bindControls() {
      const autoBtn = document.getElementById("unit-auto-btn");
      if (autoBtn) {
        autoBtn.addEventListener("click", () => {
          this.onChime([587.33, 783.99, 1046.5], 0.14, 0.025);
          this.autoRecommendUnit();
        });
      }

      const trBtn = document.getElementById("unit-trained-toggle");
      if (trBtn) {
        trBtn.addEventListener("click", () => {
          this.trained = !this.trained;
          trBtn.textContent = this.trained ? "特訓後 (TRAINED)" : "特訓前 (NORMAL)";
          trBtn.classList.toggle("is-normal", !this.trained);
          this.onChime([659.25], 0.08, 0.02);
          this.renderDeck();
          if (this.pickerOpen) this.renderPickerGrid();
        });
      }

      const openPickerBtn = document.getElementById("unit-open-picker-btn");
      if (openPickerBtn) {
        openPickerBtn.addEventListener("click", () => this.openPicker(this.selectedSlot));
      }

      const setBgBtn = document.getElementById("unit-set-bg-btn");
      if (setBgBtn) {
        setBgBtn.addEventListener("click", () => {
          const deck = this.getCurrentDeck();
          const card = this.cardById.get(deck[this.selectedSlot]);
          if (!card || typeof this.onSetStageBg !== "function") return;
          this.onSetStageBg(card, cardArtUrl(card, this.trained, true), CHAR_META[card.c]);
        });
      }

      // Picker Modal Close & Backdrop Click
      const modal = document.getElementById("sekai-card-picker");
      const closeBtn = document.getElementById("picker-close-btn");
      if (closeBtn) closeBtn.addEventListener("click", () => this.closePicker());
      if (modal) {
        modal.addEventListener("click", (e) => {
          if (e.target === modal) this.closePicker();
        });
      }

      // Picker Filters
      document.querySelectorAll("#picker-char-filters .pk-pill").forEach((b) => {
        b.addEventListener("click", () => {
          this.filters.char = b.dataset.char || "all";
          document.querySelectorAll("#picker-char-filters .pk-pill").forEach((x) => x.classList.toggle("active", x === b));
          this.renderPickerGrid();
        });
      });

      document.querySelectorAll("#picker-rarity-filters .pk-pill").forEach((b) => {
        b.addEventListener("click", () => {
          this.filters.rarity = b.dataset.rarity || "all";
          document.querySelectorAll("#picker-rarity-filters .pk-pill").forEach((x) => x.classList.toggle("active", x === b));
          this.renderPickerGrid();
        });
      });

      document.querySelectorAll("#picker-attr-filters .pk-pill").forEach((b) => {
        b.addEventListener("click", () => {
          this.filters.attr = b.dataset.attr || "all";
          document.querySelectorAll("#picker-attr-filters .pk-pill").forEach((x) => x.classList.toggle("active", x === b));
          this.renderPickerGrid();
        });
      });

      const searchEl = document.getElementById("picker-search");
      if (searchEl) {
        searchEl.addEventListener("input", (e) => {
          this.filters.q = (e.target.value || "").trim().toLowerCase();
          this.renderPickerGrid();
        });
      }

      const pkTrBtn = document.getElementById("picker-trained-btn");
      if (pkTrBtn) {
        pkTrBtn.addEventListener("click", () => {
          this.trained = !this.trained;
          const mainTr = document.getElementById("unit-trained-toggle");
          if (mainTr) {
            mainTr.textContent = this.trained ? "特訓後 (TRAINED)" : "特訓前 (NORMAL)";
            mainTr.classList.toggle("is-normal", !this.trained);
          }
          pkTrBtn.textContent = this.trained ? "特訓後" : "特訓前";
          this.renderDeck();
          this.renderPickerGrid();
        });
      }

      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && this.pickerOpen) this.closePicker();
      });
    }

    autoRecommendUnit() {
      // Pick 5 random high-rarity cards with 5 distinct characters (Kanade, Mafuyu, Ena, Mizuki + 1 Empty SEKAI VS)
      const vsIds = [21, 22, 23, 24, 25, 26];
      const pickVs = vsIds[Math.floor(Math.random() * vsIds.length)];
      const chars = [17, 18, 19, 20, pickVs].sort(() => Math.random() - 0.5);
      const nextDeck = chars.map((cid) => {
        const pool = this.cards.filter((c) => c.c === cid && (c.r === "4" || c.r === "b"));
        const src = pool.length ? pool : this.cards.filter((c) => c.c === cid);
        return src[Math.floor(Math.random() * src.length)].id;
      });
      this.units[this.activeUnitIdx] = nextDeck;
      this.saveUnits();
      this.renderDeck();
      this.onToast(`おすすめ編成 // Đã tự ghép đội hình 5 thành viên!`);
    }

    renderUnitTabs() {
      const wrap = document.getElementById("unit-slot-tabs");
      if (!wrap) return;
      wrap.innerHTML = "";
      for (let i = 0; i < 5; i++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `unit-num-tab${i === this.activeUnitIdx ? " active" : ""}`;
        btn.innerHTML = `${i === this.activeUnitIdx ? '<span class="unit-main-badge">メイン</span>' : ""}<span>0${i + 1}</span>`;
        btn.addEventListener("click", () => {
          this.activeUnitIdx = i;
          this.onChime([523.25], 0.07, 0.018);
          this.renderUnitTabs();
          this.renderDeck();
        });
        wrap.appendChild(btn);
      }
    }

    renderDeck() {
      const deckEl = document.getElementById("sekai-deck-5");
      if (!deckEl) return;
      const deck = this.getCurrentDeck();
      const totalPower = deck.reduce((sum, id) => {
        const c = this.cardById.get(id);
        return sum + (c ? c.pw : 0);
      }, 0);

      const labelEl = document.getElementById("unit-folder-title");
      if (labelEl) labelEl.textContent = `ユニット0${this.activeUnitIdx + 1}`;
      const powerEl = document.getElementById("unit-total-power");
      if (powerEl) powerEl.textContent = totalPower.toLocaleString("en-US");

      deckEl.innerHTML = "";
      deck.forEach((cardId, slotIdx) => {
        const card = this.cardById.get(cardId);
        if (!card) return;
        const ch = CHAR_META[card.c] || CHAR_META[17];
        const attr = ATTR_META[card.a] || ATTR_META.mysterious;
        const artUrl = cardCutoutUrl(card, this.trained);
        const fallbackUrl = cardArtUrl(card, this.trained, false);

        const slot = document.createElement("button");
        slot.type = "button";
        slot.className = `sk-card-slot rarity-${card.r}${slotIdx === this.selectedSlot ? " is-selected" : ""}`;
        slot.dataset.slot = String(slotIdx);
        slot.title = `${ch.jp} — ${card.t}${card.en ? " (" + card.en + ")" : ""} • Bấm để đổi card`;

        const ribbonHtml =
          slotIdx === 0 ? `<span class="sk-ribbon is-leader">リーダー</span>` :
          slotIdx === 1 ? `<span class="sk-ribbon is-sub">サブリーダー</span>` : "";

        slot.innerHTML = `
          <div class="sk-card-inner">
            <div class="sk-card-art-wrap">
              <img class="sk-card-art" src="${artUrl}" alt="${escapeHtml(card.t)}" loading="lazy" />
            </div>
            <img class="sk-attr-img" src="${attr.img}" alt="${attr.label}" title="${attr.label}" draggable="false" />
            ${ribbonHtml}
            <div class="sk-card-bottom">
              <div class="sk-stars">${renderStarsHtml(card.r, this.trained && Boolean(card.tr))}</div>
              <div class="sk-lv-bar">
                <span class="sk-lv-txt">Lv.${card.lv}</span>
                ${slotIdx === 0 ? `<img class="sk-mastery-img" src="assets/sekai-ui/masterRank_S_5.png" alt="Master Rank 5" draggable="false" />` : ""}
              </div>
            </div>
          </div>
        `;
        const artImg = slot.querySelector(".sk-card-art");
        artImg.addEventListener("error", () => {
          const step = Number(artImg.dataset.fb || "0");
          if (step === 0) {
            artImg.dataset.fb = "1";
            artImg.src = fallbackUrl;
          } else if (step === 1 && card.tr) {
            artImg.dataset.fb = "2";
            artImg.src = cardArtUrl(card, !this.trained, false);
          } else if (step < 3) {
            artImg.dataset.fb = "3";
            artImg.src = ch.icon;
          }
        });

        slot.addEventListener("click", () => {
          this.selectedSlot = slotIdx;
          this.renderDeck();
          this.openPicker(slotIdx);
        });
        deckEl.appendChild(slot);
      });

      this.renderSelectedCardFooter();
    }

    renderSelectedCardFooter() {
      const deck = this.getCurrentDeck();
      const card = this.cardById.get(deck[this.selectedSlot]);
      if (!card) return;
      const ch = CHAR_META[card.c] || CHAR_META[17];
      const attr = ATTR_META[card.a] || ATTR_META.mysterious;
      const nameEl = document.getElementById("unit-sel-name");
      const subEl = document.getElementById("unit-sel-sub");
      if (nameEl) {
        const slotRole = this.selectedSlot === 0 ? "リーダー" : this.selectedSlot === 1 ? "サブリーダー" : `SLOT ${this.selectedSlot + 1}`;
        nameEl.textContent = `[${slotRole}] ${ch.jp} — ${card.t}`;
      }
      if (subEl) {
        const enPart = card.en ? `${card.en} • ` : "";
        subEl.textContent = `${enPart}${attr.label} • Power ${card.pw.toLocaleString("en-US")}`;
      }
    }

    openPicker(slotIdx) {
      this.pickerSlot = slotIdx;
      this.pickerOpen = true;
      const modal = document.getElementById("sekai-card-picker");
      if (!modal) return;
      const slotName = slotIdx === 0 ? "SLOT 1 (リーダー / Leader)" : slotIdx === 1 ? "SLOT 2 (サブリーダー / Sub-Leader)" : `SLOT ${slotIdx + 1}`;
      const titleEl = document.getElementById("picker-slot-label");
      if (titleEl) titleEl.textContent = `メンバー選択 // ${slotName}`;
      const pkTrBtn = document.getElementById("picker-trained-btn");
      if (pkTrBtn) pkTrBtn.textContent = this.trained ? "特訓後" : "特訓前";
      modal.hidden = false;
      this.renderPickerGrid();
    }

    closePicker() {
      this.pickerOpen = false;
      const modal = document.getElementById("sekai-card-picker");
      if (modal) modal.hidden = true;
    }

    equipCardToSlot(card) {
      const deck = this.getCurrentDeck().slice();
      const curSlot = this.pickerSlot;
      // Project SEKAI rule: same character cannot appear twice in one 5-member unit -> swap cleanly!
      const dupIdx = deck.findIndex((id, idx) => {
        if (idx === curSlot) return false;
        const existing = this.cardById.get(id);
        return existing && existing.c === card.c;
      });
      if (dupIdx >= 0) {
        const prevCardId = deck[curSlot];
        deck[curSlot] = card.id;
        deck[dupIdx] = prevCardId;
      } else {
        deck[curSlot] = card.id;
      }
      this.units[this.activeUnitIdx] = deck;
      this.selectedSlot = curSlot;
      this.saveUnits();
      this.onChime([659.25, 880], 0.11, 0.022);
      this.renderDeck();
      this.closePicker();
      const ch = CHAR_META[card.c] || CHAR_META[17];
      this.onToast(`編成完了 // ${ch.short}: ${card.t}`);
    }

    renderPickerGrid() {
      const grid = document.getElementById("picker-card-grid");
      const countEl = document.getElementById("picker-count");
      if (!grid) return;

      const deck = this.getCurrentDeck();
      const { char, rarity, attr, q } = this.filters;

      const list = this.cards.filter((c) => {
        if (char === "vs") {
          if (c.c < 21) return false;
        } else if (char !== "all") {
          if (String(c.c) !== char) return false;
        }
        if (rarity !== "all" && c.r !== rarity) return false;
        if (attr !== "all" && c.a !== attr) return false;
        if (q) {
          const ch = CHAR_META[c.c] || {};
          const hay = `${c.t} ${c.en} ${ch.name || ""} ${ch.jp || ""} ${c.a}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      if (countEl) countEl.textContent = `${list.length} / ${this.cards.length} CARDS`;
      grid.innerHTML = "";

      if (!list.length) {
        grid.innerHTML = `<div class="pk-empty">Không tìm thấy card phù hợp với bộ lọc hiện tại.</div>`;
        return;
      }

      const frag = document.createDocumentFragment();
      list.forEach((c) => {
        const ch = CHAR_META[c.c] || CHAR_META[17];
        const am = ATTR_META[c.a] || ATTR_META.mysterious;
        const equippedIdx = deck.indexOf(c.id);
        const sameCharIdx = deck.findIndex((id) => {
          const ex = this.cardById.get(id);
          return ex && ex.c === c.c;
        });

        const tile = document.createElement("button");
        tile.type = "button";
        tile.className = `pk-card rarity-${c.r}${equippedIdx >= 0 ? " is-equipped" : ""}`;
        tile.title = `${ch.jp} — ${c.t}${c.en ? " (" + c.en + ")" : ""} • Power ${c.pw}`;

        const badge =
          equippedIdx >= 0
            ? `<span class="pk-in-unit">編成中 #${equippedIdx + 1}</span>`
            : (sameCharIdx >= 0 && sameCharIdx !== this.pickerSlot)
              ? `<span class="pk-swap-tag">SWAP #${sameCharIdx + 1}</span>`
              : "";

        tile.innerHTML = `
          <div class="pk-thumb-wrap">
            <img class="pk-thumb" src="${cardThumbUrl(c, this.trained)}" alt="${escapeHtml(c.t)}" loading="lazy" />
            <img class="sk-attr-img sk-attr-sm" src="${am.img}" alt="${am.label}" draggable="false" />
            ${badge}
            <div class="pk-stars">${renderStarsHtml(c.r, this.trained && Boolean(c.tr))}</div>
          </div>
          <div class="pk-meta">
            <div class="pk-title">${escapeHtml(c.t)}</div>
            <div class="pk-sub">${escapeHtml(c.en || ch.jp)}</div>
          </div>
        `;

        const thumbImg = tile.querySelector(".pk-thumb");
        if (thumbImg) {
          thumbImg.addEventListener("error", () => {
            const step = Number(thumbImg.dataset.fb || "0");
            if (step === 0 && c.tr) {
              thumbImg.dataset.fb = "1";
              thumbImg.src = `${ASSETS}/thumbnail/chara/${c.ab}_${this.trained ? "normal" : "after_training"}.webp`;
            } else if (step <= 1) {
              thumbImg.dataset.fb = "2";
              thumbImg.src = cardArtUrl(c, true, false);
            } else if (step === 2) {
              thumbImg.dataset.fb = "3";
              thumbImg.src = ch.icon;
            }
          });
        }

        tile.addEventListener("click", () => this.equipCardToSlot(c));
        frag.appendChild(tile);
      });
      grid.appendChild(frag);
    }
  }

  window.SekaiUnitBuilder = SekaiUnitBuilder;
})();
