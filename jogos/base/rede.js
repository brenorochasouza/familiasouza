/* Ligação entre os aparelhos, usada pelos jogos desta página.
   1. Retransmissores MQTT públicos levam as mensagens, cifradas com uma chave derivada do código da sala.
   2. Quando dá, os aparelhos também abrem um canal direto entre si (WebRTC), que não tem atraso no mesmo Wi-Fi.
   Se o canal direto falhar, tudo continua pelos retransmissores. */
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};
const BROKERS = window.HS_BROKERS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://mqtt.eclipseprojects.io/mqtt'];
const enc = new TextEncoder(), dec = new TextDecoder();
const randId = (n = 16) => [...crypto.getRandomValues(new Uint8Array(n))].map(b => (b % 36).toString(36)).join('');
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const codigo = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => LETRAS[b % LETRAS.length]).join('');
const meuPid = (() => { let p = store.get('jg_pid'); if (!p) store.set('jg_pid', p = randId(16)); return p; })();

class MiniMqtt {
  constructor(url, topics, onMsg, onState) {
    Object.assign(this, { url, topics, onMsg, onState, up: false, dead: false, wait: 800 });
    this.open();
    this.timer = setInterval(() => this.beat(), 5000);
  }
  open() {
    if (this.dead) return;
    clearTimeout(this.retry); this.buf = new Uint8Array(0); this.last = Date.now();
    let ws; try { ws = new WebSocket(this.url, 'mqtt'); } catch (e) { return this.again(); }
    this.ws = ws; ws.binaryType = 'arraybuffer';
    ws.onopen = () => { if (ws === this.ws) { const id = MiniMqtt.str('jg' + randId(14)); this.raw(0x10, [...MiniMqtt.str('MQTT'), 4, 2, 0, 30, ...id]); } };
    ws.onmessage = e => { if (ws === this.ws) { this.last = Date.now(); this.feed(new Uint8Array(e.data)); } };
    ws.onclose = ws.onerror = () => { if (ws === this.ws) this.drop(); };
  }
  drop() { const ws = this.ws; this.ws = null; this.set(false); try { ws && ws.close(); } catch (e) {} this.again(); }
  again() { if (this.dead) return; clearTimeout(this.retry); this.retry = setTimeout(() => this.open(), this.wait); this.wait = Math.min(this.wait * 1.7, 9000); }
  set(up) { if (this.up !== up) { this.up = up; this.onState(); } }
  beat() {
    if (!this.ws) return;
    const idle = Date.now() - this.last;
    if (idle > (this.up ? 32000 : 12000)) return this.drop();
    if (this.up && idle > 12000) this.raw(0xC0, []);
  }
  wake() { this.wait = 800; if (!this.ws) this.open(); else if (this.up) { this.last = Math.min(this.last, Date.now() - 25000); this.raw(0xC0, []); } }
  static str(s) { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; }
  raw(head, body) {
    const ws = this.ws; if (!ws || ws.readyState !== 1) return false;
    const len = []; let n = body.length; do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; len.push(d); } while (n);
    const out = new Uint8Array(1 + len.length + body.length); out[0] = head; out.set(len, 1); out.set(body, 1 + len.length);
    ws.send(out); return true;
  }
  feed(chunk) {
    const b = new Uint8Array(this.buf.length + chunk.length); b.set(this.buf); b.set(chunk, this.buf.length);
    let p = 0;
    while (b.length - p >= 2) {
      let n = 0, m = 1, q = p + 1, d, ok = false;
      while (q < b.length && q - p <= 4) { d = b[q++]; n += (d & 127) * m; m *= 128; if (!(d & 128)) { ok = true; break; } }
      if (!ok || b.length - q < n) break;
      this.packet(b[p], b.subarray(q, q + n)); p = q + n;
    }
    this.buf = b.slice(p);
  }
  packet(h, d) {
    const type = h >> 4;
    if (type === 2) {
      if (d[1] !== 0) return this.drop();
      this.wait = 800;
      const body = [0, 1]; this.topics.forEach(t => body.push(...MiniMqtt.str(t), 0));
      this.raw(0x82, body); 
    } else if (type === 9) this.set(true);
    else if (type === 3) {
      const tl = d[0] << 8 | d[1]; let o = 2 + tl; if ((h >> 1) & 3) o += 2;
      this.onMsg(dec.decode(d.subarray(2, 2 + tl)), d.slice(o));
    }
  }
  pub(topic, bytes) { const t = MiniMqtt.str(topic), b = new Uint8Array(t.length + bytes.length); b.set(t); b.set(bytes, t.length); return this.up && this.raw(0x30, b); }
  close() { this.dead = true; clearInterval(this.timer); clearTimeout(this.retry); const ws = this.ws; this.ws = null; try { ws && ws.close(); } catch (e) {} }
}

