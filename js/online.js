/**
 * タンクゲーム! (Tank Game!) v2.0.5 - Firebase Realtime Database オンライン同期モジュール
 * ・シンガポール (asia-southeast1) Realtime Database REST API を使用（file:///・GitHub Pages・Vercel 完全対応）
 * ・オフライン環境やルール未設定時もゲーム進行を一切妨げず安全にフォールバック
 */
(function (global) {
  'use strict';

  global.TG = global.TG || {};

  const FIREBASE_CONFIG = {
    apiKey: 'AIzaSyA33c52zVbfrCC4fcf6PGr7TsdXfm6jjmw',
    authDomain: 'tank-game-2752c.firebaseapp.com',
    databaseURL: 'https://tank-game-2752c-default-rtdb.asia-southeast1.firebasedatabase.app',
    projectId: 'tank-game-2752c',
    storageBucket: 'tank-game-2752c.firebasestorage.app',
    messagingSenderId: '593053398547',
    appId: '1:593053398547:web:c2ee8266f297e152a4f1e6'
  };

  function sanitizeRoom(r) {
    const s = String(r || 'main').trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20);
    return s || 'main';
  }

  function sanitizeName(n) {
    const s = String(n || 'Player').trim().slice(0, 16);
    return s || 'Player';
  }

  class OnlineManager {
    constructor(cb) {
      this.cb = cb || {};
      this.enabled = false;
      this.room = 'main';
      this.playerName = 'Player';
      this.myId = 'p_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36).slice(-4);
      this.status = 'offline'; // 'offline' | 'connecting' | 'connected' | 'error'
      this.statusText = 'オフライン';
      this.remotePlayers = new Map(); // id -> state
      this._pushTimer = null;
      this._pullTimer = null;
      this._lastPayload = null;
      this._inFlightPull = false;

      if (typeof window !== 'undefined') {
        window.addEventListener('beforeunload', () => this._cleanupSelf(true));
      }
    }

    _baseUrl() {
      return `${FIREBASE_CONFIG.databaseURL}/rooms/${encodeURIComponent(this.room)}/players`;
    }

    setConfig({ enabled, room, playerName }) {
      const wasEnabled = this.enabled;
      const prevRoom = this.room;
      if (typeof room === 'string') this.room = sanitizeRoom(room);
      if (typeof playerName === 'string') this.playerName = sanitizeName(playerName);
      if (typeof enabled === 'boolean') this.enabled = enabled;

      if (wasEnabled && (!this.enabled || prevRoom !== this.room)) {
        this._cleanupSelf(false, prevRoom);
      }

      if (this.enabled) {
        this.start();
      } else {
        this.stop();
      }
    }

    start() {
      if (this._pullTimer) clearInterval(this._pullTimer);
      this.status = 'connecting';
      this.statusText = `接続中 (${this.room})...`;
      this._emitStatus();

      // 350ms間隔で他プレイヤーの状態を取得＆自分の状態を送信
      this._pullTimer = setInterval(() => {
        if (!this.enabled) return;
        this._pullPlayers();
      }, 350);
      this._pullPlayers();
    }

    stop() {
      if (this._pullTimer) { clearInterval(this._pullTimer); this._pullTimer = null; }
      this.remotePlayers.clear();
      this.status = 'offline';
      this.statusText = 'オフライン';
      this._emitStatus();
    }

    pushState(state) {
      if (!this.enabled || typeof fetch !== 'function') return;
      const now = Date.now();
      if (this._lastPushAt && (now - this._lastPushAt) < 220) return;
      this._lastPushAt = now;

      const payload = {
        name: this.playerName,
        x: Math.round(state.x || 0),
        y: Math.round(state.y || 0),
        vx: Math.round(state.vx || 0),
        vy: Math.round(state.vy || 0),
        angle: Number((state.angle || 0).toFixed(2)),
        classId: String(state.classId || 'basic').slice(0, 24),
        level: Math.max(1, Math.floor(state.level || 1)),
        totalXp: Math.max(0, Math.floor(state.totalXp || 0)),
        hp: Math.max(0, Math.round(state.hp || 0)),
        maxHp: Math.max(1, Math.round(state.maxHp || 180)),
        skinId: String(state.skinId || 'default').slice(0, 24),
        scene: state.scene === 'arena' ? 'arena' : 'lobby',
        shooting: !!state.shooting,
        updatedAt: now
      };
      this._lastPayload = payload;

      fetch(`${this._baseUrl()}/${encodeURIComponent(this.myId)}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then((res) => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        if (this.status !== 'connected') {
          this.status = 'connected';
          this._updateStatusText();
        }
      }).catch(() => {
        this.status = 'error';
        this.statusText = '接続エラー（DBルール確認）';
        this._emitStatus();
      });
    }

    _pullPlayers() {
      if (this._inFlightPull || typeof fetch !== 'function') return;
      this._inFlightPull = true;
      fetch(`${this._baseUrl()}.json`)
        .then((res) => {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then((data) => {
          const now = Date.now();
          const seen = new Set();
          if (data && typeof data === 'object') {
            Object.keys(data).forEach((id) => {
              if (id === this.myId) return;
              const d = data[id];
              if (!d || typeof d !== 'object') return;
              // 10秒以上更新がないプレイヤーは切断扱いとして除外
              if (d.updatedAt && (now - Number(d.updatedAt)) > 10000) return;
              seen.add(id);
              const existing = this.remotePlayers.get(id);
              if (existing) {
                existing.tx = Number(d.x) || 0;
                existing.ty = Number(d.y) || 0;
                existing.vx = Number(d.vx) || 0;
                existing.vy = Number(d.vy) || 0;
                existing.tAngle = Number(d.angle) || 0;
                existing.name = sanitizeName(d.name);
                existing.classId = d.classId || 'basic';
                existing.level = Math.max(1, Math.floor(Number(d.level) || 1));
                existing.totalXp = Math.max(0, Math.floor(Number(d.totalXp) || 0));
                existing.hp = Math.max(0, Number(d.hp) || 0);
                existing.maxHp = Math.max(1, Number(d.maxHp) || 180);
                existing.skinId = d.skinId || 'default';
                existing.scene = d.scene === 'arena' ? 'arena' : 'lobby';
                existing.shooting = !!d.shooting;
                existing.updatedAt = Number(d.updatedAt) || now;
              } else {
                const lv = Math.max(1, Math.floor(Number(d.level) || 1));
                const sc = TG.tankScaleForLevel ? TG.tankScaleForLevel(lv) : 1;
                this.remotePlayers.set(id, {
                  id,
                  isPlayer: false,
                  isRemotePlayer: true,
                  name: sanitizeName(d.name),
                  x: Number(d.x) || 0,
                  y: Number(d.y) || 0,
                  tx: Number(d.x) || 0,
                  ty: Number(d.y) || 0,
                  vx: Number(d.vx) || 0,
                  vy: Number(d.vy) || 0,
                  angle: Number(d.angle) || 0,
                  tAngle: Number(d.angle) || 0,
                  classId: d.classId || 'basic',
                  level: lv,
                  totalXp: Math.max(0, Math.floor(Number(d.totalXp) || 0)),
                  hp: Math.max(0, Number(d.hp) || 0),
                  maxHp: Math.max(1, Number(d.maxHp) || 180),
                  skinId: d.skinId || 'default',
                  color: '#22c55e',
                  scale: sc,
                  radius: 22 * sc,
                  scene: d.scene === 'arena' ? 'arena' : 'lobby',
                  shooting: !!d.shooting,
                  stats: { damage: 0, bulletHp: 0, bulletSpeed: 0, reload: 0, maxHp: 0, regen: 0, speed: 0, bodyDamage: 0 },
                  reloadTimer: 0,
                  recoilKick: 0,
                  hitFlash: 0,
                  burnTicks: 0,
                  slowTimer: 0,
                  updatedAt: Number(d.updatedAt) || now
                });
              }
            });
          }
          for (const id of Array.from(this.remotePlayers.keys())) {
            if (!seen.has(id)) this.remotePlayers.delete(id);
          }
          this.status = 'connected';
          this._updateStatusText();
        })
        .catch(() => {
          this.status = 'error';
          this.statusText = '接続エラー（DBルール確認）';
          this._emitStatus();
        })
        .finally(() => {
          this._inFlightPull = false;
        });
    }

    _cleanupSelf(keepalive, roomOverride) {
      if (typeof fetch !== 'function') return;
      const r = sanitizeRoom(roomOverride || this.room);
      const url = `${FIREBASE_CONFIG.databaseURL}/rooms/${encodeURIComponent(r)}/players/${encodeURIComponent(this.myId)}.json`;
      try {
        fetch(url, { method: 'DELETE', keepalive: !!keepalive }).catch(() => {});
      } catch (e) {}
    }

    _updateStatusText() {
      const total = this.remotePlayers.size + 1;
      this.statusText = `🌐 オンライン [${this.room}] (${total}人)`;
      this._emitStatus();
    }

    _emitStatus() {
      if (this.cb.onStatusChange) this.cb.onStatusChange(this.status, this.statusText, this.remotePlayers.size + (this.enabled ? 1 : 0));
    }

    getRemoteList(sceneFilter) {
      const arr = [];
      this.remotePlayers.forEach((p) => {
        if (!sceneFilter || p.scene === sceneFilter) arr.push(p);
      });
      return arr;
    }
  }

  global.TG.FIREBASE_CONFIG = FIREBASE_CONFIG;
  global.TG.OnlineManager = OnlineManager;
})(window);
