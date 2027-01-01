/* Sala en línea sin cuentas.
   1. La clave va en el link (#s=...), nunca llega al servidor web.
   2. Los teléfonos se encuentran por relevos MQTT públicos, con mensajes cifrados (AES-GCM).
   3. Luego se conectan directo entre sí (WebRTC). Si la red no lo permite, siguen por el relevo.
   Ofrece la misma interfaz que la función "room" de los artefactos de Claude. */
(() => {
  const RELEVOS = window.__RELEVOS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
  const HIELO = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
  const b64 = a => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const azar = n => b64(crypto.getRandomValues(new Uint8Array(n)));
  let clave = (location.hash.match(/s=([\w-]{20,64})/) || [])[1];
  const invitado = !!clave;
  if (!clave) { clave = azar(18); history.replaceState(null, '', '#s=' + clave); }
  const yo = [...crypto.getRandomValues(new Uint8Array(8))].map(v => v.toString(36).padStart(2, '0')).join('');
  const enc = new TextEncoder(), dec = new TextDecoder();
  const gente = new Map(), enlaces = new Map(), escuchan = [], conex = [];
  let foto = [], mia = {}, miTxt = '{}', sec = 0, llave, topico, clientes = [], sucio = false, tRel = 0, ultLatido = 0, cerrado = false;

  const conectado = () => clientes.some(c => c.connected);
  const aviso = (j = [], l = [], u = []) => { foto = Object.freeze([...gente.values()]); for (const f of escuchan) try { f({ peers: foto, joined: j, left: l, updated: u }); } catch (e) { console.warn(e); } };
  const ficha = (id, presence) => Object.freeze({ peer: id, by: null, isMe: id === yo, sameTab: id === yo, kind: 'viewer', guest: false, presence, updatedAt: Date.now() });
  gente.set(yo, ficha(yo, {})); foto = [...gente.values()];

  const visto = new Map(); /* id -> {q, t, txt} */
  function estado(id, q, txt) {
    if (id === yo || typeof txt !== 'string' || txt.length > 8192) return;
    let v = visto.get(id); const nuevo = !v;
    if (nuevo) { if (gente.size > 12) return; visto.set(id, v = { q: -1, t: 0, txt: '' }); }
    v.t = Date.now(); if (!(q > v.q)) return; v.q = q;
    if (!nuevo && v.txt === txt) return; v.txt = txt;
    let d; try { d = JSON.parse(txt); } catch { return; } if (!d || typeof d !== 'object') return;
    const f = ficha(id, Object.freeze(d)); gente.set(id, f); nuevo ? aviso([f]) : aviso([], [], [f]);
    if (nuevo) { sucio = true; ultLatido = 0; enlaza(id); }
  }
  function fuera(id) { const f = gente.get(id); visto.delete(id); const e = enlaces.get(id); enlaces.delete(id); try { e?.pc.close(); } catch { } if (f && id !== yo) { gente.delete(id); aviso([], [f]); } }

  /* relevo cifrado */
  async function publica(m) {
    if (!llave || !conectado()) return; const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, llave, enc.encode(JSON.stringify({ i: yo, ...m })))), o = new Uint8Array(12 + c.length);
    o.set(iv); o.set(c, 12); for (const k of clientes) if (k.connected) k.publish(topico, o, { qos: 0 });
  }
  const senal = new Set();
  async function llega(b) {
    let m; try { m = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, llave, b.slice(12)))); } catch { return; }
    if (!m || typeof m.i !== 'string' || !/^[a-z0-9]{8,24}$/.test(m.i) || m.i === yo) return;
    if (m.k === 'e') estado(m.i, m.q, m.d); else if (m.k === 'x') fuera(m.i);
    else if (m.k === 's' && m.a === yo) { if (senal.has(m.u)) return; senal.add(m.u); if (senal.size > 400) senal.clear(); recibeSenal(m.i, m.d); }
  }
  const manda = (a, d) => publica({ k: 's', a, u: azar(6), d });

  /* enlace directo entre teléfonos */
  function enlaza(id) {
    if (typeof RTCPeerConnection !== 'function' || window.__SIN_DIRECTO) return null; let e = enlaces.get(id); if (e) return e;
    const pc = new RTCPeerConnection({ iceServers: HIELO }); e = { pc, dc: null, cola: [], t: Date.now(), inicia: yo < id }; enlaces.set(id, e);
    pc.onicecandidate = v => { if (v.candidate) manda(id, { c: v.candidate.toJSON() }); };
    pc.onconnectionstatechange = () => { if (/failed|closed/.test(pc.connectionState) && enlaces.get(id) === e) { enlaces.delete(id); try { pc.close(); } catch { } if (e.inicia && gente.has(id)) setTimeout(() => enlaza(id), 4000); } };
    const canal = dc => { e.dc = dc; dc.onmessage = v => { if (typeof v.data !== 'string') return; const k = v.data.indexOf('|'); estado(id, +v.data.slice(0, k), v.data.slice(k + 1)); }; dc.onopen = () => { sucio = true; }; };
    if (e.inicia) { canal(pc.createDataChannel('j', { ordered: false, maxRetransmits: 0 })); (async () => { await pc.setLocalDescription(await pc.createOffer()); manda(id, { s: pc.localDescription.toJSON() }); })().catch(console.warn); }
    else pc.ondatachannel = v => canal(v.channel);
    return e;
  }
  async function recibeSenal(id, d) {
    try {
      if (!d || !gente.has(id) && gente.size > 12) return; let e = enlaces.get(id);
      if (d.s?.type === 'offer') { if (e && e.pc.signalingState !== 'stable' || e?.pc.remoteDescription) { enlaces.delete(id); try { e.pc.close(); } catch { } e = null; } e = e || enlaza(id); if (!e) return; await e.pc.setRemoteDescription(d.s); await e.pc.setLocalDescription(await e.pc.createAnswer()); manda(id, { s: e.pc.localDescription.toJSON() }); }
      else if (d.s?.type === 'answer' && e) await e.pc.setRemoteDescription(d.s);
      else if (d.c) { if (!e) e = enlaza(id); if (!e) return; if (e.pc.remoteDescription) await e.pc.addIceCandidate(d.c); else e.cola.push(d.c); }
      if (e?.pc.remoteDescription) while (e.cola.length) await e.pc.addIceCandidate(e.cola.shift());
    } catch (x) { console.warn('enlace', x.message); }
  }

  /* envío: 20 veces por segundo directo; por relevo, 10 */
  const directo = id => enlaces.get(id)?.dc?.readyState === 'open';
  function late() {
    if (cerrado) return; const t = Date.now(), otros = [...gente.keys()].filter(i => i !== yo);
    if (sucio) { const q = ++sec; let falta = false; for (const id of otros) { const dc = enlaces.get(id)?.dc; if (dc?.readyState === 'open') { if (dc.bufferedAmount < 65536) try { dc.send(q + '|' + miTxt); } catch { falta = true; } } else falta = true; }
      if ((falta || !otros.length) && t - tRel > (otros.length ? 95 : 900)) { tRel = ultLatido = t; publica({ k: 'e', q, d: miTxt }); sucio = false; } else if (!falta) sucio = false; }
    if (t - ultLatido > 2000) { ultLatido = t; publica({ k: 'e', q: ++sec, d: miTxt }); }
    for (const [id, v] of visto) if (t - v.t > 12000) fuera(id);
  }

  const R = {
    presence: async p => { for (const k in p) if (p[k] === null) delete mia[k]; else mia[k] = p[k]; const s = JSON.stringify(mia); if (s === miTxt) return; miTxt = s; sucio = true; gente.set(yo, ficha(yo, Object.freeze({ ...mia }))); foto = Object.freeze([...gente.values()]); },
    peers: () => foto, connected: conectado,
    onPeers: f => { escuchan.push(f); setTimeout(() => f({ peers: foto, joined: foto, left: [], updated: [] }), 0); return () => escuchan.splice(escuchan.indexOf(f), 1); },
    onConnection: f => { conex.push(f); setTimeout(() => f(conectado()), 0); return () => conex.splice(conex.indexOf(f), 1); },
    emit: async () => { }, on: () => () => { },
    /* propios de la versión web */
    link: () => location.href.split('#')[0] + '#s=' + clave, invitado,
    via: () => { const o = [...gente.keys()].filter(i => i !== yo); return !o.length ? '' : o.every(directo) ? 'directa' : 'por relevo'; }
  };
  let lista; const abre = () => lista ||= (async () => {
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode('ultima-costa/1/' + clave))); topico = 'uc1/' + [...h.slice(0, 16)].map(v => v.toString(16).padStart(2, '0')).join('');
    llave = await crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', enc.encode('llave/' + clave)), 'AES-GCM', false, ['encrypt', 'decrypt']);
    if (!window.mqtt) await new Promise((s, n) => { const e = document.createElement('script'); e.src = 'lib/mqtt.min.js'; e.onload = s; e.onerror = n; document.head.append(e); });
    for (const u of RELEVOS) { const c = window.mqtt.connect(u, { clientId: 'uc_' + azar(9), clean: true, keepalive: 30, connectTimeout: 9000, reconnectPeriod: 4000, queueQoSZero: false }); clientes.push(c);
      c.on('connect', () => { c.subscribe(topico, { qos: 0 }); ultLatido = 0; for (const f of conex) f(true); }); c.on('close', () => { for (const f of conex) f(conectado()); }); c.on('message', (_, b) => llega(new Uint8Array(b))); c.on('error', () => { }); }
    setInterval(late, 50); addEventListener('pagehide', () => { cerrado = true; publica({ k: 'x' }); }); addEventListener('pageshow', e => { if (e.persisted) location.reload(); }); addEventListener('hashchange', () => location.reload());
    return R;
  })();
  window.claude = { use: async n => n === 'room' ? abre() : null };
})();
