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

  function readLocal() {
    try {
      const w = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!w || !w.C) return null;
      return w;
    } catch (e) { return null; }
  }
  async function writeLocal(C, at) {
    try { localStorage.setItem(KEY, JSON.stringify({ at, C })); return true; } catch (e) { return false; }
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
    local(k) { try { return JSON.parse(localStorage.getItem('rumo-' + k) || 'null'); } catch (e) { return null; } },
    extra(k, o) {
      try { localStorage.setItem('rumo-' + k, JSON.stringify(o)); } catch (e) { /* sem armazenamento */ }
      clearTimeout(Save['t-' + k]); Save['t-' + k] = setTimeout(() => { if (col) { const s = JSON.stringify(o), n = Math.ceil(s.length / CHUNK), at = Date.now(); if (n <= 1) col.doc('x-' + k).set({ s }).catch(() => {}); else if (n < 9) (async () => { for (let i = 0; i < n; i++) await col.doc('x-' + k + '-' + i).set({ at, s: s.slice(i * CHUNK, (i + 1) * CHUNK) }); await col.doc('x-' + k).set({ n, at }); })().catch(() => {}); } }, 1200);
    },
    async busca(k) { if (!col) return null; try { const d = await col.doc('x-' + k).get(); if (!d.exists) return null; const v = d.data(); if (!v.n) return JSON.parse(v.s); const P = await Promise.all(Array.from({ length: v.n }, (_, i) => col.doc('x-' + k + '-' + i).get())); if (P.some(p => !p.exists || p.data().at !== v.at)) return null; return JSON.parse(P.map(p => p.data().s).join('')); } catch (e) { return null; } },
    clear() {
      try { localStorage.removeItem(KEY); } catch (e) { /* sem armazenamento */ }
      queue = { clear: true, at: Date.now() };
      schedule();
    },
    flush
  };
  root.addEventListener && root.addEventListener('pagehide', () => { clearTimeout(timer); flush(); });
  root.Save = Save;
})(typeof window !== 'undefined' ? window : globalThis);