class Link {
  /* jogo: nome usado no endereço da sala. ouve: função(base) => lista de tópicos */
  static async abre(jogo, code, ouve, onMsg, onState) {
    const L = new Link(), h = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)));
    L.base = jogo + '/' + [...(await h(jogo + '|sala|' + code)).slice(0, 12)].map(x => x.toString(16).padStart(2, '0')).join('');
    L.key = await crypto.subtle.importKey('raw', await h(jogo + '|chave|' + code), 'AES-GCM', false, ['encrypt', 'decrypt']);
    L.seen = new Set();
    const inbox = async (topic, bytes) => {
      try {
        const o = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, L.key, bytes.slice(12))));
        if (L.seen.has(o.m)) return; L.seen.add(o.m); if (L.seen.size > 900) L.seen = new Set([...L.seen].slice(-400));
        if (!L.closed) onMsg(o);
      } catch (e) { if (e instanceof TypeError || e instanceof ReferenceError) console.error(e); }
    };
    L.nets = BROKERS.map(u => new MiniMqtt(u, ouve(L.base), inbox, () => { if (!L.closed) onState(L.up()); }));
    return L;
  }
  up() { return this.nets.some(n => n.up); }
  async send(path, o) {
    if (this.closed) return;
    const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, enc.encode(JSON.stringify(Object.assign({ m: randId(10) }, o)))));
    const b = new Uint8Array(12 + ct.length); b.set(iv); b.set(ct, 12); this.nets.forEach(n => n.pub(this.base + path, b));
  }
  wake() { this.nets.forEach(n => n.wake()); }
  close() { this.closed = true; this.nets.forEach(n => n.close()); }
}

