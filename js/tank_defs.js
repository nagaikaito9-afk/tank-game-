/**
 * タンクゲーム! (Tank Game!) v1.5.5 - データ定義
 * ・Lv.150でちょうど57アップグレードポイントを全獲得 (`statPointsForLevel`)
 * ・Lv.1〜60でタンク＆砲身が比例拡大（Lv.60以上はLv.60と同じ大きさ）
 * ・クラス別スピード差（射撃/炎/氷は遅く、近接Grinderは速い）
 * ・炎（熱量＋6回火傷）/ 氷（霜量＋2秒減速）
 * ・観覧専用タンクショップ一覧＆プレイ時間ギフト9種
 */
(function (global) {
  'use strict';

  global.TG = global.TG || {};

  // 8種アップグレード（1〜8キー、初期最大7 → アップグレードショップで最大15まで解放可能！）
  const INITIAL_STAT_MAX = 7;
  const ABS_STAT_MAX = 15;
  const STAT_DEFS = [
    { id: 'damage',      key: '1', name: 'ダメージ',       icon: '⚔️', color: '#ef4444', max: INITIAL_STAT_MAX, absMax: ABS_STAT_MAX },
    { id: 'bulletHp',    key: '2', name: '弾の耐久性',     icon: '🔫', color: '#eab308', max: INITIAL_STAT_MAX, absMax: ABS_STAT_MAX },
    { id: 'bulletSpeed', key: '3', name: '弾の速度',       icon: '🔸', color: '#3b82f6', max: INITIAL_STAT_MAX, absMax: ABS_STAT_MAX },
    { id: 'reload',      key: '4', name: '発射レート',     icon: '🔄', color: '#22c55e', max: INITIAL_STAT_MAX, absMax: ABS_STAT_MAX },
    { id: 'maxHp',       key: '5', name: '最大体力',       icon: '❤️', color: '#a855f7', max: INITIAL_STAT_MAX, absMax: ABS_STAT_MAX },
    { id: 'regen',       key: '6', name: '体力再生',       icon: '💖', color: '#ec4899', max: INITIAL_STAT_MAX, absMax: ABS_STAT_MAX },
    { id: 'speed',       key: '7', name: 'タンクの速度',   icon: '👟', color: '#f97316', max: INITIAL_STAT_MAX, absMax: ABS_STAT_MAX },
    { id: 'bodyDamage',  key: '8', name: 'ボディダメージ', icon: '⚙️', color: '#38bdf8', max: INITIAL_STAT_MAX, absMax: ABS_STAT_MAX }
  ];

  // アップグレードショップ価格計算（買うごとに値段が高くなる！コインまたはダイヤで購入可）
  function upgradeCapCost(currentCap) {
    const step = Math.max(0, (currentCap || INITIAL_STAT_MAX) - INITIAL_STAT_MAX);
    return {
      coins: Math.round(250 * Math.pow(1.65, step)),
      diamonds: 1 + Math.floor(step * 1.5)
    };
  }

  // 図形（Shapes）定義：中央は大きいブロックが高確率で出現
  const SHAPE_DEFS = [
    { id: 'square',     sides: 4, radius: 16, hp: 16,   xp: 35,   coins: 1,  color: '#facc15', stroke: '#a16207', weight: 46, centerWeight: 10 },
    { id: 'triangle',   sides: 3, radius: 19, hp: 38,   xp: 100,  coins: 2,  color: '#3b82f6', stroke: '#1d4ed8', weight: 28, centerWeight: 18 },
    { id: 'pentagon',   sides: 5, radius: 26, hp: 120,  xp: 340,  coins: 5,  color: '#ef4444', stroke: '#991b1b', weight: 15, centerWeight: 32 },
    { id: 'hexagon',    sides: 6, radius: 33, hp: 250,  xp: 700,  coins: 9,  color: '#a855f7', stroke: '#6b21a8', weight: 8,  centerWeight: 24 },
    { id: 'big_penta',  sides: 5, radius: 50, hp: 920,  xp: 2600, coins: 26, color: '#ef4444', stroke: '#7f1d1d', weight: 2,  centerWeight: 10 },
    { id: 'big_hexa',   sides: 6, radius: 60, hp: 1600, xp: 4600, coins: 48, color: '#22d3ee', stroke: '#0e7490', weight: 1,  centerWeight: 6  }
  ];

  // 光るブロック（緑・赤・虹）
  const GLOW_VARIANTS = {
    green:   { id: 'green',   label: '🟢 緑の光るブロック', color: '#22c55e', stroke: '#14532d', glow: '#4ade80', hpMul: 12, xpMul: 14, coinMul: 6  },
    red:     { id: 'red',     label: '🔴 赤の光るブロック', color: '#ef4444', stroke: '#7f1d1d', glow: '#f87171', hpMul: 28, xpMul: 38, coinMul: 15 },
    rainbow: { id: 'rainbow', label: '🌈 虹色に光るブロック', color: '#facc15', stroke: '#ffffff', glow: '#38bdf8', hpMul: 65, xpMul: 110, coinMul: 40 }
  };

  // タンククラス定義（射撃/炎/氷は速度遅め、近接Grinderは速い！）
  const TANK_CLASSES = {
    basic: {
      id: 'basic', name: 'Default', tier: 0, reqLv: 1, category: '基本', color: '#38bdf8',
      desc: 'バランスの取れた基本タンク。Lv.15で7つの基本クラスへ進化！',
      trait: '特になし（万能型）',
      ratings: { dmg: 50, rate: 55, spd: 55, hp: 50, recoil: 35 },
      next: ['flame', 'double', 'scout', 'spammer', 'side', 'grinder', 'freezer', 'railgun'],
      reloadMul: 1.05, spdMul: 0.94,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 36, width: 16, dmgMul: 0.9, spdMul: 1.0, sizeMul: 0.95 }]
    },
    flame: {
      id: 'flame', name: 'Flame', tier: 1, reqLv: 15, category: '炎・氷', color: '#ef4444',
      desc: '黒い穴あきノズルから炎を放射！命中した敵に火がつき6回炎ダメージを与える。熱量ゲージが0になると攻撃力0。',
      trait: '🔥 熱量ゲージ / 6回炎上ダメージ',
      ratings: { dmg: 70, rate: 95, spd: 42, hp: 55, recoil: 15 },
      next: ['double_flame'],
      hasHeat: true,
      reloadMul: 0.22, spdMul: 0.86,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 36, width: 22, shape: 'flame', spread: 20, dmgMul: 0.45, spdMul: 0.92, sizeMul: 1.12, isFlame: true }]
    },
    double: {
      id: 'double', name: 'Double', tier: 1, reqLv: 15, category: '射撃', color: '#ef4444',
      desc: '2門の砲身から同時に弾を発射する王道の射撃クラス。移動速度はやや遅め。',
      trait: '🔫 2連同時射撃',
      ratings: { dmg: 64, rate: 60, spd: 44, hp: 54, recoil: 48 },
      next: ['triway', 'double_side'],
      reloadMul: 1.04, spdMul: 0.86,
      barrels: [
        { angleDeg: 0, offsetY: -9, len: 36, width: 13, dmgMul: 0.62, spdMul: 1.0, sizeMul: 0.86 },
        { angleDeg: 0, offsetY:  9, len: 36, width: 13, dmgMul: 0.62, spdMul: 1.0, sizeMul: 0.86 }
      ]
    },
    scout: {
      id: 'scout', name: 'Scout', tier: 1, reqLv: 15, category: '射撃', color: '#ef4444',
      desc: '長い砲身と広い視界！高弾速・高貫通の狙撃弾で遠距離から撃ち抜く。',
      trait: '🎯 広視界＆高速狙撃',
      ratings: { dmg: 78, rate: 38, spd: 48, hp: 48, recoil: 68 },
      next: ['hitman', 'seeker', 'spiker', 'buckshot', 'birdshot'],
      reloadMul: 1.38, spdMul: 0.90,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 50, width: 14, dmgMul: 1.28, spdMul: 1.42, sizeMul: 0.92 }]
    },
    spammer: {
      id: 'spammer', name: 'Spammer', tier: 1, reqLv: 15, category: '射撃', color: '#ef4444',
      desc: '広口ノズルから圧倒的な連射速度で弾幕を浴びせるマシンガン型。重量級で足は遅め。',
      trait: '⚡ 超連射マシンガン',
      ratings: { dmg: 54, rate: 92, spd: 40, hp: 54, recoil: 62 },
      next: ['eater', 'thunder', 'blaster'],
      reloadMul: 0.58, spdMul: 0.83,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 35, width: 20, shape: 'trap', spread: 14, dmgMul: 0.54, spdMul: 0.98, sizeMul: 0.86 }]
    },
    side: {
      id: 'side', name: 'Side', tier: 1, reqLv: 15, category: '射撃', color: '#ef4444',
      desc: '前後2方向へ同時射撃！挟み撃ちにも強い射撃バランス型。',
      trait: '↔️ 前後2方向射撃',
      ratings: { dmg: 60, rate: 62, spd: 48, hp: 56, recoil: 12 },
      next: ['apex', 'fourway', 'double_side'],
      reloadMul: 1.02, spdMul: 0.89,
      barrels: [
        { angleDeg: 0,   offsetY: 0, len: 36, width: 15, dmgMul: 0.78, spdMul: 1.0, sizeMul: 0.92 },
        { angleDeg: 180, offsetY: 0, len: 32, width: 15, dmgMul: 0.70, spdMul: 1.0, sizeMul: 0.88 }
      ]
    },
    grinder: {
      id: 'grinder', name: 'Grinder', tier: 1, reqLv: 15, category: '近接', color: '#ef4444',
      desc: '砲身を持たず六角形アーマーを纏う近接体当たり特化！（バランス弱体化済み）',
      trait: '🛡️ 高速移動＆体当たり1.25倍',
      ratings: { dmg: 68, rate: 0, spd: 82, hp: 74, recoil: 0 },
      next: ['shredder'],
      isGrinder: true,
      bodyDmgMul: 1.25,
      maxHpMul: 1.71,
      reloadMul: 1.0, spdMul: 0.84,
      barrels: []
    },
    freezer: {
      id: 'freezer', name: 'Freezer', tier: 1, reqLv: 15, category: '炎・氷', color: '#ef4444',
      desc: '白い冷却ノズルから冷気を放射！命中した敵の足を2秒間遅くする。霜量ゲージが0になると攻撃力0。',
      trait: '❄️ 霜量ゲージ / 2秒間減速',
      ratings: { dmg: 58, rate: 90, spd: 42, hp: 56, recoil: 15 },
      next: ['double_freezer'],
      hasFrost: true,
      reloadMul: 0.24, spdMul: 0.86,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 36, width: 18, shape: 'white', spread: 20, dmgMul: 0.42, spdMul: 0.92, sizeMul: 1.08, isFlame: true, isIce: true }]
    },

    // ===== Lv.30 進化クラス（画像準拠！） =====
    double_flame: {
      id: 'double_flame', name: 'Double Flame', tier: 2, reqLv: 30, category: '炎・氷', color: '#ef4444',
      desc: '2門の穴あき火炎放射ノズルで広範囲を一気に炎上させる上位フレイム！',
      trait: '🔥 2門火炎放射＆6回炎上',
      ratings: { dmg: 82, rate: 95, spd: 40, hp: 62, recoil: 20 },
      next: ['triple_flame'],
      hasHeat: true,
      reloadMul: 0.24, spdMul: 0.84,
      barrels: [
        { angleDeg: -8, offsetY: -9, len: 36, width: 19, shape: 'flame', spread: 18, dmgMul: 0.36, spdMul: 0.92, sizeMul: 1.05, isFlame: true },
        { angleDeg:  8, offsetY:  9, len: 36, width: 19, shape: 'flame', spread: 18, dmgMul: 0.36, spdMul: 0.92, sizeMul: 1.05, isFlame: true }
      ]
    },
    triple_flame: {
      id: 'triple_flame', name: 'Triple Flame', tier: 3, reqLv: 60, category: '炎・氷', color: '#ef4444',
      desc: '3門の火炎放射ノズルで前方を完全に焼き尽くすLv.60上位フレイム！',
      trait: '🔥🔥 3門火炎放射＆6回炎上',
      ratings: { dmg: 90, rate: 96, spd: 38, hp: 68, recoil: 24 },
      next: ['mega_flame'],
      hasHeat: true,
      maxHpMul: 1.12,
      reloadMul: 0.24, spdMul: 0.82,
      barrels: [
        { angleDeg: -12, offsetY: -10, len: 35, width: 17, shape: 'flame', spread: 16, dmgMul: 0.32, spdMul: 0.94, sizeMul: 1.04, isFlame: true },
        { angleDeg:   0, offsetY:   0, len: 40, width: 20, shape: 'flame', spread: 16, dmgMul: 0.36, spdMul: 0.96, sizeMul: 1.10, isFlame: true },
        { angleDeg:  12, offsetY:  10, len: 35, width: 17, shape: 'flame', spread: 16, dmgMul: 0.32, spdMul: 0.94, sizeMul: 1.04, isFlame: true }
      ]
    },
    mega_flame: {
      id: 'mega_flame', name: 'Mega Flame', tier: 4, reqLv: 90, category: '炎・氷', color: '#ef4444',
      shopUnlock: 'mega_flame',
      desc: '【タンクショップ解放】超巨大な1門ノズルから圧倒的な業火を噴射する究極の炎タンク！Lv.110で宝箱限定Flarebackへ進化！',
      trait: '🌋 タンクショップ解放・超巨大1門メガ火炎',
      ratings: { dmg: 98, rate: 98, spd: 36, hp: 78, recoil: 30 },
      next: ['flareback'],
      hasHeat: true,
      maxHpMul: 1.28,
      reloadMul: 0.22, spdMul: 0.80,
      barrels: [
        { angleDeg: 0, offsetY: 0, len: 48, width: 32, shape: 'flame', spread: 24, dmgMul: 0.62, spdMul: 1.02, sizeMul: 1.48, isFlame: true }
      ]
    },
    flareback: {
      id: 'flareback', name: 'Flareback', tier: 5, reqLv: 110, category: '炎・氷', color: '#f97316',
      chestUnlock: 'flareback',
      desc: '【宝箱限定 15%】Mega Flame進化！Rocketの全5門が火炎ノズルになった爆速炎タンク！後方4門はダメージ・熱量消費なしの反動推進専用で全タンク最速！',
      trait: '🧰🔥🚀 宝箱限定・後方4門反動専用ブースター（全タンク最速！）',
      ratings: { dmg: 94, rate: 98, spd: 100, hp: 82, recoil: 100 },
      next: [],
      hasHeat: true,
      maxHpMul: 1.38,
      reloadMul: 0.22, spdMul: 0.62,
      barrels: [
        { angleDeg:    0, offsetY:  0, len: 44, width: 22, shape: 'flame', spread: 20, dmgMul: 0.56, spdMul: 1.02, sizeMul: 1.24, isFlame: true, recoilMul: 1.5 },
        { angleDeg:  132, offsetY: -4, len: 34, width: 17, shape: 'flame', spread: 16, dmgMul: 0, spdMul: 0.94, sizeMul: 1.02, isFlame: true, noDamage: true, noEnergyCost: true, recoilMul: 26.0 },
        { angleDeg:  154, offsetY:  4, len: 36, width: 17, shape: 'flame', spread: 16, dmgMul: 0, spdMul: 0.94, sizeMul: 1.02, isFlame: true, noDamage: true, noEnergyCost: true, recoilMul: 26.0 },
        { angleDeg: -132, offsetY:  4, len: 34, width: 17, shape: 'flame', spread: 16, dmgMul: 0, spdMul: 0.94, sizeMul: 1.02, isFlame: true, noDamage: true, noEnergyCost: true, recoilMul: 26.0 },
        { angleDeg: -154, offsetY: -4, len: 36, width: 17, shape: 'flame', spread: 16, dmgMul: 0, spdMul: 0.94, sizeMul: 1.02, isFlame: true, noDamage: true, noEnergyCost: true, recoilMul: 26.0 }
      ]
    },
    double_freezer: {
      id: 'double_freezer', name: 'Double Freezer', tier: 2, reqLv: 30, category: '炎・氷', color: '#ef4444',
      desc: '2門の白い冷却ノズルで敵の足を完全に奪う上位フリーザー！',
      trait: '❄️ 2門冷気放射＆2秒減速',
      ratings: { dmg: 70, rate: 92, spd: 40, hp: 64, recoil: 20 },
      next: ['triple_freezer'],
      hasFrost: true,
      reloadMul: 0.25, spdMul: 0.84,
      barrels: [
        { angleDeg: -8, offsetY: -9, len: 36, width: 17, shape: 'white', spread: 18, dmgMul: 0.34, spdMul: 0.92, sizeMul: 1.04, isFlame: true, isIce: true },
        { angleDeg:  8, offsetY:  9, len: 36, width: 17, shape: 'white', spread: 18, dmgMul: 0.34, spdMul: 0.92, sizeMul: 1.04, isFlame: true, isIce: true }
      ]
    },
    triple_freezer: {
      id: 'triple_freezer', name: 'Triple Freezer', tier: 3, reqLv: 60, category: '炎・氷', color: '#ef4444',
      desc: '3門の冷却ノズルで周囲一帯を極寒の世界へ変えるLv.60上位フリーザー！',
      trait: '❄️❄️ 3門極寒冷気＆2秒減速',
      ratings: { dmg: 80, rate: 94, spd: 38, hp: 70, recoil: 24 },
      next: ['mega_freezer'],
      hasFrost: true,
      maxHpMul: 1.14,
      reloadMul: 0.25, spdMul: 0.82,
      barrels: [
        { angleDeg: -12, offsetY: -10, len: 35, width: 16, shape: 'white', spread: 16, dmgMul: 0.30, spdMul: 0.94, sizeMul: 1.02, isFlame: true, isIce: true },
        { angleDeg:   0, offsetY:   0, len: 40, width: 19, shape: 'white', spread: 16, dmgMul: 0.34, spdMul: 0.96, sizeMul: 1.08, isFlame: true, isIce: true },
        { angleDeg:  12, offsetY:  10, len: 35, width: 16, shape: 'white', spread: 16, dmgMul: 0.30, spdMul: 0.94, sizeMul: 1.02, isFlame: true, isIce: true }
      ]
    },
    mega_freezer: {
      id: 'mega_freezer', name: 'Mega Freezer', tier: 4, reqLv: 90, category: '炎・氷', color: '#ef4444',
      shopUnlock: 'mega_freezer',
      desc: '【タンクショップ解放】超巨大な1門冷却ノズルで戦場を凍てつかせる究極の氷タンク！Lv.110で宝箱限定Blizzardへ進化！',
      trait: '🧊 タンクショップ解放・超巨大1門メガ冷気',
      ratings: { dmg: 90, rate: 96, spd: 36, hp: 82, recoil: 30 },
      next: ['blizzard'],
      hasFrost: true,
      maxHpMul: 1.32,
      reloadMul: 0.23, spdMul: 0.80,
      barrels: [
        { angleDeg: 0, offsetY: 0, len: 48, width: 32, shape: 'white', spread: 24, dmgMul: 0.58, spdMul: 1.02, sizeMul: 1.46, isFlame: true, isIce: true }
      ]
    },
    blizzard: {
      id: 'blizzard', name: 'Blizzard', tier: 5, reqLv: 110, category: '炎・氷', color: '#38bdf8',
      chestUnlock: 'blizzard',
      desc: '【宝箱限定 50%】Mega Freezer進化！均一サイズの3方向広範囲冷却ノズル＆全周囲冷気防壁でノズル間への弾も完全シャットアウト！',
      trait: '🧰❄️ 宝箱限定・均一3方向大範囲＆全周囲弾防御ブリザード',
      ratings: { dmg: 94, rate: 96, spd: 42, hp: 88, recoil: 18 },
      next: [],
      hasFrost: true,
      hasFrostShield360: true,
      maxHpMul: 1.42,
      reloadMul: 0.23, spdMul: 0.78,
      barrels: [
        { angleDeg:    0, offsetY: 0, len: 44, width: 24, shape: 'white', spread: 28, dmgMul: 0.44, spdMul: 1.24, sizeMul: 1.38, isFlame: true, isIce: true },
        { angleDeg:  120, offsetY: 0, len: 44, width: 24, shape: 'white', spread: 28, dmgMul: 0.44, spdMul: 1.24, sizeMul: 1.38, isFlame: true, isIce: true },
        { angleDeg: -120, offsetY: 0, len: 44, width: 24, shape: 'white', spread: 28, dmgMul: 0.44, spdMul: 1.24, sizeMul: 1.38, isFlame: true, isIce: true }
      ]
    },
    shredder: {
      id: 'shredder', name: 'Shredder', tier: 2, reqLv: 30, category: '近接', color: '#ef4444',
      desc: 'Grinderの強化進化！鋭い大型六角アーマーで敵を押し切る近接型！',
      trait: '🛡️ 高速近接＆体当たり1.75倍',
      ratings: { dmg: 80, rate: 0, spd: 88, hp: 84, recoil: 0 },
      next: ['fuse', 'sharp'],
      isGrinder: true,
      isShredder: true,
      bodyDmgMul: 1.75,
      maxHpMul: 1.98,
      reloadMul: 1.0, spdMul: 0.885,
      barrels: []
    },
    triway: {
      id: 'triway', name: 'Triway', tier: 2, reqLv: 30, category: '射撃', color: '#ef4444',
      desc: '前方3方向へ扇状に弾幕を展開するダブル上位クラス！',
      trait: '🔫 3方向扇状射撃',
      ratings: { dmg: 72, rate: 62, spd: 44, hp: 56, recoil: 58 },
      next: ['triple', 'fiveway'],
      reloadMul: 1.04, spdMul: 0.85,
      barrels: [
        { angleDeg: -22, offsetY: 0, len: 34, width: 13, dmgMul: 0.58, spdMul: 0.98, sizeMul: 0.84 },
        { angleDeg:   0, offsetY: 0, len: 38, width: 14, dmgMul: 0.64, spdMul: 1.02, sizeMul: 0.88 },
        { angleDeg:  22, offsetY: 0, len: 34, width: 13, dmgMul: 0.58, spdMul: 0.98, sizeMul: 0.84 }
      ]
    },
    double_side: {
      id: 'double_side', name: 'Double Side', tier: 2, reqLv: 30, category: '射撃', color: '#ef4444',
      desc: '前方2門＋後方2門の計4門砲身で全方位の戦闘をこなす！',
      trait: '↔️ 前後2連×2 同時射撃',
      ratings: { dmg: 74, rate: 62, spd: 46, hp: 58, recoil: 15 },
      next: ['tridouble'],
      reloadMul: 1.04, spdMul: 0.87,
      barrels: [
        { angleDeg:   0, offsetY: -8, len: 36, width: 12, dmgMul: 0.58, spdMul: 1.0, sizeMul: 0.84 },
        { angleDeg:   0, offsetY:  8, len: 36, width: 12, dmgMul: 0.58, spdMul: 1.0, sizeMul: 0.84 },
        { angleDeg: 180, offsetY: -8, len: 32, width: 12, dmgMul: 0.52, spdMul: 1.0, sizeMul: 0.82 },
        { angleDeg: 180, offsetY:  8, len: 32, width: 12, dmgMul: 0.52, spdMul: 1.0, sizeMul: 0.82 }
      ]
    },
    apex: {
      id: 'apex', name: 'Apex', tier: 2, reqLv: 30, category: '射撃', color: '#ef4444',
      desc: '前方主砲＋後方2門の超強力推進砲！3倍に強化された強烈な反動で超高速突撃＆離脱！',
      trait: '🚀 超高反動ブースター推進（反動3倍）',
      ratings: { dmg: 70, rate: 66, spd: 86, hp: 58, recoil: 99 },
      next: ['guardian', 'orbitron_jr'],
      reloadMul: 0.98, spdMul: 1.06,
      barrels: [
        { angleDeg:   0, offsetY: 0, len: 38, width: 15, dmgMul: 0.86, spdMul: 1.06, sizeMul: 0.92, recoilMul: 3.0 },
        { angleDeg: 145, offsetY: 0, len: 30, width: 13, dmgMul: 0.50, spdMul: 0.96, sizeMul: 0.82, recoilMul: 6.6 },
        { angleDeg: 215, offsetY: 0, len: 30, width: 13, dmgMul: 0.50, spdMul: 0.96, sizeMul: 0.82, recoilMul: 6.6 }
      ]
    },
    fourway: {
      id: 'fourway', name: 'Fourway', tier: 2, reqLv: 30, category: '射撃', color: '#ef4444',
      desc: '前後左右の4方向へ同時射撃！囲まれても戦える十字砲台！',
      trait: '➕ 4方向十字射撃',
      ratings: { dmg: 70, rate: 60, spd: 46, hp: 58, recoil: 5 },
      next: ['eightway'],
      reloadMul: 1.08, spdMul: 0.86,
      barrels: [0, 90, 180, 270].map((a) => ({
        angleDeg: a, offsetY: 0, len: 35, width: 14, dmgMul: 0.64, spdMul: 1.0, sizeMul: 0.86
      }))
    },
    hitman: {
      id: 'hitman', name: 'Hitman', tier: 2, reqLv: 30, category: '射撃', color: '#ef4444',
      isSniper: true,
      desc: 'Scoutの直系狙撃上位！極長砲身から一撃必殺級の超高速貫通弾！Lv.42でAce / Shadowへ進化！',
      trait: '🎯 超長射程＆高貫通スナイパー',
      ratings: { dmg: 88, rate: 34, spd: 48, hp: 48, recoil: 76 },
      next: ['ace', 'shadow'],
      reloadMul: 1.56, spdMul: 0.89,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 60, width: 15, dmgMul: 1.95, spdMul: 1.72, sizeMul: 1.02 }]
    },
    ace: {
      id: 'ace', name: 'Ace', tier: 3, reqLv: 42, category: '射撃', color: '#ef4444',
      isSniper: true,
      wideVision: true,
      desc: 'Hitmanの双眼鏡(Binoculars)広視界進化！超長射程と圧倒的な視野で戦場を見渡すエース狙撃手！',
      trait: '🔭🎯 双眼鏡広視界スナイパー',
      ratings: { dmg: 90, rate: 38, spd: 48, hp: 52, recoil: 78 },
      next: ['watcher', 'mammoth', 'rangespiker'],
      reloadMul: 1.48, spdMul: 0.89,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 62, width: 16, dmgMul: 2.05, spdMul: 1.78, sizeMul: 1.04 }]
    },
    shadow: {
      id: 'shadow', name: 'Shadow', tier: 3, reqLv: 42, category: '射撃', color: '#ef4444',
      isSniper: true,
      hasCloak: true,
      desc: 'Hitmanのステルス(Cloak)進化！静止すると半透明に溶け込み、死角から一撃必殺の狙撃を放つ暗殺者！',
      trait: '👻🎯 クローク潜伏スナイパー',
      ratings: { dmg: 92, rate: 36, spd: 50, hp: 50, recoil: 76 },
      next: ['intruder', 'mammoth', 'rangespiker'],
      reloadMul: 1.50, spdMul: 0.90,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 62, width: 16, dmgMul: 2.10, spdMul: 1.78, sizeMul: 1.04 }]
    },
    watcher: {
      id: 'watcher', name: 'Watcher', tier: 4, reqLv: 80, category: '射撃', color: '#ef4444',
      isSniper: true,
      wideVision: true,
      decoStyle: 'binoculars',
      desc: 'Aceの直系上位！大型双眼鏡スコープと高精度長砲身で敵を逃さず狙い撃つ監視者！Lv.110/150で5系統へ分岐！',
      trait: '🔭🎯 精密大型双眼鏡＆超高速狙撃',
      ratings: { dmg: 94, rate: 42, spd: 48, hp: 60, recoil: 80 },
      next: ['suppressor', 'agent', 'hypershot', 'helix', 'gamma'],
      maxHpMul: 1.12,
      reloadMul: 1.42, spdMul: 0.88,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 64, width: 16, dmgMul: 2.25, spdMul: 1.84, sizeMul: 1.06 }]
    },
    intruder: {
      id: 'intruder', name: 'Intruder', tier: 4, reqLv: 80, category: '射撃', color: '#ef4444',
      isSniper: true,
      hasCloak: true,
      desc: 'Shadowの重装ステルス上位！装甲フード付き狙撃砲で姿を消したまま高威力弾を撃ち抜く！',
      trait: '👻🎯 重装クローク潜伏スナイパー',
      ratings: { dmg: 96, rate: 40, spd: 50, hp: 62, recoil: 82 },
      next: ['suppressor', 'hypershot', 'elite', 'helix', 'gamma'],
      maxHpMul: 1.14,
      reloadMul: 1.44, spdMul: 0.89,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 64, width: 17, shape: 'collar', dmgMul: 2.30, spdMul: 1.84, sizeMul: 1.08 }]
    },
    mammoth: {
      id: 'mammoth', name: 'Mammoth', tier: 4, reqLv: 80, category: '射撃', color: '#ef4444',
      isSniper: true,
      wideVision: true,
      decoStyle: 'mammoth_tusks',
      desc: 'Ace / ShadowからLv.80で進化！2本の巨大な白い牙を備えた超重量級マンモス狙撃砲！',
      trait: '🦣🎯 巨大白牙・超重量マンモス狙撃砲',
      ratings: { dmg: 98, rate: 30, spd: 42, hp: 80, recoil: 92 },
      next: [],
      maxHpMul: 1.32,
      reloadMul: 1.74, spdMul: 0.82,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 64, width: 22, shape: 'collar', dmgMul: 2.65, spdMul: 1.66, sizeMul: 1.32, recoilMul: 2.4 }]
    },
    rangespiker: {
      id: 'rangespiker', name: 'Rangespiker', tier: 4, reqLv: 80, category: '射撃', color: '#ef4444',
      isSniper: true,
      wideVision: true,
      desc: 'Ace / Shadow / SpikerからLv.80で進化！長射程カラー付きスパイカー砲で遠距離へ高威力ブロックを飛ばす！',
      trait: '🎯🧱 スナイパー×スパイカー長距離トラップ砲',
      ratings: { dmg: 92, rate: 28, spd: 45, hp: 70, recoil: 68 },
      next: ['striker'],
      trapLife: 9.0,
      maxHpMul: 1.18,
      reloadMul: 2.25, spdMul: 0.85,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 56, width: 21, shape: 'trap', isTrapBlock: true, dmgMul: 1.38, spdMul: 1.24, sizeMul: 1.36 }]
    },
    striker: {
      id: 'striker', name: 'Striker', tier: 5, reqLv: 110, category: '射撃', color: '#ef4444',
      isSniper: true,
      wideVision: true,
      desc: 'Rangespikerの2連上位！長射程2門スパイカー砲から高速・高威力のブロックを2発同時に遠投する！',
      trait: '🎯🧱🧱 2連長射程ストライカートラップ砲',
      ratings: { dmg: 98, rate: 30, spd: 44, hp: 78, recoil: 74 },
      next: [],
      trapLife: 8.5,
      maxHpMul: 1.28,
      reloadMul: 2.15, spdMul: 0.84,
      barrels: [
        { angleDeg: 0, offsetY: -11, len: 58, width: 18, shape: 'trap', isTrapBlock: true, dmgMul: 1.05, spdMul: 1.28, sizeMul: 1.26 },
        { angleDeg: 0, offsetY:  11, len: 58, width: 18, shape: 'trap', isTrapBlock: true, dmgMul: 1.05, spdMul: 1.28, sizeMul: 1.26 }
      ]
    },
    suppressor: {
      id: 'suppressor', name: 'Suppressor', tier: 5, reqLv: 110, category: '射撃', color: '#ef4444',
      isSniper: true,
      wideVision: true,
      hasCloak: true,
      desc: 'Watcher / IntruderからLv.110で進化！超静音大型サプレッサーで反動を極限まで抑えた高速連射狙撃砲！',
      trait: '🔇🎯 超低反動・高速連射サプレッサー',
      ratings: { dmg: 94, rate: 58, spd: 48, hp: 70, recoil: 20 },
      next: [],
      maxHpMul: 1.20,
      reloadMul: 1.05, spdMul: 0.88,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 62, width: 21, shape: 'collar', dmgMul: 1.95, spdMul: 1.88, sizeMul: 1.08, recoilMul: 0.35 }]
    },
    agent: {
      id: 'agent', name: 'Agent', tier: 5, reqLv: 110, category: 'ユニーク', color: '#ef4444',
      isSniper: true,
      wideVision: true,
      questUnlock: 'agent',
      decoStyle: 'binoculars',
      desc: '【クエスト解放】スナイパー125体＋Watcher75体撃破で解放！漆黒のタクティカル双眼鏡狙撃砲で敵を確実に仕留める特務エージェント！',
      trait: '🕵️🔭 クエスト解放・漆黒タクティカルエージェント',
      ratings: { dmg: 98, rate: 52, spd: 52, hp: 74, recoil: 74 },
      next: [],
      maxHpMul: 1.24,
      reloadMul: 1.12, spdMul: 0.91,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 66, width: 19, shape: 'rail', dmgMul: 2.40, spdMul: 1.96, sizeMul: 1.12, recoilMul: 1.6 }]
    },
    hypershot: {
      id: 'hypershot', name: 'Hypershot', tier: 5, reqLv: 110, category: 'ユニーク', color: '#ef4444',
      isSniper: true,
      wideVision: true,
      questUnlock: 'hypershot',
      desc: '【クエスト解放】スナイパー175体＋スナイパー対決25体撃破で解放！超高速・超貫通ハイパーショット砲！Lv.130でDoomshotへ進化！',
      trait: '⚡🎯 クエスト解放・超高速ハイパーショット',
      ratings: { dmg: 100, rate: 48, spd: 48, hp: 72, recoil: 86 },
      next: ['doomshot'],
      maxHpMul: 1.22,
      reloadMul: 1.20, spdMul: 0.88,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 68, width: 20, shape: 'collar', dmgMul: 2.55, spdMul: 2.02, sizeMul: 1.14, recoilMul: 2.2 }]
    },
    doomshot: {
      id: 'doomshot', name: 'Doomshot', tier: 6, reqLv: 130, category: 'ユニーク', color: '#ef4444',
      isSniper: true,
      wideVision: true,
      questUnlock: 'doomshot',
      desc: '【クエスト解放】Hypershotの究極進化！多段リング冷却砲身から戦場を貫く破滅級ドゥームショットを放つ！',
      trait: '💀🎯 クエスト解放・破滅級ドゥームショット',
      ratings: { dmg: 100, rate: 44, spd: 46, hp: 80, recoil: 96 },
      next: [],
      maxHpMul: 1.32,
      reloadMul: 1.28, spdMul: 0.86,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 72, width: 24, shape: 'ribbed', dmgMul: 3.10, spdMul: 2.12, sizeMul: 1.28, recoilMul: 3.0 }]
    },
    elite: {
      id: 'elite', name: 'Elite', tier: 5, reqLv: 110, category: '射撃', color: '#ef4444',
      isSniper: true,
      wideVision: true,
      hasCloak: true,
      desc: 'IntruderからLv.110で進化！段付き精密バレル＆ステルス装甲を備えた精鋭エリートスナイパー！',
      trait: '🎖️👻 精密段付きバレル＆クロークエリート',
      ratings: { dmg: 98, rate: 46, spd: 50, hp: 70, recoil: 80 },
      next: [],
      maxHpMul: 1.22,
      reloadMul: 1.22, spdMul: 0.90,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 68, width: 18, shape: 'step3', dmgMul: 2.45, spdMul: 1.98, sizeMul: 1.10 }]
    },
    helix: {
      id: 'helix', name: 'Helix', tier: 5, reqLv: 110, category: '射撃', color: '#ef4444',
      isSniper: true,
      wideVision: true,
      desc: 'Watcher / IntruderからLv.110で進化！真紅のヘリックス装甲砲から二重螺旋のように交差する2発の超高速狙撃弾を同時発射！',
      trait: '🧬🎯 二重螺旋交差・超高速ヘリックス狙撃',
      ratings: { dmg: 98, rate: 46, spd: 48, hp: 74, recoil: 82 },
      next: [],
      maxHpMul: 1.24,
      reloadMul: 1.24, spdMul: 0.88,
      barrels: [
        { angleDeg: -10, offsetY: -6, len: 60, width: 16, shape: 'rail_red', dmgMul: 1.48, spdMul: 1.88, sizeMul: 1.02, isCrossOrbit: true, crossSign: -1 },
        { angleDeg:  10, offsetY:  6, len: 60, width: 16, shape: 'rail_red', dmgMul: 1.48, spdMul: 1.88, sizeMul: 1.02, isCrossOrbit: true, crossSign:  1 }
      ]
    },
    gamma: {
      id: 'gamma', name: 'Gamma', tier: 7, reqLv: 150, category: '射撃', color: '#ef4444',
      isSniper: true,
      wideVision: true,
      desc: 'Watcher / IntruderからLv.150で到達するスナイパー系統の頂点！漆黒＆黄金リング砲身から光速のガンマ狙撃弾を放つ！',
      trait: '☢️👑 Lv.150最終進化・光速ガンマスナイパー',
      ratings: { dmg: 100, rate: 56, spd: 50, hp: 86, recoil: 90 },
      next: [],
      maxHpMul: 1.38,
      reloadMul: 1.06, spdMul: 0.89,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 74, width: 22, shape: 'collar', dmgMul: 3.25, spdMul: 2.25, sizeMul: 1.26, recoilMul: 2.6 }]
    },
    seeker: {
      id: 'seeker', name: 'Seeker', tier: 2, reqLv: 30, category: '射撃', color: '#ef4444',
      desc: '段付き砲身から緩やかに追尾する小型ホーミング弾を2発同時発射！（弱体化調整済み）',
      trait: '🧭 2発緩追尾ホーミング弾',
      ratings: { dmg: 52, rate: 36, spd: 48, hp: 48, recoil: 54 },
      next: ['tracker'],
      reloadMul: 1.62, spdMul: 0.88,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 48, width: 16, shape: 'step', pellets: 2, spread: 12, dmgMul: 0.56, spdMul: 1.18, sizeMul: 0.84, isHoming: true }]
    },
    tracker: {
      id: 'tracker', name: 'Tracker', tier: 3, reqLv: 42, category: '射撃', color: '#ef4444',
      desc: 'Seekerの上位！双眼鏡（Binoculars）の超広視界と長射程段付き砲身で遠くの敵を確実に捕捉！',
      trait: '🔭 双眼鏡広視界＆長射程ホーミング狙撃',
      ratings: { dmg: 76, rate: 42, spd: 48, hp: 56, recoil: 62 },
      next: ['burst', 'hunter'],
      wideVision: true,
      reloadMul: 1.44, spdMul: 0.88,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 54, width: 17, shape: 'step', dmgMul: 1.38, spdMul: 1.48, sizeMul: 0.94, isHoming: true }]
    },
    burst: {
      id: 'burst', name: 'Burst', tier: 4, reqLv: 80, category: '射撃', color: '#ef4444',
      desc: 'Trackerの2連上位！暗鉄カラー付きの2門誘導砲から交互に高威力ホーミング弾を連射！',
      trait: '🔭💥 2門交互ホーミングバースト＆広視界',
      ratings: { dmg: 88, rate: 58, spd: 46, hp: 66, recoil: 70 },
      next: [],
      wideVision: true,
      maxHpMul: 1.18,
      reloadMul: 1.24, spdMul: 0.86,
      barrels: [
        { angleDeg: -5, offsetY: -10, len: 50, width: 15, shape: 'collar', dmgMul: 1.05, spdMul: 1.46, sizeMul: 0.90, isHoming: true },
        { angleDeg:  5, offsetY:  10, len: 50, width: 15, shape: 'collar', dmgMul: 1.05, spdMul: 1.46, sizeMul: 0.90, isHoming: true }
      ]
    },
    hunter: {
      id: 'hunter', name: 'Hunter', tier: 4, reqLv: 80, category: '射撃', color: '#ef4444',
      desc: 'Trackerの極限狙撃上位！リング付き精密段付き砲身から一撃必殺級の超高速誘導弾を撃ち抜く！',
      trait: '🎯🔭 超高速・超威力ハンター誘導スナイパー',
      ratings: { dmg: 98, rate: 34, spd: 48, hp: 62, recoil: 82 },
      next: [],
      wideVision: true,
      maxHpMul: 1.14,
      reloadMul: 1.62, spdMul: 0.87,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 62, width: 17, shape: 'step3', dmgMul: 2.15, spdMul: 1.72, sizeMul: 1.08, isHoming: true, recoilMul: 2.0 }]
    },
    spiker: {
      id: 'spiker', name: 'Spiker', tier: 2, reqLv: 30, category: '射撃', color: '#ef4444',
      desc: '幅広の角型発射口から10秒間その場に残るトラップブロックを設置！（攻撃力1.3倍強化！）',
      trait: '🧱 10秒持続トラップブロック',
      ratings: { dmg: 68, rate: 22, spd: 46, hp: 58, recoil: 54 },
      next: ['double_spiker', 'mega_spiker', 'triple_spiker', 'side_spiker', 'rangespiker'],
      trapLife: 10.0,
      reloadMul: 2.88, spdMul: 0.87,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 40, width: 22, shape: 'trap', isTrapBlock: true, dmgMul: 0.975, spdMul: 0.72, sizeMul: 1.38 }]
    },
    double_spiker: {
      id: 'double_spiker', name: 'Double Spiker', tier: 3, reqLv: 42, category: '射撃', color: '#ef4444',
      desc: 'Spikerの2連進化！前方の2門発射口から同時にトラップブロックを展開（攻撃力はSpikerの2/3）！',
      trait: '🧱🧱 2門トラップブロック同時展開',
      ratings: { dmg: 74, rate: 22, spd: 44, hp: 62, recoil: 58 },
      next: ['powerhouse'],
      trapLife: 9.0,
      reloadMul: 2.88, spdMul: 0.85,
      barrels: [
        { angleDeg: 0, offsetY: -11, len: 40, width: 18, shape: 'trap', isTrapBlock: true, dmgMul: 0.65, spdMul: 0.72, sizeMul: 1.24 },
        { angleDeg: 0, offsetY:  11, len: 40, width: 18, shape: 'trap', isTrapBlock: true, dmgMul: 0.65, spdMul: 0.72, sizeMul: 1.24 }
      ]
    },
    powerhouse: {
      id: 'powerhouse', name: 'Powerhouse', tier: 4, reqLv: 60, category: '射撃', color: '#ef4444',
      desc: 'Double Spikerの上位！前方2門の重装甲カラー砲＋後方1門のトラップスパイカーを併せ持つハイブリッド！',
      trait: '🔫🧱 前2門シューター＋後1門スパイカー',
      ratings: { dmg: 84, rate: 56, spd: 45, hp: 70, recoil: 62 },
      next: ['tundra', 'gladiator'],
      trapLife: 8.0,
      maxHpMul: 1.18,
      reloadMul: 1.18, spdMul: 0.85,
      barrels: [
        { angleDeg:   0, offsetY: -9, len: 42, width: 14, shape: 'collar', dmgMul: 0.82, spdMul: 1.08, sizeMul: 0.92 },
        { angleDeg:   0, offsetY:  9, len: 42, width: 14, shape: 'collar', dmgMul: 0.82, spdMul: 1.08, sizeMul: 0.92 },
        { angleDeg: 180, offsetY:  0, len: 36, width: 20, shape: 'trap', isTrapBlock: true, dmgMul: 0.78, spdMul: 0.72, sizeMul: 1.24 }
      ]
    },
    tundra: {
      id: 'tundra', name: 'Tundra', tier: 5, reqLv: 110, category: '射撃', color: '#ef4444',
      desc: 'Powerhouseの上位！前方2門の長砲身シューター＋後方3門の扇状トラップスパイカーで戦場を制圧！',
      trait: '❄️🔫🧱 前2門長砲＋後3門スパイカー',
      ratings: { dmg: 92, rate: 60, spd: 44, hp: 78, recoil: 66 },
      next: ['hi_tundra', 'whiplash'],
      trapLife: 7.5,
      maxHpMul: 1.28,
      reloadMul: 1.08, spdMul: 0.84,
      barrels: [
        { angleDeg:    0, offsetY: -10, len: 46, width: 15, dmgMul: 0.88, spdMul: 1.12, sizeMul: 0.96 },
        { angleDeg:    0, offsetY:  10, len: 46, width: 15, dmgMul: 0.88, spdMul: 1.12, sizeMul: 0.96 },
        { angleDeg:  155, offsetY:   0, len: 35, width: 18, shape: 'trap', isTrapBlock: true, dmgMul: 0.68, spdMul: 0.70, sizeMul: 1.18 },
        { angleDeg:  180, offsetY:   0, len: 38, width: 19, shape: 'trap', isTrapBlock: true, dmgMul: 0.74, spdMul: 0.72, sizeMul: 1.24 },
        { angleDeg: -155, offsetY:   0, len: 35, width: 18, shape: 'trap', isTrapBlock: true, dmgMul: 0.68, spdMul: 0.70, sizeMul: 1.18 }
      ]
    },
    gladiator: {
      id: 'gladiator', name: 'Gladiator', tier: 5, reqLv: 110, category: '射撃', color: '#ef4444',
      desc: 'Powerhouseの重装上位！前方2門の重装甲カラー砲＋後方3門スパイカーで正面決戦に無敵の強さ！',
      trait: '⚔️🧱 重装前2門カラー砲＋後3門スパイカー',
      ratings: { dmg: 94, rate: 56, spd: 43, hp: 84, recoil: 70 },
      next: ['emperor'],
      trapLife: 8.0,
      maxHpMul: 1.36,
      reloadMul: 1.14, spdMul: 0.83,
      barrels: [
        { angleDeg:    0, offsetY: -11, len: 48, width: 16, shape: 'collar', dmgMul: 0.96, spdMul: 1.14, sizeMul: 1.00 },
        { angleDeg:    0, offsetY:  11, len: 48, width: 16, shape: 'collar', dmgMul: 0.96, spdMul: 1.14, sizeMul: 1.00 },
        { angleDeg:  155, offsetY:   0, len: 36, width: 18, shape: 'trap', isTrapBlock: true, dmgMul: 0.70, spdMul: 0.70, sizeMul: 1.20 },
        { angleDeg:  180, offsetY:   0, len: 38, width: 20, shape: 'trap', isTrapBlock: true, dmgMul: 0.76, spdMul: 0.72, sizeMul: 1.24 },
        { angleDeg: -155, offsetY:   0, len: 36, width: 18, shape: 'trap', isTrapBlock: true, dmgMul: 0.70, spdMul: 0.70, sizeMul: 1.20 }
      ]
    },
    hi_tundra: {
      id: 'hi_tundra', name: 'Hi-Tundra', tier: 6, reqLv: 130, category: 'ユニーク', color: '#38bdf8',
      questUnlock: 'hi_tundra',
      desc: '【クエスト解放】ツンドラ200体撃破で解放！強化装甲2連重砲＋後方3門強化スパイカーの究極ツンドラ！',
      trait: '❄️👑 クエスト解放・重装ハイツンドラ',
      ratings: { dmg: 98, rate: 64, spd: 44, hp: 90, recoil: 72 },
      next: [],
      trapLife: 7.0,
      maxHpMul: 1.44,
      reloadMul: 0.98, spdMul: 0.84,
      barrels: [
        { angleDeg:    0, offsetY: -11, len: 50, width: 17, shape: 'collar', dmgMul: 1.02, spdMul: 1.18, sizeMul: 1.04 },
        { angleDeg:    0, offsetY:  11, len: 50, width: 17, shape: 'collar', dmgMul: 1.02, spdMul: 1.18, sizeMul: 1.04 },
        { angleDeg:  152, offsetY:   0, len: 38, width: 19, shape: 'trap', isTrapBlock: true, dmgMul: 0.76, spdMul: 0.72, sizeMul: 1.24 },
        { angleDeg:  180, offsetY:   0, len: 42, width: 21, shape: 'trap', isTrapBlock: true, dmgMul: 0.84, spdMul: 0.74, sizeMul: 1.30 },
        { angleDeg: -152, offsetY:   0, len: 38, width: 19, shape: 'trap', isTrapBlock: true, dmgMul: 0.76, spdMul: 0.72, sizeMul: 1.24 }
      ]
    },
    whiplash: {
      id: 'whiplash', name: 'Whiplash', tier: 6, reqLv: 130, category: 'ユニーク', color: '#c084fc',
      chestUnlock: 'whiplash',
      armorStyle: 'twinblast',
      desc: '【宝箱限定 35%】Tundra進化！前方2連重砲＋後方トラップ＋右下/左下から横を回り込んで消滅直前に1度だけ中央で交差する鞭カーブ弾！',
      trait: '🧰⚡ 宝箱限定・回り込み1回交差ウィップラッシュ弾',
      ratings: { dmg: 98, rate: 78, spd: 48, hp: 88, recoil: 76 },
      next: [],
      trapLife: 6.5,
      maxHpMul: 1.42,
      reloadMul: 0.82, spdMul: 0.88,
      barrels: [
        { angleDeg:    0, offsetY: -11, len: 50, width: 17, shape: 'collar', dmgMul: 0.96, spdMul: 1.22, sizeMul: 1.00 },
        { angleDeg:    0, offsetY:  11, len: 50, width: 17, shape: 'collar', dmgMul: 0.96, spdMul: 1.22, sizeMul: 1.00 },
        { angleDeg:  140, offsetY:   0, len: 36, width: 14, dmgMul: 0.78, spdMul: 1.18, sizeMul: 0.94, isWhiplashCurve: true, curveSign:  1 },
        { angleDeg:  180, offsetY:   0, len: 40, width: 20, shape: 'trap', isTrapBlock: true, dmgMul: 0.80, spdMul: 0.74, sizeMul: 1.26 },
        { angleDeg: -140, offsetY:   0, len: 36, width: 14, dmgMul: 0.78, spdMul: 1.18, sizeMul: 0.94, isWhiplashCurve: true, curveSign: -1 }
      ]
    },
    emperor: {
      id: 'emperor', name: 'Emperor', tier: 6, reqLv: 130, category: 'ユニーク', color: '#38bdf8',
      questUnlock: 'emperor',
      armorStyle: 'blast',
      desc: '【クエスト解放】グラディエーター200体撃破で解放！皇帝の重装2連砲＋後方4門鉄壁スパイカー！',
      trait: '👑⚔️ クエスト解放・皇帝エンペラー',
      ratings: { dmg: 100, rate: 60, spd: 42, hp: 96, recoil: 74 },
      next: [],
      trapLife: 7.5,
      maxHpMul: 1.56,
      reloadMul: 1.04, spdMul: 0.82,
      barrels: [
        { angleDeg:    0, offsetY: -12, len: 52, width: 18, shape: 'collar', dmgMul: 1.08, spdMul: 1.18, sizeMul: 1.06 },
        { angleDeg:    0, offsetY:  12, len: 52, width: 18, shape: 'collar', dmgMul: 1.08, spdMul: 1.18, sizeMul: 1.06 },
        { angleDeg:  142, offsetY:   0, len: 36, width: 17, shape: 'trap', isTrapBlock: true, dmgMul: 0.70, spdMul: 0.70, sizeMul: 1.18 },
        { angleDeg:  166, offsetY:   0, len: 40, width: 18, shape: 'trap', isTrapBlock: true, dmgMul: 0.76, spdMul: 0.72, sizeMul: 1.24 },
        { angleDeg: -166, offsetY:   0, len: 40, width: 18, shape: 'trap', isTrapBlock: true, dmgMul: 0.76, spdMul: 0.72, sizeMul: 1.24 },
        { angleDeg: -142, offsetY:   0, len: 36, width: 17, shape: 'trap', isTrapBlock: true, dmgMul: 0.70, spdMul: 0.70, sizeMul: 1.18 }
      ]
    },
    mega_spiker: {
      id: 'mega_spiker', name: 'Mega Spiker', tier: 4, reqLv: 60, category: '射撃', color: '#ef4444',
      desc: '超大型トラップ発射口を搭載！発射速度はSpikerの1/2だが、攻撃力1.5倍の巨大ブロックを設置！',
      trait: '🏰 巨大トラップブロック（攻撃力1.5倍）',
      ratings: { dmg: 94, rate: 12, spd: 42, hp: 70, recoil: 74 },
      next: [],
      trapLife: 14.0,
      maxHpMul: 1.18,
      reloadMul: 5.76, spdMul: 0.83,
      barrels: [
        { angleDeg: 0, offsetY: 0, len: 48, width: 32, shape: 'trap', isTrapBlock: true, dmgMul: 1.46, spdMul: 0.68, sizeMul: 1.85, recoilMul: 1.8 }
      ]
    },
    triple_spiker: {
      id: 'triple_spiker', name: 'Triple Spiker', tier: 3, reqLv: 42, category: '射撃', color: '#ef4444',
      desc: '前・右下・左下の3方向へトラップブロックを展開（攻撃力はSpikerの1/2）！Lv.60でAll Spiker / Hybridへ進化！',
      trait: '🔺 3方向（前・右下・左下）トラップ展開',
      ratings: { dmg: 70, rate: 22, spd: 45, hp: 64, recoil: 20 },
      next: ['all_spiker', 'hybrid'],
      trapLife: 8.5,
      reloadMul: 2.88, spdMul: 0.85,
      barrels: [
        { angleDeg:   0, offsetY: 0, len: 38, width: 19, shape: 'trap', isTrapBlock: true, dmgMul: 0.49, spdMul: 0.72, sizeMul: 1.24 },
        { angleDeg: 120, offsetY: 0, len: 38, width: 19, shape: 'trap', isTrapBlock: true, dmgMul: 0.49, spdMul: 0.72, sizeMul: 1.24 },
        { angleDeg: 240, offsetY: 0, len: 38, width: 19, shape: 'trap', isTrapBlock: true, dmgMul: 0.49, spdMul: 0.72, sizeMul: 1.24 }
      ]
    },
    all_spiker: {
      id: 'all_spiker', name: 'All Spiker', tier: 4, reqLv: 60, category: '射撃', color: '#ef4444',
      shopUnlock: 'all_spiker',
      desc: '【タンクショップ5k解放】Triple Spikerの究極進化！全面8方向の発射口から全方位トラップ要塞を構築！',
      trait: '✳️ 8方向全周囲トラップ要塞（ショップ解放）',
      ratings: { dmg: 88, rate: 20, spd: 42, hp: 74, recoil: 0 },
      next: [],
      trapLife: 7.0,
      maxHpMul: 1.24,
      reloadMul: 3.10, spdMul: 0.82,
      barrels: [0, 45, 90, 135, 180, 225, 270, 315].map((a) => ({
        angleDeg: a, offsetY: 0, len: 36, width: 16, shape: 'trap', isTrapBlock: true, dmgMul: 0.47, spdMul: 0.70, sizeMul: 1.14
      }))
    },
    hybrid: {
      id: 'hybrid', name: 'Hybrid', tier: 4, reqLv: 60, category: '射撃', color: '#ef4444',
      shopUnlock: 'hybrid',
      desc: '【タンクショップ1.5k解放】Triple Spiker進化！シューター砲4門とスパイカー砲4門を交互に8方向へ配置した万能要塞！',
      trait: '⚔️🧱 シューター×スパイカー 8方向ハイブリッド',
      ratings: { dmg: 86, rate: 48, spd: 44, hp: 74, recoil: 0 },
      next: ['corrupted'],
      trapLife: 7.5,
      maxHpMul: 1.22,
      reloadMul: 1.68, spdMul: 0.84,
      barrels: [
        { angleDeg:   0, offsetY: 0, len: 36, width: 18, shape: 'trap', isTrapBlock: true, dmgMul: 0.56, spdMul: 0.72, sizeMul: 1.18 },
        { angleDeg:  45, offsetY: 0, len: 38, width: 14, dmgMul: 0.62, spdMul: 1.06, sizeMul: 0.88 },
        { angleDeg:  90, offsetY: 0, len: 36, width: 18, shape: 'trap', isTrapBlock: true, dmgMul: 0.56, spdMul: 0.72, sizeMul: 1.18 },
        { angleDeg: 135, offsetY: 0, len: 38, width: 14, dmgMul: 0.62, spdMul: 1.06, sizeMul: 0.88 },
        { angleDeg: 180, offsetY: 0, len: 36, width: 18, shape: 'trap', isTrapBlock: true, dmgMul: 0.56, spdMul: 0.72, sizeMul: 1.18 },
        { angleDeg: 225, offsetY: 0, len: 38, width: 14, dmgMul: 0.62, spdMul: 1.06, sizeMul: 0.88 },
        { angleDeg: 270, offsetY: 0, len: 36, width: 18, shape: 'trap', isTrapBlock: true, dmgMul: 0.56, spdMul: 0.72, sizeMul: 1.18 },
        { angleDeg: 315, offsetY: 0, len: 38, width: 14, dmgMul: 0.62, spdMul: 1.06, sizeMul: 0.88 }
      ]
    },
    corrupted: {
      id: 'corrupted', name: 'Corrupted', tier: 5, reqLv: 110, category: 'ユニーク', color: '#ef4444',
      rankUnlock: 20,
      armorStyle: 'blast',
      desc: '【ランク20解放】Hybridの暗黒進化！低速だが圧倒的な火力(弾ダメ4/ブロックダメ4.5)を誇る重装8方向要塞！(ダメ5/連射3/速1)',
      trait: '🛡️👑 ランク20解放・暗黒8方向ハイブリッド（弾4/ブロック4.5）',
      ratings: { dmg: 100, rate: 60, spd: 20, hp: 92, recoil: 0 },
      next: [],
      trapLife: 8.5,
      maxHpMul: 1.48,
      reloadMul: 1.32, spdMul: 0.66,
      barrels: [
        { angleDeg:   0, offsetY: 0, len: 39, width: 20, shape: 'trap', isTrapBlock: true, dmgMul: 1.04, spdMul: 0.74, sizeMul: 1.28 },
        { angleDeg:  45, offsetY: 0, len: 44, width: 16, shape: 'collar', dmgMul: 0.92, spdMul: 1.12, sizeMul: 0.98 },
        { angleDeg:  90, offsetY: 0, len: 39, width: 20, shape: 'trap', isTrapBlock: true, dmgMul: 1.04, spdMul: 0.74, sizeMul: 1.28 },
        { angleDeg: 135, offsetY: 0, len: 44, width: 16, shape: 'collar', dmgMul: 0.92, spdMul: 1.12, sizeMul: 0.98 },
        { angleDeg: 180, offsetY: 0, len: 39, width: 20, shape: 'trap', isTrapBlock: true, dmgMul: 1.04, spdMul: 0.74, sizeMul: 1.28 },
        { angleDeg: 225, offsetY: 0, len: 44, width: 16, shape: 'collar', dmgMul: 0.92, spdMul: 1.12, sizeMul: 0.98 },
        { angleDeg: 270, offsetY: 0, len: 39, width: 20, shape: 'trap', isTrapBlock: true, dmgMul: 1.04, spdMul: 0.74, sizeMul: 1.28 },
        { angleDeg: 315, offsetY: 0, len: 44, width: 16, shape: 'collar', dmgMul: 0.92, spdMul: 1.12, sizeMul: 0.98 }
      ]
    },
    side_spiker: {
      id: 'side_spiker', name: 'Side Spiker', tier: 3, reqLv: 42, category: '射撃', color: '#ef4444',
      desc: '前方と後方の2方向へ同時にトラップブロックを展開！追手をブロックで足止め！',
      trait: '↔️ 前後2方向トラップ展開',
      ratings: { dmg: 64, rate: 22, spd: 46, hp: 62, recoil: 10 },
      next: [],
      trapLife: 9.0,
      reloadMul: 2.88, spdMul: 0.86,
      barrels: [
        { angleDeg:   0, offsetY: 0, len: 40, width: 20, shape: 'trap', isTrapBlock: true, dmgMul: 0.56, spdMul: 0.72, sizeMul: 1.30 },
        { angleDeg: 180, offsetY: 0, len: 40, width: 20, shape: 'trap', isTrapBlock: true, dmgMul: 0.56, spdMul: 0.72, sizeMul: 1.30 }
      ]
    },
    buckshot: {
      id: 'buckshot', name: 'Buckshot', tier: 2, reqLv: 30, category: '射撃', color: '#ef4444',
      isShotgun: true,
      desc: '装甲カラー付きショットガンから5発の重散弾を一斉発射！',
      trait: '💥 5発同時散弾ショットガン',
      ratings: { dmg: 80, rate: 42, spd: 46, hp: 56, recoil: 82 },
      next: ['double_buckshot'],
      reloadMul: 1.42, spdMul: 0.87,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 38, width: 20, shape: 'collar', spread: 24, pellets: 5, dmgMul: 0.50, spdMul: 1.1, sizeMul: 0.78 }]
    },
    double_buckshot: {
      id: 'double_buckshot', name: 'Double Buckshot', tier: 3, reqLv: 42, category: '射撃', color: '#ef4444',
      isShotgun: true,
      desc: '2門の重ショットガンから計8発の重量散弾を至近距離へ叩き込む！',
      trait: '💥💥 2連重散弾ショットガン',
      ratings: { dmg: 88, rate: 40, spd: 44, hp: 60, recoil: 88 },
      next: ['mega_buckshot'],
      reloadMul: 1.48, spdMul: 0.85,
      barrels: [
        { angleDeg: 0, offsetY: -10, len: 38, width: 17, shape: 'collar', spread: 22, pellets: 4, dmgMul: 0.44, spdMul: 1.10, sizeMul: 0.78 },
        { angleDeg: 0, offsetY:  10, len: 38, width: 17, shape: 'collar', spread: 22, pellets: 4, dmgMul: 0.44, spdMul: 1.10, sizeMul: 0.78 }
      ]
    },
    mega_buckshot: {
      id: 'mega_buckshot', name: 'Mega Buckshot', tier: 4, reqLv: 60, category: '射撃', color: '#ef4444',
      isShotgun: true,
      shopUnlock: 'mega_buckshot',
      desc: '【タンクショップ1k解放】超極太カラー砲身から8発の超重量バックショットをぶっ放す！',
      trait: '💣 ショップ解放・超重量8発メガ散弾',
      ratings: { dmg: 96, rate: 36, spd: 42, hp: 68, recoil: 95 },
      next: ['blunderbuss'],
      maxHpMul: 1.18,
      reloadMul: 1.56, spdMul: 0.83,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 46, width: 30, shape: 'collar', spread: 28, pellets: 8, dmgMul: 0.52, spdMul: 1.14, sizeMul: 0.96, recoilMul: 2.2 }]
    },
    birdshot: {
      id: 'birdshot', name: 'Birdshot', tier: 2, reqLv: 30, category: '射撃', color: '#ef4444',
      isShotgun: true,
      desc: '高連射で7発の軽快な散弾を広範囲にばら撒くショットガン！',
      trait: '🐦 7発高速散弾',
      ratings: { dmg: 74, rate: 56, spd: 48, hp: 54, recoil: 70 },
      next: ['double_birdshot'],
      reloadMul: 1.18, spdMul: 0.89,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 38, width: 20, shape: 'collar', spread: 28, pellets: 7, dmgMul: 0.37, spdMul: 1.14, sizeMul: 0.68 }]
    },
    double_birdshot: {
      id: 'double_birdshot', name: 'Double Birdshot', tier: 3, reqLv: 42, category: '射撃', color: '#ef4444',
      isShotgun: true,
      desc: '2門のバードショット砲から計10発の高速軽散弾を広範囲に連射！',
      trait: '🐦🐦 2連10発高速散弾',
      ratings: { dmg: 80, rate: 54, spd: 46, hp: 58, recoil: 76 },
      next: ['mega_birdshot'],
      reloadMul: 1.22, spdMul: 0.87,
      barrels: [
        { angleDeg: 0, offsetY: -10, len: 38, width: 17, shape: 'collar', spread: 26, pellets: 5, dmgMul: 0.33, spdMul: 1.14, sizeMul: 0.66 },
        { angleDeg: 0, offsetY:  10, len: 38, width: 17, shape: 'collar', spread: 26, pellets: 5, dmgMul: 0.33, spdMul: 1.14, sizeMul: 0.66 }
      ]
    },
    mega_birdshot: {
      id: 'mega_birdshot', name: 'Mega Birdshot', tier: 4, reqLv: 60, category: '射撃', color: '#ef4444',
      isShotgun: true,
      shopUnlock: 'mega_birdshot',
      desc: '【タンクショップ1k解放】超大型散弾ノズルから12発の高速バードショットを面制圧発射！',
      trait: '🌪️🐦 ショップ解放・12発高速メガ散弾',
      ratings: { dmg: 88, rate: 52, spd: 44, hp: 64, recoil: 84 },
      next: ['blunderbuss'],
      maxHpMul: 1.16,
      reloadMul: 1.24, spdMul: 0.85,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 46, width: 30, shape: 'collar', spread: 34, pellets: 12, dmgMul: 0.36, spdMul: 1.18, sizeMul: 0.72, recoilMul: 1.8 }]
    },
    blunderbuss: {
      id: 'blunderbuss', name: 'Blunderbuss', tier: 5, reqLv: 80, category: 'ユニーク', color: '#ef4444',
      isShotgun: true,
      questUnlock: 'blunderbuss',
      desc: '【クエスト解放】ショットガンクラス400体撃破で解放！発射速度は極端に遅いが、一撃で22発の超大量散弾を放つ伝説のラッパ銃！',
      trait: '🎺💥 超遅連射・22発一斉ブランダーバス散弾',
      ratings: { dmg: 100, rate: 12, spd: 40, hp: 78, recoil: 100 },
      next: [],
      maxHpMul: 1.28,
      reloadMul: 3.40, spdMul: 0.81,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 46, width: 34, shape: 'trap', spread: 44, pellets: 22, dmgMul: 0.42, spdMul: 1.12, sizeMul: 0.76, recoilMul: 4.5 }]
    },
    eater: {
      id: 'eater', name: 'Eater', tier: 2, reqLv: 30, category: '射撃', color: '#ef4444',
      desc: '太い重砲身から超重量弾を放つ一撃型！反動5倍＆連射力1/3のド迫力重砲！',
      trait: '🍽️ 超反動重砲イーター（反動5倍）',
      ratings: { dmg: 82, rate: 28, spd: 40, hp: 62, recoil: 98 },
      next: ['devourer'],
      reloadMul: 2.46, spdMul: 0.82,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 40, width: 25, shape: 'trap', spread: 6, dmgMul: 1.18, spdMul: 1.02, sizeMul: 1.28, recoilMul: 5.0 }]
    },
    thunder: {
      id: 'thunder', name: 'Thunder', tier: 2, reqLv: 30, category: '射撃', color: '#ef4444',
      desc: '前方4門の密集砲身から雷雨のような弾幕を浴びせる！',
      trait: '⚡ 4門密集弾幕',
      ratings: { dmg: 78, rate: 78, spd: 40, hp: 56, recoil: 72 },
      next: ['storm', 'gunner'],
      reloadMul: 0.86, spdMul: 0.82,
      barrels: [
        { angleDeg: -14, offsetY: -8, len: 32, width: 12, spread: 8, dmgMul: 0.41, spdMul: 1.0, sizeMul: 0.78 },
        { angleDeg:  -4, offsetY: -4, len: 38, width: 13, spread: 6, dmgMul: 0.45, spdMul: 1.04, sizeMul: 0.82 },
        { angleDeg:   4, offsetY:  4, len: 38, width: 13, spread: 6, dmgMul: 0.45, spdMul: 1.04, sizeMul: 0.82 },
        { angleDeg:  14, offsetY:  8, len: 32, width: 12, spread: 8, dmgMul: 0.41, spdMul: 1.0, sizeMul: 0.78 }
      ]
    },

    // ===== Lv.42 / Lv.60 上位進化（原作画像準拠11クラス！） =====
    storm: {
      id: 'storm', name: 'Storm', tier: 3, reqLv: 42, category: '射撃', color: '#ef4444',
      desc: '縞模様の冷却リング砲身から嵐のような超高速連射を浴びせるThunder上位！',
      trait: '🌪️ リング砲身・超連射ストーム',
      ratings: { dmg: 72, rate: 96, spd: 42, hp: 58, recoil: 68 },
      next: ['side_storm'],
      reloadMul: 0.44, spdMul: 0.83,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 42, width: 17, shape: 'ribbed', spread: 10, dmgMul: 0.56, spdMul: 1.08, sizeMul: 0.88 }]
    },
    side_storm: {
      id: 'side_storm', name: 'Side Storm', tier: 4, reqLv: 80, category: '射撃', color: '#ef4444',
      shopUnlock: 'side_storm',
      desc: '【タンクショップ500🪙解放】前にストーム連射砲、左右にスパイカートラップ砲を備えた攻防一体ストーム！',
      trait: '🌪️🧱 前ストーム＋左右スパイカー（ショップ500🪙）',
      ratings: { dmg: 80, rate: 92, spd: 40, hp: 66, recoil: 64 },
      next: ['hyper_storm'],
      trapLife: 6.0,
      maxHpMul: 1.14,
      reloadMul: 0.56, spdMul: 0.82,
      barrels: [
        { angleDeg:   0, offsetY: 0, len: 44, width: 18, shape: 'ribbed', spread: 10, dmgMul: 0.56, spdMul: 1.08, sizeMul: 0.88 },
        { angleDeg: -90, offsetY: 0, len: 34, width: 18, shape: 'trap', isTrapBlock: true, dmgMul: 0.58, spdMul: 0.70, sizeMul: 1.15 },
        { angleDeg:  90, offsetY: 0, len: 34, width: 18, shape: 'trap', isTrapBlock: true, dmgMul: 0.58, spdMul: 0.70, sizeMul: 1.15 }
      ]
    },
    hyper_storm: {
      id: 'hyper_storm', name: 'Hyper Storm', tier: 5, reqLv: 110, category: '射撃', color: '#ef4444',
      shopUnlock: 'hyper_storm',
      desc: '【タンクショップ1.5k解放】前にストーム＋通常砲、左右＆後ろにスパイカーを搭載した重装嵐要塞！',
      trait: '⚡🌪️🧱 ストーム＋前通常＋左右＆後スパイカー',
      ratings: { dmg: 88, rate: 92, spd: 39, hp: 74, recoil: 66 },
      next: ['hydra_storm'],
      trapLife: 5.5,
      maxHpMul: 1.24,
      reloadMul: 0.58, spdMul: 0.80,
      barrels: [
        { angleDeg:   0, offsetY: -7, len: 45, width: 18, shape: 'ribbed', spread: 10, dmgMul: 0.56, spdMul: 1.10, sizeMul: 0.88 },
        { angleDeg:   0, offsetY:  9, len: 39, width: 13, spread:  6, dmgMul: 0.58, spdMul: 1.10, sizeMul: 0.84 },
        { angleDeg: -90, offsetY:  0, len: 34, width: 17, shape: 'trap', isTrapBlock: true, dmgMul: 0.56, spdMul: 0.70, sizeMul: 1.14 },
        { angleDeg:  90, offsetY:  0, len: 34, width: 17, shape: 'trap', isTrapBlock: true, dmgMul: 0.56, spdMul: 0.70, sizeMul: 1.14 },
        { angleDeg: 180, offsetY:  0, len: 34, width: 18, shape: 'trap', isTrapBlock: true, dmgMul: 0.60, spdMul: 0.70, sizeMul: 1.18 }
      ]
    },
    hydra_storm: {
      id: 'hydra_storm', name: 'Hydra Storm', tier: 6, reqLv: 130, category: 'ユニーク', color: '#ef4444',
      questUnlock: 'hydra_storm',
      desc: '【3連クエスト解放】前2門ストーム＋通常砲2門＋左右スパイカー＋後方2門スパイカーの計8門究極ストーム！',
      trait: '🐉🌪️ 8門ヒドラストーム（3連クエスト解放）',
      ratings: { dmg: 96, rate: 96, spd: 38, hp: 86, recoil: 70 },
      next: [],
      trapLife: 5.0,
      maxHpMul: 1.38,
      reloadMul: 0.54, spdMul: 0.79,
      barrels: [
        { angleDeg:   -4, offsetY: -9, len: 45, width: 17, shape: 'ribbed', spread: 9, dmgMul: 0.52, spdMul: 1.10, sizeMul: 0.86 },
        { angleDeg:    4, offsetY:  9, len: 45, width: 17, shape: 'ribbed', spread: 9, dmgMul: 0.52, spdMul: 1.10, sizeMul: 0.86 },
        { angleDeg:  -18, offsetY: -6, len: 38, width: 12, spread: 6, dmgMul: 0.50, spdMul: 1.08, sizeMul: 0.80 },
        { angleDeg:   18, offsetY:  6, len: 38, width: 12, spread: 6, dmgMul: 0.50, spdMul: 1.08, sizeMul: 0.80 },
        { angleDeg:  -90, offsetY:  0, len: 34, width: 17, shape: 'trap', isTrapBlock: true, dmgMul: 0.54, spdMul: 0.70, sizeMul: 1.12 },
        { angleDeg:   90, offsetY:  0, len: 34, width: 17, shape: 'trap', isTrapBlock: true, dmgMul: 0.54, spdMul: 0.70, sizeMul: 1.12 },
        { angleDeg:  155, offsetY:  0, len: 34, width: 17, shape: 'trap', isTrapBlock: true, dmgMul: 0.54, spdMul: 0.70, sizeMul: 1.12 },
        { angleDeg: -155, offsetY:  0, len: 34, width: 17, shape: 'trap', isTrapBlock: true, dmgMul: 0.54, spdMul: 0.70, sizeMul: 1.12 }
      ]
    },
    gunner: {
      id: 'gunner', name: 'Gunner', tier: 3, reqLv: 42, category: '射撃', color: '#ef4444',
      isSpammer: true,
      desc: '左右2段×2門の計4門密集砲身から途切れない高速弾幕を撃ち続ける！Lv.60でHi-Gunner / Gatlerへ進化！',
      trait: '🔫 4門高速ガナー弾幕',
      ratings: { dmg: 76, rate: 86, spd: 40, hp: 60, recoil: 74 },
      next: ['hi_gunner', 'gatler'],
      reloadMul: 0.72, spdMul: 0.82,
      barrels: [
        { angleDeg: -5, offsetY: -13, len: 34, width: 11, spread: 5, dmgMul: 0.40, spdMul: 1.06, sizeMul: 0.74 },
        { angleDeg: -2, offsetY:  -6, len: 42, width: 12, spread: 4, dmgMul: 0.44, spdMul: 1.10, sizeMul: 0.78 },
        { angleDeg:  2, offsetY:   6, len: 42, width: 12, spread: 4, dmgMul: 0.44, spdMul: 1.10, sizeMul: 0.78 },
        { angleDeg:  5, offsetY:  13, len: 34, width: 11, spread: 5, dmgMul: 0.40, spdMul: 1.06, sizeMul: 0.74 }
      ]
    },
    hi_gunner: {
      id: 'hi_gunner', name: 'Hi-Gunner', tier: 4, reqLv: 60, category: '射撃', color: '#ef4444',
      isSpammer: true,
      desc: 'Gunnerの究極進化！3段×左右2門の計6門密集砲身から圧倒的高速弾幕を浴びせる！Lv.130でCyborgへ進化！',
      trait: '⚡🔫 6門超高速ハイガナー',
      ratings: { dmg: 86, rate: 94, spd: 38, hp: 66, recoil: 80 },
      next: ['cyborg'],
      maxHpMul: 1.15,
      reloadMul: 0.62, spdMul: 0.80,
      barrels: [
        { angleDeg: -8, offsetY: -16, len: 30, width: 10, spread: 5, dmgMul: 0.34, spdMul: 1.06, sizeMul: 0.70 },
        { angleDeg: -4, offsetY: -10, len: 38, width: 11, spread: 4, dmgMul: 0.38, spdMul: 1.10, sizeMul: 0.74 },
        { angleDeg: -1, offsetY:  -4, len: 45, width: 11, spread: 3, dmgMul: 0.42, spdMul: 1.14, sizeMul: 0.76 },
        { angleDeg:  1, offsetY:   4, len: 45, width: 11, spread: 3, dmgMul: 0.42, spdMul: 1.14, sizeMul: 0.76 },
        { angleDeg:  4, offsetY:  10, len: 38, width: 11, spread: 4, dmgMul: 0.38, spdMul: 1.10, sizeMul: 0.74 },
        { angleDeg:  8, offsetY:  16, len: 30, width: 10, spread: 5, dmgMul: 0.34, spdMul: 1.06, sizeMul: 0.70 }
      ]
    },
    cyborg: {
      id: 'cyborg', name: 'Cyborg', tier: 6, reqLv: 130, category: '射撃', color: '#ef4444',
      isSpammer: true,
      shopUnlock: 'cyborg',
      desc: '【タンクショップ8k🪙解放】Hi-Gunner進化！超ワイド一体型サイボーグ砲から高威力の弾幕を並列連射！(ダメ4.5/連射3.5/速2.5)',
      trait: '🤖🔫 ショップ8k解放・超ワイド一体型サイボーグ砲',
      ratings: { dmg: 90, rate: 70, spd: 50, hp: 82, recoil: 76 },
      next: [],
      maxHpMul: 1.32,
      reloadMul: 0.74, spdMul: 0.78,
      barrels: [
        { angleDeg: -6, offsetY: -14, len: 38, width: 12, spread: 4, dmgMul: 0.56, spdMul: 1.14, sizeMul: 0.84 },
        { angleDeg: -2, offsetY:  -5, len: 40, width: 14, spread: 3, dmgMul: 0.62, spdMul: 1.16, sizeMul: 0.88 },
        { angleDeg:  2, offsetY:   5, len: 40, width: 14, spread: 3, dmgMul: 0.62, spdMul: 1.16, sizeMul: 0.88 },
        { angleDeg:  6, offsetY:  14, len: 38, width: 12, spread: 4, dmgMul: 0.56, spdMul: 1.14, sizeMul: 0.84 }
      ]
    },
    gatler: {
      id: 'gatler', name: 'Gatler', tier: 4, reqLv: 60, category: 'ユニーク', color: '#ef4444',
      isSpammer: true,
      questUnlock: 'gatler',
      isGatlerCharge: true,
      gatlerBurstCount: 8,
      gatlerChargeRate: 1.05,
      desc: '【クエスト解放】スパマークラス100体撃破で解放！弾をチャージし、満タンになると一気に8連射を吐き出すガトリング砲！',
      trait: '🔋🔫 クエスト解放・チャージ満タン8連バースト',
      ratings: { dmg: 80, rate: 88, spd: 42, hp: 66, recoil: 68 },
      next: ['minigun'],
      maxHpMul: 1.14,
      reloadMul: 0.58, spdMul: 0.82,
      barrels: [
        { angleDeg: 0, offsetY: -5, len: 44, width: 11, shape: 'collar', spread: 8, dmgMul: 0.62, spdMul: 1.12, sizeMul: 0.84 },
        { angleDeg: 0, offsetY:  5, len: 44, width: 11, shape: 'collar', spread: 8, dmgMul: 0.62, spdMul: 1.12, sizeMul: 0.84 }
      ]
    },
    minigun: {
      id: 'minigun', name: 'Minigun', tier: 5, reqLv: 80, category: 'ユニーク', color: '#ef4444',
      isSpammer: true,
      questUnlock: 'minigun',
      isGatlerCharge: true,
      gatlerBurstCount: 12,
      gatlerChargeRate: 1.15,
      desc: '【クエスト解放】ガトラー100体撃破で解放！チャージ満タンで12連高速弾幕を吐き出す強化ミニガン！Lv.130で3系統へ分岐！',
      trait: '🔋🔫 クエスト解放・チャージ満タン12連バースト',
      ratings: { dmg: 86, rate: 92, spd: 42, hp: 72, recoil: 74 },
      next: ['rotary', 'chaingun', 'machinegun'],
      maxHpMul: 1.22,
      reloadMul: 0.52, spdMul: 0.81,
      barrels: [
        { angleDeg: 0, offsetY: -6, len: 46, width: 11, shape: 'collar', spread: 7, dmgMul: 0.68, spdMul: 1.16, sizeMul: 0.86 },
        { angleDeg: 0, offsetY:  0, len: 48, width: 12, shape: 'collar', spread: 6, dmgMul: 0.72, spdMul: 1.18, sizeMul: 0.88 },
        { angleDeg: 0, offsetY:  6, len: 46, width: 11, shape: 'collar', spread: 7, dmgMul: 0.68, spdMul: 1.16, sizeMul: 0.86 }
      ]
    },
    rotary: {
      id: 'rotary', name: 'Rotary', tier: 6, reqLv: 130, category: 'ユニーク', color: '#ef4444',
      isSpammer: true,
      questUnlock: 'rotary',
      isGatlerCharge: true,
      gatlerBurstCount: 18,
      gatlerChargeRate: 1.25,
      desc: '【クエスト解放】ミニガン200体撃破で解放！極太6孔ロータリー砲身からチャージ満タンで18連超嵐弾幕を放出！',
      trait: '🔋🌪️ クエスト解放・18連ロータリー超バースト',
      ratings: { dmg: 94, rate: 100, spd: 40, hp: 82, recoil: 82 },
      next: [],
      maxHpMul: 1.34,
      reloadMul: 0.44, spdMul: 0.80,
      barrels: [
        { angleDeg: -3, offsetY: -8, len: 48, width: 11, shape: 'collar', spread: 8, dmgMul: 0.66, spdMul: 1.18, sizeMul: 0.86 },
        { angleDeg:  0, offsetY:  0, len: 52, width: 13, shape: 'collar', spread: 6, dmgMul: 0.74, spdMul: 1.20, sizeMul: 0.90 },
        { angleDeg:  3, offsetY:  8, len: 48, width: 11, shape: 'collar', spread: 8, dmgMul: 0.66, spdMul: 1.18, sizeMul: 0.86 }
      ]
    },
    chaingun: {
      id: 'chaingun', name: 'Chaingun', tier: 6, reqLv: 130, category: 'ユニーク', color: '#ef4444',
      isSpammer: true,
      questUnlock: 'chaingun',
      isGatlerCharge: true,
      gatlerBurstCount: 16,
      gatlerChargeRate: 1.30,
      armorStyle: 'blast',
      desc: '【クエスト解放】ミニガン50体＋スパマークラス150体撃破で解放！赤縁装甲リングを備えた重装チェーンガン！',
      trait: '🔋🛡️ クエスト解放・重装16連チェーンガン',
      ratings: { dmg: 96, rate: 96, spd: 40, hp: 90, recoil: 80 },
      next: [],
      maxHpMul: 1.44,
      reloadMul: 0.46, spdMul: 0.80,
      barrels: [
        { angleDeg: 0, offsetY: -7, len: 50, width: 12, shape: 'collar', spread: 6, dmgMul: 0.76, spdMul: 1.20, sizeMul: 0.90 },
        { angleDeg: 0, offsetY:  7, len: 50, width: 12, shape: 'collar', spread: 6, dmgMul: 0.76, spdMul: 1.20, sizeMul: 0.90 }
      ]
    },
    machinegun: {
      id: 'machinegun', name: 'Machinegun', tier: 6, reqLv: 130, category: 'ユニーク', color: '#ef4444',
      isSpammer: true,
      isSniper: true,
      wideVision: true,
      questUnlock: 'machinegun',
      isGatlerCharge: true,
      gatlerBurstCount: 14,
      gatlerChargeRate: 1.22,
      desc: '【クエスト解放】ミニガン50体＋スナイパークラス150体撃破で解放！超長砲身＆広視界から高速精密14連バーストを叩き込む！',
      trait: '🔋🎯 クエスト解放・広視界＆高速精密14連マシンガン',
      ratings: { dmg: 98, rate: 92, spd: 44, hp: 80, recoil: 76 },
      next: [],
      maxHpMul: 1.30,
      reloadMul: 0.48, spdMul: 0.83,
      barrels: [
        { angleDeg: 0, offsetY: -5, len: 58, width: 11, shape: 'collar', spread: 2, dmgMul: 0.84, spdMul: 1.44, sizeMul: 0.88 },
        { angleDeg: 0, offsetY:  5, len: 58, width: 11, shape: 'collar', spread: 2, dmgMul: 0.84, spdMul: 1.44, sizeMul: 0.88 }
      ]
    },
    blaster: {
      id: 'blaster', name: 'Blaster', tier: 3, reqLv: 42, category: '射撃', color: '#ef4444',
      desc: '2段重ね砲身から「小さい弾・大きい弾」を交互に連射するSpammer上位！',
      trait: '💥 2段重ね砲身・小⇔大 交互連射',
      ratings: { dmg: 84, rate: 80, spd: 42, hp: 62, recoil: 74 },
      next: ['harpy'],
      reloadMul: 0.68, spdMul: 0.82,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 44, width: 19, shape: 'step', spread: 6, dmgMul: 0.96, spdMul: 1.08, sizeMul: 1.0, seqSizes: [0.76, 1.24], recoilMul: 1.7 }]
    },
    harpy: {
      id: 'harpy', name: 'Harpy', tier: 4, reqLv: 60, category: '射撃', color: '#ef4444',
      desc: 'Blasterの上位！3段重ね砲身から「小→中→大」の3段階サイズ弾を連続発射！',
      trait: '🦅 3段重ね砲身・小→中→大 3段階連射',
      ratings: { dmg: 90, rate: 84, spd: 41, hp: 68, recoil: 78 },
      next: ['siren'],
      maxHpMul: 1.16,
      reloadMul: 0.60, spdMul: 0.81,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 48, width: 22, shape: 'step3', spread: 6, dmgMul: 1.02, spdMul: 1.12, sizeMul: 1.0, seqSizes: [0.70, 1.02, 1.38], recoilMul: 1.9 }]
    },
    siren: {
      id: 'siren', name: 'Siren', tier: 5, reqLv: 110, category: '射撃', color: '#ef4444',
      desc: 'Harpyの究極進化！装甲帯付き4段重ね砲身から4段階サイズの超圧縮弾を高速連射！',
      trait: '🧜 4段重ね砲身・4段階サイズ超連射',
      ratings: { dmg: 98, rate: 90, spd: 40, hp: 76, recoil: 84 },
      next: [],
      maxHpMul: 1.28,
      reloadMul: 0.52, spdMul: 0.80,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 52, width: 25, shape: 'step4', spread: 5, dmgMul: 1.10, spdMul: 1.16, sizeMul: 1.0, seqSizes: [0.66, 0.94, 1.24, 1.56], recoilMul: 2.1 }]
    },
    devourer: {
      id: 'devourer', name: 'Devourer', tier: 3, reqLv: 42, category: '射撃', color: '#ef4444',
      desc: 'Eaterの究極上位！極太砲身からすべてを飲み込む超巨大・超反動弾を発射！',
      trait: '🕳️ 超巨大弾＆極大反動デバウラー',
      ratings: { dmg: 96, rate: 22, spd: 38, hp: 70, recoil: 99 },
      next: [],
      maxHpMul: 1.15,
      reloadMul: 2.75, spdMul: 0.79,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 44, width: 30, shape: 'trap', spread: 4, dmgMul: 1.55, spdMul: 0.98, sizeMul: 1.56, recoilMul: 5.8 }]
    },
    fuse: {
      id: 'fuse', name: 'Fuse', tier: 3, reqLv: 42, category: '近接', color: '#ef4444',
      desc: 'Shredderの重装甲上位！ギザギザの多角形ギア装甲で圧倒的な耐久力と体当たり破壊力を誇る！',
      trait: '⚙️ 重ギア装甲・超高耐久＆体当たり2.2倍',
      ratings: { dmg: 92, rate: 0, spd: 76, hp: 100, recoil: 0 },
      next: ['athena', 'plower', 'turbine', 'shuriken'],
      isGrinder: true,
      isShredder: true,
      grinderStyle: 'fuse',
      bodyDmgMul: 2.2,
      maxHpMul: 2.33,
      reloadMul: 1.0, spdMul: 0.87,
      barrels: []
    },
    sharp: {
      id: 'sharp', name: 'Sharp', tier: 3, reqLv: 42, category: '近接', color: '#ef4444',
      desc: '全身に鋭い水色スパイクを備えた重装甲近接暗殺者！',
      trait: '🔪 全身スパイク・高耐久体当たり',
      ratings: { dmg: 92, rate: 0, spd: 82, hp: 96, recoil: 0 },
      next: ['athena', 'plower', 'turbine', 'mega_shredder'],
      isGrinder: true,
      isShredder: true,
      grinderStyle: 'sharp',
      bodyDmgMul: 2.4,
      maxHpMul: 1.98,
      reloadMul: 1.0, spdMul: 0.93,
      barrels: []
    },
    athena: {
      id: 'athena', name: 'Athena', tier: 4, reqLv: 60, category: '近接', color: '#ef4444',
      desc: '黄金の光輪と衛星鉄球を纏う反動加速型近接タンク！弾ダメージは1固定だが発射速度を上げるほど反動で超加速！(速3/体2/体当2)',
      trait: '😇 反動加速・弾ダメ1固定（発射速度でスピードUP！）',
      ratings: { dmg: 20, rate: 75, spd: 60, hp: 40, recoil: 92 },
      next: ['ares'],
      isGrinder: true,
      grinderStyle: 'athena',
      orbCount: 4,
      fixedBulletDmg: 1,
      recoilBackwardsCharge: true,
      bodyDmgMul: 1.65,
      maxHpMul: 1.75,
      reloadMul: 0.72, spdMul: 0.80,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 40, width: 16, shape: 'collar', dmgMul: 1.0, spdMul: 1.0, sizeMul: 0.92, recoilMul: 6.2 }]
    },
    ares: {
      id: 'ares', name: 'Ares', tier: 5, reqLv: 80, category: '近接', color: '#ef4444',
      questUnlock: 'ares',
      desc: '【クエスト解放】アテナの上位！前方2門の強烈な反動ブースターで戦場を駆け抜ける戦神！(ダメ1/速4/体3/体当3)',
      trait: '⚔️ 2門反動加速・弾ダメ1固定（クエスト解放）',
      ratings: { dmg: 20, rate: 82, spd: 80, hp: 60, recoil: 96 },
      next: ['apollo'],
      isGrinder: true,
      grinderStyle: 'athena',
      orbCount: 8,
      fixedBulletDmg: 1,
      recoilBackwardsCharge: true,
      bodyDmgMul: 2.10,
      maxHpMul: 2.20,
      reloadMul: 0.68, spdMul: 0.92,
      barrels: [
        { angleDeg: 0, offsetY: -8, len: 40, width: 15, shape: 'collar', dmgMul: 1.0, spdMul: 1.0, sizeMul: 0.90, recoilMul: 5.2 },
        { angleDeg: 0, offsetY:  8, len: 40, width: 15, shape: 'collar', dmgMul: 1.0, spdMul: 1.0, sizeMul: 0.90, recoilMul: 5.2 }
      ]
    },
    apollo: {
      id: 'apollo', name: 'Apollo', tier: 6, reqLv: 110, category: '近接', color: '#facc15',
      questUnlock: 'apollo',
      desc: '【クエスト解放】アテナ系列の頂点！超巨大な前方1門の爆発的反動で光速突撃する太陽神！(ダメ1/速5/体4/体当4)',
      trait: '☀️ 超大型1門反動加速・弾ダメ1固定（クエスト解放）',
      ratings: { dmg: 20, rate: 88, spd: 100, hp: 80, recoil: 100 },
      next: [],
      isGrinder: true,
      grinderStyle: 'athena',
      orbCount: 8,
      fixedBulletDmg: 1,
      recoilBackwardsCharge: true,
      bodyDmgMul: 2.60,
      maxHpMul: 2.65,
      reloadMul: 0.62, spdMul: 1.04,
      barrels: [
        { angleDeg: 0, offsetY: 0, len: 48, width: 28, shape: 'collar', dmgMul: 1.0, spdMul: 1.0, sizeMul: 1.28, recoilMul: 9.2 }
      ]
    },
    plower: {
      id: 'plower', name: 'Plower', tier: 5, reqLv: 80, category: '近接', color: '#ef4444',
      shopUnlock: 'plower',
      desc: '【タンクショップ1💎解放】前面の巨大鉄製ブルドーザーブレード＋後方ブースター突撃！（弾ダメ1固定・速4/体3.5/体当3.5）Lv.130でDozer / Cometへ進化！',
      trait: '🚜 ショップ1💎解放・前面重プラウ＆後方反動加速',
      ratings: { dmg: 20, rate: 64, spd: 80, hp: 70, recoil: 92 },
      next: ['dozer', 'comet'],
      isGrinder: true,
      grinderStyle: 'plower',
      fixedBulletDmg: 1,
      bodyDmgMul: 2.35,
      maxHpMul: 2.40,
      reloadMul: 0.80, spdMul: 0.92,
      barrels: [
        { angleDeg:  150, offsetY: 0, len: 30, width: 14, dmgMul: 1.0, spdMul: 0.96, sizeMul: 0.84, recoilMul: 6.4 },
        { angleDeg: -150, offsetY: 0, len: 30, width: 14, dmgMul: 1.0, spdMul: 0.96, sizeMul: 0.84, recoilMul: 6.4 }
      ]
    },
    dozer: {
      id: 'dozer', name: 'Dozer', tier: 6, reqLv: 130, category: 'ユニーク', color: '#ef4444',
      questUnlock: 'dozer',
      desc: '【クエスト解放】Plowerで200体撃破で解放！超極厚の重ブルドーザー装甲＋4門ブースターで敵を粉砕する究極重戦車！',
      trait: '🚜👑 クエスト解放・究極重ブルドーザー（弾ダメ1固定）',
      ratings: { dmg: 20, rate: 72, spd: 96, hp: 96, recoil: 98 },
      next: [],
      isGrinder: true,
      grinderStyle: 'plower',
      fixedBulletDmg: 1,
      bodyDmgMul: 3.30,
      maxHpMul: 3.25,
      reloadMul: 0.72, spdMul: 1.02,
      barrels: [
        { angleDeg:  135, offsetY: -4, len: 32, width: 14, dmgMul: 1.0, spdMul: 0.98, sizeMul: 0.84, recoilMul: 5.2 },
        { angleDeg:  158, offsetY:  4, len: 34, width: 14, dmgMul: 1.0, spdMul: 0.98, sizeMul: 0.84, recoilMul: 5.2 },
        { angleDeg: -135, offsetY:  4, len: 32, width: 14, dmgMul: 1.0, spdMul: 0.98, sizeMul: 0.84, recoilMul: 5.2 },
        { angleDeg: -158, offsetY: -4, len: 34, width: 14, dmgMul: 1.0, spdMul: 0.98, sizeMul: 0.84, recoilMul: 5.2 }
      ]
    },
    turbine: {
      id: 'turbine', name: 'Turbine', tier: 6, reqLv: 110, category: '近接', color: '#ef4444',
      desc: '8枚の湾曲タービンブレードが高速回転する最速級近接戦車！(速5/体4/体当5)',
      trait: '🌀 8枚回転タービンブレード（速5・体4・体当5）',
      ratings: { dmg: 100, rate: 0, spd: 100, hp: 80, recoil: 0 },
      next: [],
      isGrinder: true,
      isShredder: true,
      grinderStyle: 'turbine',
      bodyDmgMul: 3.10,
      maxHpMul: 2.65,
      reloadMul: 1.0, spdMul: 1.04,
      barrels: []
    },
    shuriken: {
      id: 'shuriken', name: 'Shuriken', tier: 6, reqLv: 110, category: '近接', color: '#ef4444',
      desc: 'FuseからLv.110で到達！8本の鋭利な鉄製手裏剣ブレードで装甲を切り裂く！(速3/体5/体当5)',
      trait: '✴️ 8枚手裏剣ブレード（速3・体5・体当5）',
      ratings: { dmg: 100, rate: 0, spd: 60, hp: 100, recoil: 0 },
      next: [],
      isGrinder: true,
      isShredder: true,
      grinderStyle: 'shuriken',
      bodyDmgMul: 3.10,
      maxHpMul: 3.15,
      reloadMul: 1.0, spdMul: 0.80,
      barrels: []
    },
    mega_shredder: {
      id: 'mega_shredder', name: 'Mega Shredder', tier: 6, reqLv: 110, category: '近接', color: '#ef4444',
      desc: 'SharpからLv.110で到達！超極厚の巨大六角装甲で規格外の耐久と破壊力を誇る！(速3.5/体5.5/体当6)',
      trait: '🛡️ 超極厚メガ六角装甲（速3.5・体5.5・体当6）',
      ratings: { dmg: 100, rate: 0, spd: 70, hp: 100, recoil: 0 },
      next: [],
      isGrinder: true,
      isShredder: true,
      grinderStyle: 'mega_shredder',
      bodyDmgMul: 3.65,
      maxHpMul: 3.45,
      reloadMul: 1.0, spdMul: 0.86,
      barrels: []
    },
    guardian: {
      id: 'guardian', name: 'Guardian', tier: 3, reqLv: 42, category: '射撃', color: '#ef4444',
      desc: 'Apexの防御＆推進上位！前方主砲＋左右2門＋後方2門の5門体制で死角なし！',
      trait: '🛡️ 5門全方向ガード＆高反動推進',
      ratings: { dmg: 76, rate: 66, spd: 82, hp: 66, recoil: 86 },
      next: ['rocket'],
      maxHpMul: 1.12,
      reloadMul: 0.96, spdMul: 1.04,
      barrels: [
        { angleDeg:    0, offsetY: 0, len: 42, width: 16, dmgMul: 0.88, spdMul: 1.06, sizeMul: 0.94, recoilMul: 2.4 },
        { angleDeg:   72, offsetY: 0, len: 30, width: 12, dmgMul: 0.46, spdMul: 0.96, sizeMul: 0.80, recoilMul: 1.6 },
        { angleDeg:  -72, offsetY: 0, len: 30, width: 12, dmgMul: 0.46, spdMul: 0.96, sizeMul: 0.80, recoilMul: 1.6 },
        { angleDeg:  145, offsetY: 0, len: 32, width: 13, dmgMul: 0.48, spdMul: 0.96, sizeMul: 0.82, recoilMul: 4.2 },
        { angleDeg: -145, offsetY: 0, len: 32, width: 13, dmgMul: 0.48, spdMul: 0.96, sizeMul: 0.82, recoilMul: 4.2 }
      ]
    },
    rocket: {
      id: 'rocket', name: 'Rocket', tier: 4, reqLv: 60, category: '射撃', color: '#ef4444',
      desc: 'Guardianの超推進進化！前方1門＋右下2門＋左下2門の計4門ロケット噴射で戦場を音速疾走！Lv.80でPhoenixへ進化！',
      trait: '🚀 前1門＋後方4門ロケットブースター',
      ratings: { dmg: 84, rate: 72, spd: 96, hp: 70, recoil: 100 },
      next: ['phoenix', 'bomber'],
      maxHpMul: 1.18,
      reloadMul: 0.88, spdMul: 1.12,
      barrels: [
        { angleDeg:    0, offsetY:  0, len: 46, width: 17, dmgMul: 1.08, spdMul: 1.16, sizeMul: 1.02, recoilMul: 2.0 },
        { angleDeg:  132, offsetY: -4, len: 32, width: 13, dmgMul: 0.44, spdMul: 0.98, sizeMul: 0.82, recoilMul: 5.5 },
        { angleDeg:  154, offsetY:  4, len: 34, width: 13, dmgMul: 0.46, spdMul: 0.98, sizeMul: 0.82, recoilMul: 5.5 },
        { angleDeg: -132, offsetY:  4, len: 32, width: 13, dmgMul: 0.44, spdMul: 0.98, sizeMul: 0.82, recoilMul: 5.5 },
        { angleDeg: -154, offsetY: -4, len: 34, width: 13, dmgMul: 0.46, spdMul: 0.98, sizeMul: 0.82, recoilMul: 5.5 }
      ]
    },
    bomber: {
      id: 'bomber', name: 'Bomber', tier: 5, reqLv: 110, category: 'ユニーク', color: '#c084fc',
      chestUnlock: 'bomber',
      rarity: 'エキゾチック',
      armorStyle: 'blast',
      desc: '【宝箱・エキゾチック】Rocket進化！前方重砲＋後方4門スパイカー推進でブロックを撒きながら突撃！Lv.130でCometへ進化！',
      trait: '🧰💥 エキゾチック・ロケット×後方4門スパイカー',
      ratings: { dmg: 92, rate: 74, spd: 94, hp: 82, recoil: 96 },
      next: ['comet'],
      trapLife: 7.0,
      maxHpMul: 1.32,
      reloadMul: 0.84, spdMul: 1.10,
      barrels: [
        { angleDeg:    0, offsetY:  0, len: 48, width: 19, shape: 'collar', dmgMul: 1.24, spdMul: 1.18, sizeMul: 1.06, recoilMul: 2.0 },
        { angleDeg:  134, offsetY:  0, len: 34, width: 16, shape: 'trap', isTrapBlock: true, dmgMul: 0.62, spdMul: 0.74, sizeMul: 1.14, recoilMul: 4.5 },
        { angleDeg:  158, offsetY:  0, len: 36, width: 16, shape: 'trap', isTrapBlock: true, dmgMul: 0.66, spdMul: 0.74, sizeMul: 1.16, recoilMul: 4.5 },
        { angleDeg: -134, offsetY:  0, len: 34, width: 16, shape: 'trap', isTrapBlock: true, dmgMul: 0.62, spdMul: 0.74, sizeMul: 1.14, recoilMul: 4.5 },
        { angleDeg: -158, offsetY:  0, len: 36, width: 16, shape: 'trap', isTrapBlock: true, dmgMul: 0.66, spdMul: 0.74, sizeMul: 1.16, recoilMul: 4.5 }
      ]
    },
    comet: {
      id: 'comet', name: 'Comet', tier: 6, reqLv: 130, category: 'ユニーク', color: '#38bdf8',
      questUnlock: 'comet',
      armorStyle: 'blast',
      desc: '【クエスト解放】ロケットでロケットまたはCometを75体撃破で解放！前方2連重砲＋後方4門爆速ブースターの彗星戦車！',
      trait: '☄️🚀 クエスト解放・2連砲＆4門彗星ブースター',
      ratings: { dmg: 96, rate: 78, spd: 100, hp: 88, recoil: 100 },
      next: [],
      maxHpMul: 1.40,
      reloadMul: 0.78, spdMul: 1.18,
      barrels: [
        { angleDeg:    0, offsetY: -8, len: 50, width: 16, shape: 'collar', dmgMul: 0.94, spdMul: 1.24, sizeMul: 1.00, recoilMul: 1.6 },
        { angleDeg:    0, offsetY:  8, len: 44, width: 14, shape: 'collar', dmgMul: 0.84, spdMul: 1.22, sizeMul: 0.94, recoilMul: 1.4 },
        { angleDeg:  132, offsetY: -4, len: 34, width: 14, dmgMul: 0.48, spdMul: 1.02, sizeMul: 0.84, recoilMul: 6.2 },
        { angleDeg:  156, offsetY:  4, len: 36, width: 14, dmgMul: 0.50, spdMul: 1.02, sizeMul: 0.84, recoilMul: 6.2 },
        { angleDeg: -132, offsetY:  4, len: 34, width: 14, dmgMul: 0.48, spdMul: 1.02, sizeMul: 0.84, recoilMul: 6.2 },
        { angleDeg: -156, offsetY: -4, len: 36, width: 14, dmgMul: 0.50, spdMul: 1.02, sizeMul: 0.84, recoilMul: 6.2 }
      ]
    },
    phoenix: {
      id: 'phoenix', name: 'Phoenix', tier: 5, reqLv: 80, category: '射撃', color: '#ef4444',
      shopUnlock: 'phoenix',
      decoStyle: 'phoenix_wings',
      desc: '【タンクショップ2💎解放】Rocket進化！黄金の炎翼を背負い高速機動する不死鳥タンク！(ダメ2/連射3/速4)',
      trait: '🔥🪽 ショップ2💎解放・黄金翼フェニックス',
      ratings: { dmg: 40, rate: 60, spd: 80, hp: 74, recoil: 82 },
      next: ['double_phoenix'],
      maxHpMul: 1.24,
      reloadMul: 0.96, spdMul: 1.14,
      barrels: [
        { angleDeg: 0, offsetY: 0, len: 48, width: 18, shape: 'collar', dmgMul: 0.84, spdMul: 1.18, sizeMul: 0.98, recoilMul: 1.8 }
      ]
    },
    double_phoenix: {
      id: 'double_phoenix', name: 'Double Phoenix', tier: 6, reqLv: 110, category: '射撃', color: '#ef4444',
      shopUnlock: 'double_phoenix',
      decoStyle: 'phoenix_wings',
      desc: '【タンクショップ4💎解放】Phoenix進化！2連カラー重砲と黄金翼で圧倒的なスピードを誇る双翼フェニックス！(ダメ3/連射3.5/速5)',
      trait: '🔥🪽 ショップ4💎解放・2連砲＆超高速ダブルフェニックス',
      ratings: { dmg: 60, rate: 70, spd: 100, hp: 82, recoil: 88 },
      next: ['volt'],
      maxHpMul: 1.32,
      reloadMul: 0.84, spdMul: 1.22,
      barrels: [
        { angleDeg: 0, offsetY: -10, len: 48, width: 16, shape: 'collar', dmgMul: 0.78, spdMul: 1.22, sizeMul: 0.96, recoilMul: 1.6 },
        { angleDeg: 0, offsetY:  10, len: 48, width: 16, shape: 'collar', dmgMul: 0.78, spdMul: 1.22, sizeMul: 0.96, recoilMul: 1.6 }
      ]
    },
    volt: {
      id: 'volt', name: 'Volt', tier: 7, reqLv: 130, category: 'ユニーク', color: '#ef4444',
      chestUnlock: 'volt',
      decoStyle: 'volt_orbs',
      desc: '【宝箱限定 20%】Double Phoenix進化！背部の双テスラ球と電磁重砲で稲妻のごとく駆け抜ける超高速ボルト！(ダメ4/連射4/速5.5)',
      trait: '🧰⚡ 宝箱20%限定・超電光スピード（速5.5）ボルト',
      ratings: { dmg: 80, rate: 80, spd: 100, hp: 88, recoil: 92 },
      next: [],
      maxHpMul: 1.40,
      reloadMul: 0.72, spdMul: 1.30,
      barrels: [
        { angleDeg: 0, offsetY: 0, len: 52, width: 22, shape: 'collar', dmgMul: 1.32, spdMul: 1.32, sizeMul: 1.12, recoilMul: 2.2 }
      ]
    },
    orbitron_jr: {
      id: 'orbitron_jr', name: 'Orbitron Jr', tier: 4, reqLv: 60, category: '射撃', color: '#ef4444',
      desc: 'ApexからLv.60で到達する特殊重装砲！黒鉄カラー砲身から高貫通の高速オービット弾を発射！',
      trait: '🪐 Lv.60重装オービット砲＆強烈推進',
      ratings: { dmg: 92, rate: 62, spd: 86, hp: 72, recoil: 94 },
      next: ['side_orbitron'],
      maxHpMul: 1.22,
      reloadMul: 0.92, spdMul: 1.08,
      barrels: [
        { angleDeg: 0, offsetY: 0, len: 46, width: 18, shape: 'collar', dmgMul: 1.48, spdMul: 1.26, sizeMul: 1.14, recoilMul: 4.2 }
      ]
    },
    side_orbitron: {
      id: 'side_orbitron', name: 'Orbitron', tier: 5, reqLv: 80, category: '射撃', color: '#ef4444',
      shopUnlock: 'side_orbitron',
      desc: '【タンクショップ2💎解放】Orbitron Jrの上位！右上・左上の2門カラー砲身から、DNA二重螺旋のように内側へ交差しながら進むオービット弾を発射！',
      trait: '💎🧬 ショップ2💎解放・DNA内側交差オービット弾',
      ratings: { dmg: 94, rate: 60, spd: 84, hp: 76, recoil: 88 },
      next: ['tri_orbitron', 'hover'],
      maxHpMul: 1.28,
      reloadMul: 0.94, spdMul: 1.06,
      barrels: [
        { angleDeg: -28, offsetY: -6, len: 44, width: 17, shape: 'collar', dmgMul: 1.12, spdMul: 1.22, sizeMul: 1.08, recoilMul: 3.0, isCrossOrbit: true, crossSign: -1 },
        { angleDeg:  28, offsetY:  6, len: 44, width: 17, shape: 'collar', dmgMul: 1.12, spdMul: 1.22, sizeMul: 1.08, recoilMul: 3.0, isCrossOrbit: true, crossSign:  1 }
      ]
    },
    hover: {
      id: 'hover', name: 'Hover', tier: 6, reqLv: 110, category: 'ユニーク', color: '#c084fc',
      chestUnlock: 'hover',
      rarity: 'エキゾチック',
      desc: '【宝箱・エキゾチック】Orbitron進化！漆黒＆蛍光ライム装甲の2門ホバーキャノンから超高速DNA交差弾を連射！',
      trait: '🧰🛸 エキゾチック・蛍光ライム2門ホバー交差砲',
      ratings: { dmg: 98, rate: 70, spd: 94, hp: 84, recoil: 84 },
      next: [],
      maxHpMul: 1.38,
      reloadMul: 0.82, spdMul: 1.16,
      barrels: [
        { angleDeg: -24, offsetY: -12, len: 48, width: 18, shape: 'rail', dmgMul: 1.26, spdMul: 1.32, sizeMul: 1.12, recoilMul: 2.6, isCrossOrbit: true, crossSign: -1 },
        { angleDeg:  24, offsetY:  12, len: 48, width: 18, shape: 'rail', dmgMul: 1.26, spdMul: 1.32, sizeMul: 1.12, recoilMul: 2.6, isCrossOrbit: true, crossSign:  1 }
      ]
    },
    tri_orbitron: {
      id: 'tri_orbitron', name: 'Orbitron Sr', tier: 6, reqLv: 100, category: '射撃', color: '#ef4444',
      desc: '右上・前・左上の3門オービトロン砲！左右の弾がDNA螺旋のように内側へ交差し、中央砲が正面を撃ち抜く！',
      trait: '🧬🪐 3門（DNA内側交差＋中央直進）オービット砲',
      ratings: { dmg: 98, rate: 62, spd: 84, hp: 82, recoil: 90 },
      next: ['prime'],
      maxHpMul: 1.34,
      reloadMul: 0.92, spdMul: 1.05,
      barrels: [
        { angleDeg: -30, offsetY: -7, len: 42, width: 16, shape: 'collar', dmgMul: 0.95, spdMul: 1.22, sizeMul: 1.04, recoilMul: 2.5, isCrossOrbit: true, crossSign: -1 },
        { angleDeg:   0, offsetY:  0, len: 48, width: 19, shape: 'collar', dmgMul: 1.30, spdMul: 1.28, sizeMul: 1.16, recoilMul: 3.2 },
        { angleDeg:  30, offsetY:  7, len: 42, width: 16, shape: 'collar', dmgMul: 0.95, spdMul: 1.22, sizeMul: 1.04, recoilMul: 2.5, isCrossOrbit: true, crossSign:  1 }
      ]
    },
    prime: {
      id: 'prime', name: 'Prime', tier: 7, reqLv: 120, category: 'ユニーク', color: '#facc15',
      chestUnlock: 'prime',
      armorStyle: 'twinblast',
      desc: '【シークレット・宝箱解放】Orbitron Srの頂点に君臨する5門黄金戦車！4門DNA交差オービット弾＋超貫通主砲！',
      trait: '👑🧰 宝箱シークレット・5門究極プライム砲',
      ratings: { dmg: 100, rate: 76, spd: 88, hp: 96, recoil: 94 },
      next: [],
      maxHpMul: 1.55,
      reloadMul: 0.80, spdMul: 1.10,
      barrels: [
        { angleDeg: -48, offsetY: -10, len: 38, width: 14, shape: 'collar', dmgMul: 0.88, spdMul: 1.24, sizeMul: 0.98, recoilMul: 1.6, isCrossOrbit: true, crossSign: -1 },
        { angleDeg: -24, offsetY:  -6, len: 44, width: 16, shape: 'collar', dmgMul: 1.02, spdMul: 1.28, sizeMul: 1.06, recoilMul: 2.0, isCrossOrbit: true, crossSign: -1 },
        { angleDeg:   0, offsetY:   0, len: 52, width: 22, shape: 'collar', dmgMul: 1.48, spdMul: 1.34, sizeMul: 1.22, recoilMul: 3.2 },
        { angleDeg:  24, offsetY:   6, len: 44, width: 16, shape: 'collar', dmgMul: 1.02, spdMul: 1.28, sizeMul: 1.06, recoilMul: 2.0, isCrossOrbit: true, crossSign:  1 },
        { angleDeg:  48, offsetY:  10, len: 38, width: 14, shape: 'collar', dmgMul: 0.88, spdMul: 1.24, sizeMul: 0.98, recoilMul: 1.6, isCrossOrbit: true, crossSign:  1 }
      ]
    },
    tridouble: {
      id: 'tridouble', name: 'TriDouble', tier: 3, reqLv: 42, category: '射撃', color: '#ef4444',
      desc: 'Double Sideの上位！3方向（120°間隔）すべてに2連砲身を備えた計6門の全方位弾幕タンク！Lv.60でFourDoubleへ進化！',
      trait: '🔺 3方向×2連（計6門）全方位射撃',
      ratings: { dmg: 80, rate: 64, spd: 46, hp: 62, recoil: 10 },
      next: ['fourdouble'],
      reloadMul: 1.04, spdMul: 0.86,
      barrels: [0, 120, 240].flatMap((a) => [
        { angleDeg: a, offsetY: -7, len: 36, width: 12, dmgMul: 0.48, spdMul: 1.0, sizeMul: 0.82 },
        { angleDeg: a, offsetY:  7, len: 36, width: 12, dmgMul: 0.48, spdMul: 1.0, sizeMul: 0.82 }
      ])
    },
    fourdouble: {
      id: 'fourdouble', name: 'FourDouble', tier: 4, reqLv: 60, category: '射撃', color: '#ef4444',
      desc: 'TriDoubleの上位！前後左右4方向（90°間隔）すべてに2連砲身を備えた計8門の十字弾幕要塞！',
      trait: '✚ 4方向×2連（計8門）十字全方位射撃',
      ratings: { dmg: 86, rate: 66, spd: 44, hp: 68, recoil: 0 },
      next: [],
      maxHpMul: 1.14,
      reloadMul: 1.06, spdMul: 0.84,
      barrels: [0, 90, 180, 270].flatMap((a) => [
        { angleDeg: a, offsetY: -7, len: 37, width: 12, dmgMul: 0.46, spdMul: 1.02, sizeMul: 0.82 },
        { angleDeg: a, offsetY:  7, len: 37, width: 12, dmgMul: 0.46, spdMul: 1.02, sizeMul: 0.82 }
      ])
    },
    eightway: {
      id: 'eightway', name: 'Eightway', tier: 3, reqLv: 42, category: '射撃', color: '#ef4444',
      desc: 'Fourwayの究極上位！45°間隔で全8方向へ同時に弾を放つ鉄壁の全周囲砲台！Lv.60でTwelvewayへ進化！',
      trait: '✳️ 8方向全周囲同時射撃',
      ratings: { dmg: 78, rate: 60, spd: 44, hp: 64, recoil: 0 },
      next: ['twelveway', 'hybrid'],
      reloadMul: 1.12, spdMul: 0.85,
      barrels: [0, 45, 90, 135, 180, 225, 270, 315].map((a) => ({
        angleDeg: a, offsetY: 0, len: 35, width: 13, dmgMul: 0.50, spdMul: 1.0, sizeMul: 0.82
      }))
    },
    twelveway: {
      id: 'twelveway', name: 'Twelveway', tier: 4, reqLv: 60, category: '射撃', color: '#ef4444',
      shopUnlock: 'twelveway',
      desc: '【タンクショップ2💎解放】Eightway進化！30°間隔で全12門の砲身から高連射弾幕を展開！(ダメ3/連射4/速2)',
      trait: '💎✳️ ショップ2💎解放・12方向全周囲連射',
      ratings: { dmg: 60, rate: 80, spd: 40, hp: 72, recoil: 0 },
      next: ['ultra'],
      maxHpMul: 1.22,
      reloadMul: 0.88, spdMul: 0.76,
      barrels: Array.from({ length: 12 }, (_, i) => ({
        angleDeg: i * 30, offsetY: 0, len: 36, width: 11, dmgMul: 0.48, spdMul: 1.02, sizeMul: 0.80
      }))
    },
    ultra: {
      id: 'ultra', name: 'Ultra', tier: 4, reqLv: 110, category: 'ユニーク', color: '#facc15',
      spinUnlock: 'ultra',
      desc: '【スピン0.1%当選解放】Eightwayの伝説的進化！22.5°間隔で全16門の砲身が周囲を埋め尽くす！',
      trait: '🌟 スピン0.1%解放・16門全周囲ウルトラ弾幕',
      ratings: { dmg: 96, rate: 68, spd: 46, hp: 88, recoil: 0 },
      next: [],
      maxHpMul: 1.38,
      reloadMul: 1.08, spdMul: 0.86,
      barrels: Array.from({ length: 16 }, (_, i) => ({
        angleDeg: i * 22.5, offsetY: 0, len: 37, width: 10, dmgMul: 0.44, spdMul: 1.02, sizeMul: 0.78
      }))
    },
    triple: {
      id: 'triple', name: 'Triple', tier: 3, reqLv: 42, category: '射撃', color: '#ef4444',
      desc: 'Triwayの集中火力型！前方へ平行に並ぶ3門砲身から高密度の3連弾を一点集中発射！Lv.80でQuadへ進化！',
      trait: '🔫 前方平行3連・一点集中火力',
      ratings: { dmg: 84, rate: 62, spd: 44, hp: 58, recoil: 66 },
      next: ['quad'],
      reloadMul: 1.04, spdMul: 0.85,
      barrels: [
        { angleDeg: 0, offsetY: -13, len: 35, width: 12, dmgMul: 0.56, spdMul: 1.02, sizeMul: 0.84 },
        { angleDeg: 0, offsetY:   0, len: 41, width: 13, dmgMul: 0.62, spdMul: 1.04, sizeMul: 0.88 },
        { angleDeg: 0, offsetY:  13, len: 35, width: 12, dmgMul: 0.56, spdMul: 1.02, sizeMul: 0.84 }
      ]
    },
    quad: {
      id: 'quad', name: 'Quad', tier: 4, reqLv: 80, category: '射撃', color: '#ef4444',
      shopUnlock: 'quad',
      desc: '【タンクショップ2💎解放】Triple進化！前方平行4門から圧倒的な面火力4連弾を放つ！Lv.130でOrchestra / Dionへ進化！',
      trait: '💎🔫 ショップ2💎解放・前方平行4連集中火力',
      ratings: { dmg: 90, rate: 64, spd: 43, hp: 66, recoil: 72 },
      next: ['orchestra', 'dion'],
      maxHpMul: 1.16,
      reloadMul: 1.02, spdMul: 0.84,
      barrels: [
        { angleDeg: 0, offsetY: -15, len: 34, width: 11, dmgMul: 0.52, spdMul: 1.02, sizeMul: 0.82 },
        { angleDeg: 0, offsetY:  -5, len: 41, width: 12, dmgMul: 0.58, spdMul: 1.04, sizeMul: 0.86 },
        { angleDeg: 0, offsetY:   5, len: 41, width: 12, dmgMul: 0.58, spdMul: 1.04, sizeMul: 0.86 },
        { angleDeg: 0, offsetY:  15, len: 34, width: 11, dmgMul: 0.52, spdMul: 1.02, sizeMul: 0.82 }
      ]
    },
    orchestra: {
      id: 'orchestra', name: 'Orchestra', tier: 6, reqLv: 130, category: '射撃', color: '#ef4444',
      shopUnlock: 'orchestra',
      desc: '【タンクショップ4💎解放】Quad進化！前方平行5門のシンフォニー砲身から高密度5連弾幕を奏でる！',
      trait: '💎🎵 ショップ4💎解放・5門平行オーケストラ弾幕',
      ratings: { dmg: 96, rate: 68, spd: 42, hp: 76, recoil: 78 },
      next: [],
      maxHpMul: 1.28,
      reloadMul: 0.96, spdMul: 0.82,
      barrels: [
        { angleDeg: 0, offsetY: -18, len: 32, width: 10, dmgMul: 0.48, spdMul: 1.02, sizeMul: 0.80 },
        { angleDeg: 0, offsetY:  -9, len: 39, width: 11, dmgMul: 0.54, spdMul: 1.05, sizeMul: 0.84 },
        { angleDeg: 0, offsetY:   0, len: 44, width: 12, dmgMul: 0.60, spdMul: 1.08, sizeMul: 0.88 },
        { angleDeg: 0, offsetY:   9, len: 39, width: 11, dmgMul: 0.54, spdMul: 1.05, sizeMul: 0.84 },
        { angleDeg: 0, offsetY:  18, len: 32, width: 10, dmgMul: 0.48, spdMul: 1.02, sizeMul: 0.80 }
      ]
    },
    dion: {
      id: 'dion', name: 'Dion', tier: 6, reqLv: 130, category: '射撃', color: '#ef4444',
      isSpammer: true,
      shopUnlock: 'dion',
      desc: '【タンクショップ5💎解放】Quad進化！重装甲3連ディオン砲から超高火力＆高連射の弾幕を撃ち込む！Lv.150でTurtle / Leopardへ進化！',
      trait: '💎⚔️ ショップ5💎解放・重装3連ディオン砲',
      ratings: { dmg: 98, rate: 80, spd: 44, hp: 84, recoil: 82 },
      next: ['turtle', 'leopard'],
      maxHpMul: 1.36,
      reloadMul: 0.78, spdMul: 0.83,
      barrels: [
        { angleDeg: 0, offsetY: -13, len: 42, width: 13, shape: 'collar', dmgMul: 0.74, spdMul: 1.12, sizeMul: 0.90 },
        { angleDeg: 0, offsetY:   0, len: 50, width: 18, shape: 'collar', dmgMul: 0.96, spdMul: 1.16, sizeMul: 1.04 },
        { angleDeg: 0, offsetY:  13, len: 42, width: 13, shape: 'collar', dmgMul: 0.74, spdMul: 1.12, sizeMul: 0.90 }
      ]
    },
    turtle: {
      id: 'turtle', name: 'Turtle', tier: 7, reqLv: 150, category: 'ユニーク', color: '#c084fc',
      isSpammer: true,
      chestUnlock: 'turtle',
      rarity: 'エキゾチック',
      armorStyle: 'blast',
      desc: '【宝箱・エキゾチック】DionからLv.150進化！鉄壁の甲羅装甲と3連重砲＋後方トラップで要塞級の耐久力を誇るタートル！',
      trait: '🧰🐢 エキゾチック・鉄壁甲羅3連砲＆超高耐久',
      ratings: { dmg: 100, rate: 76, spd: 32, hp: 100, recoil: 70 },
      next: [],
      trapLife: 8.5,
      maxHpMul: 1.85,
      reloadMul: 0.82, spdMul: 0.72,
      barrels: [
        { angleDeg:    0, offsetY: -12, len: 44, width: 14, shape: 'collar', dmgMul: 0.82, spdMul: 1.14, sizeMul: 0.96 },
        { angleDeg:    0, offsetY:   0, len: 52, width: 18, shape: 'collar', dmgMul: 1.02, spdMul: 1.18, sizeMul: 1.08 },
        { angleDeg:    0, offsetY:  12, len: 44, width: 14, shape: 'collar', dmgMul: 0.82, spdMul: 1.14, sizeMul: 0.96 },
        { angleDeg:  150, offsetY:   0, len: 34, width: 16, shape: 'trap', isTrapBlock: true, dmgMul: 0.72, spdMul: 0.72, sizeMul: 1.18 },
        { angleDeg: -150, offsetY:   0, len: 34, width: 16, shape: 'trap', isTrapBlock: true, dmgMul: 0.72, spdMul: 0.72, sizeMul: 1.18 }
      ]
    },
    leopard: {
      id: 'leopard', name: 'Leopard', tier: 7, reqLv: 150, category: 'ユニーク', color: '#c084fc',
      isSpammer: true,
      chestUnlock: 'leopard',
      rarity: 'エキゾチック',
      armorStyle: 'twinblast',
      desc: '【宝箱・エキゾチック】DionからLv.150進化！豹のような超高速機動と2連重砲＋側面スラスターで獲物を一瞬で仕留める！',
      trait: '🧰🐆 エキゾチック・超高速2連重砲レオパード',
      ratings: { dmg: 100, rate: 88, spd: 96, hp: 86, recoil: 86 },
      next: [],
      maxHpMul: 1.40,
      reloadMul: 0.68, spdMul: 1.16,
      barrels: [
        { angleDeg:    0, offsetY: -10, len: 48, width: 17, shape: 'collar', dmgMul: 0.96, spdMul: 1.24, sizeMul: 1.04 },
        { angleDeg:    0, offsetY:  10, len: 48, width: 17, shape: 'collar', dmgMul: 0.96, spdMul: 1.24, sizeMul: 1.04 },
        { angleDeg:  145, offsetY:   0, len: 30, width: 12, dmgMul: 0.46, spdMul: 1.04, sizeMul: 0.82, recoilMul: 4.0 },
        { angleDeg: -145, offsetY:   0, len: 30, width: 12, dmgMul: 0.46, spdMul: 1.04, sizeMul: 0.82, recoilMul: 4.0 }
      ]
    },
    fiveway: {
      id: 'fiveway', name: 'Fiveway', tier: 3, reqLv: 42, category: '射撃', color: '#ef4444',
      desc: 'Triwayの広角制圧型！前方5方向へ扇状に弾幕を広げ、広範囲の敵を一気に制圧！',
      trait: '🌊 前方5方向・広角扇状弾幕',
      ratings: { dmg: 82, rate: 60, spd: 44, hp: 58, recoil: 68 },
      next: ['scatter'],
      reloadMul: 1.08, spdMul: 0.84,
      barrels: [
        { angleDeg: -30, offsetY: 0, len: 32, width: 11, dmgMul: 0.44, spdMul: 0.96, sizeMul: 0.78 },
        { angleDeg: -15, offsetY: 0, len: 36, width: 12, dmgMul: 0.48, spdMul: 1.00, sizeMul: 0.82 },
        { angleDeg:   0, offsetY: 0, len: 40, width: 13, dmgMul: 0.54, spdMul: 1.04, sizeMul: 0.86 },
        { angleDeg:  15, offsetY: 0, len: 36, width: 12, dmgMul: 0.48, spdMul: 1.00, sizeMul: 0.82 },
        { angleDeg:  30, offsetY: 0, len: 32, width: 11, dmgMul: 0.44, spdMul: 0.96, sizeMul: 0.78 }
      ]
    },
    scatter: {
      id: 'scatter', name: 'Scatter', tier: 4, reqLv: 60, category: '射撃', color: '#ef4444',
      shopUnlock: 'scatter',
      desc: '【タンクショップ2💎解放】Fivewayの上位！前方扇状に密集配置された7門の砲身から広範囲の弾幕の壁を放つ！',
      trait: '💎🌊 ショップ2💎解放・7門スキャッター弾幕',
      ratings: { dmg: 88, rate: 60, spd: 43, hp: 64, recoil: 74 },
      next: ['grapeshot'],
      maxHpMul: 1.14,
      reloadMul: 1.10, spdMul: 0.83,
      barrels: [-48, -32, -16, 0, 16, 32, 48].map((a, idx) => ({
        angleDeg: a, offsetY: 0, len: 31 + (3 - Math.abs(idx - 3)) * 3.5, width: 11,
        dmgMul: 0.42 + (3 - Math.abs(idx - 3)) * 0.03, spdMul: 0.98 + (3 - Math.abs(idx - 3)) * 0.02, sizeMul: 0.78
      }))
    },
    grapeshot: {
      id: 'grapeshot', name: 'Grapeshot', tier: 5, reqLv: 80, category: '射撃', color: '#ef4444',
      shopUnlock: 'grapeshot',
      desc: '【タンクショップ4💎解放】Scatterの究極上位！前方半円を埋め尽くす9門の密集砲身から圧倒的なブドウ弾幕を掃射！',
      trait: '💎🍇 ショップ4💎解放・9門グレープショット',
      ratings: { dmg: 94, rate: 62, spd: 42, hp: 70, recoil: 80 },
      next: [],
      maxHpMul: 1.22,
      reloadMul: 1.12, spdMul: 0.82,
      barrels: [-64, -48, -32, -16, 0, 16, 32, 48, 64].map((a, idx) => ({
        angleDeg: a, offsetY: 0, len: 30 + (4 - Math.abs(idx - 4)) * 3.2, width: 10.5,
        dmgMul: 0.39 + (4 - Math.abs(idx - 4)) * 0.025, spdMul: 0.98 + (4 - Math.abs(idx - 4)) * 0.02, sizeMul: 0.76
      }))
    },

    // ===== ユニーククエスト解放クラスター系統（Blast系：攻撃力1/3弱体化＆破裂5発！） =====
    blast_lord: {
      id: 'blast_lord', name: 'Blast Lord', tier: 2, reqLv: 30, category: 'ユニーク', color: '#ef4444',
      questUnlock: 'u_blast_lord',
      armorStyle: 'blast',
      desc: '【ユニーククエスト報酬】装甲バンド付きクラスター砲！弾が壊れると爆発して5発の小弾が飛び散る！',
      trait: '💥 弾破壊時に小弾5発へクラスター分裂！',
      ratings: { dmg: 45, rate: 52, spd: 44, hp: 74, recoil: 68 },
      next: ['twinblast'],
      maxHpMul: 1.18,
      reloadMul: 1.38, spdMul: 0.85,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 40, width: 18, shape: 'collar', dmgMul: 0.58, spdMul: 0.98, sizeMul: 1.30, isCluster: true, clusterCount: 5 }]
    },
    twinblast: {
      id: 'twinblast', name: 'Twinblast', tier: 3, reqLv: 42, category: 'ユニーク', color: '#ef4444',
      questUnlock: 'u_twinblast',
      armorStyle: 'twinblast',
      desc: '【ユニーククエスト報酬】クロス装甲＋2門クラスター砲！2発同時に5分裂クラスター弾を発射！',
      trait: '💥💥 2門クラスター（各5発分裂）',
      ratings: { dmg: 52, rate: 50, spd: 42, hp: 78, recoil: 74 },
      next: ['triblast'],
      maxHpMul: 1.24,
      reloadMul: 1.44, spdMul: 0.84,
      barrels: [
        { angleDeg: 0, offsetY: -8, len: 40, width: 16, shape: 'collar', dmgMul: 0.54, spdMul: 0.98, sizeMul: 1.18, isCluster: true, clusterCount: 5 },
        { angleDeg: 0, offsetY:  8, len: 40, width: 16, shape: 'collar', dmgMul: 0.54, spdMul: 0.98, sizeMul: 1.18, isCluster: true, clusterCount: 5 }
      ]
    },
    triblast: {
      id: 'triblast', name: 'Triblast', tier: 4, reqLv: 60, category: 'ユニーク', color: '#ef4444',
      questUnlock: 'u_triblast',
      armorStyle: 'twinblast',
      desc: '【ユニーククエスト報酬】3門のクラスター砲を搭載！前方3方向へ5分裂クラスター弾を展開！',
      trait: '💥×3 3門クラスター（各5発分裂）',
      ratings: { dmg: 58, rate: 48, spd: 40, hp: 82, recoil: 78 },
      next: ['fourblast'],
      maxHpMul: 1.30,
      reloadMul: 1.48, spdMul: 0.82,
      barrels: [
        { angleDeg: -10, offsetY: -8, len: 38, width: 15, shape: 'collar', dmgMul: 0.50, spdMul: 0.98, sizeMul: 1.12, isCluster: true, clusterCount: 5 },
        { angleDeg:   0, offsetY:  0, len: 42, width: 16, shape: 'collar', dmgMul: 0.52, spdMul: 1.00, sizeMul: 1.16, isCluster: true, clusterCount: 5 },
        { angleDeg:  10, offsetY:  8, len: 38, width: 15, shape: 'collar', dmgMul: 0.50, spdMul: 0.98, sizeMul: 1.12, isCluster: true, clusterCount: 5 }
      ]
    },
    fourblast: {
      id: 'fourblast', name: 'Fourblast', tier: 5, reqLv: 80, category: 'ユニーク', color: '#ef4444',
      questUnlock: 'u_fourblast',
      armorStyle: 'twinblast',
      desc: '【ユニーククエスト報酬】4門の重装甲クラスター砲！広角4方向へ5分裂弾を一斉掃射！',
      trait: '💥×4 4門クラスター（各5発分裂）',
      ratings: { dmg: 64, rate: 46, spd: 38, hp: 86, recoil: 82 },
      next: ['spammer_blast'],
      maxHpMul: 1.36,
      reloadMul: 1.54, spdMul: 0.80,
      barrels: [
        { angleDeg: -15, offsetY: -10, len: 36, width: 14, shape: 'collar', dmgMul: 0.46, spdMul: 0.96, sizeMul: 1.06, isCluster: true, clusterCount: 5 },
        { angleDeg:  -5, offsetY:  -4, len: 42, width: 15, shape: 'collar', dmgMul: 0.48, spdMul: 1.00, sizeMul: 1.10, isCluster: true, clusterCount: 5 },
        { angleDeg:   5, offsetY:   4, len: 42, width: 15, shape: 'collar', dmgMul: 0.48, spdMul: 1.00, sizeMul: 1.10, isCluster: true, clusterCount: 5 },
        { angleDeg:  15, offsetY:  10, len: 36, width: 14, shape: 'collar', dmgMul: 0.46, spdMul: 0.96, sizeMul: 1.06, isCluster: true, clusterCount: 5 }
      ]
    },
    spammer_blast: {
      id: 'spammer_blast', name: 'Spammer Blast', tier: 6, reqLv: 110, category: 'ユニーク', color: '#ef4444',
      questUnlock: 'u_spammer_blast',
      armorStyle: 'twinblast',
      desc: '【ユニーククエスト報酬】スパマー型の超高速連射クラスター砲！5分裂弾を休まず連射し続ける究極のブラスト！',
      trait: '🔥💥 スパマー式高速連射クラスター（5発分裂）',
      ratings: { dmg: 60, rate: 84, spd: 38, hp: 90, recoil: 80 },
      next: ['storm_blast'],
      maxHpMul: 1.42,
      reloadMul: 0.62, spdMul: 0.79,
      barrels: [
        { angleDeg: 0, offsetY: 0, len: 42, width: 22, shape: 'collar', spread: 14, dmgMul: 0.44, spdMul: 1.02, sizeMul: 1.14, isCluster: true, clusterCount: 5 }
      ]
    },
    storm_blast: {
      id: 'storm_blast', name: 'Storm Blast', tier: 7, reqLv: 140, category: 'ユニーク', color: '#ef4444',
      questUnlock: 'u_storm_blast',
      armorStyle: 'twinblast',
      desc: '【ユニーククエスト報酬】スパマーブラスト300体撃破で解放！冷却リング砲身から5分裂クラスター弾を嵐のように超連射！',
      trait: '🌪️💥 超連射ストームクラスター（5発分裂）',
      ratings: { dmg: 68, rate: 96, spd: 38, hp: 96, recoil: 84 },
      next: [],
      maxHpMul: 1.50,
      reloadMul: 0.44, spdMul: 0.78,
      barrels: [
        { angleDeg: 0, offsetY: 0, len: 45, width: 22, shape: 'ribbed', spread: 12, dmgMul: 0.42, spdMul: 1.06, sizeMul: 1.12, isCluster: true, clusterCount: 5 }
      ]
    },
    railgun: {
      id: 'railgun', name: 'Railgun', tier: 5, reqLv: 110, category: 'レールガン', color: '#ef4444',
      shopUnlock: 'railgun',
      desc: '【タンクショップ5k解放】DefaultからLv.110で進化！ビームエネルギーを消費し、前方一定距離の敵・弾・ブロックを弾体力無視で完全貫通一掃！低体力のため近接には弱い。',
      trait: '⚡ ビームエネルギー貫通レーザー（低体力・近接に弱い）',
      ratings: { dmg: 100, rate: 40, spd: 44, hp: 28, recoil: 92 },
      next: ['double_railgun'],
      hasBeamEnergy: true,
      beamCost: 26,
      beamRangeMul: 1.0,
      beamWidth: 26,
      beamColor: '#38bdf8',
      maxHpMul: 0.68,
      reloadMul: 1.18, spdMul: 0.84,
      barrels: [{ angleDeg: 0, offsetY: 0, len: 52, width: 17, shape: 'rail', dmgMul: 2.35, spdMul: 1.0, sizeMul: 1.0, recoilMul: 3.4 }]
    },
    double_railgun: {
      id: 'double_railgun', name: 'Double Railgun', tier: 6, reqLv: 130, category: 'レールガン', color: '#ef4444',
      shopUnlock: 'double_railgun',
      desc: '【タンクショップ7.5k解放】RailgunからLv.130で進化！真紅のコイルを纏う2連電磁砲から極太の超貫通レーザーを放ち前方を一瞬で焼き払う！',
      trait: '⚡🔴 2連超極太・完全貫通ダブルレールガン（低体力）',
      ratings: { dmg: 100, rate: 48, spd: 42, hp: 32, recoil: 98 },
      next: [],
      hasBeamEnergy: true,
      beamCost: 34,
      beamRangeMul: 1.16,
      beamWidth: 38,
      beamColor: '#ef4444',
      maxHpMul: 0.72,
      reloadMul: 1.12, spdMul: 0.82,
      barrels: [
        { angleDeg: 0, offsetY: -11, len: 52, width: 16, shape: 'rail_red', dmgMul: 1.60, spdMul: 1.0, sizeMul: 1.0, recoilMul: 2.4 },
        { angleDeg: 0, offsetY:  11, len: 52, width: 16, shape: 'rail_red', dmgMul: 1.60, spdMul: 1.0, sizeMul: 1.0, recoilMul: 2.4 }
      ]
    }
  };

  // 🛒 タンクショップ販売商品（購入すると進化系へ解放！）
  const TANK_SHOP_ITEMS = [
    { id: 'side_storm',     name: 'Side Storm',     rarity: 'レア',           color: '#38bdf8', priceCoins: 500,  reqLv: 80,  parentName: 'Storm',           desc: 'StormからLv.80で進化！前ストーム＋左右スパイカーの攻防一体砲！' },
    { id: 'mega_freezer',   name: 'Mega Freezer',   rarity: 'エピック',       color: '#7dd3fc', priceCoins: 1000, reqLv: 90,  parentName: 'Triple Freezer',  desc: 'Triple FreezerからLv.90で進化可能になる超巨大1門ノズルの氷タンク！' },
    { id: 'mega_flame',     name: 'Mega Flame',     rarity: 'エピック',       color: '#fb923c', priceCoins: 1000, reqLv: 90,  parentName: 'Triple Flame',    desc: 'Triple FlameからLv.90で進化可能になる超巨大1門ノズルの炎タンク！' },
    { id: 'mega_birdshot',  name: 'Mega Birdshot',  rarity: 'エピック',       color: '#38bdf8', priceCoins: 1000, reqLv: 60,  parentName: 'Double Birdshot', desc: 'Double BirdshotからLv.60で進化可能！12発の高速メガ散弾を連射！' },
    { id: 'mega_buckshot',  name: 'Mega Buckshot',  rarity: 'エピック',       color: '#f97316', priceCoins: 1000, reqLv: 60,  parentName: 'Double Buckshot', desc: 'Double BuckshotからLv.60で進化可能！超重量8発メガ散弾で一撃粉砕！' },
    { id: 'hyper_storm',    name: 'Hyper Storm',    rarity: 'レジェンダリー', color: '#22d3ee', priceCoins: 1500, reqLv: 110, parentName: 'Side Storm',      desc: 'Side StormからLv.110で進化！ストーム＋前通常＋左右＆後方スパイカー！' },
    { id: 'hybrid',         name: 'Hybrid',         rarity: 'レジェンダリー', color: '#a855f7', priceCoins: 1500, reqLv: 60,  parentName: 'Triple Spiker',   desc: 'Triple SpikerからLv.60で進化可能！シューター4門×スパイカー4門の8方向要塞！' },
    { id: 'all_spiker',     name: 'All Spiker',     rarity: 'ミシック',       color: '#facc15', priceCoins: 5000, reqLv: 60,  parentName: 'Triple Spiker',   desc: 'Triple SpikerからLv.60で進化可能！全面8方向へトラップブロックを展開！' },
    { id: 'railgun',        name: 'Railgun',        rarity: 'ミシック',       color: '#38bdf8', priceCoins: 5000, reqLv: 110, parentName: 'Default',         desc: 'DefaultからLv.110で進化！ビームエネルギーで前方を完全貫通一掃！（低体力）' },
    { id: 'double_railgun', name: 'Double Railgun', rarity: 'エキゾチック',   color: '#ef4444', priceCoins: 7500, reqLv: 130, parentName: 'Railgun',         desc: 'RailgunからLv.130で進化！2連真紅レール砲で前方を焼き払う究極貫通ビーム！' },
    { id: 'cyborg',         name: 'Cyborg',         rarity: 'エキゾチック',   color: '#38bdf8', priceCoins: 8000, reqLv: 130, parentName: 'Hi-Gunner',       desc: 'Hi-GunnerからLv.130で進化！超ワイド一体型サイボーグ砲！(ダメ4.5/連射3.5/速2.5)' },
    { id: 'phoenix',        name: 'Phoenix',        rarity: 'レジェンダリー', color: '#facc15', priceDiamonds: 2, reqLv: 80,  parentName: 'Rocket',          desc: 'RocketからLv.80で進化！黄金翼を背負う高速フェニックス！(ダメ2/連射3/速4)' },
    { id: 'double_phoenix', name: 'Double Phoenix', rarity: 'ミシック',       color: '#f97316', priceDiamonds: 4, reqLv: 110, parentName: 'Phoenix',         desc: 'PhoenixからLv.110で進化！2連重砲＆超高速の双翼フェニックス！(ダメ3/連射3.5/速5)' },
    { id: 'twelveway',      name: 'Twelveway',      rarity: 'レジェンダリー', color: '#38bdf8', priceDiamonds: 2, reqLv: 60,  parentName: 'Eightway',        desc: 'EightwayからLv.60で進化！12方向全周囲連射！(ダメ3/連射4/速2)' },
    { id: 'scatter',        name: 'Scatter',        rarity: 'レジェンダリー', color: '#38bdf8', priceDiamonds: 2, reqLv: 60,  parentName: 'Fiveway',         desc: 'FivewayからLv.60で進化！7門広角スキャッター弾幕！' },
    { id: 'grapeshot',      name: 'Grapeshot',      rarity: 'ミシック',       color: '#a855f7', priceDiamonds: 4, reqLv: 80,  parentName: 'Scatter',         desc: 'ScatterからLv.80で進化！9門半円グレープショット！' },
    { id: 'plower',         name: 'Plower',         rarity: 'レア',           color: '#38bdf8', priceDiamonds: 1, reqLv: 80,  parentName: 'Fuse / Sharp',    desc: 'Fuse/SharpからLv.80で進化！前面ブルドーザー＋後方反動加速！' },
    { id: 'side_orbitron',  name: 'Orbitron',       rarity: 'レジェンダリー', color: '#38bdf8', priceDiamonds: 2, reqLv: 80,  parentName: 'Orbitron Jr',     desc: 'Orbitron JrからLv.80で進化！DNA内側交差2門オービット砲！' },
    { id: 'quad',           name: 'Quad',           rarity: 'レジェンダリー', color: '#38bdf8', priceDiamonds: 2, reqLv: 80,  parentName: 'Triple',          desc: 'TripleからLv.80で進化！前方平行4門の集中火力砲！' },
    { id: 'orchestra',      name: 'Orchestra',      rarity: 'ミシック',       color: '#a855f7', priceDiamonds: 4, reqLv: 130, parentName: 'Quad',            desc: 'QuadからLv.130で進化！前方平行5門オーケストラ弾幕！' },
    { id: 'dion',           name: 'Dion',           rarity: 'エキゾチック',   color: '#facc15', priceDiamonds: 5, reqLv: 130, parentName: 'Quad',            desc: 'QuadからLv.130で進化！重装3連ディオン砲！Turtle/Leopardへ進化！' }
  ];

  // 🎡 ルーレットホイール6マス報酬テーブル（画像準拠！Ultra 0.1% / Allspiker [永久] 0.9%）
  const SPIN_REWARDS = [
    { id: 'sp_dia2',     label: '💎 +2 ダイヤ',      short: '+2💎',       type: 'diamonds',    amount: 2,            weight: 30.0, color: '#facc15', icon: '💎' },
    { id: 'sp_allspkr',  label: '✳️ Allspiker [永久]', short: 'Allspiker', type: 'unlock_shop', tankId: 'all_spiker', weight: 0.9,  color: '#22c55e', icon: '✳️' },
    { id: 'sp_xp75k',    label: '⭐ +75,000 XP',     short: '+75,000',    type: 'xp',          amount: 75000,        weight: 14.0, color: '#3b82f6', icon: '⭐' },
    { id: 'sp_dia5',     label: '💎 +5 ダイヤ',      short: '+5💎',       type: 'diamonds',    amount: 5,            weight: 10.0, color: '#d946ef', icon: '💎' },
    { id: 'sp_ultra',    label: '🌟 Ultra [永久]',   short: 'Ultra',      type: 'unlock_tank', tankId: 'ultra',      weight: 0.1,  color: '#f43f5e', icon: '🌟' },
    { id: 'sp_xp20k',    label: '⭐ +20,000 XP',     short: '+20,000',    type: 'xp',          amount: 20000,        weight: 45.0, color: '#fb923c', icon: '⭐' }
  ];

  // 🛒 タンクショップ観覧用カタログ（参考用）
  const TANK_SHOP_SHOWCASE = [
    { id: 'shop_railgun',    name: 'Railgun',        rarity: 'レジェンダリー', color: '#22d3ee', price: '12,000', desc: '超高速・超貫通の電磁レール砲。（購入機能は今後実装）', barrels: [{ angleDeg: 0, offsetY: 0, len: 52, width: 15, shape: 'rail' }] },
    { id: 'shop_snowflake',  name: 'Snowflake',      rarity: 'ユニーク',       color: '#a5f3fc', price: '25,000', desc: '6方向ショットガンから氷散弾を一斉発射！（購入機能は今後実装）', barrels: [0,60,120,180,240,300].map(a => ({ angleDeg: a, offsetY: 0, len: 36, width: 18, shape: 'trap' })) },
    { id: 'shop_hyper',      name: 'Hyper',          rarity: 'ユニーク',       color: '#e879f9', price: '50,000', desc: '密集連射砲身から弾幕の壁を生み出す！（購入機能は今後実装）', barrels: [{ angleDeg: -10, offsetY: -10, len: 34, width: 11 }, { angleDeg: 10, offsetY: 10, len: 34, width: 11 }, { angleDeg: 0, offsetY: 0, len: 48, width: 15 }] },
    { id: 'shop_ultra',      name: 'Ultra',          rarity: 'エキゾチック',   color: '#facc15', price: '100,000', desc: '22.5°間隔で16門の砲身が円周状に並ぶ伝説の戦車！（購入機能は今後実装）', barrels: Array.from({length:16}, (_,i)=>({ angleDeg: i*22.5, offsetY: 0, len: 36, width: 9 })) },
    { id: 'shop_double_fl',  name: 'Double Flame',   rarity: 'レア',           color: '#fb923c', price: '4,500',  desc: '2門の穴あき火炎放射器を搭載！（購入機能は今後実装）', barrels: [{ angleDeg: -8, offsetY: -8, len: 36, width: 18, shape: 'flame' }, { angleDeg: 8, offsetY: 8, len: 36, width: 18, shape: 'flame' }] },
    { id: 'shop_double_fr',  name: 'Double Freezer', rarity: 'レア',           color: '#7dd3fc', price: '4,500',  desc: '2門の白ノズルで広範囲を極寒減速！（購入機能は今後実装）', barrels: [{ angleDeg: -8, offsetY: -8, len: 36, width: 16, shape: 'white' }, { angleDeg: 8, offsetY: 8, len: 36, width: 16, shape: 'white' }] }
  ];

  // 🎁 プレイ時間ギフト9種（遊んだ時間に応じて解放・受取可能！）
  const GIFT_DEFS = [
    { id: 'g1', reqSec: 30,   label: '30秒',  icon: '🎁', rewardXp: 600,   title: 'ビギナーギフト' },
    { id: 'g2', reqSec: 90,   label: '1分30秒', icon: '⭐', rewardXp: 1400,  title: 'スターギフト' },
    { id: 'g3', reqSec: 180,  label: '3分',   icon: '🎁', rewardXp: 2800,  title: 'バトルギフト' },
    { id: 'g4', reqSec: 300,  label: '5分',   icon: '🌟', rewardXp: 5000,  title: 'スーパーギフト' },
    { id: 'g5', reqSec: 480,  label: '8分',   icon: '🎁', rewardXp: 8500,  title: 'ハイパーギフト' },
    { id: 'g6', reqSec: 720,  label: '12分',  icon: '👑', rewardXp: 14000, title: 'ロイヤルギフト' },
    { id: 'g7', reqSec: 1020, label: '17分',  icon: '🎁', rewardXp: 22000, title: 'マスターギフト' },
    { id: 'g8', reqSec: 1380, label: '23分',  icon: '✨', rewardXp: 34000, title: 'レジェンドギフト' },
    { id: 'g9', reqSec: 1800, label: '30分',  icon: '🏆', rewardXp: 55000, title: 'アルティメットギフト' }
  ];

  const STARTER_EVOLUTIONS = ['flame', 'double', 'scout', 'spammer', 'side', 'grinder', 'freezer'];
  const SPECIAL_EVOLUTIONS = ['blast_lord', 'twinblast', 'triblast', 'fourblast', 'spammer_blast', 'storm_blast'];
  const LOCKED_EVOLUTIONS = [];

  // クエスト定義（v2.0：複数条件を1クエストに統合＆ユニーククエスト名はタンク名のみ！）
  const QUEST_DEFS = [
    { id: 'd_kills',   cat: 'daily',  title: 'デイリーバトル',   desc: '敵戦車を5台倒す',           type: 'kill_tank',         target: 5,  rewardXp: 2500,  rewardCoins: 80,  icon: '⚔️' },
    { id: 'd_glow',    cat: 'daily',  title: 'デイリーレア',     desc: '光るブロックを1個破壊する', type: 'shape_glow',        target: 1,  rewardXp: 3500,  rewardCoins: 100, icon: '✨' },
    { id: 'w_kills',   cat: 'weekly', title: 'ウィークリー撃破王', desc: '敵戦車を25台倒す',        type: 'kill_tank',         target: 25, rewardXp: 15000, rewardCoins: 350, rewardSpins: 1, icon: '👑' },
    { id: 'w_level',   cat: 'weekly', title: 'ウィークリー成長',   desc: 'レベル50に到達する',      type: 'reach_level',       target: 50, rewardXp: 12000, rewardCoins: 250, rewardSpins: 1, icon: '🌟' },
    { id: 'u_blast_lord',    cat: 'unique', title: 'Blast Lord',    desc: '射撃クラスでタンクを10体倒す',       type: 'kill_with_shooter',       target: 10,  rewardXp: 8000,   rewardCoins: 150,  unlockTank: 'blast_lord',    icon: '💥' },
    { id: 'u_twinblast',     cat: 'unique', title: 'Twinblast',     desc: 'ブラストロードでタンクを25体倒す',   type: 'kill_with_blast_lord',    target: 25,  rewardXp: 18000,  rewardCoins: 300,  unlockTank: 'twinblast',     requiresTank: 'blast_lord',    icon: '💥' },
    { id: 'u_triblast',      cat: 'unique', title: 'Triblast',      desc: 'ツインブラストでタンクを50体倒す',   type: 'kill_with_twinblast',     target: 50,  rewardXp: 35000,  rewardCoins: 500,  unlockTank: 'triblast',      requiresTank: 'twinblast',     icon: '💥' },
    { id: 'u_fourblast',     cat: 'unique', title: 'Fourblast',     desc: 'トライブラストでタンクを100体倒す',  type: 'kill_with_triblast',      target: 100, rewardXp: 70000,  rewardCoins: 800,  unlockTank: 'fourblast',     requiresTank: 'triblast',      icon: '💥' },
    { id: 'u_spammer_blast', cat: 'unique', title: 'Spammer Blast', desc: 'フォアブラストでタンクを200体倒す',  type: 'kill_with_fourblast',     target: 200, rewardXp: 140000, rewardCoins: 1500, unlockTank: 'spammer_blast', requiresTank: 'fourblast',     icon: '🔥' },
    { id: 'u_storm_blast',   cat: 'unique', title: 'Storm Blast',   desc: 'スパマーブラストでタンクを300体倒す', type: 'kill_with_spammer_blast', target: 300, rewardXp: 280000, rewardCoins: 3000, unlockTank: 'storm_blast',   requiresTank: 'spammer_blast', icon: '🌪️' },
    {
      id: 'u_hydra_storm', cat: 'unique', title: 'Hydra Storm',
      desc: 'ストーム25体・サイドストーム50体・ハイパーストーム100体を撃破',
      conditions: [
        { type: 'kill_with_storm',       label: 'ストームで撃破',       target: 25  },
        { type: 'kill_with_side_storm',  label: 'サイドストームで撃破', target: 50  },
        { type: 'kill_with_hyper_storm', label: 'ハイパーストームで撃破', target: 100 }
      ],
      rewardXp: 130000, rewardCoins: 1750, unlockTank: 'hydra_storm', icon: '🐉'
    },
    {
      id: 'u_ares', cat: 'unique', title: 'Ares',
      desc: 'アテナで25体・近接クラスで10体・射撃クラスで10体を撃破',
      conditions: [
        { type: 'kill_with_athena',  label: 'アテナで撃破',     target: 25 },
        { type: 'kill_with_melee',   label: '近接クラスで撃破', target: 10 },
        { type: 'kill_with_shooter', label: '射撃クラスで撃破', target: 10 }
      ],
      rewardXp: 45000, rewardCoins: 600, unlockTank: 'ares', icon: '⚔️'
    },
    {
      id: 'u_apollo', cat: 'unique', title: 'Apollo',
      desc: 'アレスで50体・近接クラスで25体・射撃クラスで25体を撃破',
      requiresTank: 'ares',
      conditions: [
        { type: 'kill_with_ares',    label: 'アレスで撃破',     target: 50 },
        { type: 'kill_with_melee',   label: '近接クラスで撃破', target: 25 },
        { type: 'kill_with_shooter', label: '射撃クラスで撃破', target: 25 }
      ],
      rewardXp: 110000, rewardCoins: 1200, unlockTank: 'apollo', icon: '☀️'
    },
    {
      id: 'u_blunderbuss', cat: 'unique', title: 'Blunderbuss',
      desc: 'ショットガンクラス（バックショット・バードショットとその進化系）でタンクを400体倒す',
      type: 'kill_with_shotgun', target: 400,
      rewardXp: 180000, rewardCoins: 2000, unlockTank: 'blunderbuss', icon: '🎺'
    },
    {
      id: 'u_hi_tundra', cat: 'unique', title: 'Hi-Tundra',
      desc: 'ツンドラで200体のタンクを倒す',
      type: 'kill_with_tundra', target: 200,
      rewardXp: 200000, rewardCoins: 2200, unlockTank: 'hi_tundra', icon: '❄️'
    },
    {
      id: 'u_emperor', cat: 'unique', title: 'Emperor',
      desc: 'グラディエーターとして200体のタンクを倒す',
      type: 'kill_with_gladiator', target: 200,
      rewardXp: 200000, rewardCoins: 2200, unlockTank: 'emperor', icon: '👑'
    },
    {
      id: 'u_gatler', cat: 'unique', title: 'Gatler',
      desc: 'スパマークラスで100体タンクを倒す',
      type: 'kill_with_spammer', target: 100,
      rewardXp: 50000, rewardCoins: 600, unlockTank: 'gatler', icon: '🔋'
    },
    {
      id: 'u_minigun', cat: 'unique', title: 'Minigun',
      desc: 'ガトラーで100体タンクを倒す',
      type: 'kill_with_gatler', target: 100,
      requiresTank: 'gatler',
      rewardXp: 90000, rewardCoins: 1000, unlockTank: 'minigun', icon: '🔫'
    },
    {
      id: 'u_rotary', cat: 'unique', title: 'Rotary',
      desc: 'ミニガンで200体タンクを倒す',
      type: 'kill_with_minigun', target: 200,
      requiresTank: 'minigun',
      rewardXp: 190000, rewardCoins: 2000, unlockTank: 'rotary', icon: '🌪️'
    },
    {
      id: 'u_chaingun', cat: 'unique', title: 'Chaingun',
      desc: 'ミニガンで50体＆スパマークラスで150体タンクを倒す',
      requiresTank: 'minigun',
      conditions: [
        { type: 'kill_with_minigun', label: 'ミニガンで撃破',       target: 50  },
        { type: 'kill_with_spammer', label: 'スパマークラスで撃破', target: 150 }
      ],
      rewardXp: 200000, rewardCoins: 2200, unlockTank: 'chaingun', icon: '🛡️'
    },
    {
      id: 'u_machinegun', cat: 'unique', title: 'Machinegun',
      desc: 'ミニガンで50体＆スナイパークラスで150体タンクを倒す',
      requiresTank: 'minigun',
      conditions: [
        { type: 'kill_with_minigun', label: 'ミニガンで撃破',         target: 50  },
        { type: 'kill_with_sniper',  label: 'スナイパークラスで撃破', target: 150 }
      ],
      rewardXp: 200000, rewardCoins: 2200, unlockTank: 'machinegun', icon: '🎯'
    },
    {
      id: 'u_hypershot', cat: 'unique', title: 'Hypershot',
      desc: 'スナイパークラスで175体タンクを倒す＆スナイパークラスでスナイパークラスを25体倒す',
      conditions: [
        { type: 'kill_with_sniper',        label: 'スナイパークラスで撃破',         target: 175 },
        { type: 'kill_sniper_with_sniper', label: 'スナイパーでスナイパーを撃破',   target: 25  }
      ],
      rewardXp: 160000, rewardCoins: 1800, unlockTank: 'hypershot', icon: '⚡'
    },
    {
      id: 'u_doomshot', cat: 'unique', title: 'Doomshot',
      desc: 'スナイパークラスで100体＆ハイパーショットで80体＆スナイパー対決20体撃破',
      requiresTank: 'hypershot',
      conditions: [
        { type: 'kill_with_sniper',        label: 'スナイパークラスで撃破',         target: 100 },
        { type: 'kill_with_hypershot',     label: 'ハイパーショットで撃破',         target: 80  },
        { type: 'kill_sniper_with_sniper', label: 'スナイパーでスナイパーを撃破',   target: 20  }
      ],
      rewardXp: 240000, rewardCoins: 2600, unlockTank: 'doomshot', icon: '💀'
    },
    {
      id: 'u_agent', cat: 'unique', title: 'Agent',
      desc: 'スナイパークラスで125体タンクを倒す＆Watcherで75体タンクを倒す',
      conditions: [
        { type: 'kill_with_sniper',  label: 'スナイパークラスで撃破', target: 125 },
        { type: 'kill_with_watcher', label: 'Watcherで撃破',          target: 75  }
      ],
      rewardXp: 170000, rewardCoins: 1900, unlockTank: 'agent', icon: '🕵️'
    },
    {
      id: 'u_comet', cat: 'unique', title: 'Comet',
      desc: 'ロケットでロケットまたはCometを75体倒す',
      type: 'kill_rocket_or_comet_with_rocket', target: 75,
      rewardXp: 210000, rewardCoins: 2300, unlockTank: 'comet', icon: '☄️'
    },
    {
      id: 'u_dozer', cat: 'unique', title: 'Dozer',
      desc: 'ブローワー(Plower)で200体のタンクを倒す',
      type: 'kill_with_plower', target: 200,
      rewardXp: 220000, rewardCoins: 2400, unlockTank: 'dozer', icon: '🚜'
    }
  ];

  function getPeriodKey(cat) {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    if (cat === 'daily') return `${y}-${m}-${d}`;
    if (cat === 'weekly') {
      // 月曜始まりの週キー
      const tmp = new Date(Date.UTC(y, now.getMonth(), now.getDate()));
      const dayNum = tmp.getUTCDay() || 7;
      tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
      const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
      const weekNo = Math.ceil((((tmp - yearStart) / 86400000) + 1) / 7);
      return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
    }
    return 'once';
  }

  const MAX_STAT_POINTS = 57;

  // 最初は増えやすく、レベルが上がるにつれて少しずつ増えにくくなり、Lv.150でちょうど57pt！
  function statPointsForLevel(lv) {
    const clamped = Math.max(1, Math.floor(lv || 1));
    if (clamped >= 150) return MAX_STAT_POINTS;
    if (clamped <= 1) return 0;
    const t = (clamped - 1) / 149;
    return Math.min(MAX_STAT_POINTS - 1, Math.floor(MAX_STAT_POINTS * Math.pow(t, 0.62)));
  }

  // タンクの大きさは Lv.1〜60 で成長し、Lv.60以上はLv.60と同じ大きさ！
  function tankScaleForLevel(lv) {
    const eff = Math.min(60, Math.max(1, Number(lv) || 1));
    return 1 + ((eff - 1) / 59) * 0.72; // Lv.1 = 1.00倍 → Lv.60+ = 1.72倍
  }

  function xpForNextLevel(lv) {
    return Math.floor(20 + lv * 16 + Math.pow(lv, 1.48) * 1.45);
  }

  function totalXpForLevel(targetLv) {
    let sum = 0;
    for (let l = 1; l < targetLv; l++) sum += xpForNextLevel(l);
    return sum;
  }

  function levelFromTotalXp(totalXp) {
    let lv = 1;
    let rem = Math.max(0, Math.floor(totalXp || 0));
    let guard = 0;
    while (rem >= xpForNextLevel(lv) && guard++ < 10000) {
      rem -= xpForNextLevel(lv);
      lv++;
    }
    return { level: lv, xp: rem };
  }

  // 8段階レアリティ定義（被りコイン廃止済み）
  const SKIN_RARITIES = [
    { id: 'common',    name: 'コモン',         color: '#94a3b8', weight: 42.0 },
    { id: 'uncommon',  name: 'アンコモン',     color: '#22c55e', weight: 25.0 },
    { id: 'rare',      name: 'レア',           color: '#38bdf8', weight: 15.0 },
    { id: 'epic',      name: 'エピック',       color: '#a855f7', weight: 9.0  },
    { id: 'legendary', name: 'レジェンダリー', color: '#facc15', weight: 5.0  },
    { id: 'mythic',    name: 'ミシック',       color: '#f43f5e', weight: 2.5  },
    { id: 'exotic',    name: 'エキゾチック',   color: '#06b6d4', weight: 1.1  },
    { id: 'secret',    name: 'シークレット',   color: '#f472b6', weight: 0.4  }
  ];

  // 全24種スキン（各レアリティ3種＋デフォルト）
  const SKIN_DEFS = [
    { id: 'default', name: 'デフォルト (日本)', rarity: 'common', body: '#f8fafc', accent: '#ef4444', style: 'dot' },
    // コモン (3)
    { id: 'sky_blue',    name: 'スカイブルー',   rarity: 'common',    body: '#38bdf8', accent: '#e0f2fe', style: 'dot' },
    { id: 'lime_mint',   name: 'ライムミント',   rarity: 'common',    body: '#4ade80', accent: '#dcfce7', style: 'dot' },
    { id: 'sunset_org',  name: 'サンセット',     rarity: 'common',    body: '#fb923c', accent: '#ffedd5', style: 'dot' },
    // アンコモン (3)
    { id: 'camo_forest', name: 'フォレスト迷彩', rarity: 'uncommon',  body: '#15803d', accent: '#86efac', style: 'stripe' },
    { id: 'navy_stripe', name: 'マリンストライプ', rarity: 'uncommon', body: '#1d4ed8', accent: '#93c5fd', style: 'stripe' },
    { id: 'amber_bee',   name: 'ハニービー',     rarity: 'uncommon',  body: '#facc15', accent: '#1e293b', style: 'stripe' },
    // レア (3)
    { id: 'frost_ring',  name: 'フロストリング', rarity: 'rare',      body: '#0ea5e9', accent: '#e0f2fe', style: 'ring' },
    { id: 'crimson_x',   name: 'クリムゾンコア', rarity: 'rare',      body: '#dc2626', accent: '#fef08a', style: 'ring' },
    { id: 'emerald_hex', name: 'エメラルド',     rarity: 'rare',      body: '#10b981', accent: '#a7f3d0', style: 'ring' },
    // エピック (3)
    { id: 'neon_cyber',  name: 'ネオンサイバー', rarity: 'epic',      body: '#1e1b4b', accent: '#22d3ee', style: 'neon' },
    { id: 'amethyst',    name: 'アメジスト',     rarity: 'epic',      body: '#7e22ce', accent: '#f0abfc', style: 'neon' },
    { id: 'plasma_rose', name: 'プラズマローズ', rarity: 'epic',      body: '#be185d', accent: '#fda4af', style: 'neon' },
    // レジェンダリー (3)
    { id: 'golden_king', name: 'ゴールドキング', rarity: 'legendary', body: '#facc15', accent: '#fef9c3', style: 'star' },
    { id: 'solar_flare', name: 'ソーラーフレア', rarity: 'legendary', body: '#ea580c', accent: '#fde047', style: 'star' },
    { id: 'royal_guard', name: 'ロイヤルガード', rarity: 'legendary', body: '#1e3a8a', accent: '#facc15', style: 'star' },
    // ミシック (3)
    { id: 'magma_core',  name: 'マグマコア',     rarity: 'mythic',    body: '#450a0a', accent: '#f97316', style: 'glow' },
    { id: 'abyss_void',  name: 'アビスヴォイド', rarity: 'mythic',    body: '#09090b', accent: '#a855f7', style: 'glow' },
    { id: 'sakura_aura', name: 'サクラオーラ',   rarity: 'mythic',    body: '#fbcfe8', accent: '#f43f5e', style: 'glow' },
    // エキゾチック (3)
    { id: 'aurora_wave', name: 'オーロラウェーブ', rarity: 'exotic',  body: '#0891b2', accent: '#67e8f9', style: 'aurora' },
    { id: 'prism_nova',  name: 'プリズムノヴァ', rarity: 'exotic',    body: '#4f46e5', accent: '#fde047', style: 'aurora' },
    { id: 'quantum_ice', name: 'クォンタム氷晶', rarity: 'exotic',    body: '#0284c7', accent: '#ffffff', style: 'aurora' },
    // シークレット (3)
    { id: 'rainbow_god', name: 'レインボーゴッド', rarity: 'secret',  body: 'rainbow', accent: '#ffffff', style: 'rainbow' },
    { id: 'cosmic_zero', name: 'コズミックゼロ', rarity: 'secret',    body: '#020617', accent: 'rainbow', style: 'rainbow' },
    { id: 'celestial',   name: 'セレスティアル', rarity: 'secret',    body: 'rainbow', accent: '#fef08a', style: 'rainbow' }
  ];

  // 🛡️ ランクタスク定義（完了するとランクポイント[RP]を獲得！）
  const RANK_TASKS = [
    { id: 'rt_blocks', title: 'ブロックを20個破壊',     type: 'shape_any',  target: 20, rp: 45, icon: '🟨' },
    { id: 'rt_kills',  title: '敵戦車を3台倒す',       type: 'kill_tank',  target: 3,  rp: 75, icon: '⚔️' },
    { id: 'rt_level',  title: 'レベルを5回上げる',     type: 'level_gain', target: 5,  rp: 60, icon: '⭐' },
    { id: 'rt_glow',   title: '光るブロックを1個破壊', type: 'shape_glow', target: 1,  rp: 110, icon: '✨' }
  ];

  // ランクが上がるごとに必要ランクポイントが増加！
  function rankPointsNeeded(rank) {
    const r = Math.max(1, Math.floor(rank || 1));
    return Math.floor(100 + (r - 1) * 75 + Math.pow(r - 1, 1.35) * 30);
  }

  function rankRewardFor(newRank) {
    return {
      coins: 80 + newRank * 35,
      xp: 1500 + newRank * 900
    };
  }

  // 🧰 宝箱排出テーブル（v2.4：ランク1・ランク2の2段階＆すべてエキゾチック！珍しいタンクはランク2から出現！）
  const CHEST_REWARDS_R1 = [
    { tankId: 'blizzard',  name: 'Blizzard',  rarity: 'エキゾチック', chestRank: 1, weight: 32, fairDia: 12, icon: '❄️', parentName: 'Mega Freezer',   reqLv: 110, color: '#c084fc' },
    { tankId: 'whiplash',  name: 'Whiplash',  rarity: 'エキゾチック', chestRank: 1, weight: 26, fairDia: 15, icon: '⚡', parentName: 'Tundra',         reqLv: 130, color: '#c084fc' },
    { tankId: 'hover',     name: 'Hover',     rarity: 'エキゾチック', chestRank: 1, weight: 22, fairDia: 16, icon: '🛸', parentName: 'Orbitron',       reqLv: 110, color: '#c084fc' },
    { tankId: 'bomber',    name: 'Bomber',    rarity: 'エキゾチック', chestRank: 1, weight: 20, fairDia: 16, icon: '💥', parentName: 'Rocket',         reqLv: 110, color: '#c084fc' }
  ];
  const CHEST_REWARDS_R2 = [
    { tankId: 'volt',      name: 'Volt',      rarity: 'エキゾチック', chestRank: 2, weight: 24, fairDia: 28, icon: '⚡', parentName: 'Double Phoenix', reqLv: 130, color: '#facc15' },
    { tankId: 'flareback', name: 'Flareback', rarity: 'エキゾチック', chestRank: 2, weight: 22, fairDia: 30, icon: '🔥', parentName: 'Mega Flame',     reqLv: 110, color: '#facc15' },
    { tankId: 'turtle',    name: 'Turtle',    rarity: 'エキゾチック', chestRank: 2, weight: 20, fairDia: 34, icon: '🐢', parentName: 'Dion',           reqLv: 150, color: '#facc15' },
    { tankId: 'leopard',   name: 'Leopard',   rarity: 'エキゾチック', chestRank: 2, weight: 20, fairDia: 34, icon: '🐆', parentName: 'Dion',           reqLv: 150, color: '#facc15' },
    { tankId: 'prime',     name: 'Prime',     rarity: 'エキゾチック', chestRank: 2, weight: 14, fairDia: 48, icon: '👑', parentName: 'Orbitron Sr',    reqLv: 120, color: '#facc15' }
  ];
  const CHEST_REWARDS = [...CHEST_REWARDS_R1, ...CHEST_REWARDS_R2];

  // 📰 パッチノート履歴
  const PATCH_NOTES = [
    {
      ver: 'v2.4',
      date: '最新アップデート',
      title: '大型アップデート！5倍戦場・マーケット・宝箱ボス＆ランク1/2・超強力NPC・株価ダイヤ・SEO対応！',
      items: [
        '🏪 マーケット開店！ダイヤでエキゾチックタンクやスキンをNPC・他プレイヤーと自由に売買（安いほど売れやすく、高いほど売れにくい価格弾力性）！',
        '📦 バッグ刷新：宝箱限定タンクを表示＆かぶり概念を完全撤廃（タンク・スキンを何個でも所持＆マーケット出品可能）！',
        '🧰 宝箱20kコイン化＆ランク1/2制導入！さらに稀に戦場へ「宝箱ボス」（体力10/ボディ5/8門/ダメ5/弾体5/連射10）が出現し、撃破で宝箱ドロップ（画面矢印＆左下マップ表示）！',
        '🗺️ 戦場面積を5倍へ大幅拡張＆左下ミニマップを見やすく刷新（1位を黄金表示・宝箱ボス表示）＆ブロック同士が重ならず押し合う物理を実装！',
        '👑 各サーバーに1体の「超強力ボスNPC」が常駐＆NPCにもスポーンバリア範囲（外に出ると解除）を実装！',
        '📈 ダイヤ相場が株のように上限・下限なくランダム変動！デフォルトでオンラインON・タブ非操作中も動作・プレイ中のサーバー変更禁止！',
        '🛡️ リセット中の空撃ち/ブロック攻撃ではリセット中止にならず敵タンク命中時のみ中止！戦闘中のリロード/閉鎖は撃破判定へ！撃破後は中央背景で倒された相手を追跡するキラーカメラ画面へ刷新！'
      ]
    },
    {
      ver: 'v2.3',
      date: '最新アップデート',
      title: 'エキゾチック宝箱＆新タンク9種（全123クラス）・Comet/Dozerクエスト・ブリザード120°化！',
      items: [
        '🧰 宝箱排出タンクをすべて「エキゾチック」へ統一＆新4種追加：Hover (Lv.110) / Bomber (Lv.110) / Turtle (Lv.150) / Leopard (Lv.150)（計8種）！',
        '📋 新ユニーククエスト2種追加：Comet（ロケットでロケットまたはCometを75体撃破）、Dozer（Plowerで200体撃破）！',
        '🛒 タンクショップ拡充：Quad (2💎) / Orchestra (4💎) / Dion (5💎) / Orbitron (2💎) / Plower (1💎) をタンクショップ販売へ追加！',
        '❄️ Blizzardの3門冷却ノズルを正確な120°間隔（0° / 120° / -120°）に調整！'
      ]
    },
    {
      ver: 'v2.2.5',
      date: '最新アップデート',
      title: 'スナイパー大拡張14種（全114クラス）＆Eightway→Hybrid進化＆新クエスト3種追加！',
      items: [
        '⚔️ EightwayからHybridへ進化できるようになりました！',
        '🎯 Hitman進化系14種を一挙追加（全114クラス！）：Ace / Shadow (Lv.42) → Watcher / Intruder / Mammoth / Rangespiker (Lv.80) → Striker / Suppressor / Agent / Hypershot / Elite / Helix (Lv.110) → Doomshot (Lv.130) → Gamma (Lv.150)！',
        '👻 Shadow / Intruder / Suppressor / Eliteに静止時ステルス半透明（Cloak）能力を実装！',
        '📋 新ユニーククエスト3種を追加：Hypershot / Doomshot / Agent（スナイパー対決カウントにも対応）！'
      ]
    },
    {
      ver: 'v2.2',
      date: '最新アップデート',
      title: '全100クラス突破！Phoenix・Volt・ガトラー系列(チャージ連射)・Corrupted・Cyborg・Twelveway実装！',
      items: [
        '🔥🪽 Rocket進化系：Phoenix (Lv.80・ショップ2💎) → Double Phoenix (Lv.110・ショップ4💎) → Volt (Lv.130・宝箱20%・最速級5.5スピード) を追加！',
        '🔋🔫 ガトラー系列5種（すべてクエスト解放・弾チャージ満タン放出式！）：Gatler (Lv.60) → Minigun (Lv.80) → Rotary / Chaingun / Machinegun (Lv.130) と専用クエスト5種を追加！',
        '🛡️👑 Corrupted (Lv.110・Hybrid進化・ランク20解放・弾ダメ4/ブロックダメ4.5)、Cyborg (Lv.130・ショップ8k🪙)、FourDouble (Lv.60)、Twelveway (Lv.60・ショップ2💎) を追加！',
        '💎 タンクショップでダイヤ購入に対応！Scatter (2💎) / Grapeshot (4💎) / Phoenix (2💎) / Double Phoenix (4💎) / Twelveway (2💎) を販売開始！'
      ]
    },
    {
      ver: 'v2.1.8',
      date: '最新アップデート',
      title: 'Railgun & Double Railgun実装・30秒全員バリア可視化・Flareback/Blizzard調整！',
      items: [
        '⚡ レールガンクラス追加：Default→Railgun (Lv.110・ショップ5k) → Double Railgun (Lv.130・ショップ7.5k)！ビームエネルギーを消費して前方一定距離の弾・ブロック・敵を弾体力無視で完全貫通一掃！（低体力で近接に弱い）',
        '📊 レールガンクラス時は「弾の耐久性→ビームエネルギー」「弾の速度→ビーム範囲」「発射レート→チャージレート」に変化！',
        '🔥 Flarebackの後方4門の炎をダメージ＆熱量消費なしの純反動推進専用に変更！',
        '❄️ Blizzardの全3門ノズルを均一サイズ＆大範囲へ強化し、ノズル間に弾を撃たれても霜量防壁でダメージを受けないよう強化！',
        '🧱 炎/氷クラスがブロック（図形）を攻撃した時は熱量/霜量が減らないよう調整！',
        '🛡️ スポーンバリア時間を30秒へ延長し、NPCやオンライン他プレイヤーのバリアも視認できるよう描画を追加！'
      ]
    },
    {
      ver: 'v2.1.7',
      date: '最新アップデート',
      title: 'フリーズ原因(isFlame)完全修正・宝箱新タンク(Blizzard/Flareback)＆Whiplash回り込み弾！',
      items: [
        '🐛 敵撃破時の弾配列変更により発生していた致命的フリーズ（TypeError: reading \'isFlame\'）を完全に修正！',
        '❄️ 宝箱限定タンク「Blizzard (Lv.110・50%)」を追加（Mega Freezer進化・前/右下/左下の3方向冷却ノズル）！',
        '🔥 宝箱限定タンク「Flareback (Lv.110・15%)」を追加（Mega Flame進化・Rocket型全5門火炎ノズル＆強烈反動で全タンク最速）！',
        '🧰 宝箱の確率を Blizzard 50% / Whiplash 35% / Flareback 15% に更新し、重複時のコイン・ダイヤ獲得を廃止！',
        '⚡ Whiplashの右下・左下砲身を回り込み弾へ刷新（横から回り込んで前に出て、弾が消えるちょうど手前で1回だけ中央と交差）！'
      ]
    },
    {
      ver: 'v2.1.6',
      date: '最新アップデート',
      title: 'サーバーホップ解放(全5サーバー)・Firebase匿名認証・低電力モード＆後方ブロック1/4修正！',
      items: [
        '🧱 Emperor・Gladiator・Tundra・Hi-Tundra・Whiplash・Powerhouse・Storm系などの後方ブロック発射速度が確実に1/4（主砲4回につき1回＋独立4倍クールダウン）になるよう修正！',
        '🔋 設定に「低電力モード」を追加（パーティクル削減・描画間引き・省エネ化で低スペック端末でも超快適）！',
        '🔐 Firebase Authentication 匿名ログイン（自動クリーンアップ無し・UID永続保持＆トークン自動更新）を実装！',
        '✏️ 設定のプレイヤー名入力を即座にゲーム内・ランキングへ反映するように改善＆不要なルーム入力欄を削除！',
        '🖥️ ロビーの「サーバーホップ」を開放！スクロール対応の全5サーバー一覧（参加人数・国旗・総合レベル・サーバーID・参加者＆使用タンク一覧）から自由に移動可能！満員(実プレイヤー20人)時は入室不可、NPC枠がある場合はNPCを1人消して入室！'
      ]
    },
    {
      ver: 'v2.1.5',
      date: '最新アップデート',
      title: '後方ブロック1/4発射＆タンク別ブロック持続時間＆さらなる超軽量化！',
      items: [
        '🧱 射撃＋後方ブロック砲タンク（Powerhouse / Tundra / Gladiator / Hi-Tundra / Whiplash / Emperor / Hyper Storm / Hydra Storm / Hybrid 等）は、後方ブロックのみ発射速度が1/4になるよう調整！',
        '⏱️ トラップブロックが消えるまでの時間をタンク別に設定（Mega Spiker 14秒 / Spiker 10秒 / Powerhouse 8秒 / All Spiker 7秒 / Storm系 5〜6秒 等）！',
        '⚡ さらに徹底軽量化＆フリーズ完全解消：ランキングのタンク画像を1回キャッシュ再利用（毎秒20回のCanvas再生成を廃止）、弾配列のインプレース圧縮（GC負荷ゼロ化）、トラップ上限管理、NaN完全ガードを実装！'
      ]
    },
    {
      ver: 'v2.1.4',
      date: '最新アップデート',
      title: '宝箱開封実装（Whiplash）・Double Spiker進化6種追加＆同時発射へ復帰！',
      items: [
        '🔫 複数発射口の順次発射を取り消し、全砲門から一斉同時発射する従来の爽快仕様へ戻しました！',
        '🧱 Double Spiker進化系6種を追加：Powerhouse (Lv.60) → Tundra / Gladiator (Lv.110) → Hi-Tundra (Lv.130・クエスト) / Whiplash (Lv.130・宝箱限定) / Emperor (Lv.130・クエスト)！',
        '📋 ユニーククエスト追加：「Hi-Tundra」（ツンドラで200体撃破）・「Emperor」（グラディエーターで200体撃破）！',
        '🧰 バッグから宝箱を開封できるようになりました！（現在は宝箱から「Whiplash」が出現！）'
      ]
    },
    {
      ver: 'v2.1.3',
      date: '最新アップデート',
      title: 'スマホ/iPad完全対応・ランキング刷新・複数砲門順次発射・Tracker/Burst/Hunter＆Blunderbuss追加！',
      items: [
        '📱 スマホ・iPad完全対応：100dvh＆セーフエリア対応＋レスポンシブ調整で画面が見切れないよう最適化！',
        '🏆 ランキング刷新：左アイコンを使用中タンクのミニ描画へ変更し、レベル下の黄色い線をリアルタイム経験値バーへ変更！',
        '🔫 発射口が複数あるタンクは各砲身から順番に弾を撃つよう仕様変更！',
        '🤖 NPC名を一新：TankKing・Flameなどシンプルな20種の名前に0〜99の数字が付く形式へ！',
        '🔭 Seeker進化系3種追加：Tracker (Lv.42・広視界) → Burst (Lv.80・2連誘導) / Hunter (Lv.80・超威力狙撃)！',
        '🎺 Blunderbuss (Lv.80・クエスト) 追加：ショットガンクラスで400体撃破で解放！超遅連射・22発一斉散弾！'
      ]
    },
    {
      ver: 'v2.1',
      date: '最新アップデート',
      title: 'ルーレット実装・アップグレードショップ開店・Blaster進化（Harpy/Siren）・NPC強化＆音声拡充！',
      items: [
        '🎡 画像準拠の回転アニメーション付きルーレットホイールを実装！「🎲 オッズ」確認＆「🔥 速い」高速回転モード＆効果音付き（Ultra 0.1% / Allspiker [永久] 当選あり）！',
        '📊 アップグレードショップ開店！初期最大アップグレードをすべて7へ変更し、最大到達マークを🪙コインマークに変更。コインまたはダイヤで上限を最大15まで拡張（買うごとに価格UP）！',
        '💥 Blaster改善＆進化系2種追加：Blaster (小⇔大交互弾) → Harpy (Lv.60・3段重ね3サイズ弾) → Siren (Lv.110・4段重ね4サイズ弾)！',
        '👑 Primeの発射口を5門へ強化！',
        '🤖 NPC強化（予測偏差射撃・火力＆連射向上）、⚡ さらに軽量化（ランキングキャッシュ＆上限最適化）、🔊 クリック・コイン・ルーレット・命中・トラップ等の効果音を大幅追加！'
      ]
    },
    {
      ver: 'v2.0.5',
      date: '最新アップデート',
      title: 'Firebaseオンライン実装・ブロック体力バー・Shiftマウスロック修正・NPCタグ＆画面回転ビルボード対応！',
      items: [
        '🌐 Firebase Realtime Database (シンガポール) によるオンラインマルチプレイを実装！設定から名前・ルーム名・ON/OFF切替が可能！',
        '🧱 スパイカーのトラップブロックにも体力バーを表示（通常ブロック＆トラップブロック双方の体力管理を強化）。',
        '⚫ アテナの周りの黒い点を4つ、アレス＆アポロの周りの黒い点を8つへ変更！',
        '🔒 Shiftキーによるマウスロック（Shiftロック）を完全修正！ロック中は中央クロスヘア＆カメラ回転と照準が滑らかに連動！',
        '🤖 NPCの頭上に「NPC」タグを表示！さらに画面を回転させてもネームタグ・NPCタグ・HPバー・王冠・ダメージ表記が常に画面正面へ回転追従！'
      ]
    },
    {
      ver: 'v2.0',
      date: '大型アップデート',
      title: '画面回転＆Shiftマウスロック・アテナ系列（Ares/Apollo）・DNA交差オービトロン・複数条件クエスト統合！',
      items: [
        '🧭 右クリック長押しドラッグで画面を360°回転可能に！Shiftキーでマウスロック切替にも対応！',
        '😇 アテナ系列追加＆反動加速刷新：Athena → Ares (Lv.80・クエスト) → Apollo (Lv.110・クエスト)！Athena系とPlowerは弾ダメージ1固定で発射速度を上げるほど反動で超加速（NPCも後ろ向きに撃って突撃！）',
        '📋 複数条件クエスト（Hydra Storm / Ares / Apollo）を1クエストに統合＆ユニーククエスト名をタンク名のみへ整理！',
        '🔥❄️ 炎/氷シールド精密化：弾はその体力分だけ熱量/霜量を削り、途中で0になったら弾が炎/氷を貫通！',
        '⚡ レベルが低いほど移動が速く高いほど遅く調整＆近接クラススピード1.5倍＋全近接ステータス再設計！',
        '🧬 Orbitron / Orbitron Sr へ改名＆DNA二重螺旋の内側交差軌道へ刷新！Spiker攻撃力1.3倍・戦闘中リセットのレベル半減（60上限）修正！'
      ]
    },
    {
      ver: 'v1.9.5',
      date: '最新アップデート',
      title: '極限軽量化＆近接進化5種（Athena/Plower/Turbine/Shuriken/Mega Shredder）追加！',
      items: [
        '⚡ 極限パフォーマンス軽量化：チェッカー床の1回パターン描画・ボットAI 3フレーム分散・弾＆図形AABB高速枝刈り・スキン辞書キャッシュ・上限最適化で重さによるフリーズを徹底解消！',
        '🛡️ 近接クラス上位5種を追加：Athena (Lv.60) / Plower (Lv.80) / Turbine (Lv.110) / Shuriken (Lv.110・Fuse進化) / Mega Shredder (Lv.110・Sharp進化)！',
        '🌪️ ストーム進化レベルを変更：Side Storm → Lv.80、Hyper Storm → Lv.110、Hydra Storm → Lv.130！'
      ]
    },
    {
      ver: 'v1.9.3',
      date: '最新アップデート',
      title: 'ストーム進化3種＆Fiveway進化（Scatter / Grapeshot）追加！',
      items: [
        '🌪️ Storm進化チェーン3種を追加：Side Storm (Lv.60・ショップ500🪙) → Hyper Storm (Lv.80・ショップ1.5k) → Hydra Storm (Lv.100・3連ユニーククエスト解放)！',
        '🐉 Hydra Storm 3連クエスト実装：「ストームで25体撃破」「サイドストームで50体撃破」「ハイパーストームで100体撃破」の3つを達成して解放！',
        '🍇 Fiveway進化2種を追加：Scatter (Lv.60・7門扇状弾幕) → Grapeshot (Lv.80・9門半円弾幕)！'
      ]
    },
    {
      ver: 'v1.9',
      date: '最新アップデート',
      title: '新タンク11種＆NPC AI大幅強化＆インデックス見やすさ刷新！',
      items: [
        '📘 インデックスを大幅刷新！検索バー・系統タブ・解除バッジ・進化元/進化先クリック移動で超見やすく！',
        '🌪️ Storm Blast (Lv.140) 追加（クエスト：スパマーブラストで300体撃破）！',
        '🚀 Guardian進化「Rocket」、Gunner進化「Hi-Gunner」、Triple Spiker進化「Hybrid (ショップ1.5k)」を追加！',
        '🪐 Orbitron Jr進化チェーン追加：Side Orbitron（交差弾）→ Tri Orbitron（左右交差＋中央）→ Prime（宝箱シークレット）！',
        '💥 ショットガン上位4種追加：Double/Mega Birdshot（1k）、Double/Mega Buckshot（1k）！All Spikerは5kへ改定。',
        '🤖 NPC AI大幅強化：Grinder系は積極突撃、敵弾＆ブロックを回避、低HP時は撤退！近接クラスは速度1/2・体力1.5倍へ調整！'
      ]
    },
    {
      ver: 'v1.8.8',
      date: '最新アップデート',
      title: 'スパイカー進化5種追加＆NPCレベルアップ・自動強化＆バランス調整！',
      items: [
        '🧱 Spikerを弱体化（発射速度1/2・攻撃力1/2）し、進化系5種を追加：Double Spiker (Lv.42) / Mega Spiker (Lv.60) / Triple Spiker (Lv.42) / All Spiker (Lv.60・ショップ2.5k購入) / Side Spiker (Lv.42)！',
        '🌋🧊 Mega Flame / Mega Freezer の見た目を「超巨大な発射口1つ」へ刷新！',
        '🛡️ Grinder（近接系）をバランス弱体化！',
        '🤖 NPCがプレイヤーや他NPCを倒すとレベルアップし、獲得したポイントで自動的にステータスをアップグレードするように進化！'
      ]
    },
    {
      ver: 'v1.8.5',
      date: '最新アップデート',
      title: '炎/氷上位4種＆Ultra・スピン・トレード・宝箱・タンクショップ開店！',
      items: [
        '🔥❄️ Triple Flame (Lv.60) / Mega Flame (Lv.90) / Triple Freezer (Lv.60) / Mega Freezer (Lv.90) を追加！',
        '🐛 アップグレード画面が表示されない不具合を完全修正！',
        '🎡 スピン（ホイール）実装：1日1回（＋ウィークリークエスト報酬でも獲得可）！0.1%の確率で「Ultra」（Eightway進化・Lv.110）が当選！',
        '⇄ トレード実装：コイン⇔ダイヤモンドを相互変換！ダイヤ相場は1分ごとに1,500〜2,000コインで変動！',
        '🧰 宝箱実装：10ダイヤモンドで購入でき、バッグへ保存！（現在は購入＆確認のみ、開封は今後実装）',
        '🛒 タンクショップ開店！Mega Freezer (1kコイン) と Mega Flame (1kコイン) を購入して進化解放できます！'
      ]
    },
    {
      ver: 'v1.8',
      date: '最新アップデート',
      title: 'フリーズ完全修正・超軽量化・Spikerブロック砲＆新タンク12種追加！',
      items: [
        '🚀 フリーズ完全修正＆大幅軽量化：ホーミング角度の無限ループ防止・弾衝突スナップショット化・画面外カリング・グラデーション＆ブラー軽量化・セーブ自動スロットルを実装！',
        '🧱 Spikerをトラップブロック射出型へ刷新！約10秒間戦場に留まり、通常弾の1.5倍の攻撃力で敵を迎撃！',
        '🧭 Seekerを弱体化（火力・連射・弾速・追尾性能を調整）。',
        '🌳 新タンク12種を原作デザイン準拠で追加：Storm / Gunner / Blaster / Devourer / Fuse / Sharp / Guardian / Orbitron Jr (Lv.60) / TriDouble / Eightway / Triple / Fiveway！'
      ]
    },
    {
      ver: 'v1.7.6',
      date: '最新アップデート',
      title: '弾体力バトル・炎/氷シールド刷新・パッチノート実装！',
      items: [
        '📰 左サイドに「パッチノート」ボタン＆履歴モーダルを追加！',
        '🚀 Apexの反動を3倍に大幅強化！',
        '🍽️ Eaterの反動を5倍に強化し、連射力を1/3に調整！',
        '🛡️ すべての弾に「弾の体力」を実装（弾の耐久性強化で増加）。弾同士がぶつかると体力が多い方の弾が勝ち残る！',
        '🔥❄️ 炎/氷の仕様刷新：弾が炎/氷を貫通するのは熱量/霜量が0の時だけ！熱量/霜量は「敵への攻撃・弾が炎/氷の範囲内に来た時・ブロック攻撃時」のみ減少！',
        '🧭 Seekerが誘導弾を一度に2発同時発射するように強化！',
        '⚙️ その他ダメージ・弾体力・クールダウン等の細部バランスを調整。'
      ]
    },
    {
      ver: 'v1.7.5',
      date: 'ブラスト系統拡張',
      title: 'ブラスト4進化＆コンソールコマンド追加！',
      items: [
        '💥 Twinblast (Lv.42) / Triblast (Lv.60) / Fourblast (Lv.80) / Spammer Blast (Lv.110) と各ユニーククエストを追加！',
        '⚖️ 全ブラストクラスを弱体化（攻撃力1/3・破裂小弾を5発へ調整）。',
        '🧪 F12コンソールコマンド test()（全クエスト達成＆Lv.200）・reset()（Lv.1＆クエスト/バッグ初期化）を追加。'
      ]
    },
    {
      ver: 'v1.7.4',
      date: 'ロビー＆バランス',
      title: 'ロビーNPC＆統一戦闘バランス法則！',
      items: [
        '🤖 空中ガラス床ロビーにNPCタンク（5体）が出現＆ゲートから出撃！',
        '🏆 ロビー滞在中は右上ランキングに表示されないよう修正。',
        '⚖️ 攻撃力が高いほど発射速度・移動速度が低下し、発射口が多いほど1発あたり攻撃力が下がる法則を導入。'
      ]
    },
    {
      ver: 'v1.7',
      date: '大型UI＆安定化',
      title: '空中ガラス床ロビー・線繋ぎインデックス・フリーズ修正！',
      items: [
        '🪟 ロビーを戦場上空のガラス床へ配置し、下の戦場が透けて見えるように！',
        '🌳 インデックスを接続線ツリー化＆「反動」ゲージ追加＆見切れ修正。',
        '⚡ 進化＆アップグレードパネルの自動開閉、敵ランダムスキン、フリーズ完全修正。'
      ]
    },
    {
      ver: 'v1.6.5',
      date: '進化＆20人戦場',
      title: '20人戦場・スクロールLB・1位黄色矢印！',
      items: [
        '👥 戦場上限20人・スクロール20位リーダーボード・1位を指す黄色矢印を追加。',
        '💥 Blast Lordの装甲デザイン＆弾破壊時クラスター分裂を実装。'
      ]
    }
  ];

  global.TG.MAX_STAT_POINTS = MAX_STAT_POINTS;
  global.TG.INITIAL_STAT_MAX = INITIAL_STAT_MAX;
  global.TG.ABS_STAT_MAX = ABS_STAT_MAX;
  global.TG.upgradeCapCost = upgradeCapCost;
  global.TG.PATCH_NOTES = PATCH_NOTES;
  global.TG.STAT_DEFS = STAT_DEFS;
  global.TG.SHAPE_DEFS = SHAPE_DEFS;
  global.TG.GLOW_VARIANTS = GLOW_VARIANTS;
  global.TG.TANK_CLASSES = TANK_CLASSES;
  global.TG.TANK_SHOP_ITEMS = TANK_SHOP_ITEMS;
  global.TG.SPIN_REWARDS = SPIN_REWARDS;
  global.TG.CHEST_REWARDS = CHEST_REWARDS;
  global.TG.CHEST_REWARDS_R1 = CHEST_REWARDS_R1;
  global.TG.CHEST_REWARDS_R2 = CHEST_REWARDS_R2;
  global.TG.TANK_SHOP_SHOWCASE = TANK_SHOP_SHOWCASE;
  global.TG.GIFT_DEFS = GIFT_DEFS;
  global.TG.SKIN_RARITIES = SKIN_RARITIES;
  global.TG.SKIN_DEFS = SKIN_DEFS;
  global.TG.RANK_TASKS = RANK_TASKS;
  global.TG.STARTER_EVOLUTIONS = STARTER_EVOLUTIONS;
  global.TG.SPECIAL_EVOLUTIONS = SPECIAL_EVOLUTIONS;
  global.TG.LOCKED_EVOLUTIONS = LOCKED_EVOLUTIONS;
  global.TG.QUEST_DEFS = QUEST_DEFS;
  global.TG.getPeriodKey = getPeriodKey;
  global.TG.statPointsForLevel = statPointsForLevel;
  global.TG.tankScaleForLevel = tankScaleForLevel;
  global.TG.xpForNextLevel = xpForNextLevel;
  global.TG.totalXpForLevel = totalXpForLevel;
  global.TG.levelFromTotalXp = levelFromTotalXp;
  global.TG.rankPointsNeeded = rankPointsNeeded;
  global.TG.rankRewardFor = rankRewardFor;
})(window);
