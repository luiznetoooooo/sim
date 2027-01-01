/* Salvamento da carreira.
 * 1) localStorage: imediato, neste aparelho.
 * 2) banco do artifact (claude.use("db")), em data/users/<id>/save: privado, vale em qualquer aparelho da mesma conta.
 * O remoto usa dois compartimentos (a/b) + um documento "meta" gravado por último: queda no meio não corrompe.
 * Só gravamos no remoto depois de tê-lo lido, para nunca apagar um save que ainda não vimos. */
(function (root) {
  'use strict';
  const KEY = 'rumo-ao-estrelato-v2';
  const CHUNK = 180000;                 // caracteres por documento
  const LOAD_WAIT = 6000;               // espera máxima pelo remoto ao abrir
  let col = null, meta = null, remoteRead = false, loadedAt = 0;
  let queue = null, busy = false, timer = null;

  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);

  function b64(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }
  async function pipe(bytes, stream) {
    return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
  }
  async function pack(obj) {
    const json = JSON.stringify(obj);
    if (typeof CompressionStream === 'undefined') return { z: 0, s: json };
    return { z: 1, s: b64(await pipe(new TextEncoder().encode(json), new CompressionStream('gzip'))) };
  }
  async function unpack(z, s) {
    if (!z) return JSON.parse(s);
    const bin = atob(s), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(await pipe(bytes, new DecompressionStream('gzip'))));
  }

  /* compactação síncrona (estilo LZ4) para caber no limite do navegador: 15 bits por caractere, com prefixo Z1 e o tamanho.
   * Texto sem o prefixo é um salvamento antigo, em JSON puro. */
  function zip(str) {
    const b = new TextEncoder().encode(str), n = b.length, o = new Uint8Array(n + (n >> 3) + 64), T = new Int32Array(65536).fill(-1); let i = 0, a = 0, w = 0;
    const num = v => { while (v >= 255) { o[w++] = 255; v -= 255; } o[w++] = v; };
    const par = (len, m, d) => { o[w++] = (Math.min(len, 15) << 4) | Math.min(m, 15); if (len >= 15) num(len - 15); o.set(b.subarray(a, a + len), w); w += len; if (d) { o[w++] = d & 255; o[w++] = d >> 8; if (m >= 15) num(m - 15); } };
    while (i < n - 8) {
      const v = b[i] | b[i + 1] << 8 | b[i + 2] << 16 | b[i + 3] << 24, h = Math.imul(v, 2654435761) >>> 16, p = T[h]; T[h] = i;
      if (p >= 0 && i - p < 65536 && b[p] === b[i] && b[p + 1] === b[i + 1] && b[p + 2] === b[i + 2] && b[p + 3] === b[i + 3]) { let m = 4; while (i + m < n && b[p + m] === b[i + m]) m++; par(i - a, m - 4, i - p); i += m; a = i; } else i++;
    }
    par(n - a, 0, 0);
    const P = []; let acc = 0, bits = 0, L = []; for (let k = 0; k < w; k++) { acc = (acc << 8) | o[k]; bits += 8; while (bits >= 15) { bits -= 15; L.push(((acc >>> bits) & 32767) + 48); acc &= (1 << bits) - 1; } if (L.length > 8000) { P.push(String.fromCharCode.apply(null, L)); L = []; } }
    if (bits) L.push(((acc << (15 - bits)) & 32767) + 48); P.push(String.fromCharCode.apply(null, L)); return 'Z1:' + n + ':' + w + ':' + P.join('');
  }
  function unzip(s) {
    const c1 = s.indexOf(':', 3), c2 = s.indexOf(':', c1 + 1), n = +s.slice(3, c1), w = +s.slice(c1 + 1, c2), e = new Uint8Array(w + 2); let k = 0, acc = 0, bits = 0;
    for (let i = c2 + 1; i < s.length; i++) { acc = (acc << 15) | (s.charCodeAt(i) - 48); bits += 15; while (bits >= 8) { bits -= 8; if (k < w) e[k++] = (acc >>> bits) & 255; acc &= (1 << bits) - 1; } }
    const o = new Uint8Array(n); let r = 0, q = 0; const num = v => { let x; do { x = e[r++]; v += x; } while (x === 255); return v; };
    while (r < w) { const t = e[r++]; let len = t >> 4, m = t & 15; if (len === 15) len = num(15); o.set(e.subarray(r, r + len), q); r += len; q += len; if (q >= n) break; const d = e[r] | e[r + 1] << 8; r += 2; if (m === 15) m = num(15); m += 4; for (let j = 0; j < m; j++, q++) o[q] = o[q - d]; }
    return new TextDecoder().decode(o);
  }
  const poe = (k, o) => { const j = JSON.stringify(o); localStorage.setItem(k, j.length > 20000 ? zip(j) : j); }, tira = k => { const s = localStorage.getItem(k); return s ? JSON.parse(s.slice(0, 3) === 'Z1:' ? unzip(s) : s) : null; };

  function readLocal() {
    try {
      const w = tira(KEY);
      if (!w || !w.C) return null;
      return w;
    } catch (e) { return null; }
  }
  async function writeLocal(C, at) {
    try { poe(KEY, { at, C }); return true; } catch (e) { return false; }
  }

  async function readRemote() {
    if (!root.claude || !root.claude.use) return null;
    const [db, user] = await Promise.all([root.claude.use('db'), root.claude.use('user')]);
    if (!db || !user) return null;
    const id = await user.id();
    if (!id) return null;
    const c = db.collection('data/users/' + id);
    const snap = await c.doc('save-meta').get();
    if (snap.metadata && snap.metadata.fromCache && !snap.exists) return null;   // resposta incerta: não assumir vazio
    col = c;
    meta = snap.exists ? Object.assign({}, snap.data()) : null;
    remoteRead = true;
    if (!meta || meta.cleared) return null;
    const parts = await Promise.all(Array.from({ length: meta.n }, (_, i) => c.doc('save-' + meta.slot + i).get()));
    if (parts.some(p => !p.exists || p.data().at !== meta.at)) return null;
    return { at: meta.at, C: await unpack(meta.z, parts.map(p => p.data().s).join('')) };
  }

  async function flush() {
    if (busy || !queue || !remoteRead || !col) return;
    busy = true;
    const job = queue; queue = null;
    try {
      if (job.clear) {
        meta = { cleared: true, at: job.at };
        await col.doc('save-meta').set(meta);
      } else {
        const { z, s } = await pack(job.C);
        const slot = meta && meta.slot === 'a' ? 'b' : 'a';
        const n = Math.max(1, Math.ceil(s.length / CHUNK));
        for (let i = 0; i < n; i++) await col.doc('save-' + slot + i).set({ at: job.at, s: s.slice(i * CHUNK, (i + 1) * CHUNK) });
        const next = { slot, n, z, at: job.at };
        await col.doc('save-meta').set(next);
        meta = next;
      }
      Save.cloud = 'ok';
    } catch (e) {
      Save.cloud = 'erro';
      if (!queue) queue = job;                       // tenta de novo no próximo save
    }
    busy = false;
    if (queue && Save.cloud === 'ok') flush();
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(flush, 1500); }

  const Save = {
    cloud: 'indisponivel',            // 'ok' | 'erro' | 'indisponivel'
    onRemoteNewer: null,              // chamado se o remoto chegar tarde e for mais novo que o carregado
    async load() {
      const local = readLocal();
      const remoteP = readRemote().then(r => { if (remoteRead) Save.cloud = 'ok'; return r; });
      let remote = null, late = false;
      try { remote = await withTimeout(remoteP, LOAD_WAIT); } catch (e) { late = true; }
      const best = remote && (!local || remote.at > local.at) ? remote : local;
      loadedAt = best ? best.at : 0;
      if (late) remoteP.then(r => {
        if (r && r.at > loadedAt && Save.onRemoteNewer) { queue = null; Save.onRemoteNewer(r.C); }
        else if (queue) schedule();
      }).catch(() => {});
      return best ? best.C : null;
    },
    save(C) {
      const at = Date.now();
      const snap = JSON.parse(JSON.stringify(C));
      queue = { C: snap, at };
      schedule();
      return writeLocal(snap, at);
    },
    // dados soltos, fora da carreira: modo Editar e modo Copa
    local(k) { try { return tira('rumo-' + k); } catch (e) { return null; } },
    extra(k, o) {
      try { poe('rumo-' + k, o); } catch (e) { /* sem armazenamento */ }
      clearTimeout(Save['t-' + k]); Save['t-' + k] = setTimeout(() => { if (col) { const s = JSON.stringify(o), n = Math.ceil(s.length / CHUNK), at = Date.now(); if (n <= 1) col.doc('x-' + k).set({ s }).catch(() => {}); else if (n < 9) (async () => { for (let i = 0; i < n; i++) await col.doc('x-' + k + '-' + i).set({ at, s: s.slice(i * CHUNK, (i + 1) * CHUNK) }); await col.doc('x-' + k).set({ n, at }); })().catch(() => {}); } }, 1200);
    },
    // espaços de carreira: a atual fica no salvamento principal; até três ficam guardadas aqui
    async vaga(i) { const k = 'vaga-' + i, l = Save.local(k), r = l ? null : await Promise.race([Save.busca(k), new Promise(f => setTimeout(() => f(null), 2500))]), o = l || r; return o && o.s ? o : null; },
    async abreVaga(i) { const o = await Save.vaga(i); return o ? unpack(o.z, o.s) : null; },
    async guardaVaga(i, C, info) { try { const o = Object.assign(await pack(C), { at: Date.now(), info }); Save.extra('vaga-' + i, o); const q = Save.local('vaga-' + i); return !!q && q.at === o.at; } catch (e) { return false; } },
    limpaVaga(i) { Save.extra('vaga-' + i, { at: Date.now() }); },
    async busca(k) { if (!col) return null; try { const d = await col.doc('x-' + k).get(); if (!d.exists) return null; const v = d.data(); if (!v.n) return JSON.parse(v.s); const P = await Promise.all(Array.from({ length: v.n }, (_, i) => col.doc('x-' + k + '-' + i).get())); if (P.some(p => !p.exists || p.data().at !== v.at)) return null; return JSON.parse(P.map(p => p.data().s).join('')); } catch (e) { return null; } },
    clear() {
      try { localStorage.removeItem(KEY); } catch (e) { /* sem armazenamento */ }
      queue = { clear: true, at: Date.now() };
      schedule();
    },
    flush, zip, unzip
  };
  root.addEventListener && root.addEventListener('pagehide', () => { clearTimeout(timer); flush(); });
  root.Save = Save;
})(typeof window !== 'undefined' ? window : globalThis);
