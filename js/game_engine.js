/**
 * タンクゲーム! (Tank Game!) v1.5 - 原作詳細資料準拠エンジン
 * ・レベル上限なし（無制限）、アップグレード合計上限57pt
 * ・1位の頭上に光る黄金王冠👑
 * ・壁のある見やすいチェッカー床アリーナ＆NPC混雑防止
 * ・スポーン時20秒の大型破線バリア枠（中は無敵＆対タンク攻撃不可・ブロック破壊可）
 * ・戦闘モード（攻撃15s / 被弾30s / 撃破15s）＆リセット2秒カウントダウン（戦闘中リセットでXP半減）
 * ・光るブロック（緑・赤・虹のレア変異：高体力＆14倍〜110倍XP）
 * ・白テーマ時の文字コントラスト完全修正
 */
(function (global) {
  'use strict';

  const TG = global.TG;
  const SAVE_KEY = 'tank_game_save_v15';

  const LOBBY_W = 1280;
  const LOBBY_H = 1280;
  const LOBBY_CX = 640;
  const LOBBY_CY = 640;
  const LOBBY_R = 540;
  const ARENA_W = 12500; // v2.4 戦場面積5倍へ大幅拡張！(5600² × 5 ≈ 12500²)
  const ARENA_H = 12500;
  const TARGET_SHAPES = 180; // v2.4 5倍戦場向け最適図形数（画面外カリングで超軽量維持）
  const MAX_TRAP_BLOCKS = 36;
  const MAX_PARTICIPANTS = 20;
  const COMBAT_FLAG_KEY = 'tank_game_combat_flag_v24';
  const SKIN_MAP = Object.fromEntries((TG.SKIN_DEFS || []).map((s) => [s.id, s]));

  // 見やすいL字・矩形の障害物壁（12500×12500の5倍戦場に合わせて対称配置！）
  const ARENA_WALLS = [
    // 左上L字
    { x: 2400, y: 2400, w: 940, h: 180 },
    { x: 2400, y: 2580, w: 180, h: 720 },
    // 右上L字
    { x: 9160, y: 2400, w: 940, h: 180 },
    { x: 9920, y: 2580, w: 180, h: 720 },
    // 左下L字
    { x: 2400, y: 9920, w: 940, h: 180 },
    { x: 2400, y: 9200, w: 180, h: 720 },
    // 右下L字
    { x: 9160, y: 9920, w: 940, h: 180 },
    { x: 9920, y: 9200, w: 180, h: 720 },
    // 上下左右の柱壁
    { x: 5920, y: 2050, w: 660, h: 190 },
    { x: 5920, y: 10260, w: 660, h: 190 },
    { x: 2050, y: 5920, w: 190, h: 660 },
    { x: 10260, y: 5920, w: 190, h: 660 },
    // 中間カバーブロック
    { x: 4150, y: 4550, w: 320, h: 320 },
    { x: 8030, y: 4550, w: 320, h: 320 },
    { x: 4150, y: 7630, w: 320, h: 320 },
    { x: 8030, y: 7630, w: 320, h: 320 }
  ];

  // 円形ロビーの施設（北5ゲート / 東4黄金リング / 西4水色リング）
  // ※未実装施設は unimplemented: true でロック表示
  const LOBBY_ZONES = [
    { id: 'gate_mega',   kind: 'gate', x: 350, y: 230, r: 58, color: '#eab308', color2: '#fef08a', icon: '⤢', label: 'メガ', sub: '未実装', unimplemented: true },
    { id: 'gate_rvb',    kind: 'gate', x: 485, y: 175, r: 58, color: '#ef4444', color2: '#38bdf8', icon: '⚔️', label: 'レッド対ブルー', sub: '未実装', unimplemented: true },
    { id: 'start_gate',  kind: 'gate', x: 640, y: 155, r: 70, color: '#f43f5e', color2: '#fda4af', icon: '▶', label: '▶ スポーン', sub: '戦場へ出撃！', entersArena: true, isMain: true },
    { id: 'gate_dm',     kind: 'gate', x: 795, y: 175, r: 58, color: '#ef4444', color2: '#22c55e', icon: '💥', label: 'デスマッチ', sub: '未実装', unimplemented: true },
    { id: 'gate_trade',  kind: 'gate', x: 930, y: 230, r: 58, color: '#facc15', color2: '#fde047', icon: '⇄', label: 'トレーディング', sub: '未実装', unimplemented: true },
    // 東4黄金リング（マーケット・トレード・宝箱・ホイール全開店！）
    { id: 'market',      kind: 'gold_ring', x: 1055, y: 420, r: 52, color: '#f59e0b', icon: '🏪', label: 'マーケット', sub: 'ダイヤで売買！', unimplemented: false },
    { id: 'trade_pad',   kind: 'gold_ring', x: 1090, y: 565, r: 52, color: '#f59e0b', icon: '⇄', label: 'トレード', sub: '株型ダイヤ相場！', unimplemented: false },
    { id: 'chest_pad',   kind: 'gold_ring', x: 1090, y: 715, r: 52, color: '#a855f7', icon: '🧰', label: '宝箱', sub: '20k🪙〜で購入！', unimplemented: false },
    { id: 'wheel_pad',   kind: 'gold_ring', x: 1055, y: 860, r: 54, color: '#22c55e', icon: '🎡', label: 'スピン', sub: '1日1回！Ultra 0.1%', unimplemented: false },
    // 西4水色リング
    { id: 'skin_shop',   kind: 'cyan_ring', x: 225, y: 420, r: 52, color: '#38bdf8', icon: '🎨', label: 'スキンショップ', sub: 'コインガチャ！', unimplemented: false },
    { id: 'upgrade_pad', kind: 'cyan_ring', x: 190, y: 565, r: 52, color: '#facc15', icon: '📊', label: 'アップグレードショップ', sub: '上限を7→15へ！', unimplemented: false },
    { id: 'tank_shop',   kind: 'cyan_ring', x: 190, y: 715, r: 54, color: '#38bdf8', icon: '🛒', label: 'タンクショップ', sub: 'Mega系販売中！', unimplemented: false },
    { id: 'server_hop',  kind: 'cyan_ring', x: 225, y: 860, r: 52, color: '#38bdf8', icon: '🖥️', label: 'サーバーホップ', sub: '全5サーバー選択！', unimplemented: false }
  ];

  const LOBBY_DECOR_SHAPES = Array.from({ length: 55 }, (_, i) => {
    const a = (i * 2.39996) % (Math.PI * 2);
    const d = 110 + ((i * 73) % 380);
    const colors = ['#facc15', '#ef4444', '#a855f7', '#2dd4bf', '#38bdf8'];
    return {
      x: LOBBY_CX + Math.cos(a) * d,
      y: LOBBY_CY + Math.sin(a) * d,
      r: 7 + (i % 5) * 2.5,
      sides: [4, 3, 5, 6][i % 4],
      angle: i * 0.7,
      color: colors[i % colors.length]
    };
  });

  // v2.1.3：シンプルな20種類のNPC名（後ろに0〜99の数字が付く！）
  const BOT_NAMES = [
    'TankKing', 'Flame', 'Frost', 'Scout', 'Blaster',
    'Striker', 'Viper', 'Nova', 'Shadow', 'Titan',
    'Spark', 'Storm', 'Spike', 'Hunter', 'Orbit',
    'Rocket', 'Turbo', 'Laser', 'Guard', 'Prime'
  ];

  function genBotName() {
    const base = BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)];
    return base + Math.floor(Math.random() * 100);
  }

  function rand(min, max) { return min + Math.random() * (max - min); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function freshStats() {
    return { damage: 0, bulletHp: 0, bulletSpeed: 0, reload: 0, maxHp: 0, regen: 0, speed: 0, bodyDamage: 0 };
  }

  function sumStats(st) {
    return Object.values(st || {}).reduce((a, b) => a + (Number(b) || 0), 0);
  }

  function resolveCircleWall(ent, r) {
    for (let i = 0; i < ARENA_WALLS.length; i++) {
      const w = ARENA_WALLS[i];
      const cx = clamp(ent.x, w.x, w.x + w.w);
      const cy = clamp(ent.y, w.y, w.y + w.h);
      const dx = ent.x - cx;
      const dy = ent.y - cy;
      const d = Math.hypot(dx, dy);
      if (d < r) {
        if (d > 0.001) {
          ent.x = cx + (dx / d) * r;
          ent.y = cy + (dy / d) * r;
        } else {
          // 中に入り込んだ場合は最寄り辺へ押し出す
          const dl = ent.x - w.x, dr = (w.x + w.w) - ent.x;
          const dt = ent.y - w.y, db = (w.y + w.h) - ent.y;
          const m = Math.min(dl, dr, dt, db);
          if (m === dl) ent.x = w.x - r;
          else if (m === dr) ent.x = w.x + w.w + r;
          else if (m === dt) ent.y = w.y - r;
          else ent.y = w.y + w.h + r;
        }
      }
    }
  }

  function pointInAnyWall(x, y, pad) {
    for (let i = 0; i < ARENA_WALLS.length; i++) {
      const w = ARENA_WALLS[i];
      if (x >= w.x - pad && x <= w.x + w.w + pad && y >= w.y - pad && y <= w.y + w.h + pad) return true;
    }
    return false;
  }

  function drawBarrelShape(ctx, b, fill, stroke, kick) {
    ctx.save();
    ctx.rotate((b.angleDeg * Math.PI) / 180);
    const ox = -(kick || 0);
    const oy = b.offsetY || 0;
    const len = b.len;
    const hw = b.width / 2;
    ctx.lineWidth = 2.6;

    if (b.shape === 'flame') {
      // Flame / Double Flame：水色ベースに黒い丸穴の火炎放射ノズル（画像2準拠！）
      ctx.fillStyle = '#7dd3fc';
      ctx.strokeStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(ox, oy - hw, len, b.width, 4);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0f172a';
      for (let hx = 10; hx < len - 5; hx += 8) {
        ctx.beginPath(); ctx.arc(ox + hx, oy - hw * 0.42, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(ox + hx, oy + hw * 0.42, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (b.shape === 'collar') {
      // Blast Lord / Twinblast / Buckshot / Birdshot：暗い鉄青カラー付き水色砲身（画像1・3・4準拠！）
      ctx.fillStyle = '#7dd3fc';
      ctx.strokeStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(ox, oy - hw, len, b.width, 4);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(ox + 2, oy - hw * 1.24, len * 0.56, b.width * 1.24, 4);
      ctx.fill(); ctx.stroke();
    } else if (b.shape === 'step') {
      // Seeker / Blaster：2段重ね砲身
      ctx.fillStyle = '#7dd3fc';
      ctx.strokeStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(ox, oy - hw * 0.82, len, b.width * 0.82, 4);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(ox + 4, oy - hw * 1.12, len * 0.56, b.width * 1.12, 4);
      ctx.fill(); ctx.stroke();
    } else if (b.shape === 'step3') {
      // Harpy：3段重ね砲身（画像準拠！）
      ctx.fillStyle = '#7dd3fc';
      ctx.strokeStyle = '#1e293b';
      ctx.beginPath(); ctx.roundRect(ox, oy - hw * 0.66, len, b.width * 0.66, 4); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(ox + 2, oy - hw * 0.92, len * 0.72, b.width * 0.92, 4); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(ox + 4, oy - hw * 1.18, len * 0.44, b.width * 1.18, 4); ctx.fill(); ctx.stroke();
    } else if (b.shape === 'step4') {
      // Siren：4段重ね＋暗鉄バンド砲身（画像準拠！）
      ctx.fillStyle = '#7dd3fc';
      ctx.strokeStyle = '#1e293b';
      ctx.beginPath(); ctx.roundRect(ox, oy - hw * 0.56, len, b.width * 0.56, 4); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(ox + 2, oy - hw * 0.78, len * 0.78, b.width * 0.78, 4); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(ox + 3, oy - hw * 1.00, len * 0.56, b.width * 1.00, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#64748b';
      ctx.beginPath(); ctx.roundRect(ox + 4, oy - hw * 1.16, len * 0.34, b.width * 1.16, 4); ctx.fill(); ctx.stroke();
    } else if (b.shape === 'ribbed') {
      // Storm専用：黒いリング縞が入った高速連射ノズル（画像準拠！）
      ctx.fillStyle = '#7dd3fc';
      ctx.strokeStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(ox, oy - hw, len, b.width, 4);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      for (let rx = 10; rx < len - 6; rx += 6) {
        ctx.beginPath();
        ctx.moveTo(ox + rx, oy - hw + 2);
        ctx.lineTo(ox + rx, oy + hw - 2);
        ctx.stroke();
      }
    } else if (b.shape === 'white') {
      // Freezer専用：白い冷却ノズル（画像準拠！）
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(ox, oy - hw, len, b.width, 4);
      ctx.fill(); ctx.stroke();
    } else if (b.shape === 'trap') {
      const mw = hw * 1.32;
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.beginPath();
      ctx.moveTo(ox, oy - hw * 0.78);
      ctx.lineTo(ox + len, oy - mw);
      ctx.lineTo(ox + len, oy + mw);
      ctx.lineTo(ox, oy + hw * 0.78);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (b.shape === 'rail') {
      // Railgun（画像準拠：漆黒砲身＋発光シアンレール＆銃口リング）
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#020617';
      ctx.beginPath(); ctx.roundRect(ox, oy - hw, len, b.width, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(ox + 6, oy - hw * 0.56, len - 12, b.width * 0.16);
      ctx.fillRect(ox + 6, oy + hw * 0.40, len - 12, b.width * 0.16);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(ox + len - 6, oy - hw * 0.82, 4, b.width * 0.82);
    } else if (b.shape === 'rail_red') {
      // Double Railgun（画像準拠：漆黒2連砲身＋真紅コイル帯＆銃口リング）
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#020617';
      ctx.beginPath(); ctx.roundRect(ox, oy - hw, len, b.width, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(ox + len * 0.24, oy - hw + 1, 5, b.width - 2);
      ctx.fillRect(ox + len * 0.58, oy - hw + 1, 5, b.width - 2);
      ctx.fillStyle = '#f87171';
      ctx.fillRect(ox + len - 5, oy - hw * 0.8, 3.5, b.width * 0.8);
    } else {
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.beginPath();
      ctx.roundRect(ox, oy - hw, len, b.width, 4);
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  // Blast Lord / Twinblast 用の特徴的な鉄青アーマーストラップ描画（画像1・3準拠！）
  function drawMeleeArmor(ctx, cls, radius, time, angle) {
    if (!cls || !cls.isGrinder) return;
    const style = cls.grinderStyle || '';
    if (style === 'sharp') {
      ctx.save();
      ctx.rotate(time * 2.8);
      ctx.fillStyle = '#7dd3fc';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.4;
      for (let si = 0; si < 8; si++) {
        const a = (si * Math.PI * 2) / 8;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - 0.24) * radius * 0.85, Math.sin(a - 0.24) * radius * 0.85);
        ctx.lineTo(Math.cos(a) * (radius + 17), Math.sin(a) * (radius + 17));
        ctx.lineTo(Math.cos(a + 0.24) * radius * 0.85, Math.sin(a + 0.24) * radius * 0.85);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    } else if (style === 'fuse') {
      ctx.save();
      ctx.rotate(time * 1.6);
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let ti = 0; ti < 20; ti++) {
        const a = (ti * Math.PI) / 10;
        const r = (ti % 2 === 0) ? (radius + 15) : (radius + 8);
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (ti === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (style === 'turbine') {
      // Turbine：8枚の湾曲タービンブレード（画像準拠！）
      ctx.save();
      ctx.rotate(time * 3.4);
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      for (let bi = 0; bi < 8; bi++) {
        ctx.save();
        ctx.rotate((bi * Math.PI * 2) / 8);
        ctx.beginPath();
        ctx.moveTo(radius * 0.72, -4);
        ctx.quadraticCurveTo(radius + 9, -9, radius + 18, 2);
        ctx.quadraticCurveTo(radius + 11, 8, radius * 0.72, 4);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    } else if (style === 'shuriken') {
      // Shuriken：8本の鋭利な暗鉄手裏剣ブレード（画像準拠！）
      ctx.save();
      ctx.rotate(time * 3.8);
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      for (let si = 0; si < 8; si++) {
        const a = (si * Math.PI * 2) / 8;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - 0.19) * radius * 0.85, Math.sin(a - 0.19) * radius * 0.85);
        ctx.lineTo(Math.cos(a + 0.08) * (radius + 20), Math.sin(a + 0.08) * (radius + 20));
        ctx.lineTo(Math.cos(a + 0.19) * radius * 0.85, Math.sin(a + 0.19) * radius * 0.85);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    } else if (style === 'mega_shredder') {
      // Mega Shredder：超極厚メガ六角装甲（画像準拠！）
      ctx.save();
      ctx.rotate(time * 2.0);
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        const px = Math.cos(a) * (radius + 19), py = Math.sin(a) * (radius + 19);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (style === 'plower') {
      // Plower：前面の巨大鉄製ブルドーザーブレード（画像準拠！）
      ctx.save();
      ctx.rotate(angle || 0);
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(radius * 0.45, -radius * 1.32);
      ctx.lineTo(radius + 16, -radius * 1.05);
      ctx.lineTo(radius + 16,  radius * 1.05);
      ctx.lineTo(radius * 0.45,  radius * 1.32);
      ctx.lineTo(radius * 0.15,  radius * 0.92);
      ctx.lineTo(radius * 0.85,  radius * 0.72);
      ctx.lineTo(radius * 0.85, -radius * 0.72);
      ctx.lineTo(radius * 0.15, -radius * 0.92);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (style === 'athena') {
      // Athena (4個) / Ares & Apollo (8個)：衛星鉄球オーブ（v2.0.5）
      const orbCount = cls.orbCount || 4;
      ctx.save();
      ctx.rotate(time * 2.6);
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 2.0;
      const orbR = orbCount >= 8 ? 5.2 : 6.5;
      for (let oi = 0; oi < orbCount; oi++) {
        const a = (oi * Math.PI * 2) / orbCount;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * (radius + 14), Math.sin(a) * (radius + 14), orbR, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    } else {
      ctx.save();
      ctx.rotate(time * (cls.isShredder ? 2.4 : 1.4));
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      const r = radius + (cls.isShredder ? 13 : 9);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }
  TG.drawMeleeArmor = drawMeleeArmor;

  // v2.2 Phoenix黄金炎翼 / Volt双テスラ球デコレーション描画！
  function drawTankDeco(ctx, cls, radius, angle, time) {
    if (!cls || !cls.decoStyle) return;
    ctx.save();
    ctx.rotate(angle || 0);
    if (cls.decoStyle === 'phoenix_wings') {
      const flutter = Math.sin((time || 0) * 10) * 0.08;
      [-1, 1].forEach((s) => {
        ctx.save();
        ctx.rotate(s * flutter);
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-radius * 0.35, s * radius * 0.65);
        ctx.quadraticCurveTo(-radius * 1.15, s * radius * 1.45, -radius * 1.65, s * radius * 0.95);
        ctx.quadraticCurveTo(-radius * 1.05, s * radius * 0.72, -radius * 0.55, s * radius * 0.35);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      });
    } else if (cls.decoStyle === 'volt_orbs') {
      const pulse = 1 + Math.sin((time || 0) * 12) * 0.12;
      [-1, 1].forEach((s) => {
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-radius * 0.45, s * radius * 0.55);
        ctx.lineTo(-radius * 1.18, s * radius * 0.98);
        ctx.stroke();
        ctx.fillStyle = '#a5f3fc';
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(-radius * 1.24, s * radius * 1.04, 6.8 * pulse, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      });
    } else if (cls.decoStyle === 'mammoth_tusks') {
      // Mammoth：2本の巨大な白い湾曲牙（画像準拠！）
      [-1, 1].forEach((s) => {
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(radius * 0.4, s * radius * 0.62);
        ctx.quadraticCurveTo(radius * 1.35, s * radius * 1.15, radius * 2.1, s * radius * 0.42);
        ctx.quadraticCurveTo(radius * 1.25, s * radius * 0.72, radius * 0.35, s * radius * 0.35);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      });
    } else if (cls.decoStyle === 'binoculars') {
      // Watcher / Agent：上部に装着された漆黒の双眼鏡スコープ（画像準拠！）
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(radius * 0.15, -11, 22, 9, 3);
      ctx.roundRect(radius * 0.15,   2, 22, 9, 3);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(radius * 0.15 + 17, -9.5, 3, 6);
      ctx.fillRect(radius * 0.15 + 17,  3.5, 3, 6);
    }
    ctx.restore();
  }
  TG.drawTankDeco = drawTankDeco;

  function drawTankArmor(ctx, cls, radius, angle) {
    if (!cls || !cls.armorStyle) return;
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;

    // 左右側面のカーブ装甲ガード
    ctx.beginPath();
    ctx.arc(0, 0, radius + 2, -Math.PI * 0.72, -Math.PI * 0.25);
    ctx.lineWidth = 5.5;
    ctx.strokeStyle = '#475569';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, radius + 2, Math.PI * 0.25, Math.PI * 0.72);
    ctx.stroke();

    // 中央縦バンド（Blast Lord & Twinblast）
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-radius * 0.86, -radius * 0.16, radius * 1.72, radius * 0.32, 3);
    ctx.fill(); ctx.stroke();

    // Twinblastはさらに十字クロスバンド！
    if (cls.armorStyle === 'twinblast') {
      ctx.beginPath();
      ctx.roundRect(-radius * 0.16, -radius * 0.86, radius * 0.32, radius * 1.72, 3);
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  class TankGameEngine {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.cb = callbacks || {};

      this.scene = 'lobby';
      this.bgTheme = 'dark';
      this.volume = 0.6;
      this.coins = 100;        // 初期コイン100🪙（すぐガチャも試せる！）
      this.bestXp = 0;
      this.bestLevel = 1;
      this.respawnCarryXp = 0;
      this.totalKills = 0;
      this.playTime = 0;       // プレイ時間ギフト用（秒）
      this.claimedGifts = [];  // 受取済みギフトID
      this.arenaTime = 0;      // 生存時間（秒）
      this.questProgress = {};
      this.rank = 1;           // ランクシステム
      this.rankPoints = 0;
      this.rankTaskProgress = {};
      this.ownedSkins = ['default'];
      this.equippedSkin = 'default';
      this.unlockedUniqueTanks = []; // ユニーククエストで解放したタンク（例: blast_lord, twinblast）
      this.diamonds = 0;             // ダイヤモンド（トレード・スピンで獲得、宝箱購入に使用）
      this.ownedChests = 0;          // バッグ内の所持宝箱（10ダイヤで購入、開封は今後実装）
      this.spinTickets = 0;          // ウィークリークエスト等で獲得する追加スピン回数
      this.lastFreeSpinDay = '';     // 1日1回無料スピンの最終実行日キー
      this.purchasedShopTanks = [];  // タンクショップで購入したタンク（mega_freezer, mega_flame, all_spiker 等）
      this.unlockedSpinTanks = [];   // スピンで解放したタンク（ultra）
      this.unlockedChestTanks = [];  // 宝箱シークレット解放タンク（prime）
      this.statMaxCaps = {};         // アップグレードショップで拡張した各ステータス上限（初期7→最大15）
      this._lbCache = [];
      this._lbCacheTime = -1;
      this.diamondRate = 1500 + Math.floor(Math.random() * 501); // 1分ごとに1500〜2000で変動！
      this.diamondRateTimer = 60;
      this.savedProgress = null;
      this.autoFire = false;
      this.aimFlip180 = false; // 180度反転射撃
      this.autoSpin = false;   // 自動回転
      this.joyX = 0;           // モバイル仮想ジョイスティック
      this.joyY = 0;
      this.isDead = false;
      this.activeZoneId = null;

      // リセットカウントダウン＆20秒スポーンバリア枠
      this.resetTimer = 0;
      this.barrierZone = null; // { x, y, radius, timer }

      this.keys = new Set();
      this.mouseX = 400;
      this.mouseY = 300;
      this.mouseDown = false;

      this.cam = { x: LOBBY_CX, y: LOBBY_CY };
      this.camAngle = 0;       // 右クリック長押しドラッグ / マウスロックで360°回転！
      this.rightDrag = false;
      this.lastRightX = 0;
      this.mouseLocked = false;
      this.player = null;
      this.bots = [];
      this.lobbyBots = []; // ロビーに遊びに来るNPCたち！
      this.shapes = [];
      this.bullets = [];
      this.beams = []; // v2.1.8 レールガン貫通レーザー描画用
      this.particles = [];
      this.floatTexts = [];
      this.time = 0;
      this._frameCount = 0;
      this._checkerCache = {};
      this.lowPowerMode = false;
      this.serverNpcRosters = {};
      this.ownedChestsR2 = 0;         // v2.4 ランク2宝箱
      this.skinCounts = {};           // v2.4 スキン所持数（かぶり撤廃・何個でも貯蔵可！）
      this.chestTankCounts = {};      // v2.4 宝箱限定タンク所持数（バッグ表示＆マーケット出品可！）
      this.diamondRatePrev = 1750;    // v2.4 株価型ダイヤ相場
      this.diamondRateTimer = 20;
      this.marketListings = [];       // v2.4 マーケット出品一覧（NPC＋プレイヤー）
      this.marketTickTimer = 10;
      this.chestBosses = [];          // v2.4 マップ出現宝箱ボス（R1/R2）
      this.chestBossSpawnTimer = 38;
      this.killerTrackId = null;      // v2.4 撃破後に倒された相手を追跡するカメラ対象ID
      this.combatDisconnectNotice = '';

      this.online = TG.OnlineManager ? new TG.OnlineManager({
        onStatusChange: (st, txt, cnt) => {
          if (this.cb.onOnlineStatus) this.cb.onOnlineStatus(st, txt, cnt);
        }
      }) : null;
      // v2.4 デフォルトでオンラインON！
      this.onlineConfig = { enabled: true, room: 'sv1', playerName: 'Player' };

      this._loadSave();
      this._seedMarketNpcListings();
      this._ensureArenaWorld();
      this.enterLobby();
      this._bindEvents();
      if (typeof window !== 'undefined' && window.addEventListener) {
        window.addEventListener('beforeunload', () => {
          if (this.scene === 'arena' && !this.isDead && this.player && this.player.combatTimer > 0) {
            try { localStorage.setItem(COMBAT_FLAG_KEY, '1'); } catch (e) {}
            this.saveNow();
          }
        });
      }
      if (this.online && this.onlineConfig.enabled) {
        this.online.setConfig(this.onlineConfig);
      }
    }

    _targetBotCount() {
      const remoteArena = (this.online && this.online.enabled) ? this.online.getRemoteList('arena').length : 0;
      const selfInArena = (this.scene === 'arena' && !this.isDead) ? 1 : 0;
      return Math.max(0, MAX_PARTICIPANTS - selfInArena - remoteArena);
    }

    _ensureArenaWorld() {
      if (this.shapes.length === 0) {
        for (let i = 0; i < TARGET_SHAPES; i++) this._spawnShape();
      }
      const need = this._targetBotCount();
      while (this.bots.length < need) this._spawnBot(this.bots.length);
      if (this.bots.length > need) this.bots.length = need;
    }

    exportSaveData() {
      if (this.player && !this.isDead) this._snapshotProgress();
      return {
        version: '1.8.5',
        savedAt: new Date().toISOString(),
        coins: this.coins,
        diamonds: this.diamonds,
        ownedChests: this.ownedChests,
        ownedChestsR2: this.ownedChestsR2 || 0,
        skinCounts: { ...(this.skinCounts || {}) },
        chestTankCounts: { ...(this.chestTankCounts || {}) },
        diamondRate: this.diamondRate || 1750,
        spinTickets: this.spinTickets,
        lastFreeSpinDay: this.lastFreeSpinDay,
        purchasedShopTanks: this.purchasedShopTanks.slice(),
        unlockedSpinTanks: this.unlockedSpinTanks.slice(),
        unlockedChestTanks: this.unlockedChestTanks.slice(),
        statMaxCaps: { ...(this.statMaxCaps || {}) },
        onlineConfig: { ...this.onlineConfig },
        bestXp: this.bestXp,
        bestLevel: this.bestLevel,
        totalKills: this.totalKills,
        bgTheme: this.bgTheme,
        lowPowerMode: !!this.lowPowerMode,
        volume: this.volume,
        playTime: Math.floor(this.playTime),
        claimedGifts: this.claimedGifts.slice(),
        questProgress: JSON.parse(JSON.stringify(this.questProgress || {})),
        rank: this.rank,
        rankPoints: this.rankPoints,
        rankTaskProgress: JSON.parse(JSON.stringify(this.rankTaskProgress || {})),
        ownedSkins: this.ownedSkins.slice(),
        equippedSkin: this.equippedSkin,
        unlockedUniqueTanks: this.unlockedUniqueTanks.slice(),
        savedProgress: this.savedProgress
      };
    }

    importSaveData(d) {
      if (!d || typeof d !== 'object') return false;
      this.coins = Math.max(0, Math.floor(Number(d.coins) || 0));
      this.diamonds = Math.max(0, Math.floor(Number(d.diamonds) || 0));
      this.ownedChests = Math.max(0, Math.floor(Number(d.ownedChests) || 0));
      this.ownedChestsR2 = Math.max(0, Math.floor(Number(d.ownedChestsR2) || 0));
      if (d.skinCounts && typeof d.skinCounts === 'object') this.skinCounts = { ...d.skinCounts };
      if (d.chestTankCounts && typeof d.chestTankCounts === 'object') this.chestTankCounts = { ...d.chestTankCounts };
      if (Number(d.diamondRate) >= 300) { this.diamondRate = Math.round(Number(d.diamondRate)); this.diamondRatePrev = this.diamondRate; }
      this.spinTickets = Math.max(0, Math.floor(Number(d.spinTickets) || 0));
      if (typeof d.lastFreeSpinDay === 'string') this.lastFreeSpinDay = d.lastFreeSpinDay;
      if (Array.isArray(d.purchasedShopTanks)) this.purchasedShopTanks = Array.from(new Set(d.purchasedShopTanks));
      if (Array.isArray(d.unlockedSpinTanks)) this.unlockedSpinTanks = Array.from(new Set(d.unlockedSpinTanks));
      if (Array.isArray(d.unlockedChestTanks)) this.unlockedChestTanks = Array.from(new Set(d.unlockedChestTanks));
      if (d.onlineConfig && typeof d.onlineConfig === 'object') {
        const validRooms = (TG.SERVER_LIST || []).map((s) => s.id);
        const r = validRooms.includes(d.onlineConfig.room) ? d.onlineConfig.room : 'sv1';
        this.onlineConfig = {
          enabled: !!d.onlineConfig.enabled,
          room: r,
          playerName: String(d.onlineConfig.playerName || 'Player').trim().slice(0, 16) || 'Player'
        };
        if (this.online) this.online.setConfig(this.onlineConfig);
      }
      if (d.statMaxCaps && typeof d.statMaxCaps === 'object') this.statMaxCaps = { ...d.statMaxCaps };
      this.bestXp = Math.max(0, Math.floor(Number(d.bestXp) || 0));
      this.bestLevel = Math.max(1, Math.floor(Number(d.bestLevel) || 1));
      this.totalKills = Math.max(0, Math.floor(Number(d.totalKills) || 0));
      if (d.bgTheme === 'dark' || d.bgTheme === 'light') this.bgTheme = d.bgTheme;
      if (typeof d.lowPowerMode === 'boolean') this.lowPowerMode = d.lowPowerMode;
      if (typeof d.volume === 'number' && !isNaN(d.volume)) this.volume = clamp(d.volume, 0, 1);
      this.playTime = Math.max(0, Number(d.playTime) || 0);
      if (Array.isArray(d.claimedGifts)) this.claimedGifts = d.claimedGifts.slice();
      if (d.questProgress && typeof d.questProgress === 'object') this.questProgress = d.questProgress;
      this.rank = Math.max(1, Math.floor(Number(d.rank) || 1));
      this.rankPoints = Math.max(0, Math.floor(Number(d.rankPoints) || 0));
      if (d.rankTaskProgress && typeof d.rankTaskProgress === 'object') this.rankTaskProgress = d.rankTaskProgress;
      if (Array.isArray(d.ownedSkins)) {
        this.ownedSkins = Array.from(new Set(d.ownedSkins));
      }
      if (d.equippedSkin && this.ownedSkins.includes(d.equippedSkin)) this.equippedSkin = d.equippedSkin;
      else this.equippedSkin = 'default';
      if (Array.isArray(d.unlockedUniqueTanks)) this.unlockedUniqueTanks = d.unlockedUniqueTanks.slice();
      if (d.savedProgress && d.savedProgress.level) this.savedProgress = d.savedProgress;
      if (this.player && !this.isDead) this._applyProgressToPlayer(this.player, this.scene === 'lobby');
      this.save();
      if (this.cb.onThemeChange) this.cb.onThemeChange(this.bgTheme);
      if (this.cb.onVolumeChange) this.cb.onVolumeChange(this.volume);
      if (this.cb.onHudUpdate) this.cb.onHudUpdate();
      return true;
    }

    _loadSave() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return;
        const d = JSON.parse(raw);
        this.coins = Number(d.coins) ?? 100;
        this.diamonds = Math.max(0, Math.floor(Number(d.diamonds) || 0));
        this.ownedChests = Math.max(0, Math.floor(Number(d.ownedChests) || 0));
        this.ownedChestsR2 = Math.max(0, Math.floor(Number(d.ownedChestsR2) || 0));
        if (d.skinCounts && typeof d.skinCounts === 'object') this.skinCounts = { ...d.skinCounts };
        if (d.chestTankCounts && typeof d.chestTankCounts === 'object') this.chestTankCounts = { ...d.chestTankCounts };
        if (Number(d.diamondRate) >= 300) { this.diamondRate = Math.round(Number(d.diamondRate)); this.diamondRatePrev = this.diamondRate; }
        this.spinTickets = Math.max(0, Math.floor(Number(d.spinTickets) || 0));
        if (typeof d.lastFreeSpinDay === 'string') this.lastFreeSpinDay = d.lastFreeSpinDay;
        if (Array.isArray(d.purchasedShopTanks)) this.purchasedShopTanks = Array.from(new Set(d.purchasedShopTanks));
        if (Array.isArray(d.unlockedSpinTanks)) this.unlockedSpinTanks = Array.from(new Set(d.unlockedSpinTanks));
        if (Array.isArray(d.unlockedChestTanks)) this.unlockedChestTanks = Array.from(new Set(d.unlockedChestTanks));
        if (d.onlineConfig && typeof d.onlineConfig === 'object') {
          const validRooms = (TG.SERVER_LIST || []).map((s) => s.id);
          const r = validRooms.includes(d.onlineConfig.room) ? d.onlineConfig.room : 'sv1';
          this.onlineConfig = {
            enabled: !!d.onlineConfig.enabled,
            room: r,
            playerName: String(d.onlineConfig.playerName || 'Player').trim().slice(0, 16) || 'Player'
          };
        }
        if (d.statMaxCaps && typeof d.statMaxCaps === 'object') this.statMaxCaps = { ...d.statMaxCaps };
        this.bestXp = Number(d.bestXp) || 0;
        this.bestLevel = Math.max(1, Number(d.bestLevel) || 1);
        this.totalKills = Number(d.totalKills) || 0;
        if (d.bgTheme === 'dark' || d.bgTheme === 'light') this.bgTheme = d.bgTheme;
        if (typeof d.lowPowerMode === 'boolean') this.lowPowerMode = d.lowPowerMode;
        if (typeof d.volume === 'number') this.volume = clamp(d.volume, 0, 1);
        this.playTime = Math.max(0, Number(d.playTime) || 0);
        if (Array.isArray(d.claimedGifts)) this.claimedGifts = d.claimedGifts;
        if (d.questProgress && typeof d.questProgress === 'object') this.questProgress = d.questProgress;
        this.rank = Math.max(1, Number(d.rank) || 1);
        this.rankPoints = Math.max(0, Number(d.rankPoints) || 0);
        if (d.rankTaskProgress && typeof d.rankTaskProgress === 'object') this.rankTaskProgress = d.rankTaskProgress;
        if (Array.isArray(d.ownedSkins)) this.ownedSkins = Array.from(new Set(d.ownedSkins));
        if (d.equippedSkin && this.ownedSkins.includes(d.equippedSkin)) this.equippedSkin = d.equippedSkin;
        else this.equippedSkin = 'default';
        if (Array.isArray(d.unlockedUniqueTanks)) this.unlockedUniqueTanks = d.unlockedUniqueTanks;
        if (d.savedProgress && d.savedProgress.level) this.savedProgress = d.savedProgress;
        // 旧セーブからの所持数同期
        this.ownedSkins.forEach((sid) => { if (!this.skinCounts[sid]) this.skinCounts[sid] = 1; });
        this.unlockedChestTanks.forEach((tid) => { if (!this.chestTankCounts[tid]) this.chestTankCounts[tid] = 1; });
        // v2.4 戦闘モード中にサイト閉鎖/リロードしていた場合は撃破判定（レベル半減・Lv.60上限）！
        if (localStorage.getItem(COMBAT_FLAG_KEY) === '1') {
          localStorage.removeItem(COMBAT_FLAG_KEY);
          const prevLv = Math.max(1, Number((this.savedProgress && this.savedProgress.level) || 1));
          let halfLv = Math.max(1, Math.floor(prevLv / 2));
          if (halfLv > 60) halfLv = 60;
          const carryXp = TG.totalXpForLevel(halfLv);
          this.savedProgress = {
            level: halfLv, xp: 0, totalXp: carryXp,
            statPoints: TG.statPointsForLevel(halfLv),
            stats: freshStats(), classId: 'basic', kills: 0
          };
          this.combatDisconnectNotice = `⚠️ 前回戦闘モード中にサイトを閉じたため撃破扱いになりました (Lv.${prevLv} → Lv.${halfLv})`;
          this.save();
        }
      } catch (e) {}
    }

    save() {
      // 高頻度セーブによるフレーム引っかかりを防ぐためスロットル（1.5秒おきに自動書き出し）
      this._saveDirty = true;
    }

    saveNow() {
      this._saveDirty = false;
      this._saveCooldown = 1.5;
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(this.exportSaveData()));
      } catch (e) {}
    }

    // 🎡 スピン（1日1回無料＋ウィークリー報酬チケット／0.1%でUltra解放！）
    canFreeSpinToday() {
      const today = TG.getPeriodKey ? TG.getPeriodKey('daily') : 'day';
      return this.lastFreeSpinDay !== today;
    }

    getAvailableSpins() {
      return (this.canFreeSpinToday() ? 1 : 0) + Math.max(0, this.spinTickets || 0);
    }

    rollSpinWheel() {
      const freeAvail = this.canFreeSpinToday();
      if (!freeAvail && this.spinTickets <= 0) {
        return { ok: false, msg: '本日のスピン回数を使い切りました！（明日リセット or ウィークリークエストで獲得）' };
      }
      if (freeAvail) {
        this.lastFreeSpinDay = TG.getPeriodKey ? TG.getPeriodKey('daily') : 'day';
      } else {
        this.spinTickets = Math.max(0, this.spinTickets - 1);
      }

      const pool = TG.SPIN_REWARDS || [];
      const totalW = pool.reduce((s, r) => s + r.weight, 0);
      let roll = Math.random() * totalW;
      let picked = pool[pool.length - 1];
      for (let i = 0; i < pool.length; i++) {
        roll -= pool[i].weight;
        if (roll <= 0) { picked = pool[i]; break; }
      }

      let note = '';
      if (picked.type === 'unlock_tank') {
        if (!this.unlockedSpinTanks.includes(picked.tankId)) {
          this.unlockedSpinTanks.push(picked.tankId);
          note = 'EightwayからLv.110で進化解放！';
        } else {
          this.diamonds += 10;
          note = '解放済みのため💎10ダイヤに変換！';
        }
      } else if (picked.type === 'unlock_shop') {
        if (!this.purchasedShopTanks.includes(picked.tankId)) {
          this.purchasedShopTanks.push(picked.tankId);
          note = 'All Spiker [永久] を解放しました！';
        } else {
          this.coins += 2500;
          note = '所持済みのため🪙2,500コインに変換！';
        }
      } else if (picked.type === 'diamonds') {
        this.diamonds += picked.amount;
        note = `💎 +${picked.amount} 獲得！`;
      } else if (picked.type === 'coins') {
        this.coins += picked.amount;
        note = `🪙 +${picked.amount} 獲得！`;
      } else if (picked.type === 'xp') {
        if (this.player && !this.isDead) this._grantXp(this.player, picked.amount, 0);
        note = `⭐ +${picked.amount.toLocaleString()} XP 獲得！`;
      }

      const pickedIndex = pool.indexOf(picked);
      this.saveNow();
      if (this.cb.onHudUpdate) this.cb.onHudUpdate();
      return { ok: true, reward: picked, pickedIndex: Math.max(0, pickedIndex), note, remainingSpins: this.getAvailableSpins() };
    }

    // 📊 アップグレードショップ（各ステータスの最大上限を7→15へ拡張！コインまたはダイヤで購入、買うごとに価格UP）
    getStatMax(statId) {
      const base = TG.INITIAL_STAT_MAX || 7;
      const abs = TG.ABS_STAT_MAX || 15;
      const cur = (this.statMaxCaps && this.statMaxCaps[statId]) || base;
      return clamp(cur, base, abs);
    }

    buyStatCapUpgrade(statId, currency) {
      const def = (TG.STAT_DEFS || []).find((s) => s.id === statId);
      if (!def) return { ok: false, msg: 'ステータスが見つかりません。' };
      const curMax = this.getStatMax(statId);
      const absMax = TG.ABS_STAT_MAX || 15;
      if (curMax >= absMax) return { ok: false, msg: `${def.name} はすでに最大上限 (${absMax}) です！` };
      const cost = TG.upgradeCapCost(curMax);
      if (currency === 'diamonds') {
        if (this.diamonds < cost.diamonds) return { ok: false, msg: `ダイヤモンドが足りません（必要: 💎${cost.diamonds}）` };
        this.diamonds -= cost.diamonds;
      } else {
        if (this.coins < cost.coins) return { ok: false, msg: `コインが足りません（必要: ${cost.coins.toLocaleString()}🪙）` };
        this.coins -= cost.coins;
      }
      this.statMaxCaps[statId] = curMax + 1;
      this.saveNow();
      if (this.cb.onSound) this.cb.onSound('coin');
      if (this.cb.onHudUpdate) this.cb.onHudUpdate();
      return { ok: true, msg: `📊 ${def.name} の最大上限が ${curMax} → ${curMax + 1} にアップ！` };
    }

    // ⇄ トレード（コイン⇔ダイヤ変換・ダイヤ相場は1分ごとに1500〜2000で変動！）
    tradeCoinsToDiamonds(count) {
      const n = Math.max(1, Math.floor(Number(count) || 1));
      const cost = n * this.diamondRate;
      if (this.coins < cost) return { ok: false, msg: `コインが足りません（必要: ${cost.toLocaleString()}🪙）` };
      this.coins -= cost;
      this.diamonds += n;
      this.saveNow();
      if (this.cb.onSound) this.cb.onSound('upgrade');
      if (this.cb.onHudUpdate) this.cb.onHudUpdate();
      return { ok: true, msg: `${cost.toLocaleString()}🪙 → 💎${n} に交換しました！` };
    }

    tradeDiamondsToCoins(count) {
      const n = Math.max(1, Math.floor(Number(count) || 1));
      if (this.diamonds < n) return { ok: false, msg: `ダイヤモンドが足りません（必要: 💎${n}）` };
      const gain = n * this.diamondRate;
      this.diamonds -= n;
      this.coins += gain;
      this.saveNow();
      if (this.cb.onSound) this.cb.onSound('upgrade');
      if (this.cb.onHudUpdate) this.cb.onHudUpdate();
      return { ok: true, msg: `💎${n} → ${gain.toLocaleString()}🪙 に交換しました！` };
    }

    // 🧰 宝箱購入（v2.4：ランク1＝20,000🪙 / ランク2＝50,000🪙！）
    buyChest(count, rank) {
      const n = Math.max(1, Math.floor(Number(count) || 1));
      const r = rank === 2 ? 2 : 1;
      const unitCost = r === 2 ? 50000 : 20000;
      const cost = n * unitCost;
      if (this.coins < cost) return { ok: false, msg: `コインが足りません（必要: ${cost.toLocaleString()}🪙）` };
      this.coins -= cost;
      if (r === 2) this.ownedChestsR2 = (this.ownedChestsR2 || 0) + n;
      else this.ownedChests = (this.ownedChests || 0) + n;
      this.saveNow();
      if (this.cb.onSound) this.cb.onSound('evolve');
      if (this.cb.onHudUpdate) this.cb.onHudUpdate();
      return { ok: true, msg: `🧰 ランク${r}宝箱を${n}個購入しました！（バッグから開封できます）` };
    }

    // 🔓 宝箱開封（v2.4：ランク1・ランク2別テーブル＆かぶり概念削除で何個でも所持＆マーケット出品可！）
    openChest(rank) {
      const r = rank === 2 ? 2 : 1;
      if (r === 2) {
        if ((this.ownedChestsR2 || 0) <= 0) return { ok: false, msg: '開けられるランク2宝箱がありません！' };
        this.ownedChestsR2--;
      } else {
        if ((this.ownedChests || 0) <= 0) return { ok: false, msg: '開けられるランク1宝箱がありません！' };
        this.ownedChests--;
      }
      const pool = (r === 2 ? TG.CHEST_REWARDS_R2 : TG.CHEST_REWARDS_R1) || TG.CHEST_REWARDS || [];
      const totalW = pool.reduce((acc, item) => acc + item.weight, 0);
      let roll = Math.random() * totalW;
      let picked = pool[0];
      for (let i = 0; i < pool.length; i++) {
        roll -= pool[i].weight;
        if (roll <= 0) { picked = pool[i]; break; }
      }
      const tankId = picked.tankId;
      this.chestTankCounts[tankId] = (this.chestTankCounts[tankId] || 0) + 1;
      if (!this.unlockedChestTanks.includes(tankId)) {
        this.unlockedChestTanks.push(tankId);
      }
      const totalOwned = this.chestTankCounts[tankId];
      this.saveNow();
      if (this.cb.onSound) this.cb.onSound('spin_win');
      if (this.cb.onHudUpdate) this.cb.onHudUpdate();
      return {
        ok: true,
        rank: r,
        tankId,
        tankName: picked.name,
        rarity: 'エキゾチック',
        ownedCount: totalOwned,
        remainingChests: r === 2 ? this.ownedChestsR2 : this.ownedChests,
        msg: `🎉 ランク${r}宝箱から【✨エキゾチック ${picked.icon || '🧰'} ${picked.name}】を獲得！（所持数: ×${totalOwned}）`
      };
    }

    // 🏪 マーケット：基準適正価格（💎ダイヤ）
    getFairMarketPrice(kind, itemId) {
      if (kind === 'tank') {
        const cr = (TG.CHEST_REWARDS || []).find((x) => x.tankId === itemId);
        return cr ? (cr.fairDia || 18) : 20;
      }
      const sk = (TG.SKIN_DEFS || []).find((s) => s.id === itemId);
      const map = { common: 2, uncommon: 4, rare: 7, epic: 12, legendary: 20, mythic: 32, exotic: 48, secret: 75 };
      return sk ? (map[sk.rarity] || 5) : 5;
    }

    _seedMarketNpcListings() {
      if (this.marketListings.length >= 6) return;
      const chestPool = TG.CHEST_REWARDS || [];
      const skinPool = (TG.SKIN_DEFS || []).filter((s) => s.id !== 'default');
      let idSeq = Date.now();
      while (this.marketListings.length < 10) {
        const isTank = Math.random() < 0.55;
        if (isTank && chestPool.length > 0) {
          const item = chestPool[Math.floor(Math.random() * chestPool.length)];
          const fair = item.fairDia || 18;
          const price = Math.max(1, Math.round(fair * rand(0.65, 1.55)));
          this.marketListings.push({
            id: 'mk_' + (idSeq++),
            kind: 'tank',
            itemId: item.tankId,
            name: item.name,
            rarity: 'エキゾチック',
            sellerName: genBotName() + ' (NPC)',
            isPlayerSeller: false,
            priceDiamonds: price,
            fairDiamonds: fair
          });
        } else if (skinPool.length > 0) {
          const sk = skinPool[Math.floor(Math.random() * skinPool.length)];
          const fair = this.getFairMarketPrice('skin', sk.id);
          const price = Math.max(1, Math.round(fair * rand(0.65, 1.55)));
          this.marketListings.push({
            id: 'mk_' + (idSeq++),
            kind: 'skin',
            itemId: sk.id,
            name: sk.name,
            rarity: sk.rarity,
            sellerName: genBotName() + ' (NPC)',
            isPlayerSeller: false,
            priceDiamonds: price,
            fairDiamonds: fair
          });
        } else break;
      }
    }

    listItemOnMarket(kind, itemId, priceDiamonds) {
      const price = Math.max(1, Math.floor(Number(priceDiamonds) || 1));
      if (kind === 'tank') {
        const cur = this.chestTankCounts[itemId] || 0;
        if (cur <= 0) return { ok: false, msg: 'このタンクを所持していません！' };
        this.chestTankCounts[itemId] = cur - 1;
        if (this.chestTankCounts[itemId] <= 0) {
          delete this.chestTankCounts[itemId];
          this.unlockedChestTanks = this.unlockedChestTanks.filter((x) => x !== itemId);
        }
        const cls = TG.TANK_CLASSES[itemId];
        this.marketListings.unshift({
          id: 'mk_p_' + Date.now() + '_' + Math.floor(Math.random() * 999),
          kind: 'tank', itemId,
          name: cls ? cls.name : itemId,
          rarity: 'エキゾチック',
          sellerName: (this.onlineConfig && this.onlineConfig.playerName) || 'Player',
          isPlayerSeller: true,
          priceDiamonds: price,
          fairDiamonds: this.getFairMarketPrice('tank', itemId)
        });
      } else {
        const cur = this.skinCounts[itemId] || 0;
        if (cur <= 0) return { ok: false, msg: 'このスキンを所持していません！' };
        this.skinCounts[itemId] = cur - 1;
        if (this.skinCounts[itemId] <= 0) {
          delete this.skinCounts[itemId];
          this.ownedSkins = this.ownedSkins.filter((x) => x !== itemId);
          if (this.equippedSkin === itemId) this.equippedSkin = 'default';
        }
        const sk = (TG.SKIN_DEFS || []).find((s) => s.id === itemId);
        this.marketListings.unshift({
          id: 'mk_p_' + Date.now() + '_' + Math.floor(Math.random() * 999),
          kind: 'skin', itemId,
          name: sk ? sk.name : itemId,
          rarity: sk ? sk.rarity : 'common',
          sellerName: (this.onlineConfig && this.onlineConfig.playerName) || 'Player',
          isPlayerSeller: true,
          priceDiamonds: price,
          fairDiamonds: this.getFairMarketPrice('skin', itemId)
        });
      }
      this.saveNow();
      if (this.cb.onSound) this.cb.onSound('upgrade');
      if (this.cb.onHudUpdate) this.cb.onHudUpdate();
      return { ok: true, msg: `🏪 💎${price} でマーケットに出品しました！（安いほどNPCに買われやすい！）` };
    }

    cancelMarketListing(listingId) {
      const idx = this.marketListings.findIndex((x) => x.id === listingId && x.isPlayerSeller);
      if (idx === -1) return { ok: false, msg: '出品が見つかりません。' };
      const item = this.marketListings.splice(idx, 1)[0];
      if (item.kind === 'tank') {
        this.chestTankCounts[item.itemId] = (this.chestTankCounts[item.itemId] || 0) + 1;
        if (!this.unlockedChestTanks.includes(item.itemId)) this.unlockedChestTanks.push(item.itemId);
      } else {
        this.skinCounts[item.itemId] = (this.skinCounts[item.itemId] || 0) + 1;
        if (!this.ownedSkins.includes(item.itemId)) this.ownedSkins.push(item.itemId);
      }
      this.saveNow();
      if (this.cb.onHudUpdate) this.cb.onHudUpdate();
      return { ok: true, msg: `↩️ ${item.name} の出品を取り消してバッグへ戻しました。` };
    }

    buyMarketListing(listingId) {
      const idx = this.marketListings.findIndex((x) => x.id === listingId);
      if (idx === -1) return { ok: false, msg: 'この商品は売り切れました！' };
      const item = this.marketListings[idx];
      if (item.isPlayerSeller) return this.cancelMarketListing(listingId);
      if (this.diamonds < item.priceDiamonds) return { ok: false, msg: `ダイヤモンドが足りません（必要: 💎${item.priceDiamonds}）` };
      this.diamonds -= item.priceDiamonds;
      this.marketListings.splice(idx, 1);
      if (item.kind === 'tank') {
        this.chestTankCounts[item.itemId] = (this.chestTankCounts[item.itemId] || 0) + 1;
        if (!this.unlockedChestTanks.includes(item.itemId)) this.unlockedChestTanks.push(item.itemId);
      } else {
        this.skinCounts[item.itemId] = (this.skinCounts[item.itemId] || 0) + 1;
        if (!this.ownedSkins.includes(item.itemId)) this.ownedSkins.push(item.itemId);
      }
      this.saveNow();
      if (this.cb.onSound) this.cb.onSound('coin');
      if (this.cb.onHudUpdate) this.cb.onHudUpdate();
      return { ok: true, msg: `🛒 【${item.name}】を 💎${item.priceDiamonds} で購入しました！（バッグに追加）` };
    }

    _tickMarket(dt) {
      this.marketTickTimer -= dt;
      if (this.marketTickTimer > 0) return;
      this.marketTickTimer = 11.0;

      // NPCがプレイヤーの出品を価格に応じて購入判定！（安いほど高確率・高いほど低確率！）
      for (let i = this.marketListings.length - 1; i >= 0; i--) {
        const it = this.marketListings[i];
        if (!it.isPlayerSeller) continue;
        const ratio = (it.fairDiamonds || 10) / Math.max(1, it.priceDiamonds);
        let chance = 0.04;
        if (ratio >= 1.30) chance = 0.85;
        else if (ratio >= 1.05) chance = 0.52;
        else if (ratio >= 0.85) chance = 0.24;
        else if (ratio >= 0.65) chance = 0.09;
        if (Math.random() < chance) {
          this.marketListings.splice(i, 1);
          this.diamonds += it.priceDiamonds;
          this.saveNow();
          if (this.player) {
            this._addFloat(this.player.x, this.player.y - 68, `🏪 売却成立！ ${it.name} (+💎${it.priceDiamonds})`, '#fde047');
          }
          if (this.cb.onSound) this.cb.onSound('coin');
          if (this.cb.onHudUpdate) this.cb.onHudUpdate();
        }
      }
      // NPC商品も少し入れ替えて活気を維持！
      const npcIdx = this.marketListings.findIndex((x) => !x.isPlayerSeller);
      if (npcIdx !== -1 && Math.random() < 0.35) this.marketListings.splice(npcIdx, 1);
      this._seedMarketNpcListings();
    }

    // 🛒 タンクショップ購入（v2.2：コイン購入＆ダイヤ購入の両方に対応！）
    buyShopTank(tankId) {
      const item = (TG.TANK_SHOP_ITEMS || []).find((x) => x.id === tankId);
      if (!item) return { ok: false, msg: '商品が見つかりません。' };
      if (this.purchasedShopTanks.includes(tankId)) return { ok: false, msg: 'すでに購入済みです！' };
      if (item.priceDiamonds) {
        if (this.diamonds < item.priceDiamonds) return { ok: false, msg: `ダイヤモンドが足りません（必要: 💎${item.priceDiamonds}）` };
        this.diamonds -= item.priceDiamonds;
      } else {
        if (this.coins < item.priceCoins) return { ok: false, msg: `コインが足りません（必要: ${item.priceCoins.toLocaleString()}🪙）` };
        this.coins -= item.priceCoins;
      }
      this.purchasedShopTanks.push(tankId);
      this.saveNow();
      if (this.cb.onSound) this.cb.onSound('evolve');
      if (this.cb.onHudUpdate) this.cb.onHudUpdate();
      return { ok: true, msg: `🛒 ${item.name} を購入しました！(${item.parentName}からLv.${item.reqLv}で進化可能！)` };
    }

    // 🧪 F12 コンソールコマンド: test() → 全クエストクリア＆レベル200！
    debugTestMode() {
      const allUnique = (TG.QUEST_DEFS || []).filter((q) => q.unlockTank).map((q) => q.unlockTank);
      this.unlockedUniqueTanks = Array.from(new Set([...this.unlockedUniqueTanks, ...allUnique, 'hydra_storm', 'ares', 'apollo', 'blunderbuss', 'hi_tundra', 'emperor', 'gatler', 'minigun', 'rotary', 'chaingun', 'machinegun', 'hypershot', 'doomshot', 'agent', 'comet', 'dozer']));
      this.purchasedShopTanks = Array.from(new Set([...this.purchasedShopTanks, 'side_storm', 'hyper_storm', 'mega_freezer', 'mega_flame', 'mega_birdshot', 'mega_buckshot', 'hybrid', 'all_spiker', 'railgun', 'double_railgun', 'cyborg', 'phoenix', 'double_phoenix', 'twelveway', 'scatter', 'grapeshot', 'plower', 'side_orbitron', 'quad', 'orchestra', 'dion']));
      this.unlockedSpinTanks = Array.from(new Set([...this.unlockedSpinTanks, 'ultra']));
      this.unlockedChestTanks = Array.from(new Set([...this.unlockedChestTanks, 'prime', 'whiplash', 'blizzard', 'flareback', 'volt', 'hover', 'bomber', 'turtle', 'leopard']));
      this.unlockedChestTanks.forEach((tid) => { this.chestTankCounts[tid] = Math.max(this.chestTankCounts[tid] || 0, 2); });
      this.rank = Math.max(this.rank, 20);
      this.ownedChests = Math.max(this.ownedChests, 3);
      this.ownedChestsR2 = Math.max(this.ownedChestsR2 || 0, 3);
      (TG.STAT_DEFS || []).forEach((s) => { this.statMaxCaps[s.id] = TG.ABS_STAT_MAX || 15; });
      this.coins = Math.max(this.coins, 10000);
      this.diamonds = Math.max(this.diamonds, 30);
      this.spinTickets = Math.max(this.spinTickets, 5);
      (TG.QUEST_DEFS || []).forEach((q) => {
        const curPeriod = TG.getPeriodKey ? TG.getPeriodKey(q.cat) : 'once';
        if (q.conditions) {
          this.questProgress[q.id] = { value: q.conditions.length, condValues: q.conditions.map((c) => c.target), claimed: true, periodKey: curPeriod };
        } else {
          this.questProgress[q.id] = { value: q.target, claimed: true, periodKey: curPeriod };
        }
      });
      const targetLv = 200;
      const totalXp = TG.totalXpForLevel(targetLv);
      this.bestLevel = Math.max(this.bestLevel, targetLv);
      this.bestXp = Math.max(this.bestXp, totalXp);
      const curStats = (this.player && this.player.stats) ? { ...this.player.stats } : freshStats();
      const usedPts = sumStats(curStats);
      const remPts = Math.max(0, TG.statPointsForLevel(targetLv) - usedPts);
      this.savedProgress = {
        level: targetLv,
        xp: 0,
        totalXp,
        statPoints: remPts,
        stats: curStats,
        classId: (this.player && this.scene === 'arena') ? this.player.classId : 'basic',
        kills: this.player ? this.player.kills : 0
      };
      if (this.player) {
        this.player.level = targetLv;
        this.player.xp = 0;
        this.player.totalXp = totalXp;
        this.player.statPoints = remPts;
        this._recalcTankStats(this.player, true);
        if (this.scene === 'arena' && !this.isDead) {
          this._addFloat(this.player.x, this.player.y - 54, '🧪 TEST MODE: Lv.200 & 全クエスト達成！', '#facc15');
          if (this.getAvailableEvolutions().length > 0 && this.cb.onEvolutionAvailable) this.cb.onEvolutionAvailable();
          if (remPts > 0 && this.cb.onStatPointsGained) this.cb.onStatPointsGained(remPts);
        }
      }
      this.saveNow();
      if (this.cb.onHudUpdate) this.cb.onHudUpdate();
      return { level: targetLv, unlockedUniqueTanks: this.unlockedUniqueTanks.slice(), purchasedShopTanks: this.purchasedShopTanks.slice(), unlockedSpinTanks: this.unlockedSpinTanks.slice(), questsCleared: (TG.QUEST_DEFS || []).length };
    }

    // 🔄 F12 コンソールコマンド: reset() → レベル1＆全クエストリセット＆バッグの中身を全削除！
    debugResetAll() {
      this.questProgress = {};
      this.unlockedUniqueTanks = [];
      this.purchasedShopTanks = [];
      this.unlockedSpinTanks = [];
      this.unlockedChestTanks = [];
      this.statMaxCaps = {};
      this.ownedSkins = [];
      this.ownedChests = 0;
      this.diamonds = 0;
      this.spinTickets = 0;
      this.lastFreeSpinDay = '';
      this.equippedSkin = 'default';
      this.bestLevel = 1;
      this.bestXp = 0;
      this.savedProgress = {
        level: 1,
        xp: 0,
        totalXp: 0,
        statPoints: 0,
        stats: freshStats(),
        classId: 'basic',
        kills: 0
      };
      if (this.player) {
        this.player.level = 1;
        this.player.xp = 0;
        this.player.totalXp = 0;
        this.player.statPoints = 0;
        this.player.stats = freshStats();
        this.player.classId = 'basic';
        this.player.kills = 0;
        this._recalcTankStats(this.player, true);
        if (this.scene === 'arena' && !this.isDead) {
          this._addFloat(this.player.x, this.player.y - 54, '🔄 RESET: Lv.1・クエスト＆バッグ初期化！', '#f87171');
        }
      }
      this.saveNow();
      if (this.cb.onHudUpdate) this.cb.onHudUpdate();
      return { level: 1, ownedSkins: 0, ownedChests: 0, questsReset: true };
    }

    setOnlineConfig(cfg) {
      const validRooms = (TG.SERVER_LIST || []).map((s) => s.id);
      const nextRoom = validRooms.includes(cfg.room) ? cfg.room : (this.onlineConfig.room || 'sv1');
      this.onlineConfig = {
        enabled: typeof cfg.enabled === 'boolean' ? cfg.enabled : !!this.onlineConfig.enabled,
        room: nextRoom,
        playerName: String(cfg.playerName ?? this.onlineConfig.playerName ?? 'Player').trim().slice(0, 16) || 'Player'
      };
      if (this.player) this.player.name = this.onlineConfig.playerName;
      if (this.online) this.online.setConfig(this.onlineConfig);
      this.saveNow();
      if (this.cb.onHudUpdate) this.cb.onHudUpdate();
    }

    // ✏️ 設定の名前変更を即座に反映！
    setPlayerName(name) {
      const clean = String(name || '').trim().slice(0, 16) || 'Player';
      this.onlineConfig.playerName = clean;
      if (this.player) this.player.name = clean;
      if (this.online) {
        this.online.playerName = clean;
        if (this.online.enabled && this.player) {
          this.online._lastPushAt = 0;
          this.online.pushState({
            x: this.player.x, y: this.player.y, vx: this.player.vx, vy: this.player.vy,
            angle: this.player.angle, classId: this.player.classId,
            level: this.player.level, totalXp: this.player.totalXp,
            hp: this.player.hp, maxHp: this.player.maxHp,
            skinId: this.equippedSkin, scene: this.scene, shooting: false
          });
        }
      }
      this.save();
      if (this.cb.onHudUpdate) this.cb.onHudUpdate();
    }

    // 🔋 低電力モード切替
    setLowPowerMode(on) {
      this.lowPowerMode = !!on;
      if (this.lowPowerMode) {
        this.particles.length = 0;
        if (this.floatTexts.length > 4) this.floatTexts.length = 4;
      }
      this.saveNow();
      if (this.cb.onLowPowerChange) this.cb.onLowPowerChange(this.lowPowerMode);
    }

    toggleLowPowerMode() {
      this.setLowPowerMode(!this.lowPowerMode);
      return this.lowPowerMode;
    }

    // 🖥️ 全5サーバーの参加者一覧を生成（オンライン実プレイヤー＋NPC名簿）
    _ensureServerRoster(serverId, seedIdx) {
      if (this.serverNpcRosters[serverId]) return this.serverNpcRosters[serverId];
      const counts = [14, 16, 12, 18, 15];
      const n = counts[seedIdx % counts.length] || 14;
      const poolClasses = ['basic', 'flame', 'double', 'scout', 'spammer', 'side', 'grinder', 'freezer', 'double_flame', 'shredder', 'triway', 'hitman', 'spiker', 'buckshot', 'thunder', 'storm', 'gunner', 'blaster', 'powerhouse', 'tundra'];
      const arr = [];
      for (let i = 0; i < n; i++) {
        const lv = Math.max(5, Math.min(180, Math.floor(12 + ((seedIdx * 37 + i * 29) % 145))));
        arr.push({
          id: `${serverId}_npc_${i}`,
          name: BOT_NAMES[(seedIdx * 5 + i * 3) % BOT_NAMES.length] + ((seedIdx * 17 + i * 11) % 100),
          level: lv,
          classId: poolClasses[(seedIdx * 7 + i * 5) % poolClasses.length],
          isNpc: true,
          isPlayer: false
        });
      }
      arr.sort((a, b) => b.level - a.level);
      this.serverNpcRosters[serverId] = arr;
      return arr;
    }

    buildServerListView(remoteServersMap) {
      const servers = TG.SERVER_LIST || [
        { id: 'sv1', code: 'd1c4', flag: '🇸🇬', name: 'Server 1' },
        { id: 'sv2', code: 'a8f2', flag: '🇸🇬', name: 'Server 2' },
        { id: 'sv3', code: 'c5e9', flag: '🇸🇬', name: 'Server 3' },
        { id: 'sv4', code: 'b3d7', flag: '🇸🇬', name: 'Server 4' },
        { id: 'sv5', code: 'e9a1', flag: '🇸🇬', name: 'Server 5' }
      ];
      const curRoom = this.onlineConfig.room || 'sv1';
      return servers.map((sv, idx) => {
        const isCurrent = sv.id === curRoom;
        const realList = (remoteServersMap && Array.isArray(remoteServersMap[sv.id])) ? remoteServersMap[sv.id] : [];
        let members = [];
        let realCount = 0;
        let npcCount = 0;

        if (isCurrent) {
          const lb = this.getLeaderboard();
          members = lb.map((t) => ({
            id: t.id,
            name: t.name,
            level: t.level || 1,
            classId: t.classId || 'basic',
            isNpc: !t.isPlayer && !t.isRemotePlayer,
            isPlayer: !!t.isPlayer,
            isRemotePlayer: !!t.isRemotePlayer
          }));
          realCount = members.filter((m) => !m.isNpc).length;
          npcCount = members.filter((m) => m.isNpc).length;
        } else {
          const reals = realList.map((r) => ({
            id: r.id,
            name: r.name,
            level: r.level || 1,
            classId: r.classId || 'basic',
            isNpc: false,
            isPlayer: false,
            isRemotePlayer: true
          }));
          realCount = reals.length;
          const npcBase = this._ensureServerRoster(sv.id, idx);
          const npcAvail = Math.max(0, MAX_PARTICIPANTS - realCount);
          const npcs = npcBase.slice(0, npcAvail);
          npcCount = npcs.length;
          members = [...reals, ...npcs].slice(0, MAX_PARTICIPANTS);
          members.sort((a, b) => b.level - a.level);
        }

        const totalLevel = members.reduce((acc, m) => acc + (m.level || 1), 0);
        const topLevel = members.length > 0 ? members[0].level : 1;
        const isFullBlocked = realCount >= MAX_PARTICIPANTS;
        return {
          ...sv,
          isCurrent,
          members,
          totalCount: members.length,
          maxCount: MAX_PARTICIPANTS,
          realCount,
          npcCount,
          totalLevel,
          topLevel,
          isFullBlocked
        };
      });
    }

    // 🖥️ サーバーホップ実行（v2.4：プレイ中はサーバー変更不可！実プレイヤー20人で満員なら不可、NPC枠があればNPCを1人消して入室！）
    hopToServer(serverId, serverInfo) {
      if (this.scene === 'arena' && !this.isDead) {
        return { ok: false, msg: '⚠️ プレイ中（戦場）はサーバーを変更できません！ロビーに戻ってから変更してください。' };
      }
      const validRooms = (TG.SERVER_LIST || []).map((s) => s.id);
      if (!validRooms.includes(serverId)) return { ok: false, msg: '無効なサーバーです。' };
      if ((this.onlineConfig.room || 'sv1') === serverId) {
        return { ok: false, msg: 'すでにこのサーバーに接続中です！' };
      }
      const realCount = serverInfo ? (serverInfo.realCount || 0) : 0;
      const npcCount = serverInfo ? (serverInfo.npcCount || 0) : 0;
      if (realCount >= MAX_PARTICIPANTS) {
        return { ok: false, msg: '🚫 サーバーが満員 (20/20) のため参加できません！' };
      }

      const replacedNpc = (realCount + npcCount >= MAX_PARTICIPANTS) && npcCount > 0;
      this.onlineConfig.room = serverId;
      if (this.online) {
        this.online.setConfig({
          enabled: this.onlineConfig.enabled,
          room: serverId,
          playerName: this.onlineConfig.playerName
        });
      }

      // 移動先サーバーの戦場へ切替（NPCがいる場合は1人消して枠を空けて入室！）
      this.bots = [];
      this.bullets = [];
      const targetNpc = Math.max(0, Math.min(MAX_PARTICIPANTS - 1 - realCount, (npcCount > 0 ? (replacedNpc ? npcCount - 1 : npcCount) : MAX_PARTICIPANTS - 1)));
      const roster = this._ensureServerRoster(serverId, validRooms.indexOf(serverId));
      for (let i = 0; i < targetNpc; i++) {
        this._spawnBot(i);
        const bt = this.bots[this.bots.length - 1];
        if (bt && roster[i]) {
          bt.name = roster[i].name;
          bt.classId = TG.TANK_CLASSES[roster[i].classId] ? roster[i].classId : 'basic';
          bt.level = roster[i].level;
          bt.totalXp = TG.totalXpForLevel(bt.level);
          this._recalcTankStats(bt, true);
        }
      }
      this.saveNow();
      if (this.cb.onSound) this.cb.onSound('evolve');
      if (this.cb.onHudUpdate) this.cb.onHudUpdate();
      const svCode = (serverInfo && serverInfo.code) || serverId;
      return {
        ok: true,
        replacedNpc,
        msg: replacedNpc
          ? `🖥️ サーバー [${svCode}] へ移動しました！（NPCを1人削除して入室）`
          : `🖥️ サーバー [${svCode}] へ移動しました！`
      };
    }

    setVolume(v) {
      this.volume = clamp(Number(v) || 0, 0, 1);
      this.save();
      if (this.cb.onVolumeChange) this.cb.onVolumeChange(this.volume);
    }

    toggleFlip180() {
      this.aimFlip180 = !this.aimFlip180;
      return this.aimFlip180;
    }

    toggleAutoSpin() {
      this.autoSpin = !this.autoSpin;
      return this.autoSpin;
    }

    setBgTheme(theme) {
      this.bgTheme = theme === 'light' ? 'light' : 'dark';
      this.save();
      if (this.cb.onThemeChange) this.cb.onThemeChange(this.bgTheme);
    }

    toggleBgTheme() {
      this.setBgTheme(this.bgTheme === 'dark' ? 'light' : 'dark');
    }

    _snapshotProgress() {
      if (!this.player || this.isDead) return;
      this.savedProgress = {
        level: this.player.level,
        xp: this.player.xp,
        totalXp: this.player.totalXp,
        statPoints: this.player.statPoints,
        stats: { ...this.player.stats },
        classId: this.player.classId,
        kills: this.player.kills
      };
    }

    _applyProgressToPlayer(p, resetForLobby) {
      if (this.savedProgress) {
        p.level = Math.max(1, Number(this.savedProgress.level) || 1);
        p.xp = Math.max(0, Number(this.savedProgress.xp) || 0);
        p.totalXp = Math.max(0, Number(this.savedProgress.totalXp) || 0);
        p.kills = this.savedProgress.kills || 0;
        if (resetForLobby) {
          p.classId = 'basic';
          p.stats = freshStats();
          p.statPoints = TG.statPointsForLevel(p.level);
        } else {
          const cid = this.savedProgress.classId;
          p.classId = (cid && TG.TANK_CLASSES[cid] && !TG.TANK_CLASSES[cid].locked) ? cid : 'basic';
          p.stats = { ...freshStats(), ...(this.savedProgress.stats || {}) };
          const used = sumStats(p.stats);
          const earned = TG.statPointsForLevel(p.level);
          p.statPoints = Math.max(0, earned - used);
        }
      }
      const cls = TG.TANK_CLASSES[p.classId] || TG.TANK_CLASSES.basic;
      p.color = p.isPlayer ? '#f8fafc' : (cls.color || '#ef4444');
      this._recalcTankStats(p, true);
    }

    // 🛡️ ランクタスク＆ランクアップ管理
    _getRankTaskState(id) {
      if (!this.rankTaskProgress[id]) this.rankTaskProgress[id] = { value: 0, count: 0 };
      return this.rankTaskProgress[id];
    }

    _recordRankTask(eventType, amount) {
      let changed = false;
      (TG.RANK_TASKS || []).forEach((rt) => {
        let match = false;
        if (rt.type === eventType) match = true;
        else if (rt.type === 'shape_any' && eventType.startsWith('shape_')) match = true;
        if (!match) return;
        const st = this._getRankTaskState(rt.id);
        const prev = st.value;
        st.value = Math.min(rt.target, st.value + amount);
        if (st.value !== prev) {
          changed = true;
          if (prev < rt.target && st.value >= rt.target && this.player) {
            this._addFloat(this.player.x, this.player.y - 72, `🛡️ ランクタスク達成！ (+${rt.rp} RP)`, '#38bdf8');
          }
        }
      });
      if (changed && this.cb.onHudUpdate) this.cb.onHudUpdate();
    }

    getClaimableRankTaskCount() {
      let n = 0;
      (TG.RANK_TASKS || []).forEach((rt) => {
        if (this._getRankTaskState(rt.id).value >= rt.target) n++;
      });
      return n;
    }

    claimRankTask(taskId) {
      const rt = (TG.RANK_TASKS || []).find((x) => x.id === taskId);
      if (!rt) return null;
      const st = this._getRankTaskState(rt.id);
      if (st.value < rt.target) return null;

      st.value = 0;
      st.count = (st.count || 0) + 1;
      this.rankPoints += rt.rp;

      let leveledUp = 0;
      let totalRewardCoins = 0;
      let totalRewardXp = 0;
      let rGuard = 0;
      while (this.rankPoints >= TG.rankPointsNeeded(this.rank) && rGuard++ < 100) {
        this.rankPoints -= TG.rankPointsNeeded(this.rank);
        this.rank++;
        leveledUp++;
        const rw = TG.rankRewardFor(this.rank);
        this.coins += rw.coins;
        totalRewardCoins += rw.coins;
        totalRewardXp += rw.xp;
      }
      if (totalRewardXp > 0 && this.player && !this.isDead) {
        this._grantXp(this.player, totalRewardXp, 0);
      }
      if (leveledUp > 0 && this.player) {
        this._addFloat(this.player.x, this.player.y - 54, `👑 ランク${this.rank}に上昇！ (+${totalRewardCoins}🪙)`, '#facc15');
      }
      this.save();
      if (this.cb.onSound) this.cb.onSound(leveledUp > 0 ? 'evolve' : 'upgrade');
      if (this.cb.onHudUpdate) this.cb.onHudUpdate();
      return { ok: true, rpGain: rt.rp, leveledUp, newRank: this.rank, rewardCoins: totalRewardCoins, rewardXp: totalRewardXp };
    }

    // 🎨 スキンショップ（コインガチャ）＆バッグ装備
    rollSkinGacha(count) {
      const n = count === 5 ? 5 : 1;
      const cost = n === 5 ? 220 : 50;
      if (this.coins < cost) return { ok: false, reason: 'コインが足りません！' };
      this.coins -= cost;

      const rarities = TG.SKIN_RARITIES || [];
      const totalW = rarities.reduce((a, b) => a + b.weight, 0);
      const results = [];

      for (let i = 0; i < n; i++) {
        let r = Math.random() * totalW;
        let rar = rarities[0];
        for (let k = 0; k < rarities.length; k++) {
          r -= rarities[k].weight;
          if (r <= 0) { rar = rarities[k]; break; }
        }
        const pool = (TG.SKIN_DEFS || []).filter((s) => s.id !== 'default' && s.rarity === rar.id);
        const skin = pool[Math.floor(Math.random() * pool.length)] || TG.SKIN_DEFS[1];
        // v2.4 かぶり概念を削除！何個でも貯蔵でき、マーケット出品も可能！
        this.skinCounts[skin.id] = (this.skinCounts[skin.id] || 0) + 1;
        if (!this.ownedSkins.includes(skin.id)) {
          this.ownedSkins.push(skin.id);
        }
        results.push({ skin, rarity: rar, isNew: true, count: this.skinCounts[skin.id], refund: 0 });
      }
      this.save();
      if (this.cb.onSound) this.cb.onSound('evolve');
      if (this.cb.onHudUpdate) this.cb.onHudUpdate();
      return { ok: true, results };
    }

    equipSkin(skinId) {
      if (!this.ownedSkins.includes(skinId)) return false;
      this.equippedSkin = skinId;
      this.save();
      if (this.cb.onSound) this.cb.onSound('upgrade');
      if (this.cb.onHudUpdate) this.cb.onHudUpdate();
      return true;
    }

    // 🎁 プレイ時間ギフト管理
    getClaimableGiftCount() {
      let n = 0;
      (TG.GIFT_DEFS || []).forEach((g) => {
        if (this.playTime >= g.reqSec && !this.claimedGifts.includes(g.id)) n++;
      });
      return n;
    }

    claimGiftById(id) {
      const g = (TG.GIFT_DEFS || []).find((x) => x.id === id);
      if (!g || this.playTime < g.reqSec || this.claimedGifts.includes(id)) return false;
      this.claimedGifts.push(id);
      if (this.player && !this.isDead) {
        this._grantXp(this.player, g.rewardXp, 0);
        this._addFloat(this.player.x, this.player.y - 48, `🎁 +${g.rewardXp.toLocaleString()} XP!`, '#fde047');
      }
      this.save();
      if (this.cb.onSound) this.cb.onSound('evolve');
      if (this.cb.onHudUpdate) this.cb.onHudUpdate();
      return true;
    }

    // 📜 クエスト進捗管理（v2.0：複数条件クエストに完全対応！）
    _getQuestState(id) {
      const q = (TG.QUEST_DEFS || []).find((x) => x.id === id);
      const curPeriod = q && TG.getPeriodKey ? TG.getPeriodKey(q.cat) : 'once';
      const makeFresh = () => (q && q.conditions
        ? { value: 0, condValues: q.conditions.map(() => 0), claimed: false, periodKey: curPeriod }
        : { value: 0, claimed: false, periodKey: curPeriod });
      if (!this.questProgress[id]) {
        this.questProgress[id] = makeFresh();
      } else if (q && q.cat !== 'unique' && this.questProgress[id].periodKey !== curPeriod) {
        this.questProgress[id] = makeFresh();
      }
      const st = this.questProgress[id];
      if (q && q.conditions) {
        if (!Array.isArray(st.condValues) || st.condValues.length !== q.conditions.length) {
          st.condValues = q.conditions.map((_, i) => (Array.isArray(st.condValues) ? (st.condValues[i] || 0) : 0));
        }
      }
      return st;
    }

    _isQuestComplete(q, st) {
      if (!q || !st) return false;
      if (q.conditions) {
        return q.conditions.every((c, idx) => ((st.condValues && st.condValues[idx]) || 0) >= c.target);
      }
      return (st.value || 0) >= q.target;
    }

    _recordQuestEvent(eventType, amount) {
      let changed = false;
      (TG.QUEST_DEFS || []).forEach((q) => {
        if (q.requiresTank && !this.unlockedUniqueTanks.includes(q.requiresTank)) return;
        const st = this._getQuestState(q.id);
        if (st.claimed) return;
        const wasDone = this._isQuestComplete(q, st);
        if (q.conditions) {
          let hit = false;
          q.conditions.forEach((c, idx) => {
            if (c.type !== eventType) return;
            const prev = st.condValues[idx] || 0;
            const next = Math.min(c.target, prev + amount);
            if (next !== prev) { st.condValues[idx] = next; hit = true; changed = true; }
          });
          if (hit && !wasDone && this._isQuestComplete(q, st) && this.player) {
            this._addFloat(this.player.x, this.player.y - 60, `📋 クエスト達成！ ${q.title}`, '#4ade80');
            if (this.cb.onSound) this.cb.onSound('levelup');
          }
          return;
        }
        if (q.type !== eventType) return;
        const prev = st.value;
        if (q.type === 'reach_level') st.value = Math.max(st.value, amount);
        else st.value = Math.min(q.target, st.value + amount);
        if (st.value !== prev) {
          changed = true;
          if (!wasDone && this._isQuestComplete(q, st) && this.player) {
            this._addFloat(this.player.x, this.player.y - 60, `📋 クエスト達成！ ${q.title}`, '#4ade80');
            if (this.cb.onSound) this.cb.onSound('levelup');
          }
        }
      });
      if (changed && this.cb.onHudUpdate) this.cb.onHudUpdate();
    }

    getClaimableQuestCount() {
      let n = 0;
      (TG.QUEST_DEFS || []).forEach((q) => {
        if (q.requiresTank && !this.unlockedUniqueTanks.includes(q.requiresTank)) return;
        const st = this._getQuestState(q.id);
        if (!st.claimed && this._isQuestComplete(q, st)) n++;
      });
      return n;
    }

    claimQuest(questId) {
      const q = (TG.QUEST_DEFS || []).find((x) => x.id === questId);
      if (!q) return false;
      if (q.requiresTank && !this.unlockedUniqueTanks.includes(q.requiresTank)) return false;
      const st = this._getQuestState(q.id);
      if (st.claimed || !this._isQuestComplete(q, st)) return false;
      if (q.rewardCoins) this.coins += q.rewardCoins;
      if (q.rewardSpins) this.spinTickets += q.rewardSpins;
      if (q.unlockTank && !this.unlockedUniqueTanks.includes(q.unlockTank)) {
        this.unlockedUniqueTanks.push(q.unlockTank);
        if (this.player) {
          this._addFloat(this.player.x, this.player.y - 66, `💥 ${TG.TANK_CLASSES[q.unlockTank]?.name || q.unlockTank} 解放！`, '#facc15');
        }
      }
      st.claimed = true;
      st.periodKey = TG.getPeriodKey ? TG.getPeriodKey(q.cat) : 'once';
      if (q.rewardXp && this.player && !this.isDead) {
        this._grantXp(this.player, q.rewardXp, 0);
      }
      this.save();
      if (this.cb.onSound) this.cb.onSound('evolve');
      if (this.cb.onHudUpdate) this.cb.onHudUpdate();
      return true;
    }

    // 🔄 ホーム画面へ戻る際のリセット（3.0秒カウントダウン・行動/被弾で中止・戦闘モード中ならXP半減！）
    startResetToLobby() {
      if (this.scene !== 'arena' || this.isDead || this.resetTimer > 0) return;
      this.resetTimer = 3.0;
      if (this.cb.onHudUpdate) this.cb.onHudUpdate();
    }

    _cancelReset(reason) {
      if (this.resetTimer <= 0) return;
      this.resetTimer = 0;
      if (this.cb.onResetCancelled) this.cb.onResetCancelled(reason || 'リセットが中止されました！');
    }

    _completeResetToLobby() {
      if (this.player && !this.isDead && this.player.combatTimer > 0) {
        // 戦闘モード中（XP✕）にリセットするとレベルが半分になる！（60超ならLv.60上限）
        let halfLv = Math.max(1, Math.floor(this.player.level / 2));
        if (halfLv > 60) halfLv = 60;
        const carryXp = TG.totalXpForLevel(halfLv);
        this.player.level = halfLv;
        this.player.xp = 0;
        this.player.totalXp = carryXp;
      }
      this.resetTimer = 0;
      this.enterLobby();
    }

    _createTank(opts) {
      const t = {
        id: opts.id || 'player',
        name: opts.name || 'You',
        isPlayer: !!opts.isPlayer,
        x: opts.x || LOBBY_CX,
        y: opts.y || LOBBY_CY,
        vx: 0, vy: 0,
        angle: -Math.PI / 2,
        radius: 23,
        classId: opts.classId || 'basic',
        color: opts.color || '#f8fafc',
        skinId: opts.skinId || 'default',
        level: opts.level || 1,
        xp: 0,
        totalXp: opts.totalXp || 0,
        kills: 0,
        statPoints: 0,
        stats: freshStats(),
        hp: 120,
        maxHp: 120,
        scale: 1.0,
        energy: 100,       // 炎の熱量 / 氷の霜量（0で攻撃力0）
        firedRecently: 0,  // 射撃中判定（秒）
        burnTicks: 0,      // 炎上残り回数（最大6回）
        burnTimer: 0,
        burnDmg: 0,
        burnOwnerId: null,
        burnOwnerIsPlayer: false,
        slowTimer: 0,      // 氷減速残り秒数（2秒）
        barrierTimer: opts.barrierTimer || 0,
        combatTimer: 0, // 戦闘モード秒数（攻撃15s / 被弾30s / 撃破15s）
        reloadTimer: 0,
        recoilKick: 0,
        hitFlash: 0,
        outOfCombat: 0,
        aiTimer: 0,
        aiAngle: rand(0, Math.PI * 2)
      };
      this._recalcTankStats(t, true);
      return t;
    }

    getMaxEnergy(t) {
      // 炎/氷クラスでは「弾の耐久性(bulletHp)」が「総熱量/総霜量」になる！
      return 100 + ((t && t.stats ? t.stats.bulletHp : 0) * 18);
    }

    _recalcTankStats(t, fillHp) {
      const cls = TG.TANK_CLASSES[t.classId] || TG.TANK_CLASSES.basic;
      const oldMax = t.maxHp || 180;
      const hpMul = cls.maxHpMul || 1.0;
      // すべてのタンクの体力を強化！
      t.maxHp = Math.round((180 + Math.min(300, t.level * 4.5) + t.stats.maxHp * 32) * hpMul);
      t.scale = TG.tankScaleForLevel(t.level);
      t.radius = 22 * t.scale;
      const maxE = this.getMaxEnergy(t);
      if (fillHp) { t.hp = t.maxHp; t.energy = maxE; }
      else {
        t.hp = Math.min(t.maxHp, t.hp + Math.max(0, t.maxHp - oldMax));
        t.energy = Math.min(maxE, t.energy ?? maxE);
      }
    }

    isPlayerInBarrier() {
      if (!this.player || !this.barrierZone || this.barrierZone.timer <= 0) return false;
      return Math.hypot(this.player.x - this.barrierZone.x, this.player.y - this.barrierZone.y) <= this.barrierZone.radius;
    }

    enterLobby() {
      if (this.scene === 'arena' && this.player && !this.isDead) {
        this._snapshotProgress();
        if (this.savedProgress) {
          this.savedProgress.classId = 'basic';
          this.savedProgress.stats = freshStats();
          this.savedProgress.statPoints = TG.statPointsForLevel(this.savedProgress.level);
        }
        this.save();
      }
      this.scene = 'lobby';
      this.isDead = false;
      this.resetTimer = 0;
      this.barrierZone = null;
      this.activeZoneId = null;
      this._ensureArenaWorld();

      this.player = this._createTank({
        id: 'player', name: 'Player', isPlayer: true,
        x: LOBBY_CX, y: LOBBY_CY + 30, classId: 'basic', color: '#f8fafc'
      });
      this._applyProgressToPlayer(this.player, true);
      this._snapshotProgress();
      // ロビーNPCを5体配置！
      this.lobbyBots = [];
      for (let i = 0; i < 5; i++) this._spawnLobbyBot(i);
      this.cam.x = this.player.x;
      this.cam.y = this.player.y;
      if (this.cb.onSceneChange) this.cb.onSceneChange('lobby');
      if (this.cb.onHudUpdate) this.cb.onHudUpdate();
    }

    _spawnLobbyBot(idx) {
      const a = rand(0, Math.PI * 2);
      const d = rand(60, 260);
      const randSkin = TG.SKIN_DEFS[Math.floor(Math.random() * TG.SKIN_DEFS.length)];
      const lv = Math.floor(rand(1, 55));
      const bot = this._createTank({
        id: 'lbot_' + idx + '_' + Math.floor(Math.random() * 9999),
        name: genBotName(),
        isPlayer: false,
        x: LOBBY_CX + Math.cos(a) * d,
        y: LOBBY_CY + Math.sin(a) * d,
        classId: 'basic',
        color: '#ef4444',
        skinId: randSkin ? randSkin.id : 'default',
        level: lv
      });
      bot.aiTimer = rand(1.0, 3.0);
      bot.lobbyGoal = null;
      this.lobbyBots.push(bot);
    }

    _pickFreeArenaPos(pad) {
      for (let tries = 0; tries < 30; tries++) {
        const x = rand(360, ARENA_W - 360);
        const y = rand(360, ARENA_H - 360);
        if (!pointInAnyWall(x, y, pad)) return { x, y };
      }
      return { x: ARENA_W / 2, y: ARENA_H / 2 };
    }

    enterArena() {
      this.scene = 'arena';
      this.isDead = false;
      this.resetTimer = 0;
      this.arenaTime = 0;
      this.activeZoneId = null;
      this._ensureArenaWorld();

      const pos = this._pickFreeArenaPos(90);
      this.player = this._createTank({
        id: 'player', name: 'Player', isPlayer: true,
        x: pos.x, y: pos.y, classId: 'basic', color: '#f8fafc'
      });
      this._applyProgressToPlayer(this.player, false);

      this.barrierZone = { x: pos.x, y: pos.y, radius: 265, timer: 30.0 };

      this.cam.x = this.player.x;
      this.cam.y = this.player.y;

      if (this.cb.onSound) this.cb.onSound('warp');
      if (this.cb.onSceneChange) this.cb.onSceneChange('arena');
      if (this.getAvailableEvolutions().length > 0 && this.cb.onEvolutionAvailable) {
        this.cb.onEvolutionAvailable();
      } else if (this.player.statPoints > 0 && this.cb.onStatPointsGained) {
        this.cb.onStatPointsGained(this.player.statPoints);
      }
      if (this.cb.onHudUpdate) this.cb.onHudUpdate();
    }

    _spawnShape() {
      // マップ中央（34%〜66%）は大きいブロックが出現する確率が高い！
      const inCenter = Math.random() < 0.28;
      let x = 0, y = 0;
      for (let tries = 0; tries < 15; tries++) {
        x = inCenter ? rand(ARENA_W * 0.34, ARENA_W * 0.66) : rand(140, ARENA_W - 140);
        y = inCenter ? rand(ARENA_H * 0.34, ARENA_H * 0.66) : rand(140, ARENA_H - 140);
        if (!pointInAnyWall(x, y, 70)) break;
      }

      const pool = TG.SHAPE_DEFS;
      const wKey = inCenter ? 'centerWeight' : 'weight';
      const totalW = pool.reduce((a, b) => a + (b[wKey] || b.weight), 0);
      let r = Math.random() * totalW;
      let def = pool[0];
      for (let i = 0; i < pool.length; i++) {
        r -= (pool[i][wKey] || pool[i].weight);
        if (r <= 0) { def = pool[i]; break; }
      }

      // 稀に光るブロック（緑 / 赤 / 虹）に突然変異！
      let glow = null;
      const gRoll = Math.random();
      if (gRoll < 0.0025) glow = TG.GLOW_VARIANTS.rainbow;
      else if (gRoll < 0.010) glow = TG.GLOW_VARIANTS.red;
      else if (gRoll < 0.032) glow = TG.GLOW_VARIANTS.green;

      const hp = Math.round(def.hp * (glow ? glow.hpMul : 1));
      const xp = Math.round(def.xp * (glow ? glow.xpMul : 1));
      const coins = Math.round(def.coins * (glow ? glow.coinMul : 1));

      this.shapes.push({
        def, glow, x, y,
        vx: rand(-12, 12), vy: rand(-12, 12),
        angle: rand(0, Math.PI * 2),
        spin: rand(-0.55, 0.55),
        hp, maxHp: hp, xp, coins,
        hitFlash: 0
      });
    }

    _spawnBot(idx) {
      const roll = Math.random();
      const lv = roll < 0.55 ? Math.floor(rand(1, 20)) : (roll < 0.85 ? Math.floor(rand(20, 65)) : Math.floor(rand(65, 140)));
      const cls = lv >= 15
        ? TG.STARTER_EVOLUTIONS[Math.floor(Math.random() * TG.STARTER_EVOLUTIONS.length)]
        : 'basic';
      let approxXp = 0;
      for (let l = 1; l < Math.min(lv, 200); l++) approxXp += TG.xpForNextLevel(l);
      const pos = this._pickFreeArenaPos(80);
      const randSkin = TG.SKIN_DEFS[Math.floor(Math.random() * TG.SKIN_DEFS.length)];
      const bot = this._createTank({
        id: 'bot_' + idx + '_' + Math.floor(Math.random() * 9999),
        name: genBotName(),
        isPlayer: false,
        x: pos.x, y: pos.y,
        classId: cls,
        color: '#ef4444',
        skinId: randSkin ? randSkin.id : 'default',
        level: lv,
        totalXp: Math.max(40, approxXp + Math.floor(rand(10, 80))),
        barrierTimer: 30.0
      });
      // v2.4 NPCのスポーンバリア範囲（外に出るとバリア即解除！）
      bot.barrierZone = { x: pos.x, y: pos.y, radius: 195, timer: 30.0 };
      const pts = Math.min(TG.MAX_STAT_POINTS, Math.floor(lv * 0.6));
      for (let s = 0; s < pts; s++) {
        const k = TG.STAT_DEFS[Math.floor(Math.random() * TG.STAT_DEFS.length)].id;
        if (bot.stats[k] < 10) bot.stats[k]++;
      }
      this._recalcTankStats(bot, true);
      this.bots.push(bot);
    }

    // 👑 v2.4 各サーバーに1体常駐する超強力ボスNPC！
    _ensureSuperBot() {
      if (this.bots.some((b) => b && b.isSuperBot)) return;
      const bossClasses = ['emperor', 'hydra_storm', 'corrupted', 'gamma', 'doomshot', 'double_railgun', 'turtle', 'leopard'];
      const cid = bossClasses[Math.floor(Math.random() * bossClasses.length)];
      const lv = Math.floor(rand(148, 185));
      let approxXp = TG.totalXpForLevel(lv);
      const pos = this._pickFreeArenaPos(120);
      const bot = this._createTank({
        id: 'super_boss_' + Math.floor(Math.random() * 99999),
        name: '👑 Overlord_BOSS',
        isPlayer: false,
        x: pos.x, y: pos.y,
        classId: TG.TANK_CLASSES[cid] ? cid : 'emperor',
        color: '#a855f7',
        skinId: 'cosmic_zero',
        level: lv,
        totalXp: approxXp,
        barrierTimer: 30.0
      });
      bot.isSuperBot = true;
      bot.barrierZone = { x: pos.x, y: pos.y, radius: 220, timer: 30.0 };
      bot.stats = { damage: 12, bulletHp: 12, bulletSpeed: 10, reload: 12, maxHp: 12, regen: 10, speed: 9, bodyDamage: 10 };
      this._recalcTankStats(bot, true);
      bot.maxHp = Math.round(bot.maxHp * 1.55);
      bot.hp = bot.maxHp;
      this.bots.unshift(bot);
    }

    // 🧰 v2.4 マップに稀に出現する宝箱ボス（体力10 / ボディ5 / 8門 / ダメ5 / 弾体5 / 連射10）
    _spawnChestBoss(forceRank) {
      if (this.chestBosses.length >= 1) return;
      const rank = forceRank || (Math.random() < 0.25 ? 2 : 1);
      const pos = this._pickFreeArenaPos(120);
      const maxHp = rank === 2 ? 5200 : 3200; // 体力10スケール（R2はさらに高耐久）
      this.chestBosses.push({
        id: 'cboss_' + Date.now(),
        rank,
        x: pos.x, y: pos.y,
        radius: rank === 2 ? 48 : 42,
        angle: 0,
        hp: maxHp,
        maxHp,
        reloadTimer: 0.2,
        hitFlash: 0,
        bodyDmg: 95 // ボディダメージ5相当
      });
      if (this.player && this.scene === 'arena') {
        this._addFloat(this.player.x, this.player.y - 76, rank === 2 ? '👑 超レア！ランク2宝箱がマップに出現！' : '🧰 ランク1宝箱がマップに出現！', rank === 2 ? '#facc15' : '#c084fc');
      }
    }

    upgradeStat(statId) {
      if (this.scene !== 'arena' || !this.player || this.isDead) return false;
      const def = TG.STAT_DEFS.find((s) => s.id === statId);
      if (!def) return false;
      if (this.player.stats[statId] >= this.getStatMax(statId)) return false;
      if (this.player.statPoints <= 0) {
        if (this.cb.onUpgradeDenied) this.cb.onUpgradeDenied('アップグレードポイントが足りません！');
        return false;
      }
      this.player.statPoints--;
      this.player.stats[statId]++;
      this._cancelReset('❌ アップグレードによりリセット中止！');
      this._recalcTankStats(this.player, false);
      this._snapshotProgress();
      this.save();
      if (this.cb.onSound) this.cb.onSound('upgrade');
      if (this.cb.onHudUpdate) this.cb.onHudUpdate();
      return true;
    }

    getAvailableEvolutions() {
      if (!this.player) return [];
      const cur = TG.TANK_CLASSES[this.player.classId];
      if (!cur || !cur.next) return [];
      const list = cur.next
        .map((id) => TG.TANK_CLASSES[id])
        .filter((cls) => {
          if (!cls || cls.locked || this.player.level < cls.reqLv) return false;
          if (cls.questUnlock && !this.unlockedUniqueTanks.includes(cls.id)) return false;
          if (cls.shopUnlock && !this.purchasedShopTanks.includes(cls.shopUnlock)) return false;
          if (cls.spinUnlock && !this.unlockedSpinTanks.includes(cls.spinUnlock)) return false;
          if (cls.chestUnlock && !this.unlockedChestTanks.includes(cls.chestUnlock)) return false;
          if (cls.rankUnlock && (this.rank || 1) < cls.rankUnlock) return false;
          return true;
        });
      // Blast Lord / Blunderbuss は解放済みなら Default からも進化可能！
      if (this.player.classId === 'basic') {
        ['blast_lord', 'blunderbuss'].forEach((uid) => {
          if (this.unlockedUniqueTanks.includes(uid)) {
            const uc = TG.TANK_CLASSES[uid];
            if (uc && this.player.level >= uc.reqLv && !list.some((x) => x.id === uid)) {
              list.push(uc);
            }
          }
        });
      }
      return list;
    }

    evolvePlayer(nextClassId) {
      if (this.scene !== 'arena' || !this.player || this.isDead) return false;
      const avail = this.getAvailableEvolutions();
      const target = avail.find((c) => c.id === nextClassId);
      if (!target) return false;
      this.player.classId = target.id;
      this._cancelReset('❌ 進化によりリセット中止！');
      this._recalcTankStats(this.player, true);
      this._snapshotProgress();
      this.save();
      this._spawnBurst(this.player.x, this.player.y, '#38bdf8', 22);
      this._addFloat(this.player.x, this.player.y - 36, `⚡ ${target.name} に進化！`, '#fde047');
      if (this.cb.onSound) this.cb.onSound('evolve');
      if (this.cb.onHudUpdate) this.cb.onHudUpdate();
      return true;
    }

    _grantXp(tank, xp, coinGain) {
      if (!tank || !Number.isFinite(xp) || xp < 0) return;
      tank.xp += xp;
      tank.totalXp += xp;
      if (tank.isPlayer && coinGain > 0) {
        this.coins += coinGain;
        this.save();
      }
      if (tank.isPlayer && tank.totalXp > this.bestXp) {
        this.bestXp = Math.floor(tank.totalXp);
      }
      let leveled = 0;
      let ptsGained = 0;
      let lvGuard = 0;
      while (tank.xp >= TG.xpForNextLevel(tank.level) && lvGuard++ < 300) {
        tank.xp -= TG.xpForNextLevel(tank.level);
        tank.level++;
        const earned = TG.statPointsForLevel(tank.level);
        const curTotal = sumStats(tank.stats) + tank.statPoints;
        if (earned > curTotal) {
          const add = earned - curTotal;
          tank.statPoints += add;
          ptsGained += add;
        }
        leveled++;
        this._recalcTankStats(tank, false);
        if (tank.isPlayer) {
          if (tank.level > this.bestLevel) this.bestLevel = tank.level;
        } else {
          // NPCがステータスポイントをクラス特性に合わせて自動アップグレード！
          const curCls = TG.TANK_CLASSES[tank.classId] || TG.TANK_CLASSES.basic;
          const prefPool = curCls.isGrinder
            ? ['bodyDamage', 'maxHp', 'speed', 'regen', 'bodyDamage', 'maxHp']
            : ['damage', 'reload', 'bulletHp', 'bulletSpeed', 'maxHp', 'speed', 'regen'];
          let spGuard = 0;
          while (tank.statPoints > 0 && spGuard++ < 60) {
            const k = prefPool[Math.floor(Math.random() * prefPool.length)];
            const def = TG.STAT_DEFS.find((d) => d.id === k);
            if (def && (tank.stats[k] || 0) < def.max) {
              tank.stats[k] = (tank.stats[k] || 0) + 1;
              tank.statPoints--;
            } else {
              // 優先項目が最大なら空き項目へ振る
              const open = TG.STAT_DEFS.find((d) => (tank.stats[d.id] || 0) < d.max);
              if (!open) break;
              tank.stats[open.id] = (tank.stats[open.id] || 0) + 1;
              tank.statPoints--;
            }
          }
          const curC = TG.TANK_CLASSES[tank.classId];
          if (curC && curC.next && curC.next.length > 0) {
            const nxt = curC.next
              .map((id) => TG.TANK_CLASSES[id])
              .filter((c) => c && !c.locked && !c.questUnlock && !c.shopUnlock && !c.spinUnlock && tank.level >= c.reqLv);
            if (nxt.length > 0) tank.classId = nxt[Math.floor(Math.random() * nxt.length)].id;
          }
          this._recalcTankStats(tank, false);
        }
      }
      if (leveled > 0 && tank.isPlayer) {
        this._recordQuestEvent('reach_level', tank.level);
        this._recordRankTask('level_gain', leveled);
        this._snapshotProgress();
        this.save();
        this._addFloat(tank.x, tank.y - 46, `⬆️ レベル${tank.level}！`, '#facc15');
        if (this.cb.onSound) this.cb.onSound('levelup');
        if (this.getAvailableEvolutions().length > 0 && this.cb.onEvolutionAvailable) {
          this.cb.onEvolutionAvailable();
        } else if (ptsGained > 0 && this.cb.onStatPointsGained) {
          this.cb.onStatPointsGained(tank.statPoints);
        }
      }
      if (tank.isPlayer && this.cb.onHudUpdate) this.cb.onHudUpdate();
    }

    // 攻撃力・発射口数に基づく共通バランス計算
    _getTankAttackMetrics(t) {
      const cls = TG.TANK_CLASSES[t.classId] || TG.TANK_CLASSES.basic;
      const barrels = cls.barrels || [];
      const barrelCount = Math.max(1, barrels.length);
      const avgBarrelDmg = barrels.length > 0
        ? barrels.reduce((acc, b) => acc + (b.dmgMul || 1.0), 0) / barrels.length
        : 0.7;
      // 攻撃力ファクター（ダメージ強化＋砲身単発威力）
      const atkPower = (1 + (t.stats.damage || 0) * 0.14) * avgBarrelDmg;
      // 発射口が多いほど1発の攻撃力が下がる
      const multiBarrelDmgScale = 1 / Math.pow(barrelCount, 0.42);
      // 攻撃力が高いほど発射速度が遅くなる（クールダウン増加）
      const atkReloadPenalty = 1 + Math.max(0, atkPower - 0.85) * 0.28;
      // 攻撃力が強いほどタンクの移動速度が遅くなる
      const atkSpdPenalty = clamp(1 - ((t.stats.damage || 0) * 0.015 + Math.max(0, avgBarrelDmg - 0.85) * 0.14), 0.62, 1.0);
      return { barrelCount, avgBarrelDmg, atkPower, multiBarrelDmgScale, atkReloadPenalty, atkSpdPenalty };
    }

    _fireTank(t) {
      if (t.isPlayer && this.scene !== 'arena') return;
      const cls = TG.TANK_CLASSES[t.classId] || TG.TANK_CLASSES.basic;
      if (!cls.barrels || cls.barrels.length === 0) return;
      // v2.4 リセット中の空撃ち・ブロック攻撃ではリセット中止にしない（敵タンク命中時のみ中止！）
      const botReloadMul = t.isPlayer ? 1.0 : 1.12;
      const usesEnergy = !!(cls.hasHeat || cls.hasFrost || cls.hasBeamEnergy);
      const m = this._getTankAttackMetrics(t);
      // 攻撃力が高いほど発射速度は遅くなる！（全砲門から同時発射！）
      const baseCooldown = usesEnergy
        ? Math.max(0.06, 0.44 * (cls.reloadMul || 1.0) * botReloadMul * m.atkReloadPenalty)
        : Math.max(0.06, (0.46 - t.stats.reload * 0.022) * (cls.reloadMul || 1.0) * botReloadMul * m.atkReloadPenalty);
      if (t.reloadTimer > 0) return;

      // ⚡ レールガンクラス専用：ビームエネルギー消費＆前方一定距離を弾体力無視で完全貫通一掃！
      if (cls.hasBeamEnergy) {
        const beamCost = cls.beamCost || 26;
        const curE = t.energy ?? this.getMaxEnergy(t);
        if (curE < beamCost) return;
        t.energy = Math.max(0, curE - beamCost);
        t.firedRecently = 0.48;
        t.reloadTimer = Math.max(0.28, baseCooldown);
        t.recoilKick = Math.min(8, (t.recoilKick || 0) + 7.0);

        const sc = t.scale || 1.0;
        const cos = Math.cos(t.angle), sin = Math.sin(t.angle);
        const range = (420 + (t.stats.bulletSpeed || 0) * 42) * (cls.beamRangeMul || 1.0);
        const beamW = (cls.beamWidth || 26) * (0.85 + sc * 0.15);
        const halfW = beamW * 0.5;
        const startX = t.x + cos * (24 * sc);
        const startY = t.y + sin * (24 * sc);
        const endX = startX + cos * range;
        const endY = startY + sin * range;
        const botDmgMul = t.isPlayer ? 1.0 : 0.78;
        const beamDmg = (34 + (t.stats.damage || 0) * 11) * botDmgMul * (cls.id === 'double_railgun' ? 1.42 : 1.0);
        const inBarrier = t.isPlayer ? this.isPlayerInBarrier() : (t.barrierTimer > 0);

        const pointOnBeam = (px, py, extraR) => {
          const rx = px - startX, ry = py - startY;
          const proj = rx * cos + ry * sin;
          if (proj < -extraR || proj > range + extraR) return false;
          const perp = Math.abs(-rx * sin + ry * cos);
          return perp <= (halfW + extraR);
        };

        // 1) 弾体力に関係なく敵の弾をすべて貫通消滅！
        for (let bi = 0; bi < this.bullets.length; bi++) {
          const bl = this.bullets[bi];
          if (!bl || bl._dead || bl.ownerId === t.id || bl.noDamage) continue;
          if (pointOnBeam(bl.x, bl.y, bl.radius)) {
            bl._dead = true;
            this._spawnBurst(bl.x, bl.y, cls.beamColor || '#38bdf8', 3);
          }
        }
        // 2) 前方のブロックをすべて貫通ダメージ！
        for (let s = this.shapes.length - 1; s >= 0; s--) {
          const sh = this.shapes[s];
          if (!sh) continue;
          if (pointOnBeam(sh.x, sh.y, sh.def.radius)) {
            sh.hp -= beamDmg;
            sh.hitFlash = 0.14;
            if (sh.hp <= 0) {
              this._onShapeDestroyed(sh, t.id, t.isPlayer);
              this.shapes.splice(s, 1);
            }
          }
        }
        // 3) 前方の敵タンクをすべて貫通ダメージ！（バリア中は保護）
        if (!inBarrier) {
          const targets = (this.scene === 'arena' && !this.isDead) ? [this.player, ...this.bots] : this.bots;
          for (let ti = 0; ti < targets.length; ti++) {
            const tg = targets[ti];
            if (!tg || tg._dead || tg.id === t.id) continue;
            const tgProt = tg.isPlayer ? this.isPlayerInBarrier() : (tg.barrierTimer > 0);
            if (tgProt) continue;
            if (pointOnBeam(tg.x, tg.y, tg.radius)) {
              tg.hp -= beamDmg;
              if (tg.isPlayer && this.resetTimer > 0) this._cancelReset('❌ ダメージによりリセット中止！');
              tg.hitFlash = 0.16;
              tg.outOfCombat = 0;
              if (tg.isPlayer) tg.combatTimer = Math.max(tg.combatTimer, 30);
              if (t.isPlayer && this.player && !this.isDead) {
                this.player.combatTimer = Math.max(this.player.combatTimer, 15);
                if (this.resetTimer > 0) this._cancelReset('❌ 敵タンクへの攻撃命中によりリセット中止！');
              }
              this._spawnBurst(tg.x, tg.y, cls.beamColor || '#38bdf8', 5);
              if (tg.hp <= 0) this._handleTankDeath(tg, t.id, t.isPlayer);
            }
          }
        }

        const recoilForce = cls.id === 'double_railgun' ? 88 : 62;
        t.vx -= cos * recoilForce;
        t.vy -= sin * recoilForce;
        this.beams.push({
          x1: startX, y1: startY, x2: endX, y2: endY,
          width: beamW, color: cls.beamColor || '#38bdf8',
          isDouble: cls.id === 'double_railgun',
          angle: t.angle, sc,
          life: 0.24, maxLife: 0.24
        });
        if (t.isPlayer && this.cb.onSound) this.cb.onSound('evolve');
        return;
      }

      t.reloadTimer = baseCooldown;

      // 🔋 ガトラー系列：弾をチャージし、満タンになると一気に連射放出！
      if (cls.isGatlerCharge) {
        t.firedRecently = 0.30;
        const burstMax = cls.gatlerBurstCount || 10;
        if ((t.gatlerBurst || 0) <= 0) {
          const chargeStep = (26 + (t.stats.reload || 0) * 3.5) * (cls.gatlerChargeRate || 1.0);
          t.gatlerCharge = Math.min(100, (t.gatlerCharge || 0) + chargeStep);
          t.reloadTimer = 0.14;
          if (t.gatlerCharge < 100) return;
          t.gatlerBurst = burstMax;
        }
        t.gatlerBurst--;
        t.gatlerCharge = Math.max(0, (t.gatlerBurst / burstMax) * 100);
        t.reloadTimer = Math.max(0.055, baseCooldown * 0.28);
      }

      t.recoilKick = Math.min(7, (t.recoilKick || 0) + 5.0);

      // v2.1.5 フリーズ完全防止＆超軽量化：弾数上限ガード（110発 / ボット80発）
      if (!t.isPlayer && this.bullets.length >= 80) return;
      if (this.bullets.length >= 110) return;

      const botDmgMul = t.isPlayer ? 1.0 : 0.82;
      const shooterNerf = cls.category === '射撃' ? 0.80 : 1.0;
      // 熱量/霜量は発射だけでは減らず、敵攻撃・ブロック攻撃・敵弾ブロック時のみ減少！
      const energyEmpty = usesEnergy && ((t.energy ?? this.getMaxEnergy(t)) <= 0);
      // 発射口が多いほど攻撃力が低くなる！
      const baseDmg = energyEmpty ? 0 : (8.5 + t.stats.damage * 2.8) * botDmgMul * shooterNerf * m.multiBarrelDmgScale;
      const baseSpd = usesEnergy ? 430 : (430 + t.stats.bulletSpeed * 28);
      // すべての弾に体力あり（弾の耐久性強化で大幅に増加し、弾同士の衝突で体力が多い方が勝つ！）
      const baseBhp = energyEmpty ? 1 : (usesEnergy ? 26 : (12 + t.stats.bulletHp * 7.5));
      const inBarrier = t.isPlayer ? this.isPlayerInBarrier() : (t.barrierTimer > 0);
      const sc = t.scale || 1.0;

      // v2.1.6 射撃クラスで後ろ（または横）にブロック発射口がついているタンクは、後ろのブロックだけ確実に発射速度1/4！
      const hasNormalBarrel = cls.barrels.some((x) => !x.isTrapBlock);
      const isRearTrapBarrel = (b) => {
        if (!hasNormalBarrel || !b.isTrapBlock) return false;
        const normDeg = (((b.angleDeg || 0) % 360) + 540) % 360 - 180;
        return Math.abs(normDeg) >= 85;
      };
      const hasRearTrap = cls.barrels.some(isRearTrapBarrel);
      let allowRearTrap = true;
      if (hasRearTrap) {
        t._rearTrapCycle = (t._rearTrapCycle || 0) + 1;
        // 主砲4回につき1回（4, 8, 12回目...）かつ独立4倍クールダウン経過後のみ発射！
        allowRearTrap = (t._rearTrapCycle % 4 === 0) && ((t.rearTrapTimer || 0) <= 0);
        if (allowRearTrap) {
          t.rearTrapTimer = baseCooldown * 3.85;
        }
      }

      cls.barrels.forEach((b) => {
        if (isRearTrapBarrel(b) && !allowRearTrap) {
          return;
        }
        const pellets = b.pellets || 1;
        for (let pi = 0; pi < pellets; pi++) {
          if (b.isTrapBlock) {
            // トラップブロック上限ガード：上限超過時は最も古いトラップを削除してフリーズ防止
            let trapCount = 0;
            let oldestIdx = -1;
            for (let k = 0; k < this.bullets.length; k++) {
              if (this.bullets[k] && this.bullets[k].isTrapBlock) {
                if (oldestIdx === -1) oldestIdx = k;
                trapCount++;
              }
            }
            if (trapCount >= MAX_TRAP_BLOCKS && oldestIdx !== -1) {
              this.bullets.splice(oldestIdx, 1);
            }
          }
          const spreadRad = ((b.spread || 0) * (Math.random() - 0.5) * Math.PI) / 180;
          const ang = t.angle + (b.angleDeg * Math.PI) / 180 + spreadRad;
          const cos = Math.cos(ang), sin = Math.sin(ang);
          const perpX = -Math.sin(ang) * (b.offsetY || 0) * sc;
          const perpY =  Math.cos(ang) * (b.offsetY || 0) * sc;
          const muzzleX = t.x + cos * (b.len * sc + 6) + perpX;
          const muzzleY = t.y + sin * (b.len * sc + 6) + perpY;

          const spd = baseSpd * (b.spdMul || 1.0) * (b.isFlame ? rand(0.86, 1.16) : (pellets > 1 ? rand(0.92, 1.08) : 1.0));
          const rangeMul = usesEnergy ? (1 + t.stats.bulletSpeed * 0.065) : 1.0;
          const trapLife = b.trapLife || cls.trapLife || 10.0;
          const isNoDmg = !!b.noDamage;
          const maxLife = (energyEmpty && !isNoDmg) ? 0.22 : (b.isTrapBlock ? trapLife : (b.isFlame ? rand(0.54, 0.70) * rangeMul : (b.isCluster ? 1.45 : 2.1)));

          // Blaster / Harpy / Siren：重ね砲身の段数に合わせて小さい弾⇔大きい弾を交互・順次発射！
          let seqMul = 1.0;
          if (Array.isArray(b.seqSizes) && b.seqSizes.length > 0) {
            const idx = (t._seqShotIdx || 0) % b.seqSizes.length;
            seqMul = b.seqSizes[idx];
            t._seqShotIdx = idx + 1;
          }
          const bulletDmg = isNoDmg ? 0 : (cls.fixedBulletDmg ? cls.fixedBulletDmg : (baseDmg * (b.dmgMul || 1.0) * seqMul));
          const bulletHp = isNoDmg ? 1 : (cls.fixedBulletDmg ? 4 : (b.isTrapBlock ? (baseBhp * 2.2) : (baseBhp * (b.dmgMul || 1.0) * seqMul * (b.isFlame ? 1.5 : 1.0))));
          this.bullets.push({
            ownerId: t.id,
            ownerIsPlayer: t.isPlayer,
            ownerHasBarrier: inBarrier,
            isFlame: !!b.isFlame,
            isIce: !!b.isIce,
            noDamage: isNoDmg,
            noEnergyCost: !!b.noEnergyCost,
            isTrapBlock: !!b.isTrapBlock,
            isCluster: !!b.isCluster,
            clusterCount: b.clusterCount || 0,
            isHoming: !!b.isHoming,
            isCrossOrbit: !!b.isCrossOrbit,
            crossSign: b.crossSign || 0,
            crossAge: 0,
            isWhiplashCurve: !!b.isWhiplashCurve,
            curveSign: b.curveSign || 0,
            curveAge: 0,
            curveOriginX: t.x,
            curveOriginY: t.y,
            curveScale: sc,
            curveRange: spd * maxLife,
            orbitOriginX: t.x + Math.cos(t.angle) * (b.len * sc + 6),
            orbitOriginY: t.y + Math.sin(t.angle) * (b.len * sc + 6),
            orbitBaseAngle: t.angle,
            orbitSpd: spd,
            angle: ang,
            x: muzzleX, y: muzzleY,
            vx: cos * spd, vy: sin * spd,
            radius: (b.isFlame ? 11.0 : 7.2) * (b.sizeMul || 1.0) * seqMul * (0.75 + sc * 0.25),
            dmg: bulletDmg,
            hp: bulletHp,
            maxHp: bulletHp,
            color: energyEmpty ? '#94a3b8' : (b.isTrapBlock ? (t.isPlayer ? '#38bdf8' : '#f87171') : (b.isCluster ? '#f97316' : (b.isIce ? '#a5f3fc' : (t.isPlayer ? '#38bdf8' : '#ef4444')))),
            life: maxLife,
            maxLife: maxLife
          });

          if (pi === 0) {
            const recoil = (b.isFlame ? 3 : 14 * (b.sizeMul || 1)) * (b.recoilMul || 1.0);
            t.vx -= cos * recoil;
            t.vy -= sin * recoil;
          }
        }
      });

      if (t.isPlayer && this.cb.onSound) {
        const b0 = cls.barrels[0];
        this.cb.onSound(b0?.isFlame ? 'flame' : (b0?.isTrapBlock ? 'trap' : 'shoot'));
      }
    }

    _findTankById(id) {
      if (this.player && this.player.id === id) return this.player;
      return this.bots.find((b) => b.id === id) || null;
    }

    _consumeTankEnergy(ownerId, amount) {
      const owner = this._findTankById(ownerId);
      if (!owner) return 0;
      const maxE = this.getMaxEnergy(owner);
      const cur = owner.energy ?? maxE;
      owner.energy = Math.max(0, cur - amount);
      owner.firedRecently = 0.45;
      return owner.energy;
    }

    _spawnBurst(x, y, color, count) {
      if (this.lowPowerMode) return;
      if (this.particles.length >= 40) return;
      const n = Math.min(count, 42 - this.particles.length);
      for (let i = 0; i < n; i++) {
        const a = rand(0, Math.PI * 2);
        const s = rand(40, 200);
        this.particles.push({
          x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
          r: rand(3, 6.2), color, life: rand(0.20, 0.42)
        });
      }
    }

    _addFloat(x, y, text, color) {
      const cap = this.lowPowerMode ? 4 : 14;
      if (this.floatTexts.length >= cap) this.floatTexts.shift();
      this.floatTexts.push({ x, y, text, color: color || '#ffffff', life: 1.0 });
    }

    _bindEvents() {
      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
      this.canvas.addEventListener('mousemove', (e) => {
        const locked = (typeof document !== 'undefined' && document.pointerLockElement === this.canvas);
        this.mouseLocked = locked;
        if (locked) {
          // Shiftマウスロック：横移動でカメラ＆照準を滑らかに360°回転（二重移動バグ修正！）
          this.camAngle += (e.movementX || 0) * 0.0045;
          return;
        }
        if (this.rightDrag) {
          const dx = e.clientX - this.lastRightX;
          this.lastRightX = e.clientX;
          this.camAngle += dx * 0.0065;
        }
        const rect = this.canvas.getBoundingClientRect();
        this.mouseX = ((e.clientX - rect.left) / rect.width) * this.canvas.width;
        this.mouseY = ((e.clientY - rect.top) / rect.height) * this.canvas.height;
      });
      this.canvas.addEventListener('mousedown', (e) => {
        if (e.button === 0) this.mouseDown = true;
        if (e.button === 2) { this.rightDrag = true; this.lastRightX = e.clientX; }
      });
      window.addEventListener('mouseup', (e) => {
        if (e.button === 0) this.mouseDown = false;
        if (e.button === 2) this.rightDrag = false;
      });
      if (typeof document !== 'undefined' && document.addEventListener) {
        document.addEventListener('pointerlockchange', () => {
          this.mouseLocked = (document.pointerLockElement === this.canvas);
        });
      }

      window.addEventListener('keydown', (e) => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
        this.keys.add(e.code);
        if (!e.repeat) {
          if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
            if (typeof document !== 'undefined') {
              if (document.pointerLockElement === this.canvas && document.exitPointerLock) {
                document.exitPointerLock();
              } else if (this.canvas && this.canvas.requestPointerLock) {
                try { this.canvas.requestPointerLock(); } catch (err) {}
              }
            }
          }
          if (e.code === 'KeyC') {
            this.autoFire = !this.autoFire;
            if (this.cb.onAutoFireChange) this.cb.onAutoFireChange(this.autoFire);
          }
          if (this.scene === 'arena') {
            if (e.code === 'KeyE' && this.cb.onToggleStats) this.cb.onToggleStats();
            if (e.code === 'KeyQ' && this.cb.onToggleEvolve) this.cb.onToggleEvolve();
            if (e.code === 'KeyR') this.startResetToLobby();
            if (/^Digit([1-8])$/.test(e.code)) {
              const idx = parseInt(e.code.slice(5), 10) - 1;
              if (TG.STAT_DEFS[idx]) this.upgradeStat(TG.STAT_DEFS[idx].id);
            }
          }
        }
      });
      window.addEventListener('keyup', (e) => this.keys.delete(e.code));
      window.addEventListener('blur', () => { this.keys.clear(); this.mouseDown = false; });
    }

    getViewZoom() {
      if (this.scene === 'lobby') return 0.94;
      const pCls = this.player ? TG.TANK_CLASSES[this.player.classId] : null;
      if (this.player && (this.player.classId === 'scout' || (pCls && pCls.wideVision))) return 0.70;
      return 0.80;
    }

    _updateTankMove(t, ix, iy, dt, maxW, maxH) {
      const cls = TG.TANK_CLASSES[t.classId] || TG.TANK_CLASSES.basic;
      // 氷タンクによる2秒間の減速効果（×0.55）＋ レベルが低いほど速く・高いほど遅い ＋ 攻撃力が強いほど遅い！
      const slowMul = t.slowTimer > 0 ? 0.55 : 1.0;
      const effLv = Math.min(120, Math.max(1, t.level || 1));
      const lvSpdMul = 1.20 - ((effLv - 1) / 119) * 0.42;
      const m = this._getTankAttackMetrics(t);
      const moveSpd = (165 + t.stats.speed * 16) * (cls.spdMul || 1.0) * slowMul * lvSpdMul * m.atkSpdPenalty;
      const len = Math.hypot(ix, iy);
      if (len > 0) {
        t.vx += (ix / len) * moveSpd * 7.2 * dt;
        t.vy += (iy / len) * moveSpd * 7.2 * dt;
      }
      const drag = Math.pow(0.0025, dt);
      t.vx = Number.isFinite(t.vx) ? t.vx * drag : 0;
      t.vy = Number.isFinite(t.vy) ? t.vy * drag : 0;
      const nx = (Number.isFinite(t.x) ? t.x : maxW * 0.5) + t.vx * dt;
      const ny = (Number.isFinite(t.y) ? t.y : maxH * 0.5) + t.vy * dt;
      t.x = clamp(Number.isFinite(nx) ? nx : maxW * 0.5, t.radius + 14, maxW - t.radius - 14);
      t.y = clamp(Number.isFinite(ny) ? ny : maxH * 0.5, t.radius + 14, maxH - t.radius - 14);

      if (this.scene === 'lobby' && t.isPlayer) {
        const dx = t.x - LOBBY_CX, dy = t.y - LOBBY_CY;
        const dist = Math.hypot(dx, dy);
        const maxR = LOBBY_R - t.radius - 12;
        if (dist > maxR && dist > 0) {
          t.x = LOBBY_CX + (dx / dist) * maxR;
          t.y = LOBBY_CY + (dy / dist) * maxR;
        }
      } else if (this.scene === 'arena') {
        resolveCircleWall(t, t.radius);
      }

      if (t.barrierTimer > 0) t.barrierTimer = Math.max(0, t.barrierTimer - dt);
      // v2.4 NPCのスポーンバリア範囲：範囲外に出たらバリア即解除！
      if (!t.isPlayer && t.barrierZone) {
        t.barrierZone.timer = Math.max(0, t.barrierZone.timer - dt);
        const outOfZone = Math.hypot(t.x - t.barrierZone.x, t.y - t.barrierZone.y) > t.barrierZone.radius;
        if (outOfZone || t.barrierZone.timer <= 0) {
          t.barrierZone = null;
          t.barrierTimer = 0;
        } else {
          t.barrierTimer = t.barrierZone.timer;
        }
      }
      if (t.combatTimer > 0) t.combatTimer = Math.max(0, t.combatTimer - dt);
      if (t.slowTimer > 0) t.slowTimer = Math.max(0, t.slowTimer - dt);
      if (t.reloadTimer > 0) t.reloadTimer -= dt;
      if (t.rearTrapTimer > 0) t.rearTrapTimer = Math.max(0, t.rearTrapTimer - dt);
      if (t.recoilKick > 0) t.recoilKick = Math.max(0, t.recoilKick - dt * 28);
      if (t.hitFlash > 0) t.hitFlash -= dt;

      // 熱量/霜量の自然回復（発射レート＝チャージレートで回復速度UP、弾の耐久性＝総熱量/総霜量！）
      const maxE = this.getMaxEnergy(t);
      if (t.firedRecently > 0) {
        t.firedRecently = Math.max(0, t.firedRecently - dt);
      } else {
        if (t.energy < maxE) {
          const chargeRate = 28 + t.stats.reload * 5.2;
          t.energy = Math.min(maxE, t.energy + chargeRate * dt);
        }
        if ((t.gatlerCharge || 0) > 0 && (t.gatlerBurst || 0) <= 0) {
          t.gatlerCharge = Math.max(0, t.gatlerCharge - 18 * dt);
        }
      }

      // 炎上6回ダメージ処理！
      if (t.burnTicks > 0 && this.scene === 'arena') {
        t.burnTimer -= dt;
        if (t.burnTimer <= 0) {
          t.burnTimer = 0.5;
          t.burnTicks--;
          const prot = t.isPlayer ? this.isPlayerInBarrier() : (t.barrierTimer > 0);
          if (!prot) {
            t.hp -= t.burnDmg;
            if (t.isPlayer && this.resetTimer > 0) this._cancelReset('❌ ダメージによりリセット中止！');
            t.hitFlash = 0.1;
            t.outOfCombat = 0;
            this._spawnBurst(t.x, t.y, '#fb923c', 3);
            if (t.hp <= 0) {
              this._handleTankDeath(t, t.burnOwnerId, t.burnOwnerIsPlayer);
              return;
            }
          }
        }
      }

      t.outOfCombat += dt;
      if (t.hp < t.maxHp) {
        const regen = (2.4 + t.stats.regen * 2.8) * (t.outOfCombat > 3.5 ? 2.2 : 0.65);
        t.hp = Math.min(t.maxHp, t.hp + regen * dt);
      }
    }

    update(dt) {
      this.time += dt;
      this.playTime += dt;
      if (this.scene === 'arena' && !this.isDead) this.arenaTime += dt;
      const maxW = this.scene === 'lobby' ? LOBBY_W : ARENA_W;
      const maxH = this.scene === 'lobby' ? LOBBY_H : ARENA_H;

      // リセット2秒カウントダウン
      if (this.resetTimer > 0) {
        this.resetTimer -= dt;
        if (this.resetTimer <= 0) {
          this._completeResetToLobby();
          return;
        }
      }

      // スポーンバリア枠タイマー（20秒継続、外に出たら解除）
      if (this.barrierZone && this.barrierZone.timer > 0) {
        this.barrierZone.timer = Math.max(0, this.barrierZone.timer - dt);
        if (this.player && !this.isPlayerInBarrier()) {
          this.barrierZone.timer = 0;
        }
        if (this.barrierZone.timer <= 0) this.barrierZone = null;
      }

      this._frameCount = (this._frameCount + 1) & 0x7fffffff;
      if (this._saveDirty) {
        this._saveCooldown = (this._saveCooldown || 0) - dt;
        if (this._saveCooldown <= 0) this.saveNow();
      }

      // 📈 v2.4 ダイヤモンド相場：株のように上限・下限なくランダムに上下変動！
      this.diamondRateTimer = (this.diamondRateTimer ?? 20) - dt;
      if (this.diamondRateTimer <= 0) {
        this.diamondRateTimer = 20;
        this.diamondRatePrev = this.diamondRate || 1750;
        const pctSwing = (Math.random() - 0.48) * 0.24; // -11.5% 〜 +12.5% の株価ランダム変動！
        const shock = Math.random() < 0.14 ? ((Math.random() < 0.5 ? -1 : 1) * rand(0.10, 0.22)) : 0;
        this.diamondRate = Math.max(300, Math.round(this.diamondRate * (1 + pctSwing + shock)));
      }
      // 🏪 マーケットNPC売買ティック
      this._tickMarket(dt);

      // ⚔️ 戦闘モード中の離脱/リロード検知フラグをリアルタイム同期
      if (typeof localStorage !== 'undefined') {
        const inCombatNow = (this.scene === 'arena' && !this.isDead && this.player && this.player.combatTimer > 0);
        if (inCombatNow && !this._combatFlagActive) {
          this._combatFlagActive = true;
          try { localStorage.setItem(COMBAT_FLAG_KEY, '1'); } catch (e) {}
        } else if (!inCombatNow && this._combatFlagActive) {
          this._combatFlagActive = false;
          try { localStorage.removeItem(COMBAT_FLAG_KEY); } catch (e) {}
        }
      }

      // 🎥 撃破後：中央背景で「倒された相手」をリアルタイム追跡するキラーカメラ！
      if (this.isDead && this.killerTrackId) {
        const killer = this.bots.find((b) => b.id === this.killerTrackId);
        if (killer) {
          this.cam.x += (killer.x - this.cam.x) * Math.min(1, dt * 6);
          this.cam.y += (killer.y - this.cam.y) * Math.min(1, dt * 6);
        }
      }

      for (let i = this.beams.length - 1; i >= 0; i--) {
        this.beams[i].life -= dt;
        if (this.beams[i].life <= 0) this.beams.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.floatTexts.length - 1; i >= 0; i--) {
        const f = this.floatTexts[i];
        f.y -= 34 * dt; f.life -= dt;
        if (f.life <= 0) this.floatTexts.splice(i, 1);
      }

      if (this.player && !this.isDead) {
        let ix = this.joyX || 0, iy = this.joyY || 0;
        if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy -= 1;
        if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy += 1;
        if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
        if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;

        if (this.scene === 'arena' && this.resetTimer > 0 && (Math.abs(ix) > 0.05 || Math.abs(iy) > 0.05)) {
          this._cancelReset('❌ 移動によりリセット中止！');
        }

        // 画面回転（camAngle）に合わせて移動方向＆照準を直感的に変換！
        const cCos = Math.cos(this.camAngle || 0), cSin = Math.sin(this.camAngle || 0);
        const wIx = ix * cCos - iy * cSin;
        const wIy = ix * cSin + iy * cCos;
        this._updateTankMove(this.player, wIx, wIy, dt, maxW, maxH);

        const zoom = this.getViewZoom();
        const smx = (this.mouseX - this.canvas.width / 2) / zoom;
        const smy = (this.mouseY - this.canvas.height / 2) / zoom;
        const worldMX = this.cam.x + (smx * cCos - smy * cSin);
        const worldMY = this.cam.y + (smx * cSin + smy * cCos);
        if (this.autoSpin) {
          this.player.angle += 2.8 * dt;
        } else if (this.mouseLocked) {
          // Shiftマウスロック中：常に画面の上方向（正面クロスヘア）へ照準！
          this.player.angle = (this.camAngle || 0) - Math.PI / 2 + (this.aimFlip180 ? Math.PI : 0);
        } else {
          this.player.angle = Math.atan2(worldMY - this.player.y, worldMX - this.player.x) + (this.aimFlip180 ? Math.PI : 0);
        }

        if (this.online && this.online.enabled) {
          this.online.pushState({
            x: this.player.x, y: this.player.y, vx: this.player.vx, vy: this.player.vy,
            angle: this.player.angle, classId: this.player.classId,
            level: this.player.level, totalXp: this.player.totalXp,
            hp: this.player.hp, maxHp: this.player.maxHp,
            skinId: this.equippedSkin, scene: this.scene,
            barrierTimer: this.isPlayerInBarrier() ? Math.ceil(this.barrierZone.timer) : 0,
            shooting: this.scene === 'arena' && (this.mouseDown || this.autoFire)
          });
          this.online.remotePlayers.forEach((rp) => {
            const k = Math.min(1, dt * 10);
            rp.x += (rp.tx - rp.x) * k;
            rp.y += (rp.ty - rp.y) * k;
            rp.angle = rp.tAngle;
            rp.scale = TG.tankScaleForLevel ? TG.tankScaleForLevel(rp.level) : 1;
            rp.radius = 22 * rp.scale;
          });
        }

        if (this.scene === 'arena' && (this.mouseDown || this.autoFire)) {
          this._fireTank(this.player);
        }

        this.cam.x += (this.player.x - this.cam.x) * Math.min(1, dt * 10);
        this.cam.y += (this.player.y - this.cam.y) * Math.min(1, dt * 10);

        if (this.scene === 'lobby') {
          let hitZone = null;
          for (let i = 0; i < LOBBY_ZONES.length; i++) {
            const z = LOBBY_ZONES[i];
            if (Math.hypot(this.player.x - z.x, this.player.y - z.y) <= (z.r || 54) + 8) {
              hitZone = z; break;
            }
          }
          if (hitZone) {
            if (hitZone.entersArena) { this.enterArena(); return; }
            if (this.activeZoneId !== hitZone.id) {
              this.activeZoneId = hitZone.id;
              if (this.cb.onLobbyZone) this.cb.onLobbyZone(hitZone.id);
            }
          } else if (this.activeZoneId !== null) {
            this.activeZoneId = null;
            if (this.cb.onLobbyZone) this.cb.onLobbyZone(null);
          }
        }
      }

      // ロビーNPCの徘徊＆スタートゲート出撃アニメーション！
      if (this.scene === 'lobby') {
        for (let i = this.lobbyBots.length - 1; i >= 0; i--) {
          const lb = this.lobbyBots[i];
          lb.aiTimer -= dt;
          if (lb.aiTimer <= 0 || !lb.lobbyGoal) {
            lb.aiTimer = rand(2.2, 4.5);
            if (Math.random() < 0.28) {
              // スタートゲートへ向かって戦場へ出撃！
              lb.lobbyGoal = { x: 640, y: 155, isGate: true };
            } else {
              const z = LOBBY_ZONES[Math.floor(Math.random() * LOBBY_ZONES.length)];
              lb.lobbyGoal = { x: z.x + rand(-40, 40), y: z.y + rand(-40, 40), isGate: false };
            }
          }
          const dx = lb.lobbyGoal.x - lb.x, dy = lb.lobbyGoal.y - lb.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 28) {
            lb.angle = Math.atan2(dy, dx);
            this._updateTankMove(lb, dx / dist, dy / dist, dt, LOBBY_W, LOBBY_H);
          } else if (lb.lobbyGoal.isGate) {
            this._spawnBurst(lb.x, lb.y, '#38bdf8', 12);
            this.lobbyBots.splice(i, 1);
            this._spawnLobbyBot(i);
            continue;
          } else {
            this._updateTankMove(lb, 0, 0, dt, LOBBY_W, LOBBY_H);
          }
          // ロビー外壁クランプ
          const cdx = lb.x - LOBBY_CX, cdy = lb.y - LOBBY_CY;
          const cd = Math.hypot(cdx, cdy);
          const maxR = LOBBY_R - lb.radius - 14;
          if (cd > maxR && cd > 0) {
            lb.x = LOBBY_CX + (cdx / cd) * maxR;
            lb.y = LOBBY_CY + (cdy / cd) * maxR;
          }
        }
      }

      // 弾丸更新＆壁当たり判定（NaN/無限ループ完全防止！）
      for (let i = this.bullets.length - 1; i >= 0; i--) {
        const b = this.bullets[i];
        if (!b || !Number.isFinite(b.x) || !Number.isFinite(b.y)) {
          this.bullets.splice(i, 1);
          continue;
        }
        b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
        if (b.isTrapBlock) {
          // Spikerのトラップブロック：射出後すぐ減速してその場に約10秒留まる！
          const damp = Math.pow(0.05, dt);
          b.vx *= damp;
          b.vy *= damp;
          b.angle = (b.angle || 0) + 1.1 * dt;
        } else if (b.isFlame) {
          const fdamp = Math.pow(0.18, dt);
          b.vx *= fdamp;
          b.vy *= fdamp;
          b.radius += 20 * dt;
        }
        if (b.isCrossOrbit && b.crossSign) {
          // Orbitron / Orbitron Sr / Prime：DNA二重螺旋のように内側へ交差しながら前進！
          b.crossAge = (b.crossAge || 0) + dt;
          const ba = b.orbitBaseAngle || 0;
          const bCos = Math.cos(ba), bSin = Math.sin(ba);
          const fwd = (b.orbitSpd || 420) * b.crossAge;
          const lat = b.crossSign * Math.sin(b.crossAge * 9.5 + 0.5) * 44;
          const nx = (b.orbitOriginX ?? b.x) + bCos * fwd - bSin * lat;
          const ny = (b.orbitOriginY ?? b.y) + bSin * fwd + bCos * lat;
          b.vx = (nx - b.x) / Math.max(0.001, dt);
          b.vy = (ny - b.y) / Math.max(0.001, dt);
          b.x = nx; b.y = ny;
        }
        if (b.isWhiplashCurve && b.curveSign) {
          // v2.1.7 Whiplash右下/左下弾：横から回り込んで前に出て、弾が消えるちょうど最後で中央と1回だけ交差！
          b.curveAge = (b.curveAge || 0) + dt;
          const u = clamp(b.curveAge / Math.max(0.05, b.maxLife || 2.1), 0, 1);
          const ba = b.orbitBaseAngle || 0;
          const bCos = Math.cos(ba), bSin = Math.sin(ba);
          const sc0 = b.curveScale || 1.0;
          const range = b.curveRange || 820;
          const fwd = -26 * sc0 + (range + 26 * sc0) * Math.pow(u, 1.35);
          const lat = b.curveSign * (20 * sc0 * (1 - u) + 135 * Math.sin(Math.PI * u));
          const nx = (b.curveOriginX ?? b.x) + bCos * fwd - bSin * lat;
          const ny = (b.curveOriginY ?? b.y) + bSin * fwd + bCos * lat;
          b.vx = (nx - b.x) / Math.max(0.001, dt);
          b.vy = (ny - b.y) / Math.max(0.001, dt);
          b.x = nx; b.y = ny;
        }
        if (b.isHoming) {
          // Seeker用：弱体化調整＆O(1)角度正規化（無限ループ完全排除！）
          const pool = b.ownerIsPlayer ? this.bots : (this.scene === 'arena' && this.player && !this.isDead ? [this.player, ...this.bots] : this.bots);
          let bestT = null, bestDistSq = 280 * 280;
          for (let k = 0; k < pool.length; k++) {
            const c = pool[k];
            if (!c || c.id === b.ownerId) continue;
            const ddx = c.x - b.x, ddy = c.y - b.y;
            const dSq = ddx * ddx + ddy * ddy;
            if (dSq < bestDistSq) { bestDistSq = dSq; bestT = c; }
          }
          if (bestT) {
            const spd = Math.hypot(b.vx, b.vy);
            if (spd > 1 && Number.isFinite(spd)) {
              const desired = Math.atan2(bestT.y - b.y, bestT.x - b.x);
              const cur = Math.atan2(b.vy, b.vx);
              const raw = desired - cur;
              if (Number.isFinite(raw)) {
                const diff = ((raw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
                const nextA = cur + clamp(diff, -1.45 * dt, 1.45 * dt);
                b.vx = Math.cos(nextA) * spd;
                b.vy = Math.sin(nextA) * spd;
              }
            }
          }
        }
        if (b.life <= 0 || b.x < 0 || b.x > ARENA_W || b.y < 0 || b.y > ARENA_H || pointInAnyWall(b.x, b.y, b.radius * 0.5)) {
          if (b.isCluster) this._explodeClusterBullet(b);
          else if (pointInAnyWall(b.x, b.y, b.radius * 0.5)) this._spawnBurst(b.x, b.y, b.color, 3);
          this.bullets.splice(i, 1);
          continue;
        }
      }

      // 弾 vs 弾の衝突判定（ループ長を事前スナップショットしてフリーズ完全防止＋AABB高速枝刈り！）
      const bClashLen = this.bullets.length;
      for (let i = 0; i < bClashLen; i++) {
        const b1 = this.bullets[i];
        if (!b1 || b1._dead || b1.noDamage) continue;
        for (let j = i + 1; j < bClashLen; j++) {
          const b2 = this.bullets[j];
          if (!b2 || b2._dead || b2.noDamage || b1.ownerId === b2.ownerId) continue;
          const rSum = b1.radius + b2.radius;
          const dx = b1.x - b2.x;
          if (dx >= rSum || dx <= -rSum) continue;
          const dy = b1.y - b2.y;
          if (dy >= rSum || dy <= -rSum) continue;
          if (dx * dx + dy * dy >= rSum * rSum) continue;

          const elem1 = !!(b1.isFlame || b1.isIce);
          const elem2 = !!(b2.isFlame || b2.isIce);
          if (elem1 !== elem2) {
            const elem = elem1 ? b1 : b2;
            const proj = elem1 ? b2 : b1;
            const owner = this._findTankById(elem.ownerId);
            const curEnergy = owner ? (owner.energy ?? this.getMaxEnergy(owner)) : 0;
            if (curEnergy > 0) {
              // 弾の体力の分だけ熱量/霜量を削る！途中で0になったら弾はそのまま炎/氷を貫通！
              if (curEnergy >= proj.hp) {
                this._consumeTankEnergy(elem.ownerId, proj.hp);
                proj._dead = true;
                proj.hp = 0;
                if (proj.isCluster) this._explodeClusterBullet(proj);
                this._spawnBurst(proj.x, proj.y, elem.isIce ? '#a5f3fc' : '#fb923c', 4);
                if (elem1) continue;
                else break;
              } else {
                this._consumeTankEnergy(elem.ownerId, curEnergy);
                proj.hp -= curEnergy;
                this._spawnBurst(proj.x, proj.y, elem.isIce ? '#a5f3fc' : '#fb923c', 3);
              }
            }
            // 熱量/霜量が0になった弾は炎/氷をそのまま貫通！
            continue;
          }

          // 通常弾同士（または炎/氷同士）：弾の体力が多い方が勝ち残る！
          const clashX = (b1.x + b2.x) * 0.5, clashY = (b1.y + b2.y) * 0.5;
          if (b1.hp > b2.hp) {
            b1.hp -= b2.hp;
            b2.hp = 0; b2._dead = true;
            if (b2.isCluster) this._explodeClusterBullet(b2);
            this._spawnBurst(clashX, clashY, '#fef08a', 3);
          } else if (b2.hp > b1.hp) {
            b2.hp -= b1.hp;
            b1.hp = 0; b1._dead = true;
            if (b1.isCluster) this._explodeClusterBullet(b1);
            this._spawnBurst(clashX, clashY, '#fef08a', 3);
            break;
          } else {
            b1.hp = 0; b1._dead = true;
            b2.hp = 0; b2._dead = true;
            if (b1.isCluster) this._explodeClusterBullet(b1);
            if (b2.isCluster) this._explodeClusterBullet(b2);
            this._spawnBurst(clashX, clashY, '#fef08a', 4);
            break;
          }
        }
      }
      // ゼロGCインプレース圧縮（毎フレームの新規配列生成を廃止！）
      let bw = 0;
      for (let bi = 0; bi < this.bullets.length; bi++) {
        const b = this.bullets[bi];
        if (b && !b._dead) this.bullets[bw++] = b;
      }
      this.bullets.length = bw;

      // 弾 vs ブロック＆弾 vs タンク（v2.1.7 撃破時の配列破壊による isFlame TypeError フリーズを完全修正！）
      const hitLoopLen = this.bullets.length;
      for (let i = hitLoopLen - 1; i >= 0; i--) {
        const b = this.bullets[i];
        if (!b || b._dead || b.noDamage) continue;
        let alive = true;
        const isElem = !!(b.isFlame || b.isIce);
        // 弾 vs ブロック（AABB高速枝刈り＋二乗距離で超軽量化！炎/氷はブロックでは熱量/霜量が減らない！）
        for (let s = this.shapes.length - 1; s >= 0; s--) {
          const sh = this.shapes[s];
          if (!sh) continue;
          const rSum = b.radius + sh.def.radius;
          const dx = b.x - sh.x;
          if (dx >= rSum || dx <= -rSum) continue;
          const dy = b.y - sh.y;
          if (dy >= rSum || dy <= -rSum) continue;
          if (dx * dx + dy * dy < rSum * rSum) {
            let effDmg = b.dmg;
            if (isElem) {
              const owner = this._findTankById(b.ownerId);
              const curE = owner ? (owner.energy ?? this.getMaxEnergy(owner)) : 0;
              if (curE <= 0) effDmg = 0;
              // v2.1.8 ブロック攻撃では熱量/霜量を消費しない！
            }
            if (effDmg > 0) {
              const dmg = Math.min(effDmg, sh.hp + 1);
              sh.hp -= effDmg;
              sh.hitFlash = 0.12;
              b.hp -= dmg;
              if (sh.hp <= 0) {
                this._onShapeDestroyed(sh, b.ownerId, b.ownerIsPlayer);
                this.shapes.splice(s, 1);
              }
            } else {
              b.hp -= 1;
            }
            if (b.hp <= 0) {
              if (b.isCluster) this._explodeClusterBullet(b);
              alive = false; break;
            }
          }
        }
        if (!alive) { b._dead = true; continue; }

        // 弾 vs タンク（ロビー中はプレイヤーを除外してボット同士が戦う！）
        if (!b.ownerHasBarrier) {
          const targets = (this.scene === 'arena' && !this.isDead) ? [this.player, ...this.bots] : this.bots;
          for (let ti = 0; ti < targets.length; ti++) {
            const tg = targets[ti];
            if (!tg || tg._dead || tg.id === b.ownerId) continue;
            const tgProtected = tg.isPlayer ? this.isPlayerInBarrier() : (tg.barrierTimer > 0);
            if (tgProtected) continue;
            const trSum = b.radius + tg.radius;
            const tdx = b.x - tg.x;
            if (tdx >= trSum || tdx <= -trSum) continue;
            const tdy = b.y - tg.y;
            if (tdy >= trSum || tdy <= -trSum) continue;
            if (tdx * tdx + tdy * tdy < trSum * trSum) {
              // v2.1.8 Blizzard全周囲冷気防壁：3ノズル間に弾を撃ち込まれても霜量があれば弾を完全ブロック＆ノーダメージ！
              const tgCls = TG.TANK_CLASSES[tg.classId];
              if (!isElem && tgCls && tgCls.hasFrostShield360) {
                const tgFrost = tg.energy ?? this.getMaxEnergy(tg);
                if (tgFrost > 0) {
                  if (tgFrost >= b.hp) {
                    this._consumeTankEnergy(tg.id, b.hp);
                    this._spawnBurst(b.x, b.y, '#a5f3fc', 4);
                    alive = false; break;
                  } else {
                    this._consumeTankEnergy(tg.id, tgFrost);
                    b.hp -= tgFrost;
                  }
                }
              }
              let effDmg = b.dmg;
              if (isElem) {
                const owner = this._findTankById(b.ownerId);
                const curE = owner ? (owner.energy ?? this.getMaxEnergy(owner)) : 0;
                if (curE <= 0) effDmg = 0;
                else this._consumeTankEnergy(b.ownerId, 4.8);
              }
              if (effDmg > 0) {
                tg.hp -= effDmg;
                if (tg.isPlayer && this.resetTimer > 0) this._cancelReset('❌ ダメージによりリセット中止！');
                tg.hitFlash = 0.14;
                tg.outOfCombat = 0;
                if (b.isFlame && !b.isIce) {
                  tg.burnTicks = 6; tg.burnTimer = 0.5;
                  tg.burnDmg = Math.max(3, effDmg * 0.55);
                  tg.burnOwnerId = b.ownerId; tg.burnOwnerIsPlayer = b.ownerIsPlayer;
                }
                if (b.isIce) tg.slowTimer = 2.0;
                if (tg.isPlayer) tg.combatTimer = Math.max(tg.combatTimer, 30);
                if (b.ownerIsPlayer && this.player && !this.isDead) {
                  this.player.combatTimer = Math.max(this.player.combatTimer, 15);
                  if (this.resetTimer > 0) this._cancelReset('❌ 敵タンクへの攻撃命中によりリセット中止！');
                }
                if (tg.hp <= 0) this._handleTankDeath(tg, b.ownerId, b.ownerIsPlayer);
              }
              b.hp -= Math.max(1, effDmg);
              if (b.hp <= 0) {
                if (b.isCluster) this._explodeClusterBullet(b);
                alive = false; break;
              }
            }
          }
        }
        if (!alive) { b._dead = true; continue; }
      }
      // 衝突＆撃破で消滅した弾を一括インプレース圧縮（ループ中の配列破壊をゼロに！）
      let bw2 = 0;
      for (let bi = 0; bi < this.bullets.length; bi++) {
        const b = this.bullets[bi];
        if (b && !b._dead) this.bullets[bw2++] = b;
      }
      this.bullets.length = bw2;

      // 戦場ワールドの図形＆ボットはロビー中もリアルタイム稼働（生ランキング＆戦場観覧！）
      for (let i = 0; i < this.shapes.length; i++) {
        const sh = this.shapes[i];
        sh.x = clamp(sh.x + sh.vx * dt, 60, ARENA_W - 60);
        sh.y = clamp(sh.y + sh.vy * dt, 60, ARENA_H - 60);
        resolveCircleWall(sh, sh.def.radius);
        sh.angle += sh.spin * dt;
        if (sh.hitFlash > 0) sh.hitFlash -= dt;
      }
      // 🧱 v2.4 ブロック同士が重ならないよう押し合う物理分離（AABB高速枝刈り）
      const sLen = this.shapes.length;
      for (let i = 0; i < sLen; i++) {
        const a = this.shapes[i];
        const ar = a.def.radius;
        for (let j = i + 1; j < sLen; j++) {
          const b = this.shapes[j];
          const minD = ar + b.def.radius + 2;
          const dx = b.x - a.x;
          if (dx >= minD || dx <= -minD) continue;
          const dy = b.y - a.y;
          if (dy >= minD || dy <= -minD) continue;
          const dSq = dx * dx + dy * dy;
          if (dSq > 0.001 && dSq < minD * minD) {
            const d = Math.sqrt(dSq);
            const push = (minD - d) * 0.5;
            const nx = dx / d, ny = dy / d;
            a.x = clamp(a.x - nx * push, 60, ARENA_W - 60);
            a.y = clamp(a.y - ny * push, 60, ARENA_H - 60);
            b.x = clamp(b.x + nx * push, 60, ARENA_W - 60);
            b.y = clamp(b.y + ny * push, 60, ARENA_H - 60);
          }
        }
      }

      // 🧰 v2.4 マップ宝箱ボスの出現＆8方向高速弾幕＆撃破ドロップ処理！
      this.chestBossSpawnTimer -= dt;
      if (this.chestBossSpawnTimer <= 0) {
        this.chestBossSpawnTimer = rand(55, 95);
        if (this.chestBosses.length === 0) this._spawnChestBoss();
      }
      for (let ci = this.chestBosses.length - 1; ci >= 0; ci--) {
        const cb = this.chestBosses[ci];
        cb.angle += 0.65 * dt;
        if (cb.hitFlash > 0) cb.hitFlash -= dt;
        cb.reloadTimer -= dt;
        if (cb.reloadTimer <= 0 && this.bullets.length < 105) {
          // 発射速度10（約0.26秒間隔）・発射口8つ・ダメージ5・弾体力5！
          cb.reloadTimer = 0.26;
          for (let k = 0; k < 8; k++) {
            const a = cb.angle + (k * Math.PI * 2) / 8;
            const cos = Math.cos(a), sin = Math.sin(a);
            this.bullets.push({
              ownerId: cb.id, ownerIsPlayer: false, ownerHasBarrier: false,
              isFlame: false, isIce: false, isTrapBlock: false,
              x: cb.x + cos * (cb.radius + 10), y: cb.y + sin * (cb.radius + 10),
              vx: cos * 430, vy: sin * 430,
              radius: 8, dmg: 16, hp: 32, maxHp: 32,
              color: cb.rank === 2 ? '#facc15' : '#c084fc',
              life: 1.9, maxLife: 1.9
            });
          }
        }
        // 弾 vs 宝箱ボス
        let killedByPlayer = false;
        for (let bi = 0; bi < this.bullets.length; bi++) {
          const bl = this.bullets[bi];
          if (!bl || bl._dead || bl.noDamage || bl.ownerId === cb.id) continue;
          const rSum = bl.radius + cb.radius;
          const dx = bl.x - cb.x, dy = bl.y - cb.y;
          if (dx * dx + dy * dy < rSum * rSum) {
            cb.hp -= bl.dmg;
            cb.hitFlash = 0.12;
            bl._dead = true;
            if (cb.hp <= 0) { killedByPlayer = !!bl.ownerIsPlayer; break; }
          }
        }
        // 宝箱ボスとの接触（ボディダメージ5）
        if (cb.hp > 0 && this.scene === 'arena' && this.player && !this.isDead && !this.isPlayerInBarrier()) {
          const d = Math.hypot(this.player.x - cb.x, this.player.y - cb.y);
          if (d < cb.radius + this.player.radius) {
            this.player.hp -= cb.bodyDmg * dt * 1.4;
            this.player.hitFlash = 0.12;
            if (this.player.hp <= 0) this._handleTankDeath(this.player, cb.id, false);
          }
        }
        if (cb.hp <= 0) {
          this._spawnBurst(cb.x, cb.y, cb.rank === 2 ? '#facc15' : '#c084fc', 24);
          if (killedByPlayer) {
            if (cb.rank === 2) this.ownedChestsR2 = (this.ownedChestsR2 || 0) + 1;
            else this.ownedChests = (this.ownedChests || 0) + 1;
            this.saveNow();
            if (this.player) {
              this._addFloat(cb.x, cb.y - 36, cb.rank === 2 ? '👑 ランク2宝箱を獲得！(バッグへ)' : '🧰 ランク1宝箱を獲得！(バッグへ)', '#fde047');
            }
            if (this.cb.onSound) this.cb.onSound('spin_win');
            if (this.cb.onHudUpdate) this.cb.onHudUpdate();
          }
          this.chestBosses.splice(ci, 1);
        }
      }
      if (this.shapes.length < TARGET_SHAPES) this._spawnShape();

      // ボットAI（v1.9.5超軽量化：3フレーム分散ステアリング＋AABB高速枝刈りで負荷67%削減！）
      for (let i = 0; i < this.bots.length; i++) {
        const bot = this.bots[i];
        bot.aiTimer -= dt;
        const botCls = TG.TANK_CLASSES[bot.classId] || TG.TANK_CLASSES.basic;
        const isGrinder = !!botCls.isGrinder;

        if (((this._frameCount + i) % 3) === 0 || bot._aiMoveX === undefined) {
          const lowHp = (bot.hp / Math.max(1, bot.maxHp)) < 0.35;
          let target = null;
          let targetIsTank = false;
          let bestDSq = (isGrinder ? 700 : 560);
          bestDSq *= bestDSq;
          const playerProtected = this.isPlayerInBarrier();

          if (bot.barrierTimer <= 0) {
            if (this.scene === 'arena' && this.player && !this.isDead && !playerProtected) {
              const dx = this.player.x - bot.x, dy = this.player.y - bot.y;
              const dSq = dx * dx + dy * dy;
              if (dSq < bestDSq) { bestDSq = dSq; target = this.player; targetIsTank = true; }
            }
            for (let j = 0; j < this.bots.length; j++) {
              const other = this.bots[j];
              if (other === bot || other.barrierTimer > 0) continue;
              const dx = other.x - bot.x, dy = other.y - bot.y;
              const dSq = dx * dx + dy * dy;
              if (dSq < bestDSq) { bestDSq = dSq; target = other; targetIsTank = true; }
            }
          }
          if (!target && !lowHp) {
            for (let s = 0; s < this.shapes.length; s++) {
              const sh = this.shapes[s];
              const dx = sh.x - bot.x, dy = sh.y - bot.y;
              const dSq = dx * dx + dy * dy;
              if (dSq < bestDSq) { bestDSq = dSq; target = sh; targetIsTank = false; }
            }
          }

          let avoidX = 0, avoidY = 0;
          for (let j = 0; j < this.bots.length; j++) {
            if (i === j) continue;
            const dx = bot.x - this.bots[j].x;
            if (dx > 220 || dx < -220) continue;
            const dy = bot.y - this.bots[j].y;
            if (dy > 220 || dy < -220) continue;
            const dSq = dx * dx + dy * dy;
            if (dSq > 1 && dSq < 48400) {
              const d = Math.sqrt(dSq);
              avoidX += (dx / d) * 0.65; avoidY += (dy / d) * 0.65;
            }
          }

          for (let bi = 0; bi < this.bullets.length; bi++) {
            const bl = this.bullets[bi];
            if (!bl || bl.ownerId === bot.id) continue;
            const dx = bot.x - bl.x;
            if (dx > 180 || dx < -180) continue;
            const dy = bot.y - bl.y;
            if (dy > 180 || dy < -180) continue;
            const dSq = dx * dx + dy * dy;
            if (dSq > 1 && dSq < 32400) {
              const dot = dx * bl.vx + dy * bl.vy;
              if (dot > 0 || bl.isTrapBlock) {
                const d = Math.sqrt(dSq);
                const weight = (1 - d / 180) * 1.65;
                if (bl.isTrapBlock) {
                  avoidX += (dx / d) * weight; avoidY += (dy / d) * weight;
                } else {
                  const bSpd = Math.hypot(bl.vx, bl.vy) || 1;
                  const px = -bl.vy / bSpd, py = bl.vx / bSpd;
                  const side = (dx * px + dy * py) >= 0 ? 1 : -1;
                  avoidX += px * side * weight; avoidY += py * side * weight;
                }
              }
            }
          }

          for (let s = 0; s < this.shapes.length; s++) {
            const sh = this.shapes[s];
            if (sh === target) continue;
            const safeR = sh.def.radius + bot.radius + 42;
            const dx = bot.x - sh.x;
            if (dx > safeR || dx < -safeR) continue;
            const dy = bot.y - sh.y;
            if (dy > safeR || dy < -safeR) continue;
            const dSq = dx * dx + dy * dy;
            if (dSq > 1 && dSq < safeR * safeR) {
              const d = Math.sqrt(dSq);
              const w = (1 - d / safeR) * 1.25;
              avoidX += (dx / d) * w; avoidY += (dy / d) * w;
            }
          }

          if (target) {
            const dist = Math.sqrt(bestDSq);
            // v2.1 NPC強化：移動する敵タンクには未来位置を予測した偏差射撃！
            let aimX = target.x, aimY = target.y;
            if (targetIsTank && !isGrinder && (target.vx || target.vy)) {
              const leadT = clamp(dist / 520, 0, 0.55);
              aimX += (target.vx || 0) * leadT;
              aimY += (target.vy || 0) * leadT;
            }
            const toTargetAng = Math.atan2(aimY - bot.y, aimX - bot.x);
            let dir = 0;
            if (botCls.recoilBackwardsCharge && targetIsTank) {
              // アテナ/アレス/アポロNPC：発射口を後ろに向けて撃ちながら反動で突っ込んでくる！
              bot.angle = toTargetAng + Math.PI;
              dir = 1.35;
              bot._aiMoveX = Math.cos(toTargetAng) * dir + avoidX;
              bot._aiMoveY = Math.sin(toTargetAng) * dir + avoidY;
              bot._aiFire = true;
            } else {
              bot.angle = toTargetAng;
              if (isGrinder) dir = 1.35;
              else if (lowHp && targetIsTank) dir = dist > 380 ? 1 : (dist < 280 ? -1 : 0); // 低HPでも逃げず少し遠くから攻撃！
              else dir = dist > 260 ? 1 : (dist < 165 ? -1 : 0);
              bot._aiMoveX = Math.cos(toTargetAng) * dir + avoidX;
              bot._aiMoveY = Math.sin(toTargetAng) * dir + avoidY;
              bot._aiFire = !isGrinder || (botCls.barrels && botCls.barrels.length > 0);
            }
          } else {
            if (bot.aiTimer <= 0) { bot.aiTimer = rand(1.8, 3.8); bot.aiAngle = rand(0, Math.PI * 2); }
            bot.angle = bot.aiAngle;
            bot._aiMoveX = Math.cos(bot.aiAngle) + avoidX;
            bot._aiMoveY = Math.sin(bot.aiAngle) + avoidY;
            bot._aiFire = false;
          }
        }
        this._updateTankMove(bot, bot._aiMoveX || 0, bot._aiMoveY || 0, dt, ARENA_W, ARENA_H);
        if (bot._aiFire) this._fireTank(bot);
      }

      // タンク vs ブロック＆タンク vs タンクの体当たりダメージ（Grinder特化対応！）
      const allTanks = (this.scene === 'arena' && !this.isDead) ? [this.player, ...this.bots] : this.bots;
      for (let ti = 0; ti < allTanks.length; ti++) {
        const tk = allTanks[ti];
        if (!tk) continue;
        const cls = TG.TANK_CLASSES[tk.classId] || TG.TANK_CLASSES.basic;
        const bodyDmg = (24 + tk.stats.bodyDamage * 16) * (cls.bodyDmgMul || 1.0);
        const tkProtected = tk.isPlayer ? this.isPlayerInBarrier() : (tk.barrierTimer > 0);

        for (let s = this.shapes.length - 1; s >= 0; s--) {
          const sh = this.shapes[s];
          const rSum = tk.radius + sh.def.radius;
          const dx = tk.x - sh.x;
          if (dx >= rSum || dx <= -rSum) continue;
          const dy = tk.y - sh.y;
          if (dy >= rSum || dy <= -rSum) continue;
          if (dx * dx + dy * dy < rSum * rSum) {
            sh.hp -= bodyDmg * dt * 2.6;
            sh.hitFlash = 0.08;
            if (!tkProtected) {
              tk.hp -= 12 * dt;
              if (tk.isPlayer && this.resetTimer > 0) this._cancelReset('❌ ダメージによりリセット中止！');
              tk.outOfCombat = 0;
            }
            if (sh.hp <= 0) {
              this._onShapeDestroyed(sh, tk.id, tk.isPlayer);
              this.shapes.splice(s, 1);
            }
          }
        }

        // タンク同士の体当たり（Grinder用）
        if (!tkProtected) {
          for (let tj = ti + 1; tj < allTanks.length; tj++) {
            const o = allTanks[tj];
            if (!o) continue;
            const oProt = o.isPlayer ? this.isPlayerInBarrier() : (o.barrierTimer > 0);
            if (oProt) continue;
            const dist = Math.hypot(tk.x - o.x, tk.y - o.y);
            if (dist < tk.radius + o.radius) {
              const oCls = TG.TANK_CLASSES[o.classId] || TG.TANK_CLASSES.basic;
              const oBody = (24 + o.stats.bodyDamage * 16) * (oCls.bodyDmgMul || 1.0);
              o.hp -= bodyDmg * dt * 1.8;
              tk.hp -= oBody * dt * 1.8;
              if (tk.isPlayer && this.resetTimer > 0) this._cancelReset('❌ ダメージによりリセット中止！');
              if (o.isPlayer && this.resetTimer > 0) this._cancelReset('❌ ダメージによりリセット中止！');
              o.outOfCombat = 0; tk.outOfCombat = 0;
              if (tk.isPlayer) { tk.combatTimer = Math.max(tk.combatTimer, 30); }
              if (o.isPlayer) { o.combatTimer = Math.max(o.combatTimer, 30); }
              if (o.hp <= 0) this._handleTankDeath(o, tk.id, tk.isPlayer);
              if (tk.hp <= 0) this._handleTankDeath(tk, o.id, o.isPlayer);
            }
          }
        }
      }

      this._ensureSuperBot();
      const needBots = this._targetBotCount();
      let botGuard = 0;
      while (this.bots.length < needBots && botGuard++ < 25) this._spawnBot(Math.floor(Math.random() * BOT_NAMES.length));
      if (this.bots.length > needBots) this.bots.length = needBots;
    }

    _onShapeDestroyed(sh, ownerId, ownerIsPlayer) {
      const col = sh.glow ? sh.glow.color : sh.def.color;
      this._spawnBurst(sh.x, sh.y, col, sh.glow ? 22 : (sh.def.radius > 40 ? 16 : 9));
      const shooter = ownerIsPlayer ? this.player : this.bots.find((bt) => bt.id === ownerId);
      if (shooter) {
        this._grantXp(shooter, sh.xp, sh.coins);
        if (shooter.isPlayer) {
          this._recordQuestEvent('shape_' + sh.def.id, 1);
          this._recordRankTask('shape_' + sh.def.id, 1);
          if (sh.glow) {
            this._recordQuestEvent('shape_glow', 1);
            this._recordRankTask('shape_glow', 1);
            this._addFloat(sh.x, sh.y - 26, `${sh.glow.label} +${sh.xp.toLocaleString()} XP!`, '#4ade80');
          }
          if (this.cb.onSound) this.cb.onSound(sh.glow ? 'evolve' : 'pop');
        }
      }
    }

    // Blast系統 クラスター分裂（破裂5発＆攻撃力1/3弱体化、超軽量上限付き！）
    _explodeClusterBullet(b) {
      this._spawnBurst(b.x, b.y, '#fb923c', 5);
      if (this.bullets.length >= 170) return;
      const count = Math.min(b.clusterCount || 5, 180 - this.bullets.length);
      const baseAngle = rand(0, Math.PI * 2);
      for (let i = 0; i < count; i++) {
        const a = baseAngle + (i * Math.PI * 2) / count + rand(-0.12, 0.12);
        const spd = rand(340, 460);
        this.bullets.push({
          ownerId: b.ownerId,
          ownerIsPlayer: b.ownerIsPlayer,
          ownerHasBarrier: b.ownerHasBarrier,
          isFlame: false,
          isIce: false,
          isCluster: false,
          x: b.x + Math.cos(a) * 8,
          y: b.y + Math.sin(a) * 8,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          radius: Math.max(4.5, b.radius * 0.46),
          dmg: Math.max(1.5, b.dmg * 0.34),
          hp: Math.max(3, b.dmg * 0.42),
          color: b.ownerIsPlayer ? '#7dd3fc' : '#fca5a5',
          life: 0.65,
          maxLife: 0.65
        });
      }
    }

    _handleTankDeath(victim, killerId, killerIsPlayer) {
      if (!victim || victim._dead) return;
      victim._dead = true;
      this._spawnBurst(victim.x, victim.y, victim.color, 20);
      // 配列長を途中で変えず _dead フラグでマーク（update中の反復エラーを完全防止！）
      for (let bi = 0; bi < this.bullets.length; bi++) {
        const bl = this.bullets[bi];
        if (bl && bl.ownerId === victim.id) bl._dead = true;
      }
      if (victim.isPlayer) {
        this.isDead = true;
        this.resetTimer = 0;
        this.killerTrackId = killerId || null; // v2.4 撃破後に倒された相手を追跡！
        if (typeof localStorage !== 'undefined') {
          this._combatFlagActive = false;
          try { localStorage.removeItem(COMBAT_FLAG_KEY); } catch (e) {}
        }
        // 死亡時はXPではなく「レベルが半分」になる！（60→30、60超はLv.60上限）
        let respawnLevel = Math.max(1, Math.floor(victim.level / 2));
        let cappedAt60 = false;
        if (respawnLevel > 60) {
          respawnLevel = 60;
          cappedAt60 = true;
        }
        const carryXp = TG.totalXpForLevel(respawnLevel);
        const killerBot = this.bots.find((b) => b.id === killerId);
        // NPCがプレイヤーを倒した時も経験値を獲得してレベルアップ＆自動強化！
        if (killerBot) {
          killerBot.kills++;
          const botGain = Math.max(TG.xpForNextLevel(killerBot.level), Math.floor(victim.totalXp / 2));
          this._grantXp(killerBot, botGain, 0);
        }
        this.savedProgress = {
          level: respawnLevel,
          xp: 0,
          totalXp: carryXp,
          statPoints: TG.statPointsForLevel(respawnLevel),
          stats: freshStats(),
          classId: 'basic',
          kills: 0
        };
        this.respawnCarryXp = 0;
        this.save();
        if (this.cb.onSound) this.cb.onSound('death');
        if (this.cb.onPlayerDeath) {
          this.cb.onPlayerDeath({
            level: victim.level,
            totalXp: Math.floor(victim.totalXp),
            carryXp,
            respawnLevel,
            cappedAt60,
            kills: victim.kills,
            survivalSec: Math.floor(this.arenaTime),
            killerName: killerBot ? killerBot.name : '敵タンク'
          });
        }
        return;
      }
      this.bots = this.bots.filter((b) => b.id !== victim.id);
      const rewardXp = Math.max(20, Math.floor(victim.totalXp / 2));
      if (killerIsPlayer && this.player && !this.isDead) {
        this.player.kills++;
        this.totalKills++;
        // 敵を倒すと戦闘モードが15sになる（30sだった場合も15sへ短縮！）
        this.player.combatTimer = 15;
        const rewardCoins = 14 + Math.floor(victim.level * 0.5);
        this._grantXp(this.player, rewardXp, rewardCoins);
        this._recordQuestEvent('kill_tank', 1);
        const pCls = TG.TANK_CLASSES[this.player.classId];
        if (pCls && pCls.category === '射撃') {
          this._recordQuestEvent('kill_with_shooter', 1);
        } else if (pCls && pCls.category === '近接') {
          this._recordQuestEvent('kill_with_melee', 1);
        }
        if (pCls && pCls.isShotgun) {
          this._recordQuestEvent('kill_with_shotgun', 1);
        }
        const spammerIds = ['spammer', 'eater', 'devourer', 'thunder', 'storm', 'side_storm', 'hyper_storm', 'hydra_storm', 'gunner', 'hi_gunner', 'cyborg', 'blaster', 'harpy', 'siren', 'gatler', 'minigun', 'rotary', 'chaingun', 'machinegun'];
        const sniperIds = ['scout', 'hitman', 'seeker', 'tracker', 'burst', 'hunter', 'machinegun', 'ace', 'shadow', 'watcher', 'intruder', 'mammoth', 'rangespiker', 'striker', 'suppressor', 'agent', 'hypershot', 'doomshot', 'elite', 'helix', 'gamma'];
        const vCls = TG.TANK_CLASSES[victim.classId];
        const killerIsSniper = sniperIds.includes(this.player.classId) || !!(pCls && pCls.isSniper);
        const victimIsSniper = sniperIds.includes(victim.classId) || !!(vCls && vCls.isSniper);
        if (spammerIds.includes(this.player.classId) || (pCls && pCls.isSpammer)) {
          this._recordQuestEvent('kill_with_spammer', 1);
        }
        if (killerIsSniper) {
          this._recordQuestEvent('kill_with_sniper', 1);
          if (victimIsSniper) this._recordQuestEvent('kill_sniper_with_sniper', 1);
        }
        if (this.player.classId === 'gatler') {
          this._recordQuestEvent('kill_with_gatler', 1);
        } else if (this.player.classId === 'minigun') {
          this._recordQuestEvent('kill_with_minigun', 1);
        } else if (this.player.classId === 'watcher') {
          this._recordQuestEvent('kill_with_watcher', 1);
        } else if (this.player.classId === 'hypershot') {
          this._recordQuestEvent('kill_with_hypershot', 1);
        } else if (this.player.classId === 'plower') {
          this._recordQuestEvent('kill_with_plower', 1);
        } else if (this.player.classId === 'rocket' && (victim.classId === 'rocket' || victim.classId === 'comet')) {
          this._recordQuestEvent('kill_rocket_or_comet_with_rocket', 1);
        }
        if (this.player.classId === 'blast_lord') {
          this._recordQuestEvent('kill_with_blast_lord', 1);
        } else if (this.player.classId === 'twinblast') {
          this._recordQuestEvent('kill_with_twinblast', 1);
        } else if (this.player.classId === 'triblast') {
          this._recordQuestEvent('kill_with_triblast', 1);
        } else if (this.player.classId === 'fourblast') {
          this._recordQuestEvent('kill_with_fourblast', 1);
        } else if (this.player.classId === 'spammer_blast') {
          this._recordQuestEvent('kill_with_spammer_blast', 1);
        } else if (this.player.classId === 'storm') {
          this._recordQuestEvent('kill_with_storm', 1);
        } else if (this.player.classId === 'side_storm') {
          this._recordQuestEvent('kill_with_side_storm', 1);
        } else if (this.player.classId === 'hyper_storm') {
          this._recordQuestEvent('kill_with_hyper_storm', 1);
        } else if (this.player.classId === 'athena') {
          this._recordQuestEvent('kill_with_athena', 1);
        } else if (this.player.classId === 'ares') {
          this._recordQuestEvent('kill_with_ares', 1);
        } else if (this.player.classId === 'tundra') {
          this._recordQuestEvent('kill_with_tundra', 1);
        } else if (this.player.classId === 'gladiator') {
          this._recordQuestEvent('kill_with_gladiator', 1);
        }
        this._recordRankTask('kill_tank', 1);
        this._addFloat(victim.x, victim.y - 20, `💥 ${victim.name} 撃破! (+${rewardXp.toLocaleString()} XP)`, '#4ade80');
        if (this.cb.onSound) this.cb.onSound('kill');
      } else {
        const killerBot = this.bots.find((b) => b.id === killerId);
        if (killerBot) {
          killerBot.kills++;
          // NPC同士の撃破でも確実にレベルアップできる経験値を獲得！
          const npcGain = Math.max(rewardXp, TG.xpForNextLevel(killerBot.level));
          this._grantXp(killerBot, npcGain, 0);
        }
      }
    }

    _drawTank(ctx, t, isLeader) {
      const cls = TG.TANK_CLASSES[t.classId] || TG.TANK_CLASSES.basic;
      const isDark = this.bgTheme === 'dark';
      ctx.save();
      ctx.translate(t.x, t.y);
      // 👻 Cloak能力（Shadow / Intruder / Suppressor / Elite）：静止時は半透明ステルス！
      if (cls.hasCloak && Math.hypot(t.vx || 0, t.vy || 0) < 35 && (t.hitFlash || 0) <= 0) {
        ctx.globalAlpha = t.isPlayer ? 0.45 : 0.25;
      }

      ctx.fillStyle = isDark ? 'rgba(0, 0, 0, 0.42)' : 'rgba(15, 23, 42, 0.22)';
      ctx.beginPath(); ctx.arc(4, 6, t.radius, 0, Math.PI * 2); ctx.fill();

      // Grinder / Shredder / Fuse / Sharp / Athena / Plower / Turbine / Shuriken / Mega Shredder：近接アーマー土台
      if (cls.isGrinder) {
        drawMeleeArmor(ctx, cls, t.radius, this.time, t.angle);
      }
      // v2.2 Phoenix黄金翼 / Volt双テスラ球の背面デコレーション！
      if (cls.decoStyle) {
        drawTankDeco(ctx, cls, t.radius, t.angle, this.time);
      }

      // 砲身描画（タンクの大きさ t.scale に比例して大きくなる！）
      const sc = t.scale || 1.0;
      ctx.save();
      ctx.rotate(t.angle);
      ctx.scale(sc, sc);
      const kick = t.recoilKick || 0;
      cls.barrels.forEach((b) => {
        drawBarrelShape(ctx, b, '#93c5fd', '#1e293b', kick);
      });
      ctx.restore();

      // v2.4 NPC＆オンライン他プレイヤーのスポーンバリア範囲描画（NPCは実際のスポーン範囲円を表示！）
      if (!t.isPlayer && (t.barrierTimer || 0) > 0 && this.scene === 'arena') {
        const bx = t.barrierZone ? (t.barrierZone.x - t.x) : 0;
        const by = t.barrierZone ? (t.barrierZone.y - t.y) : 0;
        const bRad = t.barrierZone ? t.barrierZone.radius : (t.radius + 26);
        ctx.save();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.10)';
        ctx.beginPath(); ctx.arc(bx, by, bRad, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3.5;
        ctx.setLineDash([12, 8]);
        ctx.lineDashOffset = -this.time * 28;
        ctx.beginPath(); ctx.arc(bx, by, bRad, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      // 👑 超強力ボスNPCの紫オーラ
      if (t.isSuperBot) {
        ctx.save();
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(0, 0, t.radius + 11, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      // 炎上中・氷減速中の状態エフェクトオーラ
      if (t.burnTicks > 0) {
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(0, 0, t.radius + 5, 0, Math.PI * 2); ctx.stroke();
      }
      if (t.slowTimer > 0) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(0, 0, t.radius + 9, 0, Math.PI * 2); ctx.stroke();
      }

      // タンク本体（スキン辞書キャッシュO(1)参照！）
      const skinId = t.isPlayer ? this.equippedSkin : (t.skinId || 'default');
      const skin = SKIN_MAP[skinId] || SKIN_MAP.default;
      const hue = (this.time * 160) % 360;
      const bodyFill = t.hitFlash > 0
        ? '#ffffff'
        : (skin ? (skin.body === 'rainbow' ? `hsl(${hue}, 90%, 60%)` : skin.body) : t.color);
      const accentFill = skin
        ? (skin.accent === 'rainbow' ? `hsl(${(hue + 140) % 360}, 95%, 65%)` : skin.accent)
        : '#ef4444';

      ctx.fillStyle = bodyFill;
      ctx.strokeStyle = t.isPlayer ? '#1e293b' : '#7f1d1d';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(0, 0, t.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      if (skin) {
        if (skin.style === 'stripe') {
          ctx.strokeStyle = accentFill; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(-t.radius * 0.7, -5); ctx.lineTo(t.radius * 0.7, -5);
          ctx.moveTo(-t.radius * 0.7, 5); ctx.lineTo(t.radius * 0.7, 5); ctx.stroke();
        } else if (skin.style === 'ring' || skin.style === 'neon' || skin.style === 'aurora') {
          ctx.strokeStyle = accentFill; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.arc(0, 0, t.radius * 0.58, 0, Math.PI * 2); ctx.stroke();
        } else if (skin.style === 'star' || skin.style === 'glow' || skin.style === 'rainbow') {
          ctx.fillStyle = accentFill;
          ctx.beginPath(); ctx.arc(0, 0, t.radius * 0.45, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = accentFill;
          ctx.beginPath(); ctx.arc(0, 0, t.radius * 0.36, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Blast Lord / Twinblast の装甲バンド描画（本体の上に重ねる！）
      if (cls.armorStyle) {
        drawTankArmor(ctx, cls, t.radius, t.angle);
      }
      if (cls.grinderStyle === 'athena') {
        // Athena：頭上の黄金リング光輪（画像準拠！）
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(0, -t.radius * 0.55, t.radius * 0.62, t.radius * 0.28, -0.25, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 画面回転（camAngle）に合わせてネームタグ・NPCタグ・王冠・HPバーも常に読みやすく回転追従！
      ctx.save();
      if (this.camAngle) ctx.rotate(this.camAngle);

      // 1位の上に黄金の王冠👑が光る！（王冠&マップ.PNG準拠）
      if (isLeader && this.scene === 'arena') {
        const bob = Math.sin(this.time * 4) * 3;
        ctx.save();
        ctx.translate(0, -t.radius - 46 + bob);
        ctx.font = '20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('👑', 0, 0);
        ctx.restore();
      }

      // NPCタグ / ONLINEタグを頭上に表示！
      if (!t.isPlayer) {
        const isOnline = !!t.isRemotePlayer;
        const badgeText = isOnline ? 'ONLINE' : 'NPC';
        const bw = isOnline ? 48 : 34;
        const by = -t.radius - 36;
        ctx.fillStyle = isOnline ? '#16a34a' : '#475569';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(-bw / 2, by, bw, 14, 5);
        ctx.fill(); ctx.stroke();
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(badgeText, 0, by + 10.5);
      }

      // 名前＆レベル
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = isDark ? '#020617' : '#ffffff';
      ctx.lineWidth = 3;
      const lbl = `${t.name} [Lv.${t.level}]`;
      ctx.strokeText(lbl, 0, -t.radius - 11);
      ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
      ctx.fillText(lbl, 0, -t.radius - 11);

      if (t.hp < t.maxHp) {
        const bw = Math.max(48, t.radius * 1.8);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-bw / 2, t.radius + 8, bw, 6);
        ctx.fillStyle = t.isPlayer ? '#38bdf8' : (t.isRemotePlayer ? '#4ade80' : '#22c55e');
        ctx.fillRect(-bw / 2, t.radius + 8, bw * clamp(t.hp / t.maxHp, 0, 1), 6);
      }

      // 炎タンクの熱量バー / 氷タンクの霜量バー（総熱量/総霜量に対応）
      if (cls.hasHeat || cls.hasFrost) {
        const bw = Math.max(48, t.radius * 1.8);
        const gy = t.radius + (t.hp < t.maxHp ? 17 : 8);
        const maxE = this.getMaxEnergy(t);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-bw / 2, gy, bw, 5);
        ctx.fillStyle = cls.hasHeat ? '#fb923c' : '#7dd3fc';
        ctx.fillRect(-bw / 2, gy, bw * clamp((t.energy ?? maxE) / maxE, 0, 1), 5);
      }
      ctx.restore();
      ctx.restore();
    }

    _drawPolygon(ctx, x, y, r, sides, angle, fill, stroke) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
        const a = (i * Math.PI * 2) / sides;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    render() {
      const parent = this.canvas.parentElement;
      if (parent) {
        const pw = parent.clientWidth || window.innerWidth;
        const ph = parent.clientHeight || window.innerHeight;
        if (this.canvas.width !== pw || this.canvas.height !== ph) {
          this.canvas.width = pw; this.canvas.height = ph;
        }
      }

      const ctx = this.ctx;
      const w = this.canvas.width, h = this.canvas.height;
      const showArenaWorld = (this.scene === 'arena');
      const maxW = showArenaWorld ? ARENA_W : LOBBY_W;
      const maxH = showArenaWorld ? ARENA_H : LOBBY_H;
      const isDark = this.bgTheme === 'dark';

      const zoom = this.getViewZoom();
      ctx.fillStyle = isDark ? '#181a20' : '#cbd5e1';
      ctx.fillRect(0, 0, w, h);

      // ===== 空中ガラスロビー：まず下に広がるリアルタイム戦場の中央を透かして描画！（低電力モード時は省エネ省略） =====
      if (!showArenaWorld && !this.lowPowerMode) {
        const bgZoom = 0.38;
        const bgCamX = ARENA_W * 0.5 + (this.cam.x - LOBBY_CX) * 0.65;
        const bgCamY = ARENA_H * 0.5 + (this.cam.y - LOBBY_CY) * 0.65;
        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.scale(bgZoom, bgZoom);
        ctx.translate(-bgCamX, -bgCamY);

        ctx.fillStyle = isDark ? '#1b1e25' : '#e2e8f0';
        ctx.fillRect(0, 0, ARENA_W, ARENA_H);
        const halfBW = (w / 2) / bgZoom + 120;
        const halfBH = (h / 2) / bgZoom + 120;
        // 下の戦場の壁
        ctx.fillStyle = isDark ? '#2d323c' : '#94a3b8';
        ARENA_WALLS.forEach((wl) => {
          if (wl.x + wl.w < bgCamX - halfBW || wl.x > bgCamX + halfBW) return;
          if (wl.y + wl.h < bgCamY - halfBH || wl.y > bgCamY + halfBH) return;
          ctx.fillRect(wl.x, wl.y, wl.w, wl.h);
        });
        // 下の戦場のブロック
        for (let i = 0; i < this.shapes.length; i++) {
          const sh = this.shapes[i];
          if (Math.abs(sh.x - bgCamX) > halfBW || Math.abs(sh.y - bgCamY) > halfBH) continue;
          this._drawPolygon(ctx, sh.x, sh.y, sh.def.radius, sh.def.sides, sh.angle, sh.glow ? sh.glow.color : sh.def.color, sh.def.stroke);
        }
        // 下の戦場の弾丸＆ボット
        for (let i = 0; i < this.bullets.length; i++) {
          const b = this.bullets[i];
          if (Math.abs(b.x - bgCamX) > halfBW || Math.abs(b.y - bgCamY) > halfBH) continue;
          ctx.fillStyle = b.color;
          ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2); ctx.fill();
        }
        // v2.1.8 レールガン貫通レーザー描画！
        for (let i = 0; i < this.beams.length; i++) {
          const bm = this.beams[i];
          const alpha = clamp(bm.life / Math.max(0.01, bm.maxLife), 0, 1);
          const drawOneBeam = (ox, oy, w0) => {
            ctx.save();
            ctx.lineCap = 'round';
            ctx.globalAlpha = alpha * 0.42;
            ctx.strokeStyle = bm.color;
            ctx.lineWidth = w0 * 1.45;
            ctx.beginPath(); ctx.moveTo(bm.x1 + ox, bm.y1 + oy); ctx.lineTo(bm.x2 + ox, bm.y2 + oy); ctx.stroke();
            ctx.globalAlpha = alpha * 0.95;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = w0 * 0.48;
            ctx.beginPath(); ctx.moveTo(bm.x1 + ox, bm.y1 + oy); ctx.lineTo(bm.x2 + ox, bm.y2 + oy); ctx.stroke();
            ctx.restore();
          };
          if (bm.isDouble) {
            const px = -Math.sin(bm.angle) * 11 * (bm.sc || 1);
            const py =  Math.cos(bm.angle) * 11 * (bm.sc || 1);
            drawOneBeam(-px, -py, bm.width * 0.46);
            drawOneBeam( px,  py, bm.width * 0.46);
          } else {
            drawOneBeam(0, 0, bm.width);
          }
        }
        // 🧰 v2.4 マップ宝箱ボス描画（8方向発射口＋宝箱ボディ＋HPバー！）
        for (let ci = 0; ci < this.chestBosses.length; ci++) {
          const cb = this.chestBosses[ci];
          if (Math.abs(cb.x - this.cam.x) > viewHalfW + 80 || Math.abs(cb.y - this.cam.y) > viewHalfH + 80) continue;
          ctx.save();
          ctx.translate(cb.x, cb.y);
          ctx.save();
          ctx.rotate(cb.angle);
          for (let k = 0; k < 8; k++) {
            ctx.save();
            ctx.rotate((k * Math.PI * 2) / 8);
            ctx.fillStyle = cb.rank === 2 ? '#facc15' : '#a855f7';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.roundRect(10, -8, cb.radius + 12, 16, 4); ctx.fill(); ctx.stroke();
            ctx.restore();
          }
          ctx.restore();
          ctx.fillStyle = cb.hitFlash > 0 ? '#ffffff' : (cb.rank === 2 ? '#eab308' : '#9333ea');
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 4;
          ctx.beginPath(); ctx.roundRect(-cb.radius * 0.78, -cb.radius * 0.68, cb.radius * 1.56, cb.radius * 1.36, 10); ctx.fill(); ctx.stroke();
          ctx.font = 'bold 26px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(cb.rank === 2 ? '👑' : '🧰', 0, 9);
          // HPバー
          const bw = cb.radius * 2.2;
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(-bw / 2, cb.radius + 12, bw, 8);
          ctx.fillStyle = cb.rank === 2 ? '#facc15' : '#c084fc';
          ctx.fillRect(-bw / 2, cb.radius + 12, bw * clamp(cb.hp / cb.maxHp, 0, 1), 8);
          ctx.restore();
        }
        for (let i = 0; i < this.bots.length; i++) {
          const bt = this.bots[i];
          if (Math.abs(bt.x - bgCamX) > halfBW || Math.abs(bt.y - bgCamY) > halfBH) continue;
          // ガラス床下の遠景ボットは軽量描画！
          ctx.fillStyle = '#ef4444';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(bt.x, bt.y, bt.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.restore();

        // 空中高度のうっすらガラス霞オーバーレイ
        ctx.fillStyle = isDark ? 'rgba(12, 18, 30, 0.38)' : 'rgba(226, 232, 240, 0.36)';
        ctx.fillRect(0, 0, w, h);
      }

      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.scale(zoom, zoom);
      if (this.camAngle) ctx.rotate(-this.camAngle);
      ctx.translate(-this.cam.x, -this.cam.y);

      if (!showArenaWorld) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(LOBBY_CX, LOBBY_CY, LOBBY_R + 26, 0, Math.PI * 2);
        ctx.fillStyle = '#1e293b'; ctx.fill();
        const segs = 48;
        for (let i = 0; i < segs; i++) {
          const a0 = (i / segs) * Math.PI * 2;
          const a1 = ((i + 0.5) / segs) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(LOBBY_CX, LOBBY_CY, LOBBY_R + 13, a0, a1);
          ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 24; ctx.stroke();
        }
        // 透き通るガラス床！（下の戦場が見える！）
        ctx.beginPath();
        ctx.arc(LOBBY_CX, LOBBY_CY, LOBBY_R, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? 'rgba(26, 38, 56, 0.34)' : 'rgba(241, 245, 249, 0.40)';
        ctx.fill();

        // ガラス床の格子ライン＆光沢反射
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = isDark ? 'rgba(125, 211, 252, 0.14)' : 'rgba(15, 23, 42, 0.12)';
        ctx.lineWidth = 2;
        for (let gx = LOBBY_CX - LOBBY_R; gx <= LOBBY_CX + LOBBY_R; gx += 90) {
          ctx.beginPath(); ctx.moveTo(gx, LOBBY_CY - LOBBY_R); ctx.lineTo(gx, LOBBY_CY + LOBBY_R); ctx.stroke();
        }
        for (let gy = LOBBY_CY - LOBBY_R; gy <= LOBBY_CY + LOBBY_R; gy += 90) {
          ctx.beginPath(); ctx.moveTo(LOBBY_CX - LOBBY_R, gy); ctx.lineTo(LOBBY_CX + LOBBY_R, gy); ctx.stroke();
        }
        // 斜めガラス反射ハイライト
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.beginPath();
        ctx.moveTo(LOBBY_CX - 420, LOBBY_CY - 540);
        ctx.lineTo(LOBBY_CX - 220, LOBBY_CY - 540);
        ctx.lineTo(LOBBY_CX + 380, LOBBY_CY + 540);
        ctx.lineTo(LOBBY_CX + 180, LOBBY_CY + 540);
        ctx.closePath(); ctx.fill();
        ctx.restore();

        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(LOBBY_CX, LOBBY_CY, LOBBY_R, 0, Math.PI * 2); ctx.stroke();

        LOBBY_DECOR_SHAPES.forEach((ds) => {
          ctx.globalAlpha = 0.6;
          this._drawPolygon(ctx, ds.x, ds.y, ds.r, ds.sides, ds.angle + this.time * 0.25, ds.color, '#0f172a');
        });
        ctx.globalAlpha = 1;

        // ▶スポーンを指す巨大な赤い矢印
        const arrowPulse = 1 + Math.sin(this.time * 4.5) * 0.05;
        ctx.save();
        ctx.translate(LOBBY_CX, LOBBY_CY - 125);
        ctx.scale(arrowPulse, arrowPulse);
        ctx.fillStyle = '#f43f5e'; ctx.strokeStyle = '#9f1239'; ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, -68); ctx.lineTo(54, -8); ctx.lineTo(24, -8); ctx.lineTo(24, 58);
        ctx.lineTo(-24, 58); ctx.lineTo(-24, -8); ctx.lineTo(-54, -8); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();

        // 全13施設描画（白テーマでも文字がくっきり読めるようダーク縁取り＆コントラスト修正！）
        LOBBY_ZONES.forEach((z) => {
          const pulse = 1 + Math.sin(this.time * 4 + z.x * 0.01) * 0.045;
          ctx.save();
          ctx.translate(z.x, z.y);

          if (z.kind === 'gate') {
            ctx.scale(z.isMain ? pulse : 1, z.isMain ? pulse : 1);
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.beginPath(); ctx.arc(4, 6, z.r + 4, 0, Math.PI * 2); ctx.fill();

            ctx.fillStyle = z.color;
            ctx.beginPath(); ctx.arc(0, 0, z.r, Math.PI * 0.5, Math.PI * 1.5); ctx.fill();
            ctx.fillStyle = z.color2 || z.color;
            ctx.beginPath(); ctx.arc(0, 0, z.r, -Math.PI * 0.5, Math.PI * 0.5); ctx.fill();

            ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.78)' : 'rgba(255, 255, 255, 0.92)';
            ctx.beginPath(); ctx.arc(0, 0, z.r * 0.74, 0, Math.PI * 2); ctx.fill();

            ctx.strokeStyle = isDark ? '#ffffff' : '#334155';
            ctx.lineWidth = 4;
            ctx.beginPath(); ctx.arc(0, 0, z.r, 0, Math.PI * 2); ctx.stroke();

            // 白テーマ時は濃い文字、黒テーマ時は白文字（どちらも高コントラスト！）
            ctx.textAlign = 'center';
            ctx.font = 'bold 20px sans-serif';
            ctx.fillStyle = isDark ? '#ffffff' : '#0f172a';
            ctx.fillText(z.icon, 0, -4);

            ctx.font = 'bold 12px sans-serif';
            ctx.strokeStyle = isDark ? '#020617' : '#ffffff';
            ctx.lineWidth = 3;
            ctx.strokeText(z.label, 0, 14);
            ctx.fillStyle = isDark ? '#ffffff' : '#0f172a';
            ctx.fillText(z.label, 0, 14);

            ctx.font = 'bold 10px sans-serif';
            ctx.fillStyle = z.unimplemented ? (isDark ? '#94a3b8' : '#64748b') : (isDark ? '#fde047' : '#b45309');
            ctx.fillText(z.sub, 0, 29);
          } else {
            const ringColor = z.kind === 'gold_ring' ? '#f59e0b' : '#38bdf8';
            ctx.fillStyle = z.kind === 'gold_ring' ? 'rgba(250, 204, 21, 0.22)' : 'rgba(56, 189, 248, 0.22)';
            ctx.beginPath(); ctx.arc(0, 0, z.r * pulse + 7, 0, Math.PI * 2); ctx.fill();

            ctx.fillStyle = isDark ? '#1e2430' : '#ffffff';
            ctx.strokeStyle = ringColor; ctx.lineWidth = 6;
            ctx.beginPath(); ctx.arc(0, 0, z.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            ctx.font = '24px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(z.icon, 0, 4);

            ctx.font = 'bold 12px sans-serif';
            ctx.strokeStyle = isDark ? '#020617' : '#ffffff';
            ctx.lineWidth = 3.5;
            ctx.strokeText(z.label, 0, -z.r - 10);
            ctx.fillStyle = isDark ? '#ffffff' : '#0f172a';
            ctx.fillText(z.label, 0, -z.r - 10);

            ctx.font = 'bold 10px sans-serif';
            ctx.fillStyle = isDark ? '#94a3b8' : '#475569';
            ctx.fillText(z.sub, 0, 26);
          }
          ctx.restore();
        });
        ctx.restore();
      } else {
        // ===== 戦場アリーナ：キャッシュ済みチェッカーボードパターンを1回で高速描画！ =====
        const halfW = (w / 2) / zoom;
        const halfH = (h / 2) / zoom;
        const themeKey = isDark ? 'dark' : 'light';
        if (!this._checkerCache[themeKey] && typeof document !== 'undefined') {
          const pc = document.createElement('canvas');
          pc.width = 128; pc.height = 128;
          const pctx = pc.getContext && pc.getContext('2d');
          if (pctx) {
            pctx.fillStyle = isDark ? '#21242b' : '#edf2f7';
            pctx.fillRect(0, 0, 128, 128);
            pctx.fillStyle = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.04)';
            pctx.fillRect(0, 0, 64, 64);
            pctx.fillRect(64, 64, 64, 64);
            this._checkerCache[themeKey] = ctx.createPattern ? ctx.createPattern(pc, 'repeat') : null;
          }
        }
        ctx.fillStyle = this._checkerCache[themeKey] || (isDark ? '#21242b' : '#edf2f7');
        ctx.fillRect(0, 0, maxW, maxH);

        // 中央のレア図形ネスト
        ctx.fillStyle = isDark ? 'rgba(99, 102, 241, 0.08)' : 'rgba(99, 102, 241, 0.07)';
        ctx.fillRect(ARENA_W * 0.34, ARENA_H * 0.34, ARENA_W * 0.32, ARENA_H * 0.32);

        // 障害物壁の描画（立体ドロップシャドウ付き！）
        ARENA_WALLS.forEach((wl) => {
          if (wl.x + wl.w < this.cam.x - halfW - 60 || wl.x > this.cam.x + halfW + 60) return;
          if (wl.y + wl.h < this.cam.y - halfH - 60 || wl.y > this.cam.y + halfH + 60) return;
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.fillRect(wl.x + 10, wl.y + 12, wl.w, wl.h);
          ctx.fillStyle = isDark ? '#333842' : '#94a3b8';
          ctx.strokeStyle = isDark ? '#14171d' : '#475569';
          ctx.lineWidth = 4;
          ctx.fillRect(wl.x, wl.y, wl.w, wl.h);
          ctx.strokeRect(wl.x, wl.y, wl.w, wl.h);
        });

        // 外壁ボーダー
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 10;
        ctx.strokeRect(0, 0, maxW, maxH);

        // スポーン保護の大きな破線円形バリア枠（バリア.PNG完全再現！）
        if (this.barrierZone && this.barrierZone.timer > 0) {
          const bz = this.barrierZone;
          ctx.save();
          ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
          ctx.beginPath(); ctx.arc(bz.x, bz.y, bz.radius, 0, Math.PI * 2); ctx.fill();
          ctx.setLineDash([14, 12]);
          ctx.lineDashOffset = -this.time * 24;
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 4.5;
          ctx.beginPath(); ctx.arc(bz.x, bz.y, bz.radius, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
          ctx.font = 'bold 20px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#38bdf8';
          ctx.fillText(`🛡️ ${Math.ceil(bz.timer)}s`, bz.x, bz.y - bz.radius + 28);
          ctx.restore();
        }

        // 図形＆光るブロック（緑・赤・虹）描画
        for (let i = 0; i < this.shapes.length; i++) {
          const sh = this.shapes[i];
          if (Math.abs(sh.x - this.cam.x) > halfW + 90 || Math.abs(sh.y - this.cam.y) > halfH + 90) continue;
          let fill = sh.def.color, stroke = sh.def.stroke;
          if (sh.glow) {
            const hue = (this.time * 180) % 360;
            const gCol = sh.glow.id === 'rainbow' ? `hsl(${hue}, 95%, 60%)` : sh.glow.glow;
            fill = sh.glow.id === 'rainbow' ? `hsl(${hue}, 95%, 62%)` : sh.glow.color;
            stroke = sh.glow.stroke;
            // 軽量グロー（重たいshadowBlurを廃止し半透明オーラで高速描画！）
            ctx.save();
            ctx.globalAlpha = 0.28;
            this._drawPolygon(ctx, sh.x, sh.y, sh.def.radius * 1.48, sh.def.sides, sh.angle, gCol, gCol);
            ctx.restore();
            this._drawPolygon(ctx, sh.x, sh.y, sh.def.radius * 1.12, sh.def.sides, sh.angle, sh.hitFlash > 0 ? '#ffffff' : fill, stroke);
          } else {
            this._drawPolygon(ctx, sh.x, sh.y, sh.def.radius, sh.def.sides, sh.angle, sh.hitFlash > 0 ? '#ffffff' : fill, stroke);
          }
          if (sh.hp < sh.maxHp) {
            const bw = Math.max(28, sh.def.radius * 1.4);
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(sh.x - bw / 2, sh.y + sh.def.radius + 6, bw, 5);
            ctx.fillStyle = '#22c55e';
            ctx.fillRect(sh.x - bw / 2, sh.y + sh.def.radius + 6, bw * clamp(sh.hp / sh.maxHp, 0, 1), 5);
          }
        }
      }

      // 弾丸＆戦場タンク描画（画面外カリング＆軽量描画で超スムーズ！）
      const viewHalfW = (w / 2) / zoom + 120;
      const viewHalfH = (h / 2) / zoom + 120;
      const lbTop = this.getLeaderboard()[0];
      const topId = lbTop ? lbTop.id : null;
      if (showArenaWorld) {
        for (let i = 0; i < this.bullets.length; i++) {
          const b = this.bullets[i];
          if (Math.abs(b.x - this.cam.x) > viewHalfW || Math.abs(b.y - this.cam.y) > viewHalfH) continue;
          if (b.isTrapBlock) {
            // Spiker専用：10秒持続のトゲ付きブロック！消滅直前は点滅フェード
            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.rotate(b.angle || 0);
            ctx.globalAlpha = b.life < 1.5 ? clamp(b.life / 1.5, 0.2, 1) : 1;
            const br = b.radius;
            ctx.fillStyle = b.color;
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            for (let k = 0; k < 8; k++) {
              const a = (k * Math.PI) / 4;
              const rr = (k % 2 === 0) ? br * 1.25 : br * 0.72;
              const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
              if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            }
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.restore();
            // トラップブロックの体力バー表示！
            if (b.maxHp && b.hp < b.maxHp) {
              ctx.save();
              ctx.translate(b.x, b.y);
              if (this.camAngle) ctx.rotate(this.camAngle);
              const bw = Math.max(24, b.radius * 1.6);
              ctx.fillStyle = '#0f172a';
              ctx.fillRect(-bw / 2, b.radius + 5, bw, 4);
              ctx.fillStyle = '#38bdf8';
              ctx.fillRect(-bw / 2, b.radius + 5, bw * clamp(b.hp / b.maxHp, 0, 1), 4);
              ctx.restore();
            }
          } else if (b.isFlame) {
            // 軽量2層炎/氷パーティクル（毎フレームのRadialGradient生成を廃止し超軽量化！）
            const ratio = clamp(b.life / Math.max(0.01, b.maxLife || 0.5), 0, 1);
            ctx.globalAlpha = ratio * 0.55;
            ctx.fillStyle = b.isIce ? '#38bdf8' : (ratio > 0.65 ? '#f97316' : '#dc2626');
            ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = ratio * 0.88;
            ctx.fillStyle = b.isIce ? '#e0f2fe' : (ratio > 0.65 ? '#fef08a' : '#fb923c');
            ctx.beginPath(); ctx.arc(b.x, b.y, b.radius * 0.54, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = 1;
          } else {
            ctx.fillStyle = b.color;
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          }
        }
        // v2.1.8 レールガン貫通レーザー描画！
        for (let i = 0; i < this.beams.length; i++) {
          const bm = this.beams[i];
          const alpha = clamp(bm.life / Math.max(0.01, bm.maxLife), 0, 1);
          const drawOneBeam = (ox, oy, w0) => {
            ctx.save();
            ctx.lineCap = 'round';
            ctx.globalAlpha = alpha * 0.42;
            ctx.strokeStyle = bm.color;
            ctx.lineWidth = w0 * 1.45;
            ctx.beginPath(); ctx.moveTo(bm.x1 + ox, bm.y1 + oy); ctx.lineTo(bm.x2 + ox, bm.y2 + oy); ctx.stroke();
            ctx.globalAlpha = alpha * 0.95;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = w0 * 0.48;
            ctx.beginPath(); ctx.moveTo(bm.x1 + ox, bm.y1 + oy); ctx.lineTo(bm.x2 + ox, bm.y2 + oy); ctx.stroke();
            ctx.restore();
          };
          if (bm.isDouble) {
            const px = -Math.sin(bm.angle) * 11 * (bm.sc || 1);
            const py =  Math.cos(bm.angle) * 11 * (bm.sc || 1);
            drawOneBeam(-px, -py, bm.width * 0.46);
            drawOneBeam( px,  py, bm.width * 0.46);
          } else {
            drawOneBeam(0, 0, bm.width);
          }
        }
        // 🧰 v2.4 マップ宝箱ボス描画（8方向発射口＋宝箱ボディ＋HPバー！）
        for (let ci = 0; ci < this.chestBosses.length; ci++) {
          const cb = this.chestBosses[ci];
          if (Math.abs(cb.x - this.cam.x) > viewHalfW + 80 || Math.abs(cb.y - this.cam.y) > viewHalfH + 80) continue;
          ctx.save();
          ctx.translate(cb.x, cb.y);
          ctx.save();
          ctx.rotate(cb.angle);
          for (let k = 0; k < 8; k++) {
            ctx.save();
            ctx.rotate((k * Math.PI * 2) / 8);
            ctx.fillStyle = cb.rank === 2 ? '#facc15' : '#a855f7';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.roundRect(10, -8, cb.radius + 12, 16, 4); ctx.fill(); ctx.stroke();
            ctx.restore();
          }
          ctx.restore();
          ctx.fillStyle = cb.hitFlash > 0 ? '#ffffff' : (cb.rank === 2 ? '#eab308' : '#9333ea');
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 4;
          ctx.beginPath(); ctx.roundRect(-cb.radius * 0.78, -cb.radius * 0.68, cb.radius * 1.56, cb.radius * 1.36, 10); ctx.fill(); ctx.stroke();
          ctx.font = 'bold 26px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(cb.rank === 2 ? '👑' : '🧰', 0, 9);
          // HPバー
          const bw = cb.radius * 2.2;
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(-bw / 2, cb.radius + 12, bw, 8);
          ctx.fillStyle = cb.rank === 2 ? '#facc15' : '#c084fc';
          ctx.fillRect(-bw / 2, cb.radius + 12, bw * clamp(cb.hp / cb.maxHp, 0, 1), 8);
          ctx.restore();
        }
        for (let i = 0; i < this.bots.length; i++) {
          const bt = this.bots[i];
          if (Math.abs(bt.x - this.cam.x) > viewHalfW + 60 || Math.abs(bt.y - this.cam.y) > viewHalfH + 60) continue;
          this._drawTank(ctx, bt, bt.id === topId);
        }
        if (this.online && this.online.enabled) {
          this.online.getRemoteList('arena').forEach((rp) => {
            if (Math.abs(rp.x - this.cam.x) > viewHalfW + 60 || Math.abs(rp.y - this.cam.y) > viewHalfH + 60) return;
            this._drawTank(ctx, rp, rp.id === topId);
          });
        }
      } else {
        // ロビーにいるNPC＆オンラインプレイヤーを描画！
        for (let i = 0; i < this.lobbyBots.length; i++) this._drawTank(ctx, this.lobbyBots[i], false);
        if (this.online && this.online.enabled) {
          this.online.getRemoteList('lobby').forEach((rp) => this._drawTank(ctx, rp, false));
        }
      }
      if (this.player && !this.isDead) this._drawTank(ctx, this.player, showArenaWorld && this.player.id === topId);

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        if (Math.abs(p.x - this.cam.x) > viewHalfW || Math.abs(p.y - this.cam.y) > viewHalfH) continue;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = clamp(p.life * 2, 0, 1);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < this.floatTexts.length; i++) {
        const f = this.floatTexts[i];
        if (Math.abs(f.x - this.cam.x) > viewHalfW || Math.abs(f.y - this.cam.y) > viewHalfH) continue;
        ctx.save();
        ctx.translate(f.x, f.y);
        if (this.camAngle) ctx.rotate(this.camAngle);
        ctx.fillStyle = f.color;
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 3.5;
        ctx.font = 'bold 15px sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeText(f.text, 0, 0);
        ctx.fillText(f.text, 0, 0);
        ctx.restore();
      }

      ctx.restore();

      // Shiftマウスロック中のクロスヘア＆ヒント表示
      if (this.mouseLocked) {
        const cx = w / 2, cy = h / 2 - 78;
        ctx.save();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy); ctx.lineTo(cx + 10, cy);
        ctx.moveTo(cx, cy - 10); ctx.lineTo(cx, cy + 10);
        ctx.stroke();
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#38bdf8';
        ctx.fillText('🔒 Shiftロック中 (Shift/ESCで解除)', cx, cy - 16);
        ctx.restore();
      }

      // 戦場時：1位タンクの方向を示す黄色い矢印！（画面回転にも追従！）
      if (showArenaWorld && lbTop && (!this.player || lbTop.id !== this.player.id)) {
        const dx = lbTop.x - this.cam.x;
        const dy = lbTop.y - this.cam.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 260) {
          const ang = Math.atan2(dy, dx) - (this.camAngle || 0);
          const orbitR = Math.min(w, h) * 0.36;
          const ax = w / 2 + Math.cos(ang) * orbitR;
          const ay = h / 2 + Math.sin(ang) * orbitR;
          ctx.save();
          ctx.translate(ax, ay);
          ctx.rotate(ang);
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#713f12';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(20, 0);
          ctx.lineTo(-12, -13);
          ctx.lineTo(-6, 0);
          ctx.lineTo(-12, 13);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          ctx.save();
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = 3;
          const tag = `👑 1位 Lv.${lbTop.level}`;
          ctx.strokeText(tag, ax, ay - 18);
          ctx.fillStyle = '#fde047';
          ctx.fillText(tag, ax, ay - 18);
          ctx.restore();
        }
      }

      // 🧰 v2.4 マップ宝箱ボスが出現している場合、方向矢印を表示！
      if (showArenaWorld && this.chestBosses.length > 0) {
        const cb = this.chestBosses[0];
        const dx = cb.x - this.cam.x, dy = cb.y - this.cam.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 220) {
          const ang = Math.atan2(dy, dx) - (this.camAngle || 0);
          const orbitR = Math.min(w, h) * 0.30;
          const ax = w / 2 + Math.cos(ang) * orbitR;
          const ay = h / 2 + Math.sin(ang) * orbitR;
          ctx.save();
          ctx.translate(ax, ay);
          ctx.rotate(ang);
          ctx.fillStyle = cb.rank === 2 ? '#facc15' : '#c084fc';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(18, 0); ctx.lineTo(-10, -11); ctx.lineTo(-5, 0); ctx.lineTo(-10, 11); ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.restore();
          ctx.save();
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = 3;
          const lbl = cb.rank === 2 ? '👑 宝箱 R2' : '🧰 宝箱 R1';
          ctx.strokeText(lbl, ax, ay - 16);
          ctx.fillStyle = cb.rank === 2 ? '#fde047' : '#e879f9';
          ctx.fillText(lbl, ax, ay - 16);
          ctx.restore();
        }
      }

      // 🗺️ v2.4 左下ミニマップを見やすく刷新（1位が黄金/黄色・超強力NPC紫・宝箱ボス点滅表示！）
      if (this.scene === 'arena') {
        const ms = 152;
        const mx = 14, my = h - ms - 56;
        ctx.fillStyle = isDark ? 'rgba(12, 18, 28, 0.90)' : 'rgba(241, 245, 249, 0.92)';
        ctx.strokeStyle = isDark ? '#38bdf8' : '#1e293b';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect(mx, my, ms, ms, 12); ctx.fill(); ctx.stroke();

        // 中央ネスト領域
        ctx.fillStyle = 'rgba(129, 140, 248, 0.22)';
        ctx.fillRect(mx + ms * 0.34, my + ms * 0.34, ms * 0.32, ms * 0.32);

        // 壁
        ctx.fillStyle = isDark ? '#64748b' : '#475569';
        ARENA_WALLS.forEach((wl) => {
          ctx.fillRect(mx + (wl.x / ARENA_W) * ms, my + (wl.y / ARENA_H) * ms, Math.max(2, (wl.w / ARENA_W) * ms), Math.max(2, (wl.h / ARENA_H) * ms));
        });

        // NPC＆1位（1位は明るい黄色で大きく表示！）
        this.bots.forEach((b) => {
          const isTop = (b.id === topId);
          const bx = mx + (b.x / ARENA_W) * ms;
          const by = my + (b.y / ARENA_H) * ms;
          ctx.fillStyle = isTop ? '#facc15' : (b.isSuperBot ? '#c084fc' : '#f87171');
          ctx.beginPath();
          ctx.arc(bx, by, isTop ? 5.2 : (b.isSuperBot ? 4.2 : 2.3), 0, Math.PI * 2);
          ctx.fill();
          if (isTop) {
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.5; ctx.stroke();
          }
        });
        // オンライン他プレイヤー
        if (this.online && this.online.enabled) {
          this.online.getRemoteList('arena').forEach((rp) => {
            const isTop = (rp.id === topId);
            ctx.fillStyle = isTop ? '#facc15' : '#4ade80';
            ctx.beginPath();
            ctx.arc(mx + (rp.x / ARENA_W) * ms, my + (rp.y / ARENA_H) * ms, isTop ? 5.2 : 3.2, 0, Math.PI * 2);
            ctx.fill();
          });
        }
        // マップ宝箱ボス（点滅ダイヤ表示！）
        this.chestBosses.forEach((cb) => {
          const cx = mx + (cb.x / ARENA_W) * ms;
          const cy = my + (cb.y / ARENA_H) * ms;
          const pr = 5 + Math.sin(this.time * 8) * 1.5;
          ctx.fillStyle = cb.rank === 2 ? '#facc15' : '#e879f9';
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(cx, cy, pr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        });
        // 自分（1位なら黄色＋水色リング！）
        if (this.player && !this.isDead) {
          const px = mx + (this.player.x / ARENA_W) * ms;
          const py = my + (this.player.y / ARENA_H) * ms;
          const isMeTop = (this.player.id === topId);
          ctx.fillStyle = isMeTop ? '#facc15' : '#38bdf8';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(px, py, isMeTop ? 5.6 : 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      }
    }

    // ロビーにいるときはランキングに表示されない！（0.25秒キャッシュで軽量化！）
    getLeaderboard() {
      if (this._lbCache && this._lbCacheTime >= 0 && (this.time - this._lbCacheTime) < 0.25) {
        return this._lbCache;
      }
      const remotes = (this.online && this.online.enabled) ? this.online.getRemoteList('arena') : [];
      const all = (this.scene === 'arena' && this.player && !this.isDead)
        ? [this.player, ...remotes, ...this.bots]
        : [...remotes, ...this.bots];
      this._lbCache = all.filter(Boolean).sort((a, b) => (b.level - a.level) || ((b.totalXp || 0) - (a.totalXp || 0))).slice(0, MAX_PARTICIPANTS);
      this._lbCacheTime = this.time;
      return this._lbCache;
    }
  }

  global.TG.drawBarrelShape = drawBarrelShape;
  global.TG.drawTankArmor = drawTankArmor;
  global.TG.drawTankDeco = drawTankDeco;
  global.TG.MAX_PARTICIPANTS = MAX_PARTICIPANTS;
  global.TG.ARENA_W = ARENA_W;
  global.TG.ARENA_H = ARENA_H;
  global.TG.ARENA_WALLS = ARENA_WALLS;
  global.TG.LOBBY_ZONES = LOBBY_ZONES;
  global.TG.TankGameEngine = TankGameEngine;
})(window);
