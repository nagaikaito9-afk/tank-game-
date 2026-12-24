/**
 * タンクゲーム! (Tank Game!) v1.5 - 原作詳細資料準拠UIコントローラ
 */
(function (global) {
  'use strict';

  const TG = global.TG;

  function fmtShort(n) {
    const v = Math.floor(Number(n) || 0);
    if (v >= 1e6) return (v / 1e6).toFixed(1) + 'M';
    if (v >= 1e3) return (v / 1e3).toFixed(1) + 'K';
    return String(v);
  }

  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${r < 10 ? '0' : ''}${r}`;
  }

  class SoundFX {
    constructor() { this.ctx = null; this.volume = 0.6; }
    setVolume(v) { this.volume = Math.max(0, Math.min(1, Number(v) || 0)); }
    _ensure() {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        if (!this.ctx) this.ctx = new AC();
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return this.ctx;
      } catch (e) { return null; }
    }
    tone(freq, dur, type, vol, toFreq) {
      if (this.volume <= 0.001) return;
      const ctx = this._ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      if (toFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, toFreq), now + dur);
      g.gain.setValueAtTime((vol || 0.04) * this.volume, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(now); osc.stop(now + dur);
    }
    play(kind) {
      if (kind === 'shoot') this.tone(240, 0.05, 'triangle', 0.03, 120);
      else if (kind === 'flame') this.tone(140, 0.04, 'sawtooth', 0.015, 95);
      else if (kind === 'trap') this.tone(180, 0.08, 'square', 0.035, 110);
      else if (kind === 'hit') this.tone(360, 0.04, 'sine', 0.03, 220);
      else if (kind === 'click') this.tone(720, 0.035, 'sine', 0.03, 920);
      else if (kind === 'coin') { this.tone(988, 0.07, 'sine', 0.05, 1318); setTimeout(() => this.tone(1318, 0.11, 'triangle', 0.05), 55); }
      else if (kind === 'spin_tick') this.tone(860, 0.025, 'triangle', 0.03, 540);
      else if (kind === 'spin_win') [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => this.tone(f, 0.13, 'triangle', 0.065), i * 65));
      else if (kind === 'pop') this.tone(520, 0.06, 'sine', 0.04, 780);
      else if (kind === 'upgrade') this.tone(620, 0.08, 'triangle', 0.05, 880);
      else if (kind === 'levelup') [440, 554, 659].forEach((f, i) => setTimeout(() => this.tone(f, 0.1, 'triangle', 0.05), i * 55));
      else if (kind === 'evolve') [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.14, 'triangle', 0.07), i * 70));
      else if (kind === 'kill') { this.tone(320, 0.09, 'square', 0.05, 640); setTimeout(() => this.tone(640, 0.12, 'sine', 0.06, 960), 70); }
      else if (kind === 'warp') this.tone(260, 0.22, 'sine', 0.06, 880);
      else if (kind === 'death') this.tone(200, 0.3, 'sawtooth', 0.06, 60);
    }
  }

  function initTankGame() {
    const sfx = new SoundFX();
    const dom = {
      btnToggleEvolve: document.getElementById('btnToggleEvolve'),
      evolveBadge: document.getElementById('evolveBadge'),
      xpBarFill: document.getElementById('xpBarFill'),
      valXpText: document.getElementById('valXpText'),
      valLevelText: document.getElementById('valLevelText'),
      btnToggleStats: document.getElementById('btnToggleStats'),
      statPtsBadge: document.getElementById('statPtsBadge'),
      lbRows: document.getElementById('lbRows'),
      btnOpenBag: document.getElementById('btnOpenBag'),
      btnOpenIndex: document.getElementById('btnOpenIndex'),
      mobileJoyZone: document.getElementById('mobileJoyZone'),
      mobileJoyKnob: document.getElementById('mobileJoyKnob'),
      btnOpenSettings: document.getElementById('btnOpenSettings'),
      btnOpenPatchNotes: document.getElementById('btnOpenPatchNotes'),
      patchNotesModal: document.getElementById('patchNotesModal'),
      patchNotesBody: document.getElementById('patchNotesBody'),
      btnClosePatchNotes: document.getElementById('btnClosePatchNotes'),
      btnResetLobby: document.getElementById('btnResetLobby'),
      valCoins: document.getElementById('valCoins'),
      valDiamonds: document.getElementById('valDiamonds'),
      btnOpenRank: document.getElementById('btnOpenRank'),
      rankBadge: document.getElementById('rankBadge'),
      valRankLabel: document.getElementById('valRankLabel'),
      btnOpenQuests: document.getElementById('btnOpenQuests'),
      questBadge: document.getElementById('questBadge'),
      btnOpenGifts: document.getElementById('btnOpenGifts'),
      giftBadge: document.getElementById('giftBadge'),
      statsPanel: document.getElementById('statsPanel'),
      statRows: document.getElementById('statRows'),
      valStatPts: document.getElementById('valStatPts'),
      evolvePanel: document.getElementById('evolvePanel'),
      evolveCards: document.getElementById('evolveCards'),
      centerBanner: document.getElementById('centerBanner'),
      energyGaugeWrap: document.getElementById('energyGaugeWrap'),
      energyLabel: document.getElementById('energyLabel'),
      energyVal: document.getElementById('energyVal'),
      energyFill: document.getElementById('energyFill'),
      combatBadge: document.getElementById('combatBadge'),
      valCombatTime: document.getElementById('valCombatTime'),
      btnFireToggle: document.getElementById('btnFireToggle'),
      btnFlip180: document.getElementById('btnFlip180'),
      btnAutoSpin: document.getElementById('btnAutoSpin'),
      lobbyZoneModal: document.getElementById('lobbyZoneModal'),
      zoneTitle: document.getElementById('zoneTitle'),
      zoneDesc: document.getElementById('zoneDesc'),
      indexModal: document.getElementById('indexModal'),
      idxFilterBar: document.getElementById('idxFilterBar'),
      idxSearchInput: document.getElementById('idxSearchInput'),
      idxScrollViewport: document.getElementById('idxScrollViewport'),
      indexBody: document.getElementById('indexBody'),
      indexDetail: document.getElementById('indexDetail'),
      btnCloseIndex: document.getElementById('btnCloseIndex'),
      rankModal: document.getElementById('rankModal'),
      rankNextReward: document.getElementById('rankNextReward'),
      rankModalNum: document.getElementById('rankModalNum'),
      rankRpFill: document.getElementById('rankRpFill'),
      rankRpText: document.getElementById('rankRpText'),
      rankTaskList: document.getElementById('rankTaskList'),
      btnCloseRank: document.getElementById('btnCloseRank'),
      bagModal: document.getElementById('bagModal'),
      bagCountLabel: document.getElementById('bagCountLabel'),
      bagBody: document.getElementById('bagBody'),
      btnBagToSkinShop: document.getElementById('btnBagToSkinShop'),
      btnCloseBag: document.getElementById('btnCloseBag'),
      skinShopModal: document.getElementById('skinShopModal'),
      skinShopCoins: document.getElementById('skinShopCoins'),
      skinRarityRates: document.getElementById('skinRarityRates'),
      btnRoll1: document.getElementById('btnRoll1'),
      btnRoll5: document.getElementById('btnRoll5'),
      gachaResultArea: document.getElementById('gachaResultArea'),
      btnCloseSkinShop: document.getElementById('btnCloseSkinShop'),
      settingsModal: document.getElementById('settingsModal'),
      btnSettingsTheme: document.getElementById('btnSettingsTheme'),
      btnSettingsLowPower: document.getElementById('btnSettingsLowPower'),
      valVolPct: document.getElementById('valVolPct'),
      inputVolume: document.getElementById('inputVolume'),
      btnToggleOnline: document.getElementById('btnToggleOnline'),
      btnSettingsServerHop: document.getElementById('btnSettingsServerHop'),
      inputOnlineName: document.getElementById('inputOnlineName'),
      valOnlineStatus: document.getElementById('valOnlineStatus'),
      serverHopModal: document.getElementById('serverHopModal'),
      serverHopMsg: document.getElementById('serverHopMsg'),
      serverHopList: document.getElementById('serverHopList'),
      btnRefreshServers: document.getElementById('btnRefreshServers'),
      btnCloseServerHop: document.getElementById('btnCloseServerHop'),
      saveStatus: document.getElementById('saveStatus'),
      btnQuickSave: document.getElementById('btnQuickSave'),
      btnQuickLoad: document.getElementById('btnQuickLoad'),
      btnExportJson: document.getElementById('btnExportJson'),
      btnImportJson: document.getElementById('btnImportJson'),
      fileImportInput: document.getElementById('fileImportInput'),
      btnCloseSettings: document.getElementById('btnCloseSettings'),
      tankShopModal: document.getElementById('tankShopModal'),
      tankShopCoins: document.getElementById('tankShopCoins'),
      tankShopMsg: document.getElementById('tankShopMsg'),
      tankShopBody: document.getElementById('tankShopBody'),
      btnCloseShop: document.getElementById('btnCloseShop'),
      spinModal: document.getElementById('spinModal'),
      spinWheelCanvas: document.getElementById('spinWheelCanvas'),
      spinCountLabel: document.getElementById('spinCountLabel'),
      spinRatesArea: document.getElementById('spinRatesArea'),
      btnSpinOdds: document.getElementById('btnSpinOdds'),
      btnSpinFast: document.getElementById('btnSpinFast'),
      btnDoSpin: document.getElementById('btnDoSpin'),
      spinResultArea: document.getElementById('spinResultArea'),
      btnCloseSpin: document.getElementById('btnCloseSpin'),
      upgradeShopModal: document.getElementById('upgradeShopModal'),
      upShopCoins: document.getElementById('upShopCoins'),
      upShopDiamonds: document.getElementById('upShopDiamonds'),
      upShopMsg: document.getElementById('upShopMsg'),
      upShopBody: document.getElementById('upShopBody'),
      btnCloseUpShop: document.getElementById('btnCloseUpShop'),
      tradeModal: document.getElementById('tradeModal'),
      tradeCoins: document.getElementById('tradeCoins'),
      tradeDiamonds: document.getElementById('tradeDiamonds'),
      tradeRateVal: document.getElementById('tradeRateVal'),
      tradeRateCountdown: document.getElementById('tradeRateCountdown'),
      tradeMsg: document.getElementById('tradeMsg'),
      btnCoinToDia1: document.getElementById('btnCoinToDia1'),
      btnDiaToCoin1: document.getElementById('btnDiaToCoin1'),
      btnCoinToDia5: document.getElementById('btnCoinToDia5'),
      btnDiaToCoin5: document.getElementById('btnDiaToCoin5'),
      btnCloseTrade: document.getElementById('btnCloseTrade'),
      chestModal: document.getElementById('chestModal'),
      chestCoins: document.getElementById('chestCoins'),
      chestOwned: document.getElementById('chestOwned'),
      chestOwnedR2: document.getElementById('chestOwnedR2'),
      chestMsg: document.getElementById('chestMsg'),
      btnBuyChest1: document.getElementById('btnBuyChest1'),
      btnBuyChest5: document.getElementById('btnBuyChest5'),
      btnBuyChestR2: document.getElementById('btnBuyChestR2'),
      btnCloseChest: document.getElementById('btnCloseChest'),
      marketModal: document.getElementById('marketModal'),
      marketDiamonds: document.getElementById('marketDiamonds'),
      marketMsg: document.getElementById('marketMsg'),
      marketBody: document.getElementById('marketBody'),
      tabMarketBuy: document.getElementById('tabMarketBuy'),
      tabMarketSell: document.getElementById('tabMarketSell'),
      btnCloseMarket: document.getElementById('btnCloseMarket'),
      giftModal: document.getElementById('giftModal'),
      giftPlayTime: document.getElementById('giftPlayTime'),
      giftBody: document.getElementById('giftBody'),
      btnCloseGifts: document.getElementById('btnCloseGifts'),
      questModal: document.getElementById('questModal'),
      questBody: document.getElementById('questBody'),
      btnCloseQuests: document.getElementById('btnCloseQuests'),
      tabQuestDaily: document.getElementById('tabQuestDaily'),
      tabQuestWeekly: document.getElementById('tabQuestWeekly'),
      tabQuestUnique: document.getElementById('tabQuestUnique'),
      deathModal: document.getElementById('deathModal'),
      deathStats: document.getElementById('deathStats'),
      btnRespawn: document.getElementById('btnRespawn'),
      btnDeathLobby: document.getElementById('btnDeathLobby')
    };

    let statsVisible = false;
    let evolveVisible = false;
    let activeQuestCat = 'daily';
    let activeIdxCat = 'all';
    let idxSearchQuery = '';
    let selectedIdxId = 'flame';
    let activeShopRar = 'all';
    let alertTimer = 0;
    let alertText = '';
    let engine = null;

    function showBannerWarn(msg) {
      alertText = msg;
      alertTimer = 1.6;
    }

    function toggleStatsPanel() {
      if (!engine || engine.scene !== 'arena') return;
      statsVisible = !statsVisible;
      if (statsVisible) evolveVisible = false;
      dom.statsPanel.classList.toggle('hidden', !statsVisible);
      dom.evolvePanel.classList.toggle('hidden', !evolveVisible);
      if (statsVisible) renderStats();
    }

    function toggleEvolvePanel() {
      if (!engine || engine.scene !== 'arena') return;
      evolveVisible = !evolveVisible;
      if (evolveVisible) statsVisible = false;
      dom.evolvePanel.classList.toggle('hidden', !evolveVisible);
      dom.statsPanel.classList.toggle('hidden', !statsVisible);
      if (evolveVisible) renderEvolution();
    }

    function updateThemeBtn(theme) {
      const isLight = theme === 'light';
      if (dom.btnSettingsTheme) {
        dom.btnSettingsTheme.textContent = isLight ? '☀️ ライトモード' : '🌙 ダークモード';
      }
    }

    function updateLowPowerBtn(on) {
      if (!dom.btnSettingsLowPower) return;
      dom.btnSettingsLowPower.textContent = on ? '🔋 ON (省エネ)' : 'OFF';
      dom.btnSettingsLowPower.className = 'btn ' + (on ? 'btn-play' : 'btn-sec');
    }

    function updateVolumeUI(vol) {
      sfx.setVolume(vol);
      const pct = Math.round(vol * 100);
      if (dom.valVolPct) dom.valVolPct.textContent = `${pct}%`;
      if (dom.inputVolume) dom.inputVolume.value = String(pct);
    }

    function drawTankPreview(canvas, cls) {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.scale(canvas.width / 118, canvas.height / 118);

      // 近接系アーマー土台（Athena / Plower / Turbine / Shuriken / Mega Shredder / Fuse / Sharp / Grinder）
      if (cls.isGrinder && TG.drawMeleeArmor) {
        TG.drawMeleeArmor(ctx, cls, 22, 0.3, Math.PI * 0.72);
      }
      if (cls.decoStyle && TG.drawTankDeco) {
        TG.drawTankDeco(ctx, cls, 22, Math.PI * 0.72, 0.3);
      }

      // 砲身（左下向きに斜め配置して進化画面.PNGの立体感を再現！）
      ctx.save();
      ctx.rotate(Math.PI * 0.72);
      (cls.barrels || []).forEach((b) => {
        if (TG.drawBarrelShape) TG.drawBarrelShape(ctx, b, '#93c5fd', '#1e293b', 0);
      });
      ctx.restore();

      ctx.fillStyle = cls.color || '#ef4444';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      if (cls.armorStyle && TG.drawTankArmor) {
        TG.drawTankArmor(ctx, cls, 22, Math.PI * 0.72);
      }
      if (cls.grinderStyle === 'athena') {
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(0, -12, 14, 6.5, -0.25, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 📘 インデックス描画（v1.9刷新：系統別ツリー・検索・解除バッジ・進化元/進化先クリックジャンプ！）
    function renderTankIndex() {
      if (!dom.indexBody || !dom.indexDetail) return;
      dom.indexBody.innerHTML = '';

      const makeTile = (id) => {
        const cls = TG.TANK_CLASSES[id];
        if (!cls) return document.createElement('div');
        const tile = document.createElement('button');
        tile.className = 'tg-idx-tile' + (id === selectedIdxId ? ' selected' : '') + (cls.locked ? ' tg-unimpl' : '');
        const c = document.createElement('canvas');
        c.width = 66; c.height = 66;
        drawTankPreview(c, cls);
        tile.appendChild(c);
        const nm = document.createElement('strong'); nm.textContent = cls.name;
        const lv = document.createElement('small'); lv.textContent = cls.locked ? '未実装' : `Lv.${cls.reqLv}`;
        tile.appendChild(nm); tile.appendChild(lv);

        if (cls.shopUnlock) {
          const item = (TG.TANK_SHOP_ITEMS || []).find((x) => x.id === cls.shopUnlock);
          const b = document.createElement('span'); b.className = 'tg-idx-unlock-pill shop';
          b.textContent = `🛒 ${item ? (item.priceCoins / 1000) + 'k' : 'ショップ'}`;
          tile.appendChild(b);
        } else if (cls.questUnlock) {
          const b = document.createElement('span'); b.className = 'tg-idx-unlock-pill quest';
          b.textContent = '📋 クエスト';
          tile.appendChild(b);
        } else if (cls.spinUnlock) {
          const b = document.createElement('span'); b.className = 'tg-idx-unlock-pill spin';
          b.textContent = '🎡 0.1%';
          tile.appendChild(b);
        } else if (cls.chestUnlock) {
          const b = document.createElement('span'); b.className = 'tg-idx-unlock-pill chest';
          b.textContent = '🧰 シークレット';
          tile.appendChild(b);
        }

        tile.addEventListener('click', () => { selectedIdxId = id; renderTankIndex(); });
        return tile;
      };

      // 再帰ツリービルダー（任意の深さの進化系統を自動で線繋ぎ描画！）
      const buildTreeNode = (id, visited) => {
        const seen = visited || new Set();
        const col = document.createElement('div');
        col.className = 'tg-tree-sub-col';
        col.appendChild(makeTile(id));
        if (seen.has(id)) return col;
        const nextSeen = new Set(seen);
        nextSeen.add(id);

        const cls = TG.TANK_CLASSES[id];
        const children = (cls && cls.next ? cls.next : []).filter((cid) => TG.TANK_CLASSES[cid]);
        if (children.length > 0) {
          const vl = document.createElement('div');
          vl.className = 'tg-tree-vline';
          col.appendChild(vl);
          if (children.length === 1) {
            col.appendChild(buildTreeNode(children[0], nextSeen));
          } else {
            const row = document.createElement('div');
            row.className = 'tg-tree-sub-row multi';
            children.forEach((cid) => row.appendChild(buildTreeNode(cid, nextSeen)));
            col.appendChild(row);
          }
        }
        return col;
      };

      const q = (idxSearchQuery || '').trim().toLowerCase();
      if (q) {
        const matches = Object.keys(TG.TANK_CLASSES).filter((id) => {
          const c = TG.TANK_CLASSES[id];
          return c && (c.name.toLowerCase().includes(q) || (c.trait || '').toLowerCase().includes(q) || (c.category || '').toLowerCase().includes(q));
        });
        const row = document.createElement('div');
        row.style.cssText = 'display:flex; flex-wrap:wrap; gap:10px; justify-content:center; padding:8px;';
        if (matches.length === 0) {
          row.innerHTML = '<div style="font-weight:800; color:#64748b; padding:24px;">該当するタンクが見つかりませんでした。</div>';
        } else {
          matches.forEach((id) => row.appendChild(makeTile(id)));
        }
        dom.indexBody.appendChild(row);
      } else if (activeIdxCat === 'all') {
        dom.indexBody.appendChild(makeTile('basic'));
        const vline = document.createElement('div');
        vline.className = 'tg-tree-vline';
        dom.indexBody.appendChild(vline);

        const roots = ['flame', 'double', 'scout', 'spammer', 'side', 'grinder', 'freezer', 'blast_lord'];
        const bRow = document.createElement('div');
        bRow.className = 'tg-tree-branch-row';
        roots.forEach((rid) => {
          const col = document.createElement('div');
          col.className = 'tg-tree-col';
          col.appendChild(buildTreeNode(rid, new Set(['basic'])));
          bRow.appendChild(col);
        });
        dom.indexBody.appendChild(bRow);
      } else if (activeIdxCat === 'special') {
        const specials = Object.keys(TG.TANK_CLASSES).filter((id) => {
          const c = TG.TANK_CLASSES[id];
          return c && (c.shopUnlock || c.questUnlock || c.spinUnlock || c.chestUnlock);
        });
        const row = document.createElement('div');
        row.style.cssText = 'display:flex; flex-wrap:wrap; gap:10px; justify-content:center; padding:8px;';
        specials.forEach((id) => row.appendChild(makeTile(id)));
        dom.indexBody.appendChild(row);
      } else if (TG.TANK_CLASSES[activeIdxCat]) {
        // 選んだ系統だけのすっきり単独ツリー表示！
        const wrap = document.createElement('div');
        wrap.className = 'tg-tree-col';
        wrap.appendChild(buildTreeNode(activeIdxCat, new Set(['basic'])));
        dom.indexBody.appendChild(wrap);
      }

      const det = TG.TANK_CLASSES[selectedIdxId] || TG.TANK_CLASSES.basic;
      dom.indexDetail.innerHTML = '';
      const head = document.createElement('div');
      head.className = 'tg-det-head';
      const dc = document.createElement('canvas');
      dc.width = 92; dc.height = 92;
      drawTankPreview(dc, det);
      head.appendChild(dc);
      const hi = document.createElement('div');
      const unlockTxt = det.shopUnlock ? ' / 🛒 タンクショップ解放' : (det.questUnlock ? ' / 📋 クエスト解放' : (det.spinUnlock ? ' / 🎡 スピン0.1%' : (det.chestUnlock ? ' / 🧰 宝箱 [エキゾチック]' : (det.rankUnlock ? ` / 🛡️ ランク${det.rankUnlock}解放` : ''))));
      hi.innerHTML = `<h3 style="font-size:1.1rem;">${det.name}</h3><small style="color:#0284c7; font-weight:900;">カテゴリ: ${det.category} / 必要Lv.${det.reqLv}${unlockTxt}</small>`;
      head.appendChild(hi);
      dom.indexDetail.appendChild(head);

      const tr = document.createElement('div');
      tr.className = 'tg-det-trait';
      tr.textContent = det.trait || '標準クラス';
      dom.indexDetail.appendChild(tr);

      // 進化元＆進化先クリックジャンプ！
      const parents = Object.keys(TG.TANK_CLASSES).filter((pid) => (TG.TANK_CLASSES[pid].next || []).includes(det.id));
      const nexts = (det.next || []).filter((nid) => TG.TANK_CLASSES[nid]);
      if (parents.length > 0 || nexts.length > 0) {
        const navBox = document.createElement('div');
        navBox.style.cssText = 'display:flex; flex-direction:column; gap:4px; margin:6px 0;';
        if (parents.length > 0) {
          const pRow = document.createElement('div');
          pRow.className = 'tg-idx-links';
          pRow.innerHTML = '<span style="font-size:0.72rem; font-weight:900; color:#64748b;">進化元:</span>';
          parents.forEach((pid) => {
            const b = document.createElement('button'); b.className = 'tg-idx-link-btn';
            b.textContent = `← ${TG.TANK_CLASSES[pid].name}`;
            b.addEventListener('click', () => { selectedIdxId = pid; renderTankIndex(); });
            pRow.appendChild(b);
          });
          navBox.appendChild(pRow);
        }
        if (nexts.length > 0) {
          const nRow = document.createElement('div');
          nRow.className = 'tg-idx-links';
          nRow.innerHTML = '<span style="font-size:0.72rem; font-weight:900; color:#64748b;">進化先:</span>';
          nexts.forEach((nid) => {
            const b = document.createElement('button'); b.className = 'tg-idx-link-btn';
            b.textContent = `${TG.TANK_CLASSES[nid].name} (Lv.${TG.TANK_CLASSES[nid].reqLv}) →`;
            b.addEventListener('click', () => { selectedIdxId = nid; renderTankIndex(); });
            nRow.appendChild(b);
          });
          navBox.appendChild(nRow);
        }
        dom.indexDetail.appendChild(navBox);
      }

      const p = document.createElement('p');
      p.style.cssText = 'font-size:0.78rem; color:#334155; line-height:1.45;';
      p.textContent = det.desc;
      dom.indexDetail.appendChild(p);

      const r = det.ratings || { dmg: 50, rate: 50, spd: 50, hp: 50, recoil: 30 };
      const bars = document.createElement('div');
      bars.className = 'tg-det-bars';
      [
        ['攻撃力', r.dmg, '#ef4444'],
        ['連射力', r.rate, '#22c55e'],
        ['移動速度', r.spd, '#38bdf8'],
        ['耐久力', r.hp, '#a855f7'],
        ['反動', r.recoil ?? 30, '#f97316']
      ].forEach(([lbl, val, col]) => {
        bars.innerHTML += `<div class="tg-det-bar-row"><span>${lbl}</span><div class="tg-det-bar-bg"><div class="tg-det-bar-fill" style="width:${val}%; background:${col};"></div></div><strong>${val}</strong></div>`;
      });
      dom.indexDetail.appendChild(bars);
    }

    // 🛡️ ランクモーダル描画
    function renderRankModal() {
      if (!engine || !dom.rankTaskList) return;
      const need = TG.rankPointsNeeded(engine.rank);
      const pct = Math.min(100, (engine.rankPoints / Math.max(1, need)) * 100);
      const nextRw = TG.rankRewardFor(engine.rank + 1);
      dom.rankModalNum.textContent = `ランク ${engine.rank}`;
      dom.rankRpFill.style.width = `${pct}%`;
      dom.rankRpText.textContent = `${engine.rankPoints} / ${need} RP`;
      dom.rankNextReward.textContent = `次ランク報酬: +${nextRw.coins}🪙 & +${fmtShort(nextRw.xp)} XP`;

      dom.rankTaskList.innerHTML = '';
      (TG.RANK_TASKS || []).forEach((rt) => {
        const st = engine._getRankTaskState(rt.id);
        const ready = st.value >= rt.target;
        const tPct = Math.min(100, (st.value / Math.max(1, rt.target)) * 100);
        const card = document.createElement('div');
        card.className = 'tg-qcard';
        card.innerHTML = `
          <div class="tg-qcard-left">
            <div class="tg-qcard-title">${rt.icon} ${rt.title}</div>
            <div class="tg-qbar">
              <div class="tg-qbar-fill ${ready ? 'ready' : ''}" style="width:${tPct}%"></div>
              <span class="tg-qbar-num">${st.value} / ${rt.target}</span>
            </div>
          </div>`;
        const btn = document.createElement('button');
        btn.className = 'tg-qcard-reward' + (ready ? ' ready' : '');
        btn.disabled = !ready;
        btn.innerHTML = `<span>🛡️</span><strong>${ready ? `受取 +${rt.rp}RP` : `+${rt.rp} RP`}</strong>`;
        btn.addEventListener('click', () => {
          if (engine.claimRankTask(rt.id)) { renderRankModal(); renderHud(); }
        });
        card.appendChild(btn);
        dom.rankTaskList.appendChild(card);
      });
    }

    // 📦 バッグ描画（v2.4：ランク1/2宝箱開封・宝箱限定エキゾチックタンク表示・かぶり撤廃スタック数表示！）
    function renderBagModal(chestMsg) {
      if (!engine || !dom.bagBody) return;
      const totalSkins = Object.values(engine.skinCounts || {}).reduce((a, b) => a + b, 0);
      const totalTanks = Object.values(engine.chestTankCounts || {}).reduce((a, b) => a + b, 0);
      dom.bagCountLabel.textContent = `🧰 R1:${engine.ownedChests || 0} / 👑 R2:${engine.ownedChestsR2 || 0} | ✨タンク:${totalTanks} | 🎨スキン:${totalSkins}`;
      dom.bagBody.innerHTML = '';

      if (chestMsg) {
        const banner = document.createElement('div');
        banner.className = 'tg-rs-cap';
        banner.style.cssText = 'grid-column:1/-1; background:#faf5ff; border-color:#a855f7; color:#581c87; font-size:0.86rem;';
        banner.textContent = chestMsg;
        dom.bagBody.appendChild(banner);
      }

      if ((engine.ownedChests || 0) > 0) {
        const chestCard = document.createElement('div');
        chestCard.className = 'tg-shop-card';
        chestCard.style.borderColor = '#a855f7';
        chestCard.innerHTML = `
          <div style="font-size:2.2rem; line-height:1.1;">🧰</div>
          <strong>ランク1宝箱 × ${engine.ownedChests}</strong>
          <span class="tg-shop-rar" style="background:#a855f7; color:#fff; border-color:#0f172a;">✨ エキゾチック</span>
          <p>Blizzard / Whiplash / Hover / Bomber が出現！</p>`;
        const openBtn = document.createElement('button');
        openBtn.className = 'btn btn-play';
        openBtn.style.background = 'linear-gradient(180deg,#c084fc,#9333ea)';
        openBtn.textContent = '🔓 R1宝箱を開ける！';
        openBtn.addEventListener('click', () => {
          const r = engine.openChest(1);
          renderBagModal(r.msg);
          renderHud();
        });
        chestCard.appendChild(openBtn);
        dom.bagBody.appendChild(chestCard);
      }

      if ((engine.ownedChestsR2 || 0) > 0) {
        const chestCard2 = document.createElement('div');
        chestCard2.className = 'tg-shop-card';
        chestCard2.style.borderColor = '#facc15';
        chestCard2.innerHTML = `
          <div style="font-size:2.2rem; line-height:1.1;">👑</div>
          <strong>ランク2宝箱 × ${engine.ownedChestsR2}</strong>
          <span class="tg-shop-rar" style="background:#facc15; color:#0f172a; border-color:#0f172a;">✨ 超レア エキゾチック</span>
          <p>Volt / Flareback / Turtle / Leopard / Prime が出現！</p>`;
        const openBtn2 = document.createElement('button');
        openBtn2.className = 'btn btn-play';
        openBtn2.style.background = 'linear-gradient(180deg,#facc15,#d97706); color:#0f172a;';
        openBtn2.textContent = '👑 R2宝箱を開ける！';
        openBtn2.addEventListener('click', () => {
          const r = engine.openChest(2);
          renderBagModal(r.msg);
          renderHud();
        });
        chestCard2.appendChild(openBtn2);
        dom.bagBody.appendChild(chestCard2);
      }

      // ✨ 宝箱限定エキゾチックタンク一覧（スタック数表示！）
      const tankEntries = Object.entries(engine.chestTankCounts || {}).filter(([, cnt]) => cnt > 0);
      tankEntries.forEach(([tid, cnt]) => {
        const cls = TG.TANK_CLASSES[tid];
        if (!cls) return;
        const card = document.createElement('div');
        card.className = 'tg-shop-card';
        card.style.borderColor = '#c084fc';
        const c = document.createElement('canvas');
        c.width = 76; c.height = 76;
        drawTankPreview(c, cls);
        card.appendChild(c);
        const nm = document.createElement('strong'); nm.textContent = `${cls.name} ×${cnt}`;
        const rb = document.createElement('span');
        rb.className = 'tg-shop-rar';
        rb.style.cssText = 'background:#c084fc; color:#0f172a; border-color:#0f172a;';
        rb.textContent = '✨ エキゾチック (宝箱)';
        const p = document.createElement('p'); p.textContent = `必要Lv.${cls.reqLv} / マーケット出品可能！`;
        card.appendChild(nm); card.appendChild(rb); card.appendChild(p);
        dom.bagBody.appendChild(card);
      });

      const skinEntries = Object.entries(engine.skinCounts || {}).filter(([, cnt]) => cnt > 0);
      if (skinEntries.length === 0 && tankEntries.length === 0 && (engine.ownedChests || 0) === 0 && (engine.ownedChestsR2 || 0) === 0) {
        const empty = document.createElement('div');
        empty.style.cssText = 'grid-column:1/-1; text-align:center; padding:24px; font-weight:800; color:#64748b;';
        empty.textContent = 'バッグは空です。スキンショップ・宝箱ショップ・マーケットでアイテムを集めよう！';
        dom.bagBody.appendChild(empty);
        return;
      }

      const rarMap = Object.fromEntries((TG.SKIN_RARITIES || []).map((r) => [r.id, r]));
      skinEntries.forEach(([sid, cnt]) => {
        const sk = (TG.SKIN_DEFS || []).find((s) => s.id === sid);
        if (!sk) return;
        const rar = rarMap[sk.rarity] || { name: 'コモン', color: '#94a3b8' };
        const eq = engine.equippedSkin === sid;

        const card = document.createElement('div');
        card.className = 'tg-shop-card';
        card.style.borderColor = eq ? '#22c55e' : rar.color;

        const dot = document.createElement('div');
        dot.className = 'tg-skin-dot';
        dot.style.background = sk.body === 'rainbow'
          ? 'linear-gradient(135deg,#ef4444,#facc15,#22c55e,#38bdf8,#a855f7)'
          : sk.body;
        dot.innerHTML = `<div style="width:18px;height:18px;border-radius:50%;background:${sk.accent === 'rainbow' ? '#facc15' : sk.accent};"></div>`;

        const nm = document.createElement('strong'); nm.textContent = `${sk.name} ×${cnt}`;
        const rb = document.createElement('span');
        rb.className = 'tg-shop-rar';
        rb.style.background = rar.color; rb.style.color = '#0f172a'; rb.style.borderColor = '#0f172a';
        rb.textContent = rar.name;

        const btn = document.createElement('button');
        btn.className = 'btn ' + (eq ? 'btn-sec' : 'btn-play');
        btn.disabled = eq;
        btn.textContent = eq ? '✅ 装備中' : '⚡ 装備する';
        btn.addEventListener('click', () => {
          engine.equipSkin(sid);
          renderBagModal();
        });

        card.appendChild(dot); card.appendChild(nm); card.appendChild(rb); card.appendChild(btn);
        dom.bagBody.appendChild(card);
      });
    }

    // 🎨 スキンショップ（コインガチャ）描画
    function renderSkinShopModal(gachaRes) {
      if (!engine || !dom.skinShopCoins) return;
      dom.skinShopCoins.textContent = String(engine.coins);
      dom.btnRoll1.disabled = engine.coins < 50;
      dom.btnRoll5.disabled = engine.coins < 220;

      if (dom.skinRarityRates) {
        dom.skinRarityRates.innerHTML = (TG.SKIN_RARITIES || []).map((r) =>
          `<span class="tg-rar-chip" style="border-color:${r.color}; color:${r.color};">${r.name} ${r.weight}%</span>`
        ).join('');
      }
      if (gachaRes && gachaRes.ok && dom.gachaResultArea) {
        dom.gachaResultArea.innerHTML = '';
        gachaRes.results.forEach(({ skin, rarity, isNew, refund }) => {
          const c = document.createElement('div');
          c.className = 'tg-skin-card';
          c.style.borderColor = rarity.color;
          const bg = skin.body === 'rainbow'
            ? 'linear-gradient(135deg,#ef4444,#facc15,#22c55e,#38bdf8,#a855f7)'
            : skin.body;
          c.innerHTML = `
            <div class="tg-skin-dot" style="background:${bg};">
              <div style="width:18px;height:18px;border-radius:50%;background:${skin.accent === 'rainbow' ? '#facc15' : skin.accent};"></div>
            </div>
            <strong style="font-size:0.78rem;">${skin.name}</strong>
            <span class="tg-shop-rar" style="background:${rarity.color}; color:#0f172a; border-color:#0f172a;">${rarity.name}</span>
            <small style="font-weight:900; color:${isNew ? '#16a34a' : '#64748b'};">${isNew ? '✨ NEW! バッグへ' : '被り (所持済み)'}</small>`;
          dom.gachaResultArea.appendChild(c);
        });
      }
    }

    // 🛒 タンクショップ描画（v2.2：コイン販売＆ダイヤ販売の両方に対応！）
    function renderTankShop(msg) {
      if (!engine || !dom.tankShopBody) return;
      if (dom.tankShopCoins) dom.tankShopCoins.textContent = `${engine.coins.toLocaleString()} / 💎 ${engine.diamonds.toLocaleString()}`;
      if (msg && dom.tankShopMsg) dom.tankShopMsg.textContent = msg;
      dom.tankShopBody.innerHTML = '';
      (TG.TANK_SHOP_ITEMS || []).forEach((item) => {
        const cls = TG.TANK_CLASSES[item.id] || item;
        const owned = engine.purchasedShopTanks.includes(item.id);
        const card = document.createElement('div');
        card.className = 'tg-shop-card';
        card.style.borderColor = owned ? '#22c55e' : item.color;
        const c = document.createElement('canvas');
        c.width = 84; c.height = 84;
        drawTankPreview(c, cls);
        card.appendChild(c);
        const nm = document.createElement('strong'); nm.textContent = `${item.name} (Lv.${item.reqLv})`;
        const rar = document.createElement('span'); rar.className = 'tg-shop-rar'; rar.textContent = item.rarity;
        const desc = document.createElement('p'); desc.textContent = item.desc;
        const btn = document.createElement('button');
        const isDia = !!item.priceDiamonds;
        const canAfford = isDia ? (engine.diamonds >= item.priceDiamonds) : (engine.coins >= item.priceCoins);
        btn.className = 'btn ' + (owned ? 'btn-sec' : 'btn-play');
        btn.disabled = owned || !canAfford;
        btn.textContent = owned
          ? '✅ 購入済み（進化解放済）'
          : (isDia ? `💎 購入 (${item.priceDiamonds}💎)` : `🛒 購入 (${item.priceCoins.toLocaleString()}🪙)`);
        btn.addEventListener('click', () => {
          const res = engine.buyShopTank(item.id);
          renderTankShop(res.msg);
          renderHud();
        });
        card.appendChild(nm); card.appendChild(rar); card.appendChild(desc); card.appendChild(btn);
        dom.tankShopBody.appendChild(card);
      });
    }

    // 🎡 ルーレットホイール描画＆回転アニメーション（画像準拠6マス！）
    let wheelAngle = 0;
    let wheelSpinning = false;
    let wheelFast = false;

    function drawSpinWheel(rot) {
      const c = dom.spinWheelCanvas;
      if (!c) return;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      const w = c.width, h = c.height, cx = w / 2, cy = h / 2, r = Math.min(w, h) / 2 - 8;
      const items = TG.SPIN_REWARDS || [];
      const n = items.length || 6;
      const slice = (Math.PI * 2) / n;
      ctx.clearRect(0, 0, w, h);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      for (let i = 0; i < n; i++) {
        const a0 = -Math.PI / 2 - slice / 2 + i * slice;
        const a1 = a0 + slice;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, r, a0, a1);
        ctx.closePath();
        ctx.fillStyle = items[i].color || '#38bdf8';
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3.5;
        ctx.stroke();

        ctx.save();
        ctx.rotate(a0 + slice / 2);
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3;
        ctx.font = '24px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(items[i].icon || '🎁', r * 0.62, 6);
        ctx.font = 'bold 12px sans-serif';
        const txt = items[i].short || items[i].label;
        ctx.strokeText(txt, r * 0.62, 24);
        ctx.fillText(txt, r * 0.62, 24);
        ctx.restore();
      }
      // 中央の白い丸ハブ
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();

      // 外枠
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();

      // 上部の白い矢印ポインター
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy - r + 24);
      ctx.lineTo(cx - 16, cy - r - 4);
      ctx.lineTo(cx + 16, cy - r - 4);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    function renderSpinModal(res) {
      if (!engine || !dom.spinModal) return;
      const avail = engine.getAvailableSpins();
      const freeTxt = engine.canFreeSpinToday() ? '本日無料1回あり' : '本日無料分済';
      if (dom.spinCountLabel) dom.spinCountLabel.textContent = `${avail} スピン（${freeTxt} / チケット${engine.spinTickets}枚）`;
      if (dom.btnDoSpin) dom.btnDoSpin.disabled = wheelSpinning || avail <= 0;
      if (dom.btnSpinFast) dom.btnSpinFast.textContent = wheelFast ? '🔥 速い: ON' : '🔥 速い: OFF';
      if (dom.spinRatesArea) {
        dom.spinRatesArea.innerHTML = (TG.SPIN_REWARDS || []).map((r) =>
          `<span class="tg-rar-chip" style="border-color:${r.color}; color:${r.color};">${r.label} (${r.weight}%)</span>`
        ).join('');
      }
      drawSpinWheel(wheelAngle);
      if (res && dom.spinResultArea) {
        dom.spinResultArea.textContent = res.ok ? `🎉 当選: ${res.reward.label} — ${res.note}` : res.msg;
      }
    }

    function startSpinAnimation() {
      if (wheelSpinning || !engine) return;
      const res = engine.rollSpinWheel();
      if (!res.ok) { renderSpinModal(res); return; }
      wheelSpinning = true;
      if (dom.btnDoSpin) dom.btnDoSpin.disabled = true;
      if (dom.spinResultArea) dom.spinResultArea.textContent = '🎡 ルーレット回転中…！';

      const n = (TG.SPIN_REWARDS || []).length || 6;
      const slice = (Math.PI * 2) / n;
      const targetSlice = res.pickedIndex || 0;
      const startAng = wheelAngle;
      const fullSpins = wheelFast ? 2 : 5;
      const desiredMod = ((-targetSlice * slice) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      const curMod = ((startAng % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const delta = fullSpins * Math.PI * 2 + ((desiredMod - curMod + Math.PI * 2) % (Math.PI * 2));
      const dur = wheelFast ? 650 : 2800;
      const t0 = performance.now();
      let lastTickIdx = Math.floor(startAng / slice);

      const step = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        const ease = 1 - Math.pow(1 - p, 3);
        wheelAngle = startAng + delta * ease;
        const curIdx = Math.floor(wheelAngle / slice);
        if (curIdx !== lastTickIdx) { lastTickIdx = curIdx; sfx.play('spin_tick'); }
        drawSpinWheel(wheelAngle);
        if (p < 1) {
          requestAnimationFrame(step);
        } else {
          wheelSpinning = false;
          sfx.play('spin_win');
          renderSpinModal(res);
          renderHud();
        }
      };
      requestAnimationFrame(step);
    }

    // 📊 アップグレードショップ描画（初期上限7 → 最大15、コインまたはダイヤで購入、買うごとに値上がり！）
    function renderUpgradeShop(msg) {
      if (!engine || !dom.upShopBody) return;
      if (dom.upShopCoins) dom.upShopCoins.textContent = engine.coins.toLocaleString();
      if (dom.upShopDiamonds) dom.upShopDiamonds.textContent = engine.diamonds.toLocaleString();
      if (msg && dom.upShopMsg) dom.upShopMsg.textContent = msg;
      dom.upShopBody.innerHTML = '';
      const absMax = TG.ABS_STAT_MAX || 15;

      (TG.STAT_DEFS || []).forEach((st) => {
        const curMax = engine.getStatMax(st.id);
        const maxed = curMax >= absMax;
        const cost = TG.upgradeCapCost(curMax);
        const card = document.createElement('div');
        card.className = 'tg-shop-card';
        card.style.borderColor = st.color;
        card.innerHTML = `
          <div style="font-size:1.7rem;">${st.icon}</div>
          <strong>${st.name}</strong>
          <span class="tg-shop-rar" style="background:${st.color}; color:#fff; border-color:#0f172a;">上限 ${curMax} / ${absMax}</span>`;
        if (maxed) {
          const b = document.createElement('button');
          b.className = 'btn btn-sec'; b.disabled = true; b.textContent = '✅ 最大解放済み';
          card.appendChild(b);
        } else {
          const bCoin = document.createElement('button');
          bCoin.className = 'btn btn-play';
          bCoin.disabled = engine.coins < cost.coins;
          bCoin.textContent = `🪙 ${cost.coins.toLocaleString()} (+1)`;
          bCoin.addEventListener('click', () => {
            const r = engine.buyStatCapUpgrade(st.id, 'coins');
            renderUpgradeShop(r.msg);
            if (statsVisible) renderStats();
          });
          const bDia = document.createElement('button');
          bDia.className = 'btn btn-sec';
          bDia.disabled = engine.diamonds < cost.diamonds;
          bDia.textContent = `💎 ${cost.diamonds} (+1)`;
          bDia.addEventListener('click', () => {
            const r = engine.buyStatCapUpgrade(st.id, 'diamonds');
            renderUpgradeShop(r.msg);
            if (statsVisible) renderStats();
          });
          card.appendChild(bCoin);
          card.appendChild(bDia);
        }
        dom.upShopBody.appendChild(card);
      });
    }

    // ⇄ トレードモーダル描画（v2.4：株のように上限・下限なくランダム変動！）
    function renderTradeModal(msg) {
      if (!engine || !dom.tradeModal) return;
      if (dom.tradeCoins) dom.tradeCoins.textContent = engine.coins.toLocaleString();
      if (dom.tradeDiamonds) dom.tradeDiamonds.textContent = engine.diamonds.toLocaleString();
      const diff = (engine.diamondRate || 1750) - (engine.diamondRatePrev || engine.diamondRate || 1750);
      const diffTxt = diff > 0 ? ` ▲+${diff}` : (diff < 0 ? ` ▼${diff}` : ' ━±0');
      if (dom.tradeRateVal) dom.tradeRateVal.textContent = `${engine.diamondRate.toLocaleString()}${diffTxt}`;
      if (dom.tradeRateCountdown) {
        dom.tradeRateCountdown.textContent = `📈 株価ランダム変動！次の値動きまで ${Math.max(0, Math.ceil(engine.diamondRateTimer || 0))}秒`;
      }
      if (msg && dom.tradeMsg) dom.tradeMsg.textContent = msg;
      if (dom.btnCoinToDia1) dom.btnCoinToDia1.disabled = engine.coins < engine.diamondRate;
      if (dom.btnCoinToDia5) dom.btnCoinToDia5.disabled = engine.coins < engine.diamondRate * 5;
      if (dom.btnDiaToCoin1) dom.btnDiaToCoin1.disabled = engine.diamonds < 1;
      if (dom.btnDiaToCoin5) dom.btnDiaToCoin5.disabled = engine.diamonds < 5;
    }

    // 🧰 宝箱モーダル描画（v2.4：ランク1＝20,000🪙 / ランク2＝50,000🪙！）
    function renderChestModal(msg) {
      if (!engine || !dom.chestModal) return;
      if (dom.chestCoins) dom.chestCoins.textContent = engine.coins.toLocaleString();
      if (dom.chestOwned) dom.chestOwned.textContent = String(engine.ownedChests || 0);
      if (dom.chestOwnedR2) dom.chestOwnedR2.textContent = String(engine.ownedChestsR2 || 0);
      if (msg && dom.chestMsg) dom.chestMsg.textContent = msg;
      if (dom.btnBuyChest1) dom.btnBuyChest1.disabled = engine.coins < 20000;
      if (dom.btnBuyChest5) dom.btnBuyChest5.disabled = engine.coins < 100000;
      if (dom.btnBuyChestR2) dom.btnBuyChestR2.disabled = engine.coins < 50000;
    }

    // 🏪 マーケットモーダル描画（v2.4：ダイヤでタンク＆スキンを売買！）
    let activeMarketTab = 'buy';
    function renderMarketModal(msg) {
      if (!engine || !dom.marketBody) return;
      if (dom.marketDiamonds) dom.marketDiamonds.textContent = engine.diamonds.toLocaleString();
      if (msg && dom.marketMsg) dom.marketMsg.textContent = msg;
      if (dom.tabMarketBuy) dom.tabMarketBuy.className = 'btn ' + (activeMarketTab === 'buy' ? 'btn-play' : 'btn-sec');
      if (dom.tabMarketSell) dom.tabMarketSell.className = 'btn ' + (activeMarketTab === 'sell' ? 'btn-play' : 'btn-sec');
      dom.marketBody.innerHTML = '';

      if (activeMarketTab === 'buy') {
        engine._seedMarketNpcListings();
        engine.marketListings.forEach((it) => {
          const card = document.createElement('div');
          card.className = 'tg-shop-card';
          card.style.borderColor = it.isPlayerSeller ? '#22c55e' : (it.kind === 'tank' ? '#c084fc' : '#38bdf8');
          if (it.kind === 'tank' && TG.TANK_CLASSES[it.itemId]) {
            const cv = document.createElement('canvas');
            cv.width = 72; cv.height = 72;
            drawTankPreview(cv, TG.TANK_CLASSES[it.itemId]);
            card.appendChild(cv);
          } else {
            const sk = (TG.SKIN_DEFS || []).find((s) => s.id === it.itemId);
            const dot = document.createElement('div');
            dot.className = 'tg-skin-dot';
            dot.style.background = (sk && sk.body === 'rainbow') ? 'linear-gradient(135deg,#ef4444,#facc15,#22c55e,#38bdf8,#a855f7)' : ((sk && sk.body) || '#94a3b8');
            card.appendChild(dot);
          }
          const nm = document.createElement('strong'); nm.textContent = it.name;
          const sub = document.createElement('p');
          sub.textContent = `${it.sellerName} / 目安: 💎${it.fairDiamonds}`;
          const btn = document.createElement('button');
          btn.className = 'btn ' + (it.isPlayerSeller ? 'btn-sec' : 'btn-play');
          btn.disabled = !it.isPlayerSeller && engine.diamonds < it.priceDiamonds;
          btn.textContent = it.isPlayerSeller ? `↩️ 出品取消 (💎${it.priceDiamonds})` : `💎 ${it.priceDiamonds} で購入`;
          btn.addEventListener('click', () => {
            const res = it.isPlayerSeller ? engine.cancelMarketListing(it.id) : engine.buyMarketListing(it.id);
            renderMarketModal(res.msg);
            renderHud();
          });
          card.appendChild(nm); card.appendChild(sub); card.appendChild(btn);
          dom.marketBody.appendChild(card);
        });
      } else {
        const tankItems = Object.entries(engine.chestTankCounts || {}).filter(([, c]) => c > 0).map(([id, c]) => ({ kind: 'tank', id, count: c, name: TG.TANK_CLASSES[id]?.name || id }));
        const skinItems = Object.entries(engine.skinCounts || {}).filter(([, c]) => c > 0).map(([id, c]) => ({ kind: 'skin', id, count: c, name: (TG.SKIN_DEFS || []).find((s) => s.id === id)?.name || id }));
        const allOwned = [...tankItems, ...skinItems];
        if (allOwned.length === 0) {
          dom.marketBody.innerHTML = '<div style="grid-column:1/-1; text-align:center; padding:24px; font-weight:800; color:#64748b;">出品できる宝箱タンク・スキンがありません！宝箱やスキンガチャで手に入れよう！</div>';
          return;
        }
        allOwned.forEach((o) => {
          const fair = engine.getFairMarketPrice(o.kind, o.id);
          const card = document.createElement('div');
          card.className = 'tg-shop-card';
          card.style.borderColor = o.kind === 'tank' ? '#c084fc' : '#38bdf8';
          const nm = document.createElement('strong'); nm.textContent = `${o.name} (所持×${o.count})`;
          const hint = document.createElement('p'); hint.textContent = `適正相場: 約💎${fair}（安いとすぐ売れる！）`;
          const row = document.createElement('div');
          row.className = 'tg-market-sell-row';
          const inp = document.createElement('input');
          inp.type = 'number'; inp.min = '1'; inp.max = '9999'; inp.value = String(fair);
          inp.className = 'tg-market-price-in';
          const btn = document.createElement('button');
          btn.className = 'btn btn-play';
          btn.style.flex = '1';
          btn.textContent = '💰 出品';
          btn.addEventListener('click', () => {
            const res = engine.listItemOnMarket(o.kind, o.id, Number(inp.value) || fair);
            renderMarketModal(res.msg);
            renderHud();
          });
          row.appendChild(inp); row.appendChild(btn);
          card.appendChild(nm); card.appendChild(hint); card.appendChild(row);
          dom.marketBody.appendChild(card);
        });
      }
    }

    // 🎁 プレイ時間ギフト3×3描画
    function renderGifts() {
      if (!engine || !dom.giftBody) return;
      if (dom.giftPlayTime) dom.giftPlayTime.textContent = `プレイ時間: ${fmtTime(engine.playTime)}`;
      dom.giftBody.innerHTML = '';
      (TG.GIFT_DEFS || []).forEach((g) => {
        const claimed = engine.claimedGifts.includes(g.id);
        const ready = !claimed && engine.playTime >= g.reqSec;
        const rem = Math.max(0, g.reqSec - engine.playTime);
        const tile = document.createElement('div');
        tile.className = 'tg-gift-tile' + (claimed ? ' claimed' : (ready ? ' ready' : ''));
        tile.innerHTML = `
          <div class="tg-gift-ico">${g.icon}</div>
          <strong>${g.title}</strong>
          <small>+${fmtShort(g.rewardXp)} XP</small>`;
        const btn = document.createElement('button');
        btn.className = 'btn ' + (ready ? 'btn-play' : 'btn-sec');
        btn.style.cssText = 'width:100%; padding:5px 6px; font-size:0.72rem; margin-top:4px;';
        btn.disabled = !ready;
        btn.textContent = claimed ? '✅ 受取済' : (ready ? '🎁 受取！' : `残り ${fmtTime(rem)}`);
        btn.addEventListener('click', () => {
          if (engine.claimGiftById(g.id)) { renderGifts(); renderHud(); }
        });
        tile.appendChild(btn);
        dom.giftBody.appendChild(tile);
      });
    }

    // 📰 パッチノート描画
    function renderPatchNotes() {
      if (!dom.patchNotesBody) return;
      dom.patchNotesBody.innerHTML = '';
      (TG.PATCH_NOTES || []).forEach((p, idx) => {
        const card = document.createElement('div');
        card.className = 'tg-patch-card' + (idx === 0 ? ' latest' : '');
        const itemsHtml = (p.items || []).map((it) => `<li>${it}</li>`).join('');
        card.innerHTML = `
          <div class="tg-patch-head">
            <span class="tg-patch-ver">${p.ver}</span>
            <span class="tg-patch-date">${p.date || ''}</span>
          </div>
          <div class="tg-patch-title">${p.title || ''}</div>
          <ul class="tg-patch-list">${itemsHtml}</ul>`;
        dom.patchNotesBody.appendChild(card);
      });
    }

    // 📋 クエスト描画（デイリー / 毎週 / ユニーク、期間ロック表示！）
    function renderQuests() {
      if (!engine || !dom.questBody) return;
      dom.tabQuestDaily.classList.toggle('active', activeQuestCat === 'daily');
      dom.tabQuestWeekly.classList.toggle('active', activeQuestCat === 'weekly');
      if (dom.tabQuestUnique) dom.tabQuestUnique.classList.toggle('active', activeQuestCat === 'unique');
      dom.questBody.innerHTML = '';

      const list = (TG.QUEST_DEFS || []).filter((q) => q.cat === activeQuestCat);
      const activeList = list.filter((q) => !engine._getQuestState(q.id).claimed);
      const doneList = list.filter((q) => engine._getQuestState(q.id).claimed);

      const renderCard = (q, isDone) => {
        const prereqLocked = !!(q.requiresTank && !engine.unlockedUniqueTanks.includes(q.requiresTank));
        const st = engine._getQuestState(q.id);
        const ready = !prereqLocked && !st.claimed && engine._isQuestComplete(q, st);
        const doneLabel = q.cat === 'daily' ? '明日リセット' : (q.cat === 'weekly' ? '来週リセット' : '解放済み');
        const rewardLabel = q.unlockTank
          ? `${q.icon || '💥'} ${TG.TANK_CLASSES[q.unlockTank]?.name || q.unlockTank}`
          : (q.rewardSpins ? `+${fmtShort(q.rewardXp)} XP +${q.rewardSpins}🎡` : `+${fmtShort(q.rewardXp)} XP`);

        let barsHtml = '';
        if (q.conditions && q.conditions.length > 0) {
          barsHtml = q.conditions.map((c, idx) => {
            const val = prereqLocked ? 0 : (isDone ? c.target : ((st.condValues && st.condValues[idx]) || 0));
            const cpct = Math.min(100, (val / Math.max(1, c.target)) * 100);
            const cDone = val >= c.target;
            return `
              <div class="tg-qbar" style="margin-top:4px;">
                <div class="tg-qbar-fill ${cDone ? 'ready' : ''}" style="width:${isDone ? 100 : cpct}%"></div>
                <span class="tg-qbar-num">${c.label}: ${prereqLocked ? '未解放' : `${val}/${c.target}`}</span>
              </div>`;
          }).join('');
        } else {
          const pct = prereqLocked ? 0 : Math.min(100, (st.value / Math.max(1, q.target)) * 100);
          barsHtml = `
            <div class="tg-qbar">
              <div class="tg-qbar-fill ${ready ? 'ready' : ''}" style="width:${isDone ? 100 : pct}%"></div>
              <span class="tg-qbar-num">${prereqLocked ? '未解放' : (isDone ? doneLabel : `${st.value}/${q.target}`)}</span>
            </div>`;
        }

        const card = document.createElement('div');
        card.className = 'tg-qcard' + (isDone || prereqLocked ? ' done' : '');
        card.innerHTML = `
          <div class="tg-qcard-left">
            <div class="tg-qcard-title">${prereqLocked ? '🔒 ' : ''}${q.title}</div>
            <div class="tg-qcard-desc">◆ ${prereqLocked ? `${TG.TANK_CLASSES[q.requiresTank]?.name || q.requiresTank}を解放すると挑戦可能！` : q.desc}</div>
            ${barsHtml}
          </div>`;
        const rw = document.createElement('button');
        rw.className = 'tg-qcard-reward' + (ready ? ' ready' : '');
        rw.disabled = !ready;
        rw.innerHTML = `<span>${prereqLocked ? '🔒' : q.icon}</span><strong>${prereqLocked ? 'ロック' : (isDone ? '完了' : (ready ? '🎁 受取!' : rewardLabel))}</strong>`;
        rw.addEventListener('click', () => {
          if (engine.claimQuest(q.id)) { renderQuests(); renderHud(); }
        });
        card.appendChild(rw);
        dom.questBody.appendChild(card);
      };

      activeList.forEach((q) => renderCard(q, false));
      if (doneList.length > 0) {
        const sep = document.createElement('div');
        sep.style.cssText = 'font-weight:900; color:#16a34a; font-size:0.95rem; margin-top:4px;';
        sep.textContent = '✅ 完了（次回リセットまで再挑戦不可）';
        dom.questBody.appendChild(sep);
        doneList.forEach((q) => renderCard(q, true));
      }
    }

    // 📈 アップグレード画面（炎/氷クラス時は弾耐久→総熱量/総霜量、弾速→炎範囲/霜範囲、発射レート→チャージレート！）
    function renderStats() {
      if (!engine || !engine.player) return;
      dom.valStatPts.textContent = String(engine.player.statPoints);
      dom.statRows.innerHTML = '';
      const pCls = TG.TANK_CLASSES[engine.player.classId] || TG.TANK_CLASSES.basic;
      TG.STAT_DEFS.forEach((st, idx) => {
        const cur = engine.player.stats[st.id] || 0;
        const curMax = engine.getStatMax(st.id);
        const isLeft = (idx % 2) === 0;
        const isMax = cur >= curMax;
        let dispName = st.name;
        if (pCls.hasHeat) {
          if (st.id === 'bulletHp') dispName = '総熱量';
          else if (st.id === 'bulletSpeed') dispName = '炎範囲';
          else if (st.id === 'reload') dispName = 'チャージレート';
        } else if (pCls.hasFrost) {
          if (st.id === 'bulletHp') dispName = '総霜量';
          else if (st.id === 'bulletSpeed') dispName = '霜範囲';
          else if (st.id === 'reload') dispName = 'チャージレート';
        } else if (pCls.hasBeamEnergy) {
          if (st.id === 'bulletHp') dispName = 'ビームエネルギー';
          else if (st.id === 'bulletSpeed') dispName = 'ビーム範囲';
          else if (st.id === 'reload') dispName = 'チャージレート';
        }

        const row = document.createElement('div');
        row.className = 'tg-up-row';
        const coinBtn = isMax ? document.createElement('button') : null;
        if (coinBtn) {
          coinBtn.className = 'tg-up-gem';
          coinBtn.style.cursor = 'pointer';
          coinBtn.title = `上限${curMax}到達！クリックしてアップグレードショップで拡張`;
          coinBtn.textContent = '🪙';
          coinBtn.addEventListener('click', () => {
            sfx.play('click');
            renderUpgradeShop();
            if (dom.upgradeShopModal) dom.upgradeShopModal.classList.remove('hidden');
          });
        }
        const barBtn = document.createElement('button');
        barBtn.className = 'tg-up-bar';
        barBtn.style.background = `linear-gradient(180deg, ${st.color}, ${st.color}cc)`;
        barBtn.innerHTML = `<span class="tg-up-ico">${st.icon}</span><span class="tg-up-name">${dispName}</span><span class="tg-up-key">${st.key}</span>`;
        barBtn.addEventListener('click', () => {
          if (engine.upgradeStat(st.id) && engine.player && engine.player.statPoints <= 0) {
            statsVisible = false;
            dom.statsPanel.classList.add('hidden');
          }
        });

        const numBox = document.createElement('div');
        numBox.className = 'tg-up-num';
        numBox.style.background = st.color;
        numBox.textContent = `${cur}/${curMax}`;

        if (isLeft && coinBtn) row.appendChild(coinBtn);
        row.appendChild(barBtn);
        row.appendChild(numBox);
        if (!isLeft && coinBtn) row.appendChild(coinBtn);
        dom.statRows.appendChild(row);
      });
    }

    // ⚡ 進化画面（進化画面.PNG準拠：初期7種＋未実装ロック2種）
    function renderEvolution() {
      if (!engine || engine.scene !== 'arena' || engine.isDead) {
        dom.evolvePanel.classList.add('hidden');
        return;
      }
      const avail = engine.getAvailableEvolutions();
      const canEvolve = avail.length > 0;
      dom.evolveBadge.textContent = String(avail.length);
      dom.evolveBadge.classList.toggle('hidden', !canEvolve);

      if (!evolveVisible) {
        dom.evolvePanel.classList.add('hidden');
        return;
      }
      dom.evolvePanel.classList.remove('hidden');
      dom.evolveCards.innerHTML = '';

      // 現在のクラスに応じた進化先リストを表示（Defaultなら初期7種+Blast Lord+Railgun、それ以外はcur.next）
      const curCls = TG.TANK_CLASSES[engine.player.classId] || TG.TANK_CLASSES.basic;
      const allIds = engine.player.classId === 'basic'
        ? [...TG.STARTER_EVOLUTIONS, 'blast_lord', 'railgun']
        : (curCls.next || []);
      if (allIds.length === 0) {
        dom.evolveCards.innerHTML = '<div style="grid-column:1/-1; background:rgba(15,20,30,0.9); padding:12px 18px; border-radius:12px; font-weight:900; color:#fde047;">✅ このルートの最終進化に到達しました！</div>';
        return;
      }
      allIds.forEach((id) => {
        const cls = TG.TANK_CLASSES[id];
        const unlockedNow = avail.some((a) => a.id === id);
        const needsQuest = cls.questUnlock && !engine.unlockedUniqueTanks.includes(id);
        const tile = document.createElement('button');
        tile.className = 'tg-ev-tile' + ((!unlockedNow || cls.locked || needsQuest) ? ' tg-unimpl' : '');
        tile.disabled = !unlockedNow || cls.locked || needsQuest;

        const nameEl = document.createElement('strong');
        nameEl.textContent = cls.name;
        const c = document.createElement('canvas');
        c.width = 76; c.height = 76;
        drawTankPreview(c, cls);

        tile.appendChild(nameEl);
        tile.appendChild(c);

        if (cls.locked) {
          const lb = document.createElement('span');
          lb.className = 'tg-ev-lock-badge';
          lb.textContent = '💎 未実装';
          tile.appendChild(lb);
        } else if (needsQuest) {
          const lb = document.createElement('span');
          lb.className = 'tg-ev-lock-badge';
          lb.textContent = 'クエスト 📋';
          tile.appendChild(lb);
        } else if (!unlockedNow) {
          const lb = document.createElement('span');
          lb.className = 'tg-ev-lock-badge';
          lb.textContent = engine.player.classId === id ? '装備中' : `Lv.${cls.reqLv}`;
          tile.appendChild(lb);
        } else {
          tile.addEventListener('click', () => {
            if (engine.evolvePlayer(id)) {
              evolveVisible = false;
              dom.evolvePanel.classList.add('hidden');
            }
          });
        }
        dom.evolveCards.appendChild(tile);
      });
    }

    engine = new TG.TankGameEngine(document.getElementById('gameCanvas'), {
      onSound: (k) => sfx.play(k),
      onThemeChange: (th) => updateThemeBtn(th),
      onLowPowerChange: (on) => updateLowPowerBtn(on),
      onVolumeChange: (v) => updateVolumeUI(v),
      onOnlineStatus: (st, txt) => {
        if (dom.valOnlineStatus) dom.valOnlineStatus.textContent = txt || 'オフライン';
        if (dom.btnToggleOnline) {
          const on = !!(engine && engine.onlineConfig && engine.onlineConfig.enabled);
          dom.btnToggleOnline.textContent = on ? '🌐 オンライン ON' : 'オフライン';
          dom.btnToggleOnline.className = 'btn ' + (on ? 'btn-play' : 'btn-sec');
        }
      },
      onUpgradeDenied: (msg) => showBannerWarn(msg),
      onResetCancelled: (msg) => showBannerWarn(msg),
      onSceneChange: (scene) => {
        const isArena = scene === 'arena';
        statsVisible = false;
        evolveVisible = false;
        dom.btnToggleEvolve.classList.toggle('hidden', !isArena);
        dom.btnToggleStats.classList.toggle('hidden', !isArena);
        dom.statsPanel.classList.add('hidden');
        dom.evolvePanel.classList.add('hidden');
        dom.lobbyZoneModal.classList.add('hidden');
        dom.deathModal.classList.add('hidden');
        dom.btnResetLobby.disabled = !isArena;
        dom.btnResetLobby.classList.toggle('tg-unimpl', !isArena);
        if (isArena) renderStats();
        renderHud();
        renderLeaderboard();
      },
      onLobbyZone: (zoneId) => {
        if (!zoneId) { dom.lobbyZoneModal.classList.add('hidden'); return; }
        if (zoneId === 'tank_shop') {
          dom.lobbyZoneModal.classList.add('hidden');
          renderTankShop();
          dom.tankShopModal.classList.remove('hidden');
          return;
        }
        if (zoneId === 'skin_shop') {
          dom.lobbyZoneModal.classList.add('hidden');
          renderSkinShopModal();
          dom.skinShopModal.classList.remove('hidden');
          return;
        }
        if (zoneId === 'wheel_pad') {
          dom.lobbyZoneModal.classList.add('hidden');
          renderSpinModal();
          dom.spinModal.classList.remove('hidden');
          return;
        }
        if (zoneId === 'trade_pad') {
          dom.lobbyZoneModal.classList.add('hidden');
          renderTradeModal();
          dom.tradeModal.classList.remove('hidden');
          return;
        }
        if (zoneId === 'chest_pad') {
          dom.lobbyZoneModal.classList.add('hidden');
          sfx.play('click');
          renderChestModal();
          dom.chestModal.classList.remove('hidden');
          return;
        }
        if (zoneId === 'upgrade_pad') {
          dom.lobbyZoneModal.classList.add('hidden');
          sfx.play('click');
          renderUpgradeShop();
          if (dom.upgradeShopModal) dom.upgradeShopModal.classList.remove('hidden');
          return;
        }
        if (zoneId === 'server_hop') {
          dom.lobbyZoneModal.classList.add('hidden');
          sfx.play('click');
          openServerHopModal();
          return;
        }
        if (zoneId === 'market') {
          dom.lobbyZoneModal.classList.add('hidden');
          sfx.play('click');
          activeMarketTab = 'buy';
          renderMarketModal();
          if (dom.marketModal) dom.marketModal.classList.remove('hidden');
          return;
        }
        const z = (TG.LOBBY_ZONES || []).find((x) => x.id === zoneId);
        dom.zoneTitle.textContent = z ? `${z.icon} ${z.label}` : '🚧 未実装';
        dom.zoneDesc.textContent = 'この施設は現在未実装です。北の赤い「▶ スポーン」ゲートから戦場へ出撃しよう！';
        dom.lobbyZoneModal.classList.remove('hidden');
      },
      onEvolutionAvailable: () => {
        if (engine && engine.scene === 'arena' && !engine.isDead) {
          evolveVisible = true;
          statsVisible = false;
          dom.statsPanel.classList.add('hidden');
          renderEvolution();
        }
      },
      onStatPointsGained: (pts) => {
        if (engine && engine.scene === 'arena' && !engine.isDead && pts > 0 && !evolveVisible) {
          statsVisible = true;
          dom.statsPanel.classList.remove('hidden');
          renderStats();
        }
      },
      onAutoFireChange: (on) => dom.btnFireToggle.classList.toggle('active', on),
      onToggleStats: () => toggleStatsPanel(),
      onToggleEvolve: () => toggleEvolvePanel(),
      onPlayerDeath: (info) => {
        const capTxt = info.cappedAt60 ? ' (Lv.60上限)' : '';
        dom.deathStats.innerHTML = `
          <span>⚔️ 撃破者: <strong style="color:#fca5a5;">${info.killerName || '敵タンク'}</strong></span>
          <span>⭐ 到達: <strong>Lv.${info.level}</strong></span>
          <span>💥 撃破: <strong>${info.kills}台</strong></span>
          <span>⏱️ 生存: <strong>${fmtTime(info.survivalSec)}</strong></span>
          <span>🔄 次回: <strong style="color:#4ade80;">Lv.${info.respawnLevel}${capTxt}</strong></span>`;
        dom.deathModal.classList.remove('hidden');
      },
      onHudUpdate: () => renderHud()
    });

    if (engine.combatDisconnectNotice) {
      showBannerWarn(engine.combatDisconnectNotice);
    }

    updateThemeBtn(engine.bgTheme);
    updateVolumeUI(engine.volume);
    if (dom.inputOnlineName && engine.onlineConfig) dom.inputOnlineName.value = engine.onlineConfig.playerName || 'Player';
    if (dom.inputOnlineRoom && engine.onlineConfig) dom.inputOnlineRoom.value = engine.onlineConfig.room || 'main';
    if (dom.btnToggleOnline && engine.onlineConfig) {
      dom.btnToggleOnline.textContent = engine.onlineConfig.enabled ? '🌐 オンライン ON' : 'オフライン';
      dom.btnToggleOnline.className = 'btn ' + (engine.onlineConfig.enabled ? 'btn-play' : 'btn-sec');
    }

    function renderHud() {
      if (!engine) return;
      if (dom.valCoins) dom.valCoins.textContent = fmtShort(engine.coins);
      if (dom.valDiamonds) dom.valDiamonds.textContent = fmtShort(engine.diamonds || 0);
      const p = engine.player;
      if (p) {
        const need = TG.xpForNextLevel(p.level);
        const pct = Math.min(100, (p.xp / Math.max(1, need)) * 100);
        dom.xpBarFill.style.width = `${pct}%`;
        dom.valXpText.textContent = `${fmtShort(p.xp)}/${fmtShort(need)}`;
        dom.valLevelText.textContent = `レベル${p.level}`;

        dom.valRankLabel.textContent = `ランク${engine.rank}`;

        const pts = engine.scene === 'arena' ? (p.statPoints || 0) : 0;
        dom.statPtsBadge.textContent = String(pts);
        dom.statPtsBadge.classList.toggle('hidden', pts <= 0);
      }

      const rClaim = engine.getClaimableRankTaskCount();
      if (dom.rankBadge) {
        dom.rankBadge.textContent = String(rClaim);
        dom.rankBadge.classList.toggle('hidden', rClaim <= 0);
      }

      const qClaim = engine.getClaimableQuestCount();
      dom.questBadge.textContent = String(qClaim);
      dom.questBadge.classList.toggle('hidden', qClaim <= 0);

      const gClaim = engine.getClaimableGiftCount();
      dom.giftBadge.textContent = String(gClaim);
      dom.giftBadge.classList.toggle('hidden', gClaim <= 0);

      if (engine.scene === 'arena' && p) {
        if (statsVisible && (p.statPoints || 0) <= 0) {
          statsVisible = false;
          dom.statsPanel.classList.add('hidden');
        }
        if (statsVisible) renderStats();
        renderEvolution();
      }
    }

    function renderLiveOverlays(dt) {
      if (!engine) return;
      if (alertTimer > 0) alertTimer = Math.max(0, alertTimer - dt);

      // 戦闘モード左下表示
      const ct = (engine.scene === 'arena' && engine.player && !engine.isDead) ? engine.player.combatTimer : 0;
      dom.combatBadge.classList.toggle('hidden', ct <= 0);
      if (ct > 0) dom.valCombatTime.textContent = `${Math.ceil(ct)}s`;

      // 🔥 炎の熱量 / ❄️ 氷の霜量 / ⚡ レールガンのビームエネルギー / 🔋 ガトラーチャージHUDゲージ
      const p = engine.player;
      const pCls = p ? TG.TANK_CLASSES[p.classId] : null;
      const showEnergy = engine.scene === 'arena' && p && !engine.isDead && pCls && (pCls.hasHeat || pCls.hasFrost || pCls.hasBeamEnergy || pCls.isGatlerCharge);
      dom.energyGaugeWrap.classList.toggle('hidden', !showEnergy);
      if (showEnergy) {
        if (pCls.isGatlerCharge) {
          const pct = Math.max(0, Math.min(100, Math.round(p.gatlerCharge || 0)));
          const bursting = (p.gatlerBurst || 0) > 0;
          dom.energyGaugeWrap.classList.toggle('empty', false);
          dom.energyLabel.textContent = bursting ? '💥 連射放出中！' : '🔋 弾チャージ';
          dom.energyVal.textContent = `${pct}%`;
          dom.energyFill.style.width = `${pct}%`;
          dom.energyFill.className = 'tg-energy-fill ' + (bursting ? 'heat' : 'frost');
        } else {
          const maxE = engine.getMaxEnergy(p);
          const curE = Math.max(0, Math.min(maxE, Math.round(p.energy ?? maxE)));
          const pct = Math.round((curE / Math.max(1, maxE)) * 100);
          const empty = pCls.hasBeamEnergy ? (curE < (pCls.beamCost || 26)) : (curE <= 0);
          dom.energyGaugeWrap.classList.toggle('empty', empty);
          if (pCls.hasHeat) {
            dom.energyLabel.textContent = empty ? '🔥 熱量切れ！(攻撃力0)' : '🔥 熱量';
          } else if (pCls.hasFrost) {
            dom.energyLabel.textContent = empty ? '❄️ 霜量切れ！(攻撃力0)' : '❄️ 霜量';
          } else {
            dom.energyLabel.textContent = empty ? '⚡ チャージ中...' : '⚡ ビームエネルギー';
          }
          dom.energyVal.textContent = `${curE} / ${maxE}`;
          dom.energyFill.style.width = `${pct}%`;
          dom.energyFill.className = 'tg-energy-fill ' + (pCls.hasHeat ? 'heat' : 'frost');
        }
      }

      // リセット中カウントダウン or ポイント不足警告
      if (engine.resetTimer > 0) {
        const inCombat = engine.player && engine.player.combatTimer > 0;
        dom.centerBanner.textContent = inCombat
          ? `リセット中！ [レベル半分⚠️] (${engine.resetTimer.toFixed(1)}秒)`
          : `リセット中！ [XP✅] (${engine.resetTimer.toFixed(1)}秒)`;
        dom.centerBanner.className = 'tg-center-banner ' + (inCombat ? 'warn' : 'reset');
      } else if (alertTimer > 0) {
        dom.centerBanner.textContent = alertText;
        dom.centerBanner.className = 'tg-center-banner warn';
      } else {
        dom.centerBanner.className = 'tg-center-banner hidden';
      }
    }

    // v2.1.5 ランキング用ミニタンク画像キャッシュ＆差分スキップ（毎秒のDOM/Canvas大量生成によるフリーズを完全解消！）
    const lbTankIconCache = {};
    let lastLbSig = '';
    function getLbTankIconUrl(cls) {
      if (!cls || !cls.id) return '';
      if (lbTankIconCache[cls.id] !== undefined) return lbTankIconCache[cls.id];
      try {
        const cv = document.createElement('canvas');
        cv.width = 34; cv.height = 34;
        drawTankPreview(cv, cls);
        const url = (typeof cv.toDataURL === 'function') ? cv.toDataURL() : '';
        lbTankIconCache[cls.id] = url;
        return url;
      } catch (e) {
        lbTankIconCache[cls.id] = '';
        return '';
      }
    }

    function renderLeaderboard() {
      if (!engine || !dom.lbRows) return;
      const top = engine.getLeaderboard();
      let sig = '';
      for (let i = 0; i < top.length; i++) {
        const t = top[i];
        const needXp = Math.max(1, TG.xpForNextLevel(t.level || 1));
        const pctInt = Math.round(Math.max(0, Math.min(100, ((t.xp || 0) / needXp) * 100)));
        sig += `${t.id}:${t.classId}:${t.level}:${pctInt}:${t.isPlayer ? 1 : 0}|`;
      }
      if (sig === lastLbSig) return;
      lastLbSig = sig;

      dom.lbRows.innerHTML = '';
      top.forEach((t, i) => {
        const cls = TG.TANK_CLASSES[t.classId] || TG.TANK_CLASSES.basic;
        const needXp = Math.max(1, TG.xpForNextLevel(t.level || 1));
        const xpPct = Math.max(0, Math.min(100, ((t.xp || 0) / needXp) * 100));

        const row = document.createElement('div');
        row.className = 'tg-lb-row' + (t.isPlayer ? ' me' : '');

        const left = document.createElement('div');
        left.className = 'tg-lb-left';
        const rankSpan = document.createElement('span');
        rankSpan.className = 'tg-lb-rank';
        rankSpan.textContent = String(i + 1);
        const iconUrl = getLbTankIconUrl(cls);
        let iconEl;
        if (iconUrl) {
          iconEl = document.createElement('img');
          iconEl.className = 'tg-lb-tank-cv';
          iconEl.width = 34; iconEl.height = 34;
          iconEl.src = iconUrl;
          iconEl.alt = cls.name || '';
        } else {
          iconEl = document.createElement('canvas');
          iconEl.className = 'tg-lb-tank-cv';
          iconEl.width = 34; iconEl.height = 34;
          drawTankPreview(iconEl, cls);
        }
        const nameSpan = document.createElement('span');
        nameSpan.className = 'tg-lb-name';
        nameSpan.textContent = t.name;
        left.appendChild(rankSpan);
        left.appendChild(iconEl);
        left.appendChild(nameSpan);

        const lvBox = document.createElement('div');
        lvBox.className = 'tg-lb-lv';
        lvBox.innerHTML = `<strong>${t.level}</strong><span class="tg-lb-xp-track"><span class="tg-lb-xp-fill" style="width:${xpPct.toFixed(1)}%"></span></span>`;

        row.appendChild(left);
        row.appendChild(lvBox);
        dom.lbRows.appendChild(row);
      });
    }

    // インデックスのドラッグパン対応
    if (dom.idxScrollViewport) {
      let dragging = false, sx = 0, sy = 0, sl = 0, st = 0;
      dom.idxScrollViewport.addEventListener('mousedown', (e) => {
        if (e.target && e.target.closest && e.target.closest('button')) return;
        dragging = true;
        sx = e.clientX; sy = e.clientY;
        sl = dom.idxScrollViewport.scrollLeft; st = dom.idxScrollViewport.scrollTop;
      });
      window.addEventListener('mousemove', (e) => {
        if (!dragging) return;
        dom.idxScrollViewport.scrollLeft = sl - (e.clientX - sx);
        dom.idxScrollViewport.scrollTop = st - (e.clientY - sy);
      });
      window.addEventListener('mouseup', () => { dragging = false; });
    }

    dom.btnToggleEvolve.addEventListener('click', () => toggleEvolvePanel());
    dom.btnToggleStats.addEventListener('click', () => toggleStatsPanel());
    dom.btnOpenIndex.addEventListener('click', () => { renderTankIndex(); dom.indexModal.classList.remove('hidden'); });
    dom.btnCloseIndex.addEventListener('click', () => dom.indexModal.classList.add('hidden'));
    if (dom.idxFilterBar) {
      dom.idxFilterBar.querySelectorAll('.tg-fbtn').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeIdxCat = btn.dataset.cat || 'all';
          dom.idxFilterBar.querySelectorAll('.tg-fbtn').forEach((b) => b.classList.toggle('active', b === btn));
          renderTankIndex();
        });
      });
    }

    // ランク・バッグ・スキンショップ・設定イベント
    dom.btnOpenRank.addEventListener('click', () => { renderRankModal(); dom.rankModal.classList.remove('hidden'); });
    dom.btnCloseRank.addEventListener('click', () => dom.rankModal.classList.add('hidden'));

    dom.btnOpenBag.addEventListener('click', () => { renderBagModal(); dom.bagModal.classList.remove('hidden'); });
    dom.btnCloseBag.addEventListener('click', () => dom.bagModal.classList.add('hidden'));
    dom.btnBagToSkinShop.addEventListener('click', () => {
      dom.bagModal.classList.add('hidden');
      renderSkinShopModal();
      dom.skinShopModal.classList.remove('hidden');
    });

    dom.btnCloseSkinShop.addEventListener('click', () => dom.skinShopModal.classList.add('hidden'));
    dom.btnRoll1.addEventListener('click', () => renderSkinShopModal(engine.rollSkinGacha(1)));
    dom.btnRoll5.addEventListener('click', () => renderSkinShopModal(engine.rollSkinGacha(5)));

    // 🖥️ サーバーホップ画面描画（全5サーバー・スクロール対応・画像準拠！）
    function renderServerHopCards(remoteMap, msg) {
      if (!engine || !dom.serverHopList) return;
      if (dom.serverHopMsg && msg) dom.serverHopMsg.textContent = msg;
      const list = engine.buildServerListView(remoteMap);
      dom.serverHopList.innerHTML = '';

      list.forEach((sv) => {
        const card = document.createElement('div');
        card.className = 'tg-sv-card' + (sv.isCurrent ? ' current' : '');

        const head = document.createElement('div');
        head.className = 'tg-sv-head';

        const pills = document.createElement('div');
        pills.className = 'tg-sv-pills';
        pills.innerHTML = `
          <span class="tg-sv-pill">👥 ${sv.totalCount}/${sv.maxCount}</span>
          <span class="tg-sv-pill">${sv.flag}</span>
          <span class="tg-sv-pill">🎯 ${fmtShort(sv.topLevel)}</span>
          <span class="tg-sv-pill">⭐ ${fmtShort(sv.totalLevel)}</span>
          <span class="tg-sv-pill">ℹ️ ${sv.code}</span>`;

        const playingLock = (engine.scene === 'arena' && !engine.isDead);
        const joinBtn = document.createElement('button');
        joinBtn.className = 'tg-sv-join-btn' + (sv.isCurrent ? ' current' : ((sv.isFullBlocked || playingLock) ? ' full' : ''));
        if (sv.isCurrent) {
          joinBtn.disabled = true;
          joinBtn.textContent = '✅ 接続中';
        } else if (playingLock) {
          joinBtn.disabled = true;
          joinBtn.textContent = '⚔️ プレイ中不可';
        } else if (sv.isFullBlocked) {
          joinBtn.disabled = true;
          joinBtn.textContent = '🚫 満員 (20/20)';
        } else {
          joinBtn.textContent = '▶ 参加する';
          joinBtn.addEventListener('click', () => {
            sfx.play('click');
            const res = engine.hopToServer(sv.id, sv);
            if (dom.serverHopMsg) dom.serverHopMsg.textContent = res.msg;
            if (res.ok) {
              lastLbSig = '';
              renderLeaderboard();
              renderHud();
              renderServerHopCards(remoteMap, res.msg);
            }
          });
        }
        head.appendChild(pills);
        head.appendChild(joinBtn);
        card.appendChild(head);

        const grid = document.createElement('div');
        grid.className = 'tg-sv-grid';
        sv.members.forEach((m) => {
          const pEl = document.createElement('div');
          pEl.className = 'tg-sv-player' + (m.isPlayer ? ' me' : '');
          const info = document.createElement('div');
          info.className = 'tg-sv-pinfo';
          const tagHtml = m.isPlayer
            ? '<span class="tg-sv-ptag online">YOU</span>'
            : (m.isRemotePlayer ? '<span class="tg-sv-ptag online">ONLINE</span>' : '<span class="tg-sv-ptag">NPC</span>');
          info.innerHTML = `<div class="tg-sv-pname">${m.name}</div><div class="tg-sv-plv">⭐ ${m.level} ${tagHtml}</div>`;
          pEl.appendChild(info);

          const cls = TG.TANK_CLASSES[m.classId] || TG.TANK_CLASSES.basic;
          const iconUrl = getLbTankIconUrl(cls);
          if (iconUrl) {
            const img = document.createElement('img');
            img.className = 'tg-sv-ptank';
            img.src = iconUrl;
            img.alt = cls.name || '';
            pEl.appendChild(img);
          } else {
            const cv = document.createElement('canvas');
            cv.className = 'tg-sv-ptank';
            cv.width = 34; cv.height = 34;
            drawTankPreview(cv, cls);
            pEl.appendChild(cv);
          }
          grid.appendChild(pEl);
        });
        card.appendChild(grid);
        dom.serverHopList.appendChild(card);
      });
    }

    function openServerHopModal() {
      if (!engine || !dom.serverHopModal) return;
      dom.serverHopModal.classList.remove('hidden');
      renderServerHopCards(null, '全5サーバー一覧を読み込み中...');
      if (engine.online && engine.online.enabled && engine.online.fetchAllServers) {
        engine.online.fetchAllServers().then((remoteMap) => {
          renderServerHopCards(remoteMap, '参加したいサーバーを選んで「▶ 参加する」を押してください（実プレイヤー20人で満員／NPC枠がある場合はNPCを1人消して入室）。');
        });
      } else {
        renderServerHopCards(null, '参加したいサーバーを選んで「▶ 参加する」を押してください（オンラインONで他プレイヤーもリアルタイム表示！）。');
      }
    }

    dom.btnOpenSettings.addEventListener('click', () => {
      updateThemeBtn(engine.bgTheme);
      updateLowPowerBtn(engine.lowPowerMode);
      updateVolumeUI(engine.volume);
      if (dom.inputOnlineName) dom.inputOnlineName.value = (engine.onlineConfig && engine.onlineConfig.playerName) || 'Player';
      dom.settingsModal.classList.remove('hidden');
    });
    dom.btnCloseSettings.addEventListener('click', () => dom.settingsModal.classList.add('hidden'));
    dom.btnSettingsTheme.addEventListener('click', () => engine.toggleBgTheme());
    if (dom.btnSettingsLowPower) {
      dom.btnSettingsLowPower.addEventListener('click', () => {
        sfx.play('click');
        engine.toggleLowPowerMode();
      });
    }
    if (dom.btnSettingsServerHop) {
      dom.btnSettingsServerHop.addEventListener('click', () => {
        sfx.play('click');
        dom.settingsModal.classList.add('hidden');
        openServerHopModal();
      });
    }
    if (dom.btnCloseServerHop) {
      dom.btnCloseServerHop.addEventListener('click', () => dom.serverHopModal.classList.add('hidden'));
    }
    if (dom.btnRefreshServers) {
      dom.btnRefreshServers.addEventListener('click', () => { sfx.play('click'); openServerHopModal(); });
    }
    dom.inputVolume.addEventListener('input', (e) => engine.setVolume(Number(e.target.value) / 100));
    if (dom.btnToggleOnline) {
      dom.btnToggleOnline.addEventListener('click', () => {
        const nextOn = !(engine.onlineConfig && engine.onlineConfig.enabled);
        engine.setOnlineConfig({
          enabled: nextOn,
          playerName: dom.inputOnlineName ? dom.inputOnlineName.value : 'Player',
          room: (engine.onlineConfig && engine.onlineConfig.room) || 'sv1'
        });
        dom.btnToggleOnline.textContent = nextOn ? '🌐 オンライン ON' : 'オフライン';
        dom.btnToggleOnline.className = 'btn ' + (nextOn ? 'btn-play' : 'btn-sec');
      });
    }
    // ✏️ プレイヤー名は入力と同時に即座に反映！
    if (dom.inputOnlineName) {
      const applyNameNow = () => {
        engine.setPlayerName(dom.inputOnlineName.value);
        lastLbSig = '';
        renderLeaderboard();
      };
      dom.inputOnlineName.addEventListener('input', applyNameNow);
      dom.inputOnlineName.addEventListener('change', applyNameNow);
    }

    dom.btnQuickSave.addEventListener('click', () => {
      engine.saveNow();
      dom.saveStatus.textContent = '✅ ブラウザにセーブしました！';
      sfx.play('upgrade');
    });
    dom.btnQuickLoad.addEventListener('click', () => {
      try {
        const raw = localStorage.getItem('tank_game_save_v15');
        if (!raw) { dom.saveStatus.textContent = '⚠️ セーブデータが見つかりません。'; return; }
        if (engine.importSaveData(JSON.parse(raw))) {
          dom.saveStatus.textContent = `✅ ロード完了！(レベル${engine.player?.level || 1} / ランク${engine.rank})`;
          sfx.play('evolve');
        }
      } catch (e) { dom.saveStatus.textContent = '❌ ロードに失敗しました。'; }
    });
    dom.btnExportJson.addEventListener('click', () => {
      const data = engine.exportSaveData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `tank-game-v157-lv${data.savedProgress?.level || 1}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
      dom.saveStatus.textContent = '📁 セーブファイル (.json) を書き出しました！';
      sfx.play('upgrade');
    });
    dom.btnImportJson.addEventListener('click', () => dom.fileImportInput.click());
    dom.fileImportInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          if (engine.importSaveData(JSON.parse(String(reader.result || '{}')))) {
            dom.saveStatus.textContent = `📂 ファイルからロード完了！(レベル${engine.player?.level || 1} / ランク${engine.rank})`;
            sfx.play('evolve');
          } else { dom.saveStatus.textContent = '❌ セーブファイルの形式が正しくありません。'; }
        } catch (err) { dom.saveStatus.textContent = '❌ JSON読み込みに失敗しました。'; }
      };
      reader.readAsText(file);
      dom.fileImportInput.value = '';
    });

    // 180度反転＆自動回転ボタン
    dom.btnFlip180.addEventListener('click', () => {
      dom.btnFlip180.classList.toggle('active', engine.toggleFlip180());
    });
    dom.btnAutoSpin.addEventListener('click', () => {
      dom.btnAutoSpin.classList.toggle('active', engine.toggleAutoSpin());
    });
    dom.btnCloseShop.addEventListener('click', () => { sfx.play('click'); dom.tankShopModal.classList.add('hidden'); });
    if (dom.btnCloseSpin) dom.btnCloseSpin.addEventListener('click', () => { sfx.play('click'); dom.spinModal.classList.add('hidden'); });
    if (dom.btnSpinOdds) dom.btnSpinOdds.addEventListener('click', () => { sfx.play('click'); if (dom.spinRatesArea) dom.spinRatesArea.classList.toggle('hidden'); });
    if (dom.btnSpinFast) dom.btnSpinFast.addEventListener('click', () => { sfx.play('click'); wheelFast = !wheelFast; renderSpinModal(); });
    if (dom.btnDoSpin) dom.btnDoSpin.addEventListener('click', () => startSpinAnimation());
    if (dom.btnCloseUpShop) dom.btnCloseUpShop.addEventListener('click', () => { sfx.play('click'); dom.upgradeShopModal.classList.add('hidden'); });
    if (dom.btnCloseTrade) dom.btnCloseTrade.addEventListener('click', () => dom.tradeModal.classList.add('hidden'));
    if (dom.btnCoinToDia1) dom.btnCoinToDia1.addEventListener('click', () => { const r = engine.tradeCoinsToDiamonds(1); renderTradeModal(r.msg); renderHud(); });
    if (dom.btnCoinToDia5) dom.btnCoinToDia5.addEventListener('click', () => { const r = engine.tradeCoinsToDiamonds(5); renderTradeModal(r.msg); renderHud(); });
    if (dom.btnDiaToCoin1) dom.btnDiaToCoin1.addEventListener('click', () => { const r = engine.tradeDiamondsToCoins(1); renderTradeModal(r.msg); renderHud(); });
    if (dom.btnDiaToCoin5) dom.btnDiaToCoin5.addEventListener('click', () => { const r = engine.tradeDiamondsToCoins(5); renderTradeModal(r.msg); renderHud(); });
    if (dom.btnCloseChest) dom.btnCloseChest.addEventListener('click', () => dom.chestModal.classList.add('hidden'));
    if (dom.btnBuyChest1) dom.btnBuyChest1.addEventListener('click', () => { const r = engine.buyChest(1, 1); renderChestModal(r.msg); renderHud(); });
    if (dom.btnBuyChest5) dom.btnBuyChest5.addEventListener('click', () => { const r = engine.buyChest(5, 1); renderChestModal(r.msg); renderHud(); });
    if (dom.btnBuyChestR2) dom.btnBuyChestR2.addEventListener('click', () => { const r = engine.buyChest(1, 2); renderChestModal(r.msg); renderHud(); });
    if (dom.btnCloseMarket) dom.btnCloseMarket.addEventListener('click', () => dom.marketModal.classList.add('hidden'));
    if (dom.tabMarketBuy) dom.tabMarketBuy.addEventListener('click', () => { activeMarketTab = 'buy'; renderMarketModal(); });
    if (dom.tabMarketSell) dom.tabMarketSell.addEventListener('click', () => { activeMarketTab = 'sell'; renderMarketModal(); });
    dom.btnOpenGifts.addEventListener('click', () => { renderGifts(); dom.giftModal.classList.remove('hidden'); });
    dom.btnCloseGifts.addEventListener('click', () => dom.giftModal.classList.add('hidden'));
    if (dom.idxSearchInput) {
      dom.idxSearchInput.addEventListener('input', (e) => {
        idxSearchQuery = String(e.target.value || '');
        renderTankIndex();
      });
    }
    dom.btnOpenQuests.addEventListener('click', () => { renderQuests(); dom.questModal.classList.remove('hidden'); });
    dom.btnCloseQuests.addEventListener('click', () => dom.questModal.classList.add('hidden'));
    if (dom.btnOpenPatchNotes) {
      dom.btnOpenPatchNotes.addEventListener('click', () => { renderPatchNotes(); dom.patchNotesModal.classList.remove('hidden'); });
    }
    if (dom.btnClosePatchNotes) {
      dom.btnClosePatchNotes.addEventListener('click', () => dom.patchNotesModal.classList.add('hidden'));
    }
    // 📱 モバイル仮想ジョイスティック＆キャンバス直接タッチ照準/射撃
    if (dom.mobileJoyZone && dom.mobileJoyKnob) {
      let joyId = null;
      const updateJoy = (touch) => {
        const rect = dom.mobileJoyZone.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const maxR = rect.width * 0.38;
        let dx = touch.clientX - cx;
        let dy = touch.clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
        engine.joyX = dx / maxR;
        engine.joyY = dy / maxR;
        dom.mobileJoyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
      };
      dom.mobileJoyZone.addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (joyId === null && e.changedTouches[0]) {
          joyId = e.changedTouches[0].identifier;
          updateJoy(e.changedTouches[0]);
        }
      }, { passive: false });
      dom.mobileJoyZone.addEventListener('touchmove', (e) => {
        e.preventDefault();
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === joyId) updateJoy(e.changedTouches[i]);
        }
      }, { passive: false });
      const endJoy = (e) => {
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === joyId) {
            joyId = null; engine.joyX = 0; engine.joyY = 0;
            dom.mobileJoyKnob.style.transform = 'translate(0px, 0px)';
          }
        }
      };
      dom.mobileJoyZone.addEventListener('touchend', endJoy);
      dom.mobileJoyZone.addEventListener('touchcancel', endJoy);
    }

    const canvasEl = document.getElementById('gameCanvas');
    if (canvasEl) {
      let aimTouchId = null;
      const setTouchAim = (touch) => {
        const rect = canvasEl.getBoundingClientRect();
        engine.mouseX = ((touch.clientX - rect.left) / rect.width) * canvasEl.width;
        engine.mouseY = ((touch.clientY - rect.top) / rect.height) * canvasEl.height;
      };
      canvasEl.addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (aimTouchId === null && e.changedTouches[0]) {
          aimTouchId = e.changedTouches[0].identifier;
          setTouchAim(e.changedTouches[0]);
          engine.mouseDown = true;
        }
      }, { passive: false });
      canvasEl.addEventListener('touchmove', (e) => {
        e.preventDefault();
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === aimTouchId) setTouchAim(e.changedTouches[i]);
        }
      }, { passive: false });
      const endAim = (e) => {
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === aimTouchId) {
            aimTouchId = null; engine.mouseDown = false;
          }
        }
      };
      canvasEl.addEventListener('touchend', endAim);
      canvasEl.addEventListener('touchcancel', endAim);
    }

    dom.tabQuestDaily.addEventListener('click', () => { activeQuestCat = 'daily'; renderQuests(); });
    dom.tabQuestWeekly.addEventListener('click', () => { activeQuestCat = 'weekly'; renderQuests(); });
    if (dom.tabQuestUnique) dom.tabQuestUnique.addEventListener('click', () => { activeQuestCat = 'unique'; renderQuests(); });
    dom.btnResetLobby.addEventListener('click', () => engine.startResetToLobby());
    dom.btnFireToggle.addEventListener('click', () => {
      engine.autoFire = !engine.autoFire;
      dom.btnFireToggle.classList.toggle('active', engine.autoFire);
    });
    dom.btnRespawn.addEventListener('click', () => engine.enterArena());
    dom.btnDeathLobby.addEventListener('click', () => engine.enterLobby());

    renderHud();
    renderLeaderboard();

    // 🧪 F12 開発者コンソールコマンド: test() / reset()
    global.test = () => {
      const res = engine.debugTestMode();
      renderHud();
      renderLeaderboard();
      if (!dom.questModal.classList.contains('hidden')) renderQuests();
      if (!dom.bagModal.classList.contains('hidden')) renderBagModal();
      if (!dom.indexModal.classList.contains('hidden')) renderTankIndex();
      console.log('🧪 [Tank Game!] test() 実行完了: 全クエストクリア＆レベル200にしました！', res);
      return res;
    };
    global.reset = () => {
      const res = engine.debugResetAll();
      statsVisible = false;
      evolveVisible = false;
      dom.statsPanel.classList.add('hidden');
      dom.evolvePanel.classList.add('hidden');
      renderHud();
      renderLeaderboard();
      if (!dom.questModal.classList.contains('hidden')) renderQuests();
      if (!dom.bagModal.classList.contains('hidden')) renderBagModal();
      if (!dom.indexModal.classList.contains('hidden')) renderTankIndex();
      console.log('🔄 [Tank Game!] reset() 実行完了: レベル1・全クエストリセット・バッグ全削除しました！', res);
      return res;
    };

    let lastTime = performance.now();
    let lbAccum = 0;
    let lowPowerSkip = false;
    function loop(now) {
      const dt = Math.min(0.04, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      try {
        engine.update(dt);
        if (engine.lowPowerMode) {
          lowPowerSkip = !lowPowerSkip;
          if (!lowPowerSkip) engine.render();
        } else {
          engine.render();
        }
        renderLiveOverlays(dt);
        lbAccum += dt;
        const lbInterval = engine.lowPowerMode ? 1.5 : 0.85;
        if (lbAccum >= lbInterval) {
          lbAccum = 0;
          renderLeaderboard();
          const gc = engine.getClaimableGiftCount();
          dom.giftBadge.textContent = String(gc);
          dom.giftBadge.classList.toggle('hidden', gc <= 0);
          if (!dom.giftModal.classList.contains('hidden')) renderGifts();
          if (dom.tradeModal && !dom.tradeModal.classList.contains('hidden')) renderTradeModal();
        }
      } catch (err) {
        if (typeof console !== 'undefined' && console.error) console.error('[TankGame loop recovered]', err);
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    // 🌐 v2.4 オンライン仕様：タブを操作していない／非表示の時もバックグラウンドで動き続ける！
    setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden && engine) {
        try { engine.update(0.04); } catch (e) {}
      }
    }, 200);
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', initTankGame);
  }
})(window);