/* ===== canal direto ===== */
const ICE = { iceServers: window.HS_BROKERS ? [] : [{ urls: 'stun:stun.l.google.com:19302' }] };
const juntou = pc => new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, 1800); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); });
class Direto {
  constructor(manda, recebe, muda) { Object.assign(this, { manda, recebe, muda, dc: null, pc: null, visto: 0, vezes: 0, quando: 0 }); }
  get ok() { return !!this.dc && this.dc.readyState === 'open' && Date.now() - this.visto < 3500; }
  prende(dc) { this.dc = dc; dc.onopen = () => { this.visto = Date.now(); this.vezes = 0; this.muda && this.muda(); }; dc.onclose = () => { if (this.dc === dc) { this.dc = null; this.muda && this.muda(); } }; dc.onmessage = e => { this.visto = Date.now(); try { this.recebe(JSON.parse(e.data)); } catch (x) { if (x instanceof TypeError || x instanceof ReferenceError) console.error(x); } }; }
  novo() { this.fecha(); const pc = this.pc = new RTCPeerConnection(ICE); return pc; }
  /* a tela grande chama */
  async chama() {
    if (!window.RTCPeerConnection || window.SEM_DIRETO || this.ok || this.vezes >= 5 || Date.now() < this.quando) return;
    this.vezes++; this.quando = Date.now() + 9000 + this.vezes * 6000;
    try { const pc = this.novo(); this.k = randId(6); this.prende(pc.createDataChannel('jogo')); await pc.setLocalDescription(await pc.createOffer()); await juntou(pc); if (this.pc === pc) this.manda({ t: 'rtc', k: this.k, d: pc.localDescription.sdp }); } catch (e) { this.fecha(); }
  }
  /* o celular responde */
  async atende(m) {
    if (!window.RTCPeerConnection || window.SEM_DIRETO) return;
    try { const pc = this.novo(); pc.ondatachannel = e => this.prende(e.channel); await pc.setRemoteDescription({ type: 'offer', sdp: m.d }); await pc.setLocalDescription(await pc.createAnswer()); await juntou(pc); if (this.pc === pc) this.manda({ t: 'rtc', k: m.k, d: pc.localDescription.sdp }); } catch (e) { this.fecha(); }
  }
  async aceita(m) { if (m.k !== this.k || !this.pc || this.pc.signalingState !== 'have-local-offer') return; try { await this.pc.setRemoteDescription({ type: 'answer', sdp: m.d }); } catch (e) { this.fecha(); } }
  envia(o) { if (!this.ok) return false; try { this.dc.send(JSON.stringify(o)); return true; } catch (e) { return false; } }
  fecha() { const p = this.pc; this.pc = null; this.dc = null; try { p && p.close(); } catch (e) {} }
}

