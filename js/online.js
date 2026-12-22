/**
 * タンクゲーム! (Tank Game!) v2.1.6 - Firebase Authentication 匿名認証＆Realtime Database オンライン同期モジュール
 * ・Firebase Authentication 匿名ログイン（自動クリーンアップ無し・UID永続保持＆トークン自動更新）
 * ・シンガポール (asia-southeast1) Realtime Database REST API（全5サーバー sv1〜sv5 対応）
 * ・file:///・GitHub Pages・Vercel 完全対応＆オフライン安全フォールバック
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

  const AUTH_STORAGE_KEY = 'tank_game_firebase_anon_v1';

  // 全5サーバー定義（サーバーホップ画面と完全同期！）
  const SERVER_LIST = [
    { id: 'sv1', code: 'd1c4', flag: '🇸🇬', name: 'Server 1' },
    { id: 'sv2', code: 'a8f2', flag: '🇸🇬', name: 'Server 2' },
    { id: 'sv3', code: 'c5e9', flag: '🇸🇬', name: 'Server 3' },
    { id: 'sv4', code: 'b3d7', flag: '🇸🇬', name: 'Server 4' },
    { id: 'sv5', code: 'e9a1', flag: '🇸🇬', name: 'Server 5' }
  ];

  function sanitizeRoom(r) {
    const s = String(r || 'sv1').trim();
    if (SERVER_LIST.some((sv) => sv.id === s)) return s;
    return 'sv1';
  }

  function sanitizeName(n) {
    const s = String(n || 'Player').trim().slice(0, 16);
    return s || 'Player';
  }

  class OnlineManager {
    constructor(cb) {
      this.cb = cb || {};
      this.enabled = false;
      this.room = 'sv1';
      this.playerName = 'Player';
      this.myId = 'p_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36).slice(-4);
      this.uid = null;
      this.idToken = null;
      this.refreshToken = null;
      this.tokenExpiresAt = 0;
      this._authPromise = null;
      this.status = 'offline'; // 'offline' | 'connecting' | 'connected' | 'error'
      this.statusText = 'オフライン';
      this.remotePlayers = new Map(); // id -> state
      this._pullTimer = null;
      this._lastPayload = null;
      this._inFlightPull = false;

      this._loadCachedAuth();

      if (typeof window !== 'undefined' && window.addEventListener) {
        window.addEventListener('beforeunload', () => this._cleanupSelf(true));
      }
    }

    _loadCachedAuth() {
      try {
        if (typeof localStorage === 'undefined') return;
        const raw = localStorage.getItem(AUTH_STORAGE_KEY);
        if (!raw) return;
        const d = JSON.parse(raw);
        if (d && d.uid) {
          this.uid = String(d.uid);
          this.myId = this.uid;
          this.idToken = d.idToken || null;
          this.refreshToken = d.refreshToken || null;
          this.tokenExpiresAt = Number(d.expiresAt) || 0;
        }
      } catch (e) {}
    }

    _saveCachedAuth() {
      try {
        if (typeof localStorage === 'undefined' || !this.uid) return;
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({
          uid: this.uid,
          idToken: this.idToken,
          refreshToken: this.refreshToken,
          expiresAt: this.tokenExpiresAt
        }));
      } catch (e) {}
    }

    // 🔐 Firebase Authentication 匿名ログイン（自動クリーンアップ無し・トークン自動更新）
    ensureAuth() {
      if (typeof fetch !== 'function') return Promise.resolve(null);
      const now = Date.now();
      if (this.idToken && now < this.tokenExpiresAt - 60000) {
        return Promise.resolve(this.idToken);
      }
      if (this._authPromise) return this._authPromise;

      const doAnonSignUp = () => fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ returnSecureToken: true })
        }
      ).then((res) => {
        if (!res.ok) throw new Error('AUTH_HTTP_' + res.status);
        return res.json();
      }).then((data) => {
        if (!data || !data.idToken || !data.localId) throw new Error('AUTH_BAD_RESP');
        this.uid = data.localId;
        this.myId = this.uid;
        this.idToken = data.idToken;
        this.refreshToken = data.refreshToken || this.refreshToken;
        this.tokenExpiresAt = Date.now() + (Number(data.expiresIn) || 3600) * 1000;
        this._saveCachedAuth();
        return this.idToken;
      });

      const doRefresh = () => fetch(
        `https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(this.refreshToken)}`
        }
      ).then((res) => {
        if (!res.ok) throw new Error('REFRESH_HTTP_' + res.status);
        return res.json();
      }).then((data) => {
        if (!data || !data.id_token) throw new Error('REFRESH_BAD_RESP');
        this.uid = data.user_id || this.uid;
        if (this.uid) this.myId = this.uid;
        this.idToken = data.id_token;
        this.refreshToken = data.refresh_token || this.refreshToken;
        this.tokenExpiresAt = Date.now() + (Number(data.expires_in) || 3600) * 1000;
        this._saveCachedAuth();
        return this.idToken;
      });

      this._authPromise = (this.refreshToken ? doRefresh().catch(() => doAnonSignUp()) : doAnonSignUp())
        .catch(() => null)
        .finally(() => { this._authPromise = null; });
      return this._authPromise;
    }

    _authQuery(token) {
      const tk = token || this.idToken;
      return tk ? `?auth=${encodeURIComponent(tk)}` : '';
    }

    _baseUrl(roomOverride) {
      const r = sanitizeRoom(roomOverride || this.room);
      return `${FIREBASE_CONFIG.databaseURL}/rooms/${encodeURIComponent(r)}/players`;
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
      if (prevRoom !== this.room) {
        this.remotePlayers.clear();
      }

      if (this.enabled) {
        this.start();
      } else {
        this.stop();
      }
    }

    start() {
      if (this._pullTimer) clearInterval(this._pullTimer);
      const sv = SERVER_LIST.find((s) => s.id === this.room);
      this.status = 'connecting';
      this.statusText = `🔐 匿名認証中 (${sv ? sv.code : this.room})...`;
      this._emitStatus();

      this.ensureAuth().then(() => {
        if (!this.enabled) return;
        this._pullPlayers();
      });

      this._pullTimer = setInterval(() => {
        if (!this.enabled) return;
        this._pullPlayers();
      }, 450);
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
      if (this._lastPushAt && (now - this._lastPushAt) < 250) return;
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
        barrierTimer: Math.max(0, Math.round(state.barrierTimer || 0)),
        shooting: !!state.shooting,
        updatedAt: now
      };
      this._lastPayload = payload;

      this.ensureAuth().then((token) => {
        if (!this.enabled) return;
        return fetch(`${this._baseUrl()}/${encodeURIComponent(this.myId)}.json${this._authQuery(token)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }).then((res) => {
        if (!res) return;
        if (!res.ok) throw new Error('HTTP ' + res.status);
        if (this.status !== 'connected') {
          this.status = 'connected';
          this._updateStatusText();
        }
      }).catch(() => {
        this.status = 'error';
        this.statusText = '接続エラー（匿名認証/DBルール確認）';
        this._emitStatus();
      });
    }

    _pullPlayers() {
      if (this._inFlightPull || typeof fetch !== 'function') return;
      this._inFlightPull = true;
      this.ensureAuth()
        .then((token) => fetch(`${this._baseUrl()}.json${this._authQuery(token)}`))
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
                existing.barrierTimer = Math.max(0, Number(d.barrierTimer) || 0);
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
                  barrierTimer: Math.max(0, Number(d.barrierTimer) || 0),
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
          this.statusText = '接続エラー（匿名認証/DBルール確認）';
          this._emitStatus();
        })
        .finally(() => {
          this._inFlightPull = false;
        });
    }

    // 🖥️ 全5サーバーの実プレイヤー一覧を取得（サーバーホップ画面用）
    fetchAllServers() {
      const empty = {};
      SERVER_LIST.forEach((sv) => { empty[sv.id] = []; });
      if (!this.enabled || typeof fetch !== 'function') return Promise.resolve(empty);

      return this.ensureAuth()
        .then((token) => Promise.all(SERVER_LIST.map((sv) =>
          fetch(`${this._baseUrl(sv.id)}.json${this._authQuery(token)}`)
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => ({ id: sv.id, data }))
            .catch(() => ({ id: sv.id, data: null }))
        )))
        .then((results) => {
          const now = Date.now();
          const out = { ...empty };
          results.forEach(({ id, data }) => {
            if (!data || typeof data !== 'object') return;
            const arr = [];
            Object.keys(data).forEach((pid) => {
              const d = data[pid];
              if (!d || typeof d !== 'object') return;
              if (d.updatedAt && (now - Number(d.updatedAt)) > 10000) return;
              arr.push({
                id: pid,
                name: sanitizeName(d.name),
                level: Math.max(1, Math.floor(Number(d.level) || 1)),
                classId: d.classId || 'basic',
                isRemotePlayer: pid !== this.myId,
                isPlayer: pid === this.myId
              });
            });
            out[id] = arr;
          });
          return out;
        })
        .catch(() => empty);
    }

    _cleanupSelf(keepalive, roomOverride) {
      if (typeof fetch !== 'function') return;
      const r = sanitizeRoom(roomOverride || this.room);
      const url = `${FIREBASE_CONFIG.databaseURL}/rooms/${encodeURIComponent(r)}/players/${encodeURIComponent(this.myId)}.json${this._authQuery()}`;
      try {
        fetch(url, { method: 'DELETE', keepalive: !!keepalive }).catch(() => {});
      } catch (e) {}
    }

    _updateStatusText() {
      const sv = SERVER_LIST.find((s) => s.id === this.room);
      const total = this.remotePlayers.size + 1;
      const authTag = this.uid ? '🔐匿名認証済' : 'ゲスト';
      this.statusText = `🌐 オンライン [${sv ? sv.code : this.room}] (${total}人 / ${authTag})`;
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
  global.TG.SERVER_LIST = SERVER_LIST;
  global.TG.OnlineManager = OnlineManager;
})(window);