/* ===== a tela grande cria a sala; os celulares são controles ===== */
class Mesa {
  constructor({ jogo, code, ep, lugares, onAct, onIn, onMuda }) { Object.assign(this, { jogo, code, ep: ep || randId(6), onAct, onIn, onMuda, max: 2, lugares: lugares || [], peers: new Map(), up: false }); this.lugares.forEach(l => { l.on = false; l.saiu = Date.now(); }); }
  async abre() {
    this.link = await Link.abre(this.jogo, this.code, b => [b + '/h'], m => this.recebe(m, false), up => { this.up = up; this.onMuda(); });
    this.tic = setInterval(() => this.confere(), 700);
  }
  peer(pid) { let p = this.peers.get(pid); if (!p) { p = { visto: 0, aid: 0, q: 0, ok: 0, ui: '', em: 0, n: 0 }; p.dir = new Direto(o => this.link.send('/p/' + pid, o), m => this.recebe(Object.assign(m, { pid }), true), () => this.onMuda()); this.peers.set(pid, p); } return p; }
  lugar(pid) { return this.lugares.findIndex(l => l.pid === pid); }
  recebe(m, direto) {
    const pid = String(m.pid || ''); if (!/^[a-z0-9]{8,40}$/.test(pid)) return; let i = this.lugar(pid);
    if (m.t === 'tchau') { if (i >= 0) { this.lugares[i].on = false; if (this.livreParaSair()) this.lugares.splice(i, 1); this.onMuda(); } const p = this.peers.get(pid); if (p) { p.dir.fecha(); this.peers.delete(pid); } return; }
    if (i < 0) {
      if (m.t !== 'oi') return; const vago = this.lugares.findIndex(l => !l.on && Date.now() - (l.saiu || 0) > (this.livreParaSair() ? 12000 : 25000));
      if (this.lugares.length >= this.max && vago < 0) return void this.link.send('/p/' + pid, { t: 'cheia' });
      const l = { pid, nome: String(m.nome || 'Jogador').trim().slice(0, 12) || 'Jogador', on: true };
      if (this.lugares.length < this.max) this.lugares.push(l); else this.lugares[vago] = l; i = this.lugar(pid); this.onMuda();
    }
    const p = this.peer(pid), l = this.lugares[i]; p.visto = Date.now(); if (!l.on) { l.on = true; this.onMuda(); }
    if (m.t === 'oi') { if (m.nome && l.nome !== m.nome) { l.nome = String(m.nome).slice(0, 12); this.onMuda(); } p.ok = m.ep === this.ep ? m.q || 0 : 0; if (m.ep !== this.ep) p.ui = ''; if (m.mapa !== p.temMapa) p.temMapa = m.mapa; if (direto) p.dir.envia({ t: 'pong', ep: this.ep }); else { this.link.send('/p/' + pid, { t: 'pong', ep: this.ep }); p.dir.chama(); } }
    else if (m.t === 'rtc') p.dir.aceita(m);
    else if (m.t === 'in') { if (m.n > p.n || m.n < p.n - 5000) { p.n = m.n; p.inEm = Date.now(); this.onIn(i, m); } }
    else if (m.t === 'act') { this.manda(pid, { t: 'ack', aid: m.aid }); if (m.aid > p.aid) { p.aid = m.aid; this.onAct(i, m.a || {}); } }
  }
  livreParaSair() { return true; }
  manda(pid, o) { const p = this.peers.get(pid); if (!p || !p.dir.envia(o)) this.link.send('/p/' + pid, o); }
  /* manda a tela só quando muda, e repete se o celular não confirmou */
  tela(i, u) {
    const l = this.lugares[i]; if (!l || !l.on) return; const p = this.peer(l.pid), j = JSON.stringify(u), agora = Date.now();
    if (j !== p.ui) { p.ui = j; p.q++; p.em = 0; if (p.q <= p.ok) p.q = p.ok + 1; }
    if (p.ok < p.q && agora - p.em > (p.dir.ok ? 500 : 900)) { p.em = agora; this.manda(l.pid, { t: 'ui', q: p.q, ep: this.ep, u }); }
  }
  rapido(i, o) { const l = this.lugares[i]; if (!l || !l.on) return; const p = this.peer(l.pid), agora = Date.now(); if (agora - (p.rap || 0) < (p.dir.ok ? 60 : 240)) return; p.rap = agora; this.manda(l.pid, Object.assign({ t: 's' }, o)); }
  /* coisas grandes que não mudam durante a fase vão uma vez só */
  mapa(i, id, faz) { const l = this.lugares[i]; if (!l || !l.on) return; const p = this.peer(l.pid); if (p.temMapa === id || Date.now() - (p.mapEm || 0) < 1100) return; p.mapEm = Date.now(); this.manda(l.pid, { t: 'mapa', id, d: faz() }); }
  confere() { let ch = false; this.lugares.forEach(l => { const p = this.peers.get(l.pid), on = !!p && Date.now() - p.visto < 7000; if (on !== l.on) { l.on = on; l.saiu = Date.now(); ch = true; } }); if (ch) this.onMuda(); }
  direto(i) { const l = this.lugares[i], p = l && this.peers.get(l.pid); return !!p && p.dir.ok; }
  acorda() { this.link && this.link.wake(); }
  async fecha() { await Promise.all(this.lugares.map(l => this.link.send('/p/' + l.pid, { t: 'fim' }))); clearInterval(this.tic); this.peers.forEach(p => p.dir.fecha()); setTimeout(() => this.link.close(), 400); }
}

class Controle {
  constructor({ jogo, code, nome, onUi, onMapa, onRapido, onMuda, onFim }) { Object.assign(this, { jogo, code, nome, onUi, onMapa, onRapido, onMuda, onFim, pid: meuPid, q: 0, ep: '', ouviu: 0, aid: Date.now(), fila: [], n: Date.now() % 1e9, estado: 'ligando', mapa: 0 }); this.dir = new Direto(o => this.link.send('/h', Object.assign({ pid: this.pid }, o)), m => this.recebe(m), () => this.julga()); }
  async abre() { this.link = await Link.abre(this.jogo, this.code, b => [b + '/p/' + this.pid], m => this.recebe(m), up => { if (up) this.oi(); this.julga(); }); this.tic = setInterval(() => { this.oi(); this.repete(); this.julga(); }, 1000); this.tic2 = setInterval(() => this.repete(), 250); }
  manda(o) { if (this.dir.envia(o)) return; this.link && this.link.send('/h', Object.assign({ pid: this.pid }, o)); }
  oi() { const o = { t: 'oi', nome: this.nome, q: this.q, ep: this.ep, mapa: this.mapa }; this.k = (this.k || 0) + 1; if (this.dir.ok) { this.dir.envia(o); if (this.k % 4) return; } this.link && this.link.send('/h', Object.assign({ pid: this.pid }, o)); }
  julga() { if (this.fechado) return; const g = Date.now() - this.ouviu, e = !this.link || (!this.link.up() && !this.dir.ok) ? 'ligando' : g < 7000 ? (this.cheia ? 'cheia' : 'ok') : this.ouviu ? 'sumiu' : 'procura'; if (e !== this.estado) { this.estado = e; this.onMuda(e); } }
  recebe(m) {
    this.ouviu = Date.now();
    if (m.t === 'rtc') return void this.dir.atende(m);
    if (m.t === 'fim') { this.fecha(); return this.onFim(); }
    if (m.t === 'cheia') { this.cheia = true; return this.julga(); }
    this.cheia = false;
    if (m.t === 'ui') { if (m.ep !== this.ep) { this.ep = m.ep; this.q = 0; } if (m.q > this.q) { this.q = m.q; this.onUi(m.u); this.oiJa(); } else if (m.q === this.q) this.oiJa(); }
    else if (m.t === 'mapa') { this.mapa = m.id; this.onMapa && this.onMapa(m.d); this.oiJa(); } else if (m.t === 's') this.onRapido(m); else if (m.t === 'ack') this.fila = this.fila.filter(a => a.aid !== m.aid);
    this.julga();
  }
  oiJa() { clearTimeout(this.jx); this.jx = setTimeout(() => this.manda({ t: 'oi', nome: this.nome, q: this.q, ep: this.ep, mapa: this.mapa }), 15); }
  act(a) { const o = { aid: ++this.aid, a, em: 0, v: 0 }; this.fila.push(o); this.repete(); }
  repete() { const t = Date.now(); this.fila = this.fila.filter(o => o.v < 14); this.fila.forEach(o => { if (t - o.em > (this.dir.ok ? 400 : 900)) { o.em = t; o.v++; this.manda({ t: 'act', aid: o.aid, a: o.a }); } }); }
  move(x, y, c) { this.manda({ t: 'in', n: ++this.n, x, y, c }); }
  acorda() { if (this.link) { this.link.wake(); this.oi(); } }
  fecha() { this.fechado = true; clearInterval(this.tic); clearInterval(this.tic2); setTimeout(() => { this.dir.fecha(); this.link && this.link.close(); }, 400); }
  async sai() { this.manda({ t: 'tchau' }); if (this.link) await this.link.send('/h', { t: 'tchau', pid: this.pid }); this.fecha(); }
}

/* ===== miudezas ===== */
const $ = (s, e = document) => e.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const enderecoSala = code => location.href.split('#')[0] + '#sala=' + code;
const codigoDoLink = n => { const m = location.hash.match(new RegExp('sala=([A-Za-z]{' + n + '})(?![A-Za-z])')); return m ? m[1].toUpperCase() : ''; };
function qrSvg(texto, cor = '#000') { const q = qrcode(0, 'M'); q.addData(texto); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; return `<svg class="qr" viewBox="-3 -3 ${n + 6} ${n + 6}" role="img" aria-label="QR Code da sala"><rect x="-3" y="-3" width="${n + 6}" height="${n + 6}" fill="#fff"/><path d="${d}" fill="${cor}"/></svg>`; }
let trava; async function telaAcesa() { try { if (!trava && document.visibilityState === 'visible' && navigator.wakeLock) { trava = await navigator.wakeLock.request('screen'); trava.onrelease = () => { trava = null; }; } } catch (e) { trava = null; } }
