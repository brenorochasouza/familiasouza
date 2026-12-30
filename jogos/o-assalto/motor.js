/* O Assalto: regras do jogo. Roda só na tela grande (TV ou computador). Não usa nada do navegador. */
(function (root) {
'use strict';
const E = {};

/* ===== sorteio com semente, para a mesma fase poder ser refeita igual ===== */
E.rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const int = (r, n) => Math.floor(r() * n);
const um = (r, a) => a[int(r, a.length)];
const mistura = (r, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = int(r, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const lim = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angDif = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];

/* ===== fases ===== */
E.FASES = [
  { nome: 'Galeria da Esquina', alvo: 'Colar de safira', valor: 60, W: 21, H: 11, cols: 3, lins: 2, guardas: 1, cams: 1, lasers: 1, pisos: 0, fones: 1, paineis: ['luzes'], saques: 1, cofre: 3, calma: 1.7, juncoes: 0, minutos: 0, treino: true },
  { nome: 'Museu do Porto', alvo: 'Máscara de ouro', valor: 100, W: 28, H: 15, cols: 4, lins: 3, guardas: 2, cams: 2, lasers: 2, pisos: 1, fones: 2, paineis: ['fios', 'ondas'], saques: 2, cofre: 3, calma: 1.35, juncoes: 2, minutos: 12 },
  { nome: 'Banco da Praça', alvo: 'Barras de platina', valor: 150, W: 28, H: 15, cols: 4, lins: 3, guardas: 3, cams: 2, lasers: 3, pisos: 2, fones: 2, paineis: ['luzes', 'fios'], saques: 3, cofre: 4, calma: 1.3, juncoes: 1, minutos: 12, troca: true },
  { nome: 'Mansão do Colecionador', alvo: 'Ovo de esmeralda', valor: 210, W: 28, H: 15, cols: 4, lins: 3, guardas: 3, cams: 3, lasers: 3, pisos: 2, fones: 2, paineis: ['ondas', 'luzes', 'fios'], saques: 3, cofre: 4, calma: 1.25, juncoes: 2, minutos: 12, troca: true, formas: true },
  { nome: 'Cofre Subterrâneo', alvo: 'Diamante Eclipse', valor: 300, W: 28, H: 15, cols: 4, lins: 3, guardas: 4, cams: 4, lasers: 4, pisos: 3, fones: 3, paineis: ['fios', 'ondas', 'luzes'], saques: 3, cofre: 4, calma: 1.2, juncoes: 1, minutos: 12, troca: true, formas: true }
];
E.fase = n => {
  if (n < E.FASES.length) return Object.assign({ n }, E.FASES[n]);
  const k = n - E.FASES.length, b = E.FASES[4], nomes = [['Trem Noturno', 'Relógio do marajá'], ['Teatro Velho', 'Violino perdido'], ['Torre do Leilão', 'Mapa do tesouro'], ['Palácio de Verão', 'Coroa de rubi']];
  const [nome, alvo] = nomes[k % nomes.length];
  return Object.assign({}, b, { n, nome, alvo, valor: 300 + 60 * (k + 1), calma: Math.max(.85, 1.15 - k * .05), minutos: Math.max(8, 11 - k), paineis: k % 2 ? ['luzes', 'fios', 'ondas'] : ['ondas', 'fios', 'luzes'] });
};
E.ITENS = {
  moeda: { papel: 'ladrao', nome: 'Moeda', preco: 20, max: 4, txt: 'Você joga e o guarda vai ver o barulho.' },
  fumaca: { papel: 'ladrao', nome: 'Fumaça', preco: 40, max: 3, txt: 'Uma nuvem que ninguém enxerga através.' },
  sapato: { papel: 'ladrao', nome: 'Sapato macio', preco: 90, max: 1, unico: true, txt: 'Dá para correr sem fazer barulho.' },
  linha: { papel: 'hacker', nome: 'Segunda linha', preco: 110, max: 1, unico: true, txt: 'Desliga duas coisas ao mesmo tempo.' },
  blecaute: { papel: 'hacker', nome: 'Blecaute', preco: 50, max: 3, txt: 'Os guardas enxergam metade por 8 segundos.' },
  discagem: { papel: 'hacker', nome: 'Discagem rápida', preco: 70, max: 1, unico: true, txt: 'O telefone pode tocar de novo na metade do tempo.' }
};
E.kitInicial = () => ({ moeda: 2, fumaca: 1, sapato: 0, linha: 0, blecaute: 0, discagem: 0 });

/* ===== mapa ===== */
const cel = (x, y) => ({ x: x + .5, y: y + .5 });
function parte(r, total, n, min) { const a = Array(n).fill(min); let s = total - n * min; while (s-- > 0) { const m = Math.min(...a), k = a.map((v, i) => i).filter(i => a[i] <= m + 1); a[um(r, k)]++; } return a; }

function tenta(r, c) {
  const { W, H, cols, lins } = c;
  const g = Array.from({ length: H }, () => Array(W).fill(1));
  const lw = mistura(r, parte(r, W - cols - 1, cols, 5)), lh = mistura(r, parte(r, H - lins - 1, lins, 3));
  const salas = []; let y = 1;
  for (let j = 0; j < lins; j++) { let x = 1; for (let i = 0; i < cols; i++) { salas.push({ id: salas.length, i, j, x, y, w: lw[i], h: lh[j], g: salas.length }); for (let b = 0; b < lh[j]; b++) for (let a = 0; a < lw[i]; a++) g[y + b][x + a] = 0; x += lw[i] + 1; } y += lh[j] + 1; }
  const em = (i, j) => salas[j * cols + i];
  const ei = int(r, cols), entrada = em(ei, lins - 1);
  const cofre = um(r, salas.filter(s => s.j === 0 && (s.i === 0 || s.i === cols - 1) && Math.abs(s.i - ei) >= (cols > 3 ? 2 : 1)));
  if (!cofre) return null;
  const viz = []; salas.forEach(s => { if (s.i + 1 < cols) viz.push([s, em(s.i + 1, s.j), 'v']); if (s.j + 1 < lins) viz.push([s, em(s.i, s.j + 1), 'h']); });
  /* salões: duas salas viram uma */
  let faltam = c.juncoes;
  for (const [a, b, t] of mistura(r, viz)) {
    if (!faltam) break; if ([a, b].some(s => s === cofre || s === entrada || s.duplo)) continue;
    a.duplo = b.duplo = true; b.g = a.g; faltam--;
    if (t === 'v') for (let k = 0; k < a.h; k++) g[a.y + k][b.x - 1] = 0; else for (let k = 0; k < a.w; k++) g[b.y - 1][a.x + k] = 0;
  }
  /* portas */
  const portas = [], pai = salas.map((_, i) => i), acha = i => pai[i] === i ? i : acha(pai[i]);
  const porta = ([a, b, t], tipo) => {
    const n = t === 'v' ? a.h : a.w, larg = tipo === 'cofre' ? 1 : n >= 5 && r() < .55 ? 2 : 1, k = n - larg <= 2 ? int(r, n - larg + 1) : 1 + int(r, n - larg - 1), cs = [];
    for (let q = 0; q < larg; q++) cs.push(t === 'v' ? { x: b.x - 1, y: a.y + k + q } : { x: a.x + k + q, y: b.y - 1 });
    cs.forEach(p => { g[p.y][p.x] = 0; });
    portas.push({ id: portas.length, t, tipo, cs, a: a.id, b: b.id });
  };
  const livres = mistura(r, viz.filter(([a, b]) => a !== cofre && b !== cofre && a.g !== b.g)), sobra = [];
  for (const v of livres) { const a = acha(v[0].g), b = acha(v[1].g); if (a !== b) { pai[a] = b; porta(v, 'livre'); } else sobra.push(v); }
  let extra = cols > 3 ? 3 : 1; for (const v of sobra) if (extra > 0 && !portas.some(p => (salas[p.a].g === v[0].g && salas[p.b].g === v[1].g))) { porta(v, 'livre'); extra--; }
  porta(um(r, viz.filter(([a, b]) => (a === cofre || b === cofre) && a !== entrada && b !== entrada)) || um(r, viz.filter(([a, b]) => a === cofre || b === cofre)), 'cofre');
  /* entrada: a van */
  const sx = entrada.x + 1 + int(r, entrada.w - 2), saida = { x: sx, y: H - 1 }; g[H - 1][sx] = 0;
  const m = { W, H, g, salas, portas, saida, inicio: cel(sx, H - 2), entrada: entrada.id, cofre: cofre.id };

  /* ---- o que ocupa lugar: 1 parede, 2 alto (tapa a visão), 3 baixo ---- */
  const reserva = new Set([sx + ',' + (H - 2), sx + ',' + (H - 3)]);
  portas.forEach(p => p.cs.forEach(q => { const [dx, dy] = p.t === 'v' ? [1, 0] : [0, 1]; reserva.add((q.x + dx) + ',' + (q.y + dy)); reserva.add((q.x - dx) + ',' + (q.y - dy)); }));
  const conta = () => { const v = alcance(m, m.inicio); let n = 0, t = 0; for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) if (!g[b][a]) { t++; if (v[b * W + a] >= 0) n++; } return n === t; };
  const poe = (x, y, k) => { if (g[y][x] || reserva.has(x + ',' + y)) return false; g[y][x] = k; if (!conta()) { g[y][x] = 0; return false; } return true; };
  /* lugares encostados na parede; de preferência na parede de cima, que aparece de frente na TV */
  const encostos = s => { const o = []; for (let a = s.x; a < s.x + s.w; a++) { if (g[s.y - 1][a] === 1) o.push({ x: a, y: s.y, px: a, py: s.y - 1, n: 1 }); if (g[s.y + s.h] && g[s.y + s.h][a] === 1) o.push({ x: a, y: s.y + s.h - 1, px: a, py: s.y + s.h, n: 0 }); } for (let b = s.y; b < s.y + s.h; b++) { if (g[b][s.x - 1] === 1) o.push({ x: s.x, y: b, px: s.x - 1, py: b, n: 0 }); if (g[b][s.x + s.w] === 1) o.push({ x: s.x + s.w - 1, y: b, px: s.x + s.w, py: b, n: 0 }); } return o; };
  const usado = new Set(), chave = (x, y) => x + ',' + y;
  const naParede = s => { const o = mistura(r, encostos(s).filter(e => !g[e.y][e.x] && !reserva.has(chave(e.x, e.y)) && !usado.has(chave(e.x, e.y)) && !usado.has('p' + chave(e.px, e.py)) && !portas.some(p => p.cs.some(q => Math.abs(q.x - e.px) + Math.abs(q.y - e.py) < 2)))).sort((a, b) => b.n - a.n)[0]; if (!o) return null; usado.add(chave(o.x, o.y)); usado.add('p' + chave(o.px, o.py)); reserva.add(chave(o.x, o.y)); return o; };
  const frente = (x, y) => DIR.map(([a, b]) => ({ x: x + a, y: y + b })).filter(p => g[p.y] && g[p.y][p.x] === 0);
  const movel = (s, k, serve) => { for (const e of mistura(r, encostos(s)).sort((a, b) => b.n - a.n)) { if (serve && !serve(e)) continue; if (usado.has(chave(e.x, e.y)) || usado.has('p' + chave(e.px, e.py)) || !poe(e.x, e.y, k)) continue; const f = frente(e.x, e.y); if (!f.length) { g[e.y][e.x] = 0; continue; } usado.add(chave(e.x, e.y)); return { x: e.x, y: e.y }; } return null; };

  const comuns = salas.filter(s => s !== cofre && s !== entrada), giro = () => mistura(r, comuns);
  /* cofre da joia */
  const cf = movel(cofre, 2); if (!cf) return null; m.cofrao = cf;
  /* painéis, um por sala, longe entre si */
  m.paineis = []; const deParede = []; let pool = giro().sort((a, b) => (b.duplo ? 1 : 0) - (a.duplo ? 1 : 0)), ja = new Set();
  pool = mistura(r, pool);
  for (const tipo of c.paineis) { let ok = null; for (const s of pool) { if (ja.has(s.g)) continue; const e = naParede(s); if (!e) continue; ok = e; ja.add(s.g); m.paineis.push({ id: m.paineis.length, tipo, x: e.px, y: e.py, fx: e.x, fy: e.y, sala: s.id, feito: false }); break; } if (!ok) return null; }
  /* saques */
  m.saques = []; const nomesS = mistura(r, [['quadro', 'Quadro', 15], ['vaso', 'Vaso antigo', 20], ['busto', 'Busto', 25], ['relogio', 'Relógio', 15]]);
  const ps = giro().sort((a, b) => (ja.has(a.g) ? 1 : 0) - (ja.has(b.g) ? 1 : 0));
  for (let k = 0; k < c.saques; k++) { const [t, nome, v] = nomesS[k % 4], s = ps[k % ps.length]; const val = v + 5 * (c.n || 0);
    if (t === 'quadro' || t === 'relogio') { const e = naParede(s); if (e) m.saques.push({ id: m.saques.length, tipo: t, nome, valor: val, x: e.px, y: e.py, fx: e.x, fy: e.y, parede: true, pego: false }); }
    else { const e = movel(s, 3); if (e) m.saques.push({ id: m.saques.length, tipo: t, nome, valor: val, x: e.x, y: e.y, pego: false }); } }
  /* telefones */
  m.fones = []; for (const s of giro()) { if (m.fones.length >= c.fones) break; const e = movel(s, 3); if (e) m.fones.push({ id: m.fones.length, x: e.x, y: e.y, sala: s.id }); }
  /* esconderijos */
  /* longe de painel, cofre e objeto: onde dá para esconder, o botão só pode ser o de esconder */
  const folga = e => m.paineis.every(p => Math.hypot(p.fx - e.x, p.fy - e.y) > 2.3) && Math.hypot(cf.x - e.x, cf.y - e.y) > 2.95 && m.saques.every(q => q.parede ? Math.hypot(q.fx - e.x, q.fy - e.y) > 2.3 : Math.hypot(q.x - e.x, q.y - e.y) > 2.7);
  m.escond = []; const tiposE = ['armario', 'cortina', 'planta'];
  for (const s of salas) { const q = s === entrada || s === cofre ? 1 : r() < .8 ? 1 : 0; for (let k = 0; k < q; k++) { const e = movel(s, 2, folga); if (e) m.escond.push({ id: m.escond.length, tipo: um(r, tiposE), x: e.x, y: e.y }); } }
  /* colunas para se proteger */
  m.colunas = []; for (const s of comuns) { if (s.w * s.h < 18 || r() < .25) continue; const x = s.x + 1 + int(r, s.w - 2), y = s.y + 1 + int(r, Math.max(1, s.h - 2)); if (s.h > 2 && poe(x, y, 2)) m.colunas.push({ x, y }); }
  /* lasers nas portas do meio */
  m.lasers = []; const lp = mistura(r, portas.filter(p => p.tipo === 'livre' && p.a !== entrada.id && p.b !== entrada.id));
  if (c.treino) lp.push(...portas.filter(p => p.tipo === 'livre' && !lp.includes(p)));
  /* de preferência nas portas por onde a dupla precisa passar */
  const rumo = new Set(), pts = [{ x: sx, y: H - 2 }, ...m.paineis.map(p => ({ x: p.fx, y: p.fy })), { x: portas.find(p => p.tipo === 'cofre').cs[0].x, y: portas.find(p => p.tipo === 'cofre').cs[0].y }];
  for (let k = 1; k < pts.length; k++) (caminho(m, pts[k - 1], pts[k]) || []).forEach(q => rumo.add(chave(q.x, q.y)));
  const noRumo = p => p.cs.some(q => rumo.has(chave(q.x, q.y))) ? 0 : 1; lp.sort((a, b) => noRumo(a) - noRumo(b));
  for (const p of lp.slice(0, c.lasers)) { p.laser = m.lasers.length; m.lasers.push({ id: m.lasers.length, nome: 'ABCDEF'[m.lasers.length], porta: p.id, t: p.t, cs: p.cs, solta: 0 }); }
  /* câmeras: fogem das salas com laser quando dá */
  m.cams = []; const temL = s => m.lasers.some(l => [portas[l.porta].a, portas[l.porta].b].some(k => salas[k].g === s.g));
  const cs = giro().sort((a, b) => (temL(a) ? 1 : 0) - (temL(b) ? 1 : 0)), gc = new Set();
  for (const s of cs) {
    if (m.cams.length >= c.cams) break; if (gc.has(s.g)) continue;
    const cant = um(r, [[s.x, s.y], [s.x + s.w - 1, s.y]]), px = cant[0] + (cant[0] === s.x ? .12 : .88), py = cant[1] + .12;
    const base = Math.atan2(s.y + s.h * .62 - py, s.x + s.w / 2 - px); gc.add(s.g);
    m.cams.push({ id: m.cams.length, x: px, y: py, base, amp: .62, per: 6 + r() * 2.5, fase: r() * 6, alc: 5.6, meia: .36, sala: s.id, ve: 0, folga: 0 });
  }
  /* pisos sensíveis: só o hacker enxerga */
  m.pisos = {}; const alvos = () => [...m.paineis.map(p => [p.fx, p.fy]), ...m.saques.filter(p => p.parede).map(p => [p.fx, p.fy]), ...portas.flatMap(p => p.cs.map(q => [q.x, q.y])), ...[m.cofrao, ...m.escond, ...m.saques.filter(p => !p.parede)].map(p => { const f = frente(p.x, p.y); return f.map(q => [q.x, q.y]); }).map(a => ({ algum: a }))];
  const boa = () => { const v = alcance(m, m.inicio, (x, y) => m.pisos[x + ',' + y]); return alvos().every(a => a.algum ? a.algum.some(([x, y]) => v[y * W + x] >= 0) : v[a[1] * W + a[0]] >= 0); };
  let np = c.pisos; for (const s of giro()) { if (!np) break; if (s.w * s.h < 15) continue; const cs = []; for (let b = 0; b < s.h; b++) for (let a = 0; a < s.w; a++) if (!g[s.y + b][s.x + a] && !reserva.has(chave(s.x + a, s.y + b))) cs.push([s.x + a, s.y + b]); let q = Math.round(cs.length * .5), pos = 0; for (const [a, b] of mistura(r, cs)) { if (!q) break; m.pisos[a + ',' + b] = 1; if (boa()) { q--; pos++; } else delete m.pisos[a + ',' + b]; } if (pos > 3) np--; }
  if (!boa() || m.escond.length < 2 || !m.escond.some(e => e.x >= cofre.x && e.x < cofre.x + cofre.w && e.y >= cofre.y && e.y < cofre.y + cofre.h)) return null;
  /* rondas */
  m.guardas = []; const dE = alcance(m, m.inicio, (x, y) => ehPortaCofre(m, x, y));
  const longe = salas.filter(s => s !== cofre && s !== entrada);
  const pontos = s => { const o = []; for (let b = 0; b < s.h; b++) for (let a = 0; a < s.w; a++) if (!g[s.y + b][s.x + a]) o.push({ x: s.x + a, y: s.y + b, d: dE[(s.y + b) * W + s.x + a] }); return o; };
  const uso = salas.map(() => 0);
  for (let k = 0; k < c.guardas; k++) {
    const ini = mistura(r, longe).sort((a, b) => uso[a.id] - uso[b.id] || Math.max(...pontos(b).map(p => p.d)) - Math.max(...pontos(a).map(p => p.d)))[0];
    const perto = mistura(r, longe.filter(s => s !== ini && Math.abs(s.i - ini.i) + Math.abs(s.j - ini.j) <= 2)).sort((a, b) => uso[a.id] - uso[b.id]).slice(0, c.treino ? 2 : 2 + int(r, 2));
    const rota = [ini, ...perto.sort((a, b) => Math.atan2(a.j - ini.j, a.i - ini.i) - Math.atan2(b.j - ini.j, b.i - ini.i))]; rota.forEach(s => uso[s.id]++);
    const pts = rota.map((s, q) => { const o = pontos(s).filter(p => p.d >= 0); return q ? um(r, o) : o.sort((a, b) => b.d - a.d)[0]; });
    if (pts.some(p => !p)) return null;
    m.guardas.push({ id: k, rota: pts.map(p => ({ x: p.x, y: p.y })) });
  }
  if (dE[m.guardas[0].rota[0].y * W + m.guardas[0].rota[0].x] < 7) return null;
  return m;
}
const ehPortaCofre = (m, x, y) => m.portas.some(p => p.tipo === 'cofre' && !p.aberta && p.cs.some(q => q.x === x && q.y === y));
/* distância em passos a partir de um ponto (−1 = não chega) */
function alcance(m, de, veta) {
  const { W, H, g } = m, v = new Int16Array(W * H).fill(-1), q = [Math.floor(de.y) * W + Math.floor(de.x)]; v[q[0]] = 0;
  for (let h = 0; h < q.length; h++) { const i = q[h], x = i % W, y = (i - x) / W; for (const [a, b] of DIR) { const nx = x + a, ny = y + b; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const k = ny * W + nx; if (v[k] >= 0 || g[ny][nx] || (veta && veta(nx, ny))) continue; v[k] = v[i] + 1; q.push(k); } }
  return v;
}
E.alcance = alcance;
function caminho(m, de, ate, veta) {
  const { W, H, g } = m, i0 = Math.floor(de.y) * W + Math.floor(de.x), i1 = Math.floor(ate.y) * W + Math.floor(ate.x); if (i0 === i1) return [];
  const ant = new Int32Array(W * H).fill(-1), q = [i0]; ant[i0] = i0;
  for (let h = 0; h < q.length; h++) { const i = q[h]; if (i === i1) break; const x = i % W, y = (i - x) / W; for (const [a, b] of DIR) { const nx = x + a, ny = y + b; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const k = ny * W + nx; if (ant[k] >= 0 || g[ny][nx] || (veta && veta(nx, ny))) continue; ant[k] = i; q.push(k); } }
  if (ant[i1] < 0) return null; const o = []; for (let i = i1; i !== i0; i = ant[i]) o.push({ x: i % W, y: Math.floor(i / W) }); return o.reverse();
}
E.caminho = caminho;

/* ===== enigmas ===== */
E.CORES_FIO = ['vermelho', 'azul', 'amarelo', 'verde', 'branco'];
E.CORES_LUZ = ['vermelho', 'azul', 'amarelo', 'verde'];
E.N_SIMB = 18;
E.MODELOS = ['estrela', 'volante', 'chave'];
const POS = ['o primeiro', 'o segundo', 'o terceiro', 'o quarto'];
const testa = (c, f, luz) => {
  const n = k => f.filter(w => w.c === k).length;
  switch (c.k) {
    case 'mais1': return n(c.c) > 1; case 'nenhum': return n(c.c) === 0; case 'ultimo': return f[f.length - 1].c === c.c;
    case 'luz': return luz === c.v && n(c.c) > 0; case 'lis1': return f.filter(w => w.l).length === 1; case 'pontas': return f[0].c === f[f.length - 1].c; default: return true;
  }
};
const qual = (a, f) => { const ix = f.map((w, i) => i); if (a.a === 'pos') return a.i < 0 ? f.length - 1 : a.i; if (a.a === 'lis') return ix.find(i => f[i].l); const k = ix.filter(i => f[i].c === a.c); return a.a === 'prim' ? k[0] : k[k.length - 1]; };
E.txtRegra = R => {
  const c = R.se, a = R.corte;
  const s = { mais1: `Tem mais de um fio ${c.c}`, nenhum: `Não tem fio ${c.c}`, ultimo: `O último fio é ${c.c}`, luz: `A luz está ${c.v ? 'acesa' : 'apagada'} e tem fio ${c.c}`, lis1: 'Tem só um fio listrado', pontas: 'O primeiro e o último têm a mesma cor', resto: 'Nenhuma das anteriores' }[c.k];
  const t = a.a === 'pos' ? (a.i < 0 ? 'o último' : POS[a.i]) : a.a === 'lis' ? 'o listrado' : `${a.a === 'prim' ? 'o primeiro' : 'o último'} ${a.c}`;
  return [s, 'corte ' + t];
};
function regrasFio(r, n) {
  const cor = () => um(r, E.CORES_FIO), pos = () => ({ a: 'pos', i: um(r, [0, 1, 2, 3, -1]) });
  const faz = { mais1: () => { const c = cor(); return { se: { k: 'mais1', c }, corte: um(r, [{ a: 'prim', c }, { a: 'ult', c }, pos()]) }; }, nenhum: () => ({ se: { k: 'nenhum', c: cor() }, corte: pos() }), ultimo: () => ({ se: { k: 'ultimo', c: cor() }, corte: pos() }), luz: () => { const c = cor(); return { se: { k: 'luz', v: r() < .5, c }, corte: um(r, [{ a: 'prim', c }, pos()]) }; }, lis1: () => ({ se: { k: 'lis1' }, corte: um(r, [{ a: 'lis' }, pos()]) }), pontas: () => ({ se: { k: 'pontas' }, corte: pos() }) };
  return [...mistura(r, ['mais1', 'nenhum', 'ultimo', 'luz', 'lis1', 'pontas']).slice(0, n).map(k => faz[k]()), { se: { k: 'resto' }, corte: pos() }];
}
function sorteiaFios(r, regras) {
  const alvo = int(r, regras.length); let ult;
  for (let k = 0; k < 400; k++) { const n = 4 + int(r, 3), f = Array.from({ length: n }, () => ({ c: um(r, E.CORES_FIO), l: r() < .28 })), luz = r() < .5, i = regras.findIndex(R => testa(R.se, f, luz)); ult = { fios: f, luz, regra: i, sol: qual(regras[i].corte, f) }; if (i === alvo) break; }
  return ult;
}
function montaEnigmas(r, c, m) {
  const man = { cofre: E.MODELOS.map(id => { const s = mistura(r, [...Array(E.N_SIMB).keys()]).slice(0, 10), d = mistura(r, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]); return { id, tab: s.map((x, i) => [x, d[i]]) }; }), fios: regrasFio(r, c.n < 1 ? 2 : c.n < 3 ? 3 : 4) };
  const pz = {};
  m.paineis.forEach(p => {
    if (p.tipo === 'fios') pz[p.id] = Object.assign({ tipo: 'fios' }, sorteiaFios(r, man.fios));
    else if (p.tipo === 'luzes') { const n = c.treino ? 4 : c.n < 4 ? 5 : 6, seq = []; while (seq.length < n) { const k = int(r, 4); if (seq.length > 1 && seq[seq.length - 1] === k && seq[seq.length - 2] === k) continue; seq.push(k); } let troca = null; if (c.troca) { const a = mistura(r, [0, 1, 2, 3]); troca = [a[0], a[1]]; } pz[p.id] = { tipo: 'luzes', seq, troca, dig: [] }; }
    else { const alvo = { a: 1 + int(r, 8), o: 2 + int(r, 7), f: c.formas ? int(r, 3) : 0 }; let v; do v = { a: 1 + int(r, 8), o: 2 + int(r, 7), f: c.formas ? int(r, 3) : 0 }; while (Math.abs(v.a - alvo.a) + Math.abs(v.o - alvo.o) < 4); pz[p.id] = { tipo: 'ondas', alvo, v, formas: !!c.formas, ok: 0 }; }
  });
  const mod = int(r, 3), tab = man.cofre[mod].tab, cod = mistura(r, tab).slice(0, c.cofre);
  pz.cofre = { tipo: 'cofre', modelo: mod, simb: cod.map(x => x[0]), sol: cod.map(x => x[1]), dig: [] };
  return { man, pz };
}

/* ===== estado da fase ===== */
E.cria = ({ semente, fase, modo, kit }) => {
  const c = E.fase(fase); let m = null, k = 0, r;
  while (!m && k < 4000) { r = E.rng(semente * 7919 + k++ * 104729 + fase * 31); m = tenta(r, c); }
  if (!m) throw new Error('mapa');
  const { man, pz } = montaEnigmas(r, c, m);
  const s = { c, m, man, pz, modo, semente, kit: Object.assign(E.kitInicial(), kit), rnd: E.rng(semente + 99), t: 0, real: 0, tempo: c.minutos * 60, ev: [], fim: null,
    l: { x: m.inicio.x, y: m.inicio.y, dir: -Math.PI / 2, and: 0, escondido: -1, corre: false, preso: 0, mv: null, faz: null }, inp: { x: 0, y: 0, c: 0 }, aberto: null,
    off: [], fone: 0, toca: null, blec: 0, fumacas: [], moedas: [], flag: 0, trava: 0, sirene: 0, joia: 'cofre', cofreAberto: false, solto: null, ganho: 0, erros: 0,
    vez: modo === 'turno' ? { n: 1, de: 'ladrao', passos: E.PASSOS, hk: E.HK, t: 0 } : null,
    g: m.guardas.map(q => ({ id: q.id, x: q.rota[0].x + .5, y: q.rota[0].y + .5, dir: q.id * 1.7, st: 'ronda', rota: q.rota, ri: 0, cam: [], espera: 1 + q.id * .4, ve: 0, mem: 0, ult: null, olha: 0, rep: 0 })) };
  s.g.forEach(g => proximo(s, g)); return s;
};
/* já deixa traçado o próximo trecho da ronda, que aparece na TV no modo por turnos */
function proximo(s, g) { for (let k = 0; k < g.rota.length && g.st === 'ronda' && !g.cam.length; k++) { const p = g.rota[g.ri]; if (Math.floor(g.x) === p.x && Math.floor(g.y) === p.y) g.ri = (g.ri + 1) % g.rota.length; const q = g.rota[g.ri]; g.cam = caminho(s.m, g, { x: q.x + .5, y: q.y + .5 }, (a, b) => ehPortaCofre(s.m, a, b)) || []; if (!g.cam.length) g.ri = (g.ri + 1) % g.rota.length; } }
/* parado olhando, o guarda demora mais para ter certeza: é o tempo de fugir */
E.CISMA = .36; E.PASSOS = 6; E.HK = 2; E.T_GUARDA = 2.4; E.T_FONE = 22; E.SIRENE = 75; E.SIRENE_T = 12;
const VEL = { anda: 3, corre: 4.3, ronda: 1.6, busca: 2.1, atras: 3, caca: 2.75 };

/* ===== visão ===== */
const fechado = (s, x, y) => s.m.g[y] === undefined || s.m.g[y][x] === undefined || s.m.g[y][x] === 1 || s.m.g[y][x] === 2 || ehPortaCofre(s.m, x, y);
E.livre = (s, a, b) => {
  const d = dist(a, b), n = Math.ceil(d / .12);
  for (let i = 1; i < n; i++) { const x = a.x + (b.x - a.x) * i / n, y = a.y + (b.y - a.y) * i / n; if (fechado(s, Math.floor(x), Math.floor(y))) return false; if (s.fumacas.some(f => Math.hypot(f.x - x, f.y - y) < f.r * .8)) return false; }
  return true;
};
/* até onde a luz vai em cada direção: serve para desenhar o facho */
E.raio = (s, x, y, a, max) => { const cx = Math.cos(a), cy = Math.sin(a); let d = 0; while (d < max) { d += .08; const px = x + cx * d, py = y + cy * d; if (fechado(s, Math.floor(px), Math.floor(py)) || s.fumacas.some(f => Math.hypot(f.x - px, f.y - py) < f.r * .8)) return d; } return max; };
E.alcG = s => (s.blec > 0 ? 2.8 : 5.4); E.MEIA_G = .55;
E.angCam = (c, t) => { const p = ((t + c.fase) % c.per) / c.per, k = p < .4 ? p / .4 : p < .5 ? 1 : p < .9 ? 1 - (p - .5) / .4 : 0; return c.base + c.amp * (k * 2 - 1); };
const desligada = (s, k) => s.off.includes(k);
E.camOn = (s, c) => !desligada(s, 'c' + c.id) && s.blec <= 0;
E.laserOn = (s, l) => !desligada(s, 'l' + l.id) && l.solta <= 0;
const veG = (s, g) => { const l = s.l; if (l.escondido >= 0 || l.preso > 0) return 0; const d = dist(g, l), A = E.alcG(s); if (d > A) return 0; if (d > .95 && Math.abs(angDif(Math.atan2(l.y - g.y, l.x - g.x), g.dir)) > E.MEIA_G) return 0; return E.livre(s, g, l) ? 1 - .55 * d / A : 0; };
const veC = (s, c) => { const l = s.l; if (l.escondido >= 0 || l.preso > 0 || c.folga > 0 || !E.camOn(s, c)) return false; const d = dist(c, l); return d <= c.alc && Math.abs(angDif(Math.atan2(l.y - c.y, l.x - c.x), E.angCam(c, s.t))) <= c.meia && E.livre(s, c, l); };

/* ===== barulho, flagrante, sirene ===== */
const ev = (s, t, o) => s.ev.push(Object.assign({ t }, o));
function barulho(s, x, y, raio, forte) {
  ev(s, 'barulho', { x, y, raio });
  const v = alcance(s.m, { x: Math.floor(x), y: Math.floor(y) }, (a, b) => ehPortaCofre(s.m, a, b));
  const alvo = v.length ? s.g.filter(g => g.st === 'ronda' || g.st === 'ver') .map(g => ({ g, d: v[Math.floor(g.y) * s.m.W + Math.floor(g.x)] })).filter(q => q.d >= 0 && q.d <= raio).sort((a, b) => a.d - b.d) : [];
  alvo.slice(0, forte ? 2 : 1).forEach(({ g }) => { g.st = 'ver'; g.cam = caminho(s.m, g, { x, y }, (a, b) => ehPortaCofre(s.m, a, b)) || []; g.olha = 2.6; g.espera = .35; ev(s, 'ouviu', { g: g.id }); });
}
function flagrante(s, por, extra) {
  if (s.fim || (s.trava > 0 && por !== 'preso')) return;
  if (s.sirene > 0) return;
  s.flag++; s.trava = 4; ev(s, 'flagrante', Object.assign({ por, n: s.flag }, extra));
  if (s.flag >= 3) tocaSirene(s, 'flagrantes');
}
function tocaSirene(s, por) { if (s.sirene > 0 || s.fim) return; s.sirene = s.modo === 'turno' ? E.SIRENE_T : E.SIRENE; ev(s, 'sirene', { por }); s.g.forEach(g => { if (g.st !== 'atras') { g.st = 'caca'; g.rep = 0; } }); }
function acaba(s, ok, por) {
  if (s.fim) return; const sq = s.m.saques, pegos = sq.filter(q => q.pego), v = pegos.reduce((a, q) => a + q.valor, 0);
  const saiu = por !== 'preso' && por !== 'policia';
  s.fim = { ok, por, saques: pegos.length, total: sq.length, valorSaques: saiu ? v : 0, valorJoia: ok ? s.c.valor : 0, flag: s.flag, tempo: Math.round(s.real), voltas: s.vez ? s.vez.n : 0, medalhas: ok ? { joia: true, fantasma: s.flag === 0, limpou: pegos.length === sq.length } : {} };
  s.aberto = null; ev(s, ok ? 'ganhou' : 'perdeu', { por });
}

/* ===== o que o ladrão pode fazer aqui ===== */
E.acao = s => {
  const l = s.l, m = s.m, p = o => Math.hypot(o.x + .5 - l.x, o.y + .5 - l.y); if (s.fim || l.preso > 0) return null;
  if (l.escondido >= 0) return { a: 'sair', txt: 'Sair do esconderijo' };
  if (l.faz) return { a: 'larga', txt: 'Pegando...' };
  if (s.solto && dist(l, s.solto) < 1) return { a: 'joia', txt: 'Pegar a joia do chão' };
  const op = [];
  m.paineis.forEach(q => { const d = Math.hypot(q.fx + .5 - l.x, q.fy + .5 - l.y); if (!q.feito && d < .95) op.push([d - .4, { a: 'painel', i: q.id, txt: `Abrir o painel ${q.id + 1}` }]); });
  { const d = p(m.cofrao); if (d < 1.6 && s.joia === 'cofre') op.push([d - 1.2, s.cofreAberto ? { a: 'joia', txt: 'Pegar a joia' } : { a: 'cofre', txt: 'Abrir o cofre' }]); }
  m.saques.forEach(q => { const d = q.parede ? Math.hypot(q.fx + .5 - l.x, q.fy + .5 - l.y) : p(q) - .4; if (!q.pego && d < .95) op.push([d, { a: 'saque', i: q.id, txt: `Pegar: ${q.nome.toLowerCase()}` }]); });
  m.escond.forEach(q => { const d = p(q); if (d < 1.35) op.push([d - .2, { a: 'esconde', i: q.id, txt: 'Esconder' }]); });
  if (Math.hypot(m.saida.x + .5 - l.x, m.saida.y + .5 - l.y) < 1.55) { if (s.joia === 'comigo') op.push([-2, { a: 'fuga', txt: 'Fugir na van' }]); else if (s.sirene > 0) op.push([1, { a: 'fuga', txt: 'Fugir sem a joia' }]); }
  return op.length ? op.sort((a, b) => a[0] - b[0])[0][1] : null;
};
const gasta = (s, n) => { if (!s.vez) return true; if (s.vez.de !== 'ladrao' || s.vez.passos < n) return false; s.vez.passos -= n; return true; };

E.faz = (s, papel, a) => {
  if (s.fim || !a) return false;
  return papel === 'ladrao' ? fazLadrao(s, a) : fazHacker(s, a);
};
function fazLadrao(s, a) {
  const l = s.l, m = s.m; if (l.preso > 0) return false;
  if (a.t === 'larga') { s.aberto = null; return true; }
  if (a.t === 'fim' && s.vez && s.vez.de === 'ladrao' && !l.mv) { s.vez.de = 'guardas'; s.vez.t = E.T_GUARDA; s.aberto = null; ev(s, 'vezGuardas'); return true; }
  if (s.vez && s.vez.de !== 'ladrao') return false;
  if (a.t === 'passo' && s.vez) {
    if (l.mv || s.aberto !== null || l.escondido >= 0) return false; const d = DIR[a.d]; if (!d) return false;
    const x = Math.floor(l.x) + d[0], y = Math.floor(l.y) + d[1]; if (y >= m.H || !m.g[y] || m.g[y][x] !== 0 || ehPortaCofre(m, x, y) || !gasta(s, 1)) return false;
    l.dir = Math.atan2(d[1], d[0]); l.mv = { x, y }; return true;
  }
  if (a.t === 'acao') {
    if (s.aberto !== null || l.mv) return false; const q = E.acao(s); if (!q) return false;
    if (q.a === 'sair') { if (!gasta(s, 1)) return false; const e = m.escond[l.escondido], f = DIR.map(([x, y]) => ({ x: e.x + x, y: e.y + y })).filter(p => m.g[p.y] && m.g[p.y][p.x] === 0).sort((p, z) => Math.hypot(p.x + .5 - l.ox, p.y + .5 - l.oy) - Math.hypot(z.x + .5 - l.ox, z.y + .5 - l.oy))[0]; l.escondido = -1; l.x = f.x + .5; l.y = f.y + .5; ev(s, 'saiu'); return true; }
    if (q.a === 'esconde') { if (!gasta(s, 1)) return false; const e = m.escond[q.i], vendo = s.g.some(g => (g.st === 'atras' || g.st === 'caca') && g.mem > 1.1 && veG(s, g)); l.ox = l.x; l.oy = l.y; l.escondido = q.i; l.x = e.x + .5; l.y = e.y + .5; l.visto = vendo; s.inp = { x: 0, y: 0, c: 0 }; ev(s, 'escondeu', { visto: vendo }); return true; }
    if (q.a === 'painel') { s.aberto = q.i; s.inp = { x: 0, y: 0, c: 0 }; ev(s, 'abre', { i: q.i }); return true; }
    if (q.a === 'cofre') { s.aberto = 'cofre'; s.inp = { x: 0, y: 0, c: 0 }; ev(s, 'abre', { i: 'cofre' }); return true; }
    if (q.a === 'saque') { if (s.vez) { if (!gasta(s, 2)) return false; pega(s, q.i); } else { l.faz = { i: q.i, t: 1.1 }; s.inp = { x: 0, y: 0, c: 0 }; } return true; }
    if (q.a === 'joia') { if (!gasta(s, 1)) return false; s.joia = 'comigo'; s.solto = null; ev(s, 'joia'); return true; }
    if (q.a === 'fuga') { acaba(s, s.joia === 'comigo', 'fuga'); return true; }
    return false;
  }
  if (a.t === 'moeda' || a.t === 'fumaca') {
    if (l.escondido >= 0 || s.aberto !== null || !(s.kit[a.t] > 0) || !gasta(s, 1)) return false; s.kit[a.t]--;
    if (a.t === 'fumaca') { s.fumacas.push({ x: l.x, y: l.y, r: 0, t: 7 }); ev(s, 'fumaca', { x: l.x, y: l.y }); return true; }
    const d = Math.max(1, E.raio(s, l.x, l.y, l.dir, 5.5) - .5), x = l.x + Math.cos(l.dir) * d, y = l.y + Math.sin(l.dir) * d;
    s.moedas.push({ x0: l.x, y0: l.y, x, y, t: 0 }); ev(s, 'moeda'); if (s.vez) { barulho(s, x, y, 14); s.moedas[s.moedas.length - 1].t = 9; } return true;
  }
  return enigma(s, a);
}
function pega(s, i) { const q = s.m.saques[i]; if (q.pego) return; q.pego = true; if (!q.parede) s.m.g[q.y][q.x] = 3; s.ganho += q.valor; ev(s, 'saque', { nome: q.nome, valor: q.valor }); }
function erro(s) { s.erros++; barulho(s, s.l.x, s.l.y, 16, true); ev(s, 'erro'); }
/* a porta de aço abriu: o guarda mais perto vai lá e passa a incluir o cofre na ronda */
function vigiaCofre(s) {
  const m = s.m, q = m.salas[m.cofre], pc = m.portas.find(p => p.tipo === 'cofre').cs[0], v = alcance(m, { x: pc.x, y: pc.y }); let alvo = null;
  for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) { const d = v[y * m.W + x]; if (!m.g[y][x] && d > 0 && (!alvo || d > alvo.d)) alvo = { x, y, d }; }
  const g = s.g.filter(o => v[Math.floor(o.y) * m.W + Math.floor(o.x)] >= 0).sort((a, b) => v[Math.floor(a.y) * m.W + Math.floor(a.x)] - v[Math.floor(b.y) * m.W + Math.floor(b.x)])[0]; if (!g || !alvo) return;
  g.rota = g.rota.slice(); g.rota.splice(g.ri, 0, { x: alvo.x, y: alvo.y }); g.cofre = true; if (g.st === 'ronda') { g.cam = []; g.espera = .4; proximo(s, g); }
}
function resolve(s, i) { s.aberto = null; if (i === 'cofre') { s.cofreAberto = true; ev(s, 'cofreAberto'); } else { s.m.paineis[i].feito = true; ev(s, 'painelOk', { i }); if (s.m.paineis.every(p => p.feito)) { s.m.portas.find(p => p.tipo === 'cofre').aberta = true; vigiaCofre(s); ev(s, 'portaCofre'); } } }
function enigma(s, a) {
  const i = s.aberto; if (i === null) return false; const p = s.pz[i];
  if (p.tipo === 'fios' && a.t === 'corta') { if (!(a.i >= 0 && a.i < p.fios.length)) return false; if (a.i === p.sol) resolve(s, i); else { erro(s); Object.assign(p, sorteiaFios(s.rnd, s.man.fios)); } return true; }
  if (p.tipo === 'luzes' && a.t === 'luz') { if (!(a.i >= 0 && a.i < 4)) return false; const k = p.seq[p.dig.length], cert = p.troca && p.troca.includes(k) ? p.troca[1 - p.troca.indexOf(k)] : k; if (a.i !== cert) { p.dig = []; erro(s); } else { p.dig.push(a.i); if (p.dig.length === p.seq.length) resolve(s, i); } return true; }
  if (p.tipo === 'ondas' && a.t === 'onda') { p.v = { a: lim(Math.round(a.a) || 1, 1, 8), o: lim(Math.round(a.o) || 2, 2, 8), f: p.formas ? lim(Math.round(a.f) || 0, 0, 2) : 0 }; if (s.vez && igual(p)) p.ok = .001; return true; }
  if (p.tipo === 'cofre') { if (a.t === 'apaga') { p.dig.pop(); return true; } if (a.t === 'digito' && a.i >= 0 && a.i <= 9) { p.dig.push(Math.floor(a.i)); if (p.dig.length === p.sol.length) { if (p.dig.every((d, k) => d === p.sol[k])) resolve(s, 'cofre'); else { p.dig = []; erro(s); } } return true; } }
  return false;
}
const igual = p => p.v.a === p.alvo.a && p.v.o === p.alvo.o && p.v.f === p.alvo.f;
function fazHacker(s, a) {
  if (s.vez && s.vez.de !== 'ladrao') return false;
  const paga = () => { if (!s.vez) return true; if (s.vez.hk < 1) return false; s.vez.hk--; return true; };
  if (a.t === 'chave') {
    const k = String(a.k), n = +k.slice(1), ok = k[0] === 'c' ? s.m.cams[n] : k[0] === 'l' ? s.m.lasers[n] : null; if (!ok) return false;
    const j = s.off.indexOf(k); if (j >= 0) { s.off.splice(j, 1); ev(s, 'liga', { k }); return true; }
    if (!paga()) return false; s.off.push(k); while (s.off.length > (s.kit.linha ? 2 : 1)) s.off.shift(); ev(s, 'desliga', { k }); return true;
  }
  if (a.t === 'fone') { const f = s.m.fones[a.i]; if (!f || s.fone > 0 || !paga()) return false; s.fone = (s.vez ? 3 : E.T_FONE) * (s.kit.discagem ? .5 : 1); s.toca = { i: a.i, t: 3 }; ev(s, 'fone', { i: a.i, x: f.x + .5, y: f.y + .5 }); const v = DIR.map(([x, y]) => ({ x: f.x + x, y: f.y + y })).find(p => s.m.g[p.y] && s.m.g[p.y][p.x] === 0); barulho(s, v.x + .5, v.y + .5, 40); return true; }
  if (a.t === 'blecaute') { if (!(s.kit.blecaute > 0) || s.blec > 0 || !paga()) return false; s.kit.blecaute--; s.blec = 8; ev(s, 'blecaute'); return true; }
  return false;
}

/* ===== passagem do tempo ===== */
const RL = .3;
const solido = (s, x, y) => { const m = s.m; if (y < 0 || x < 0 || y >= m.H || x >= m.W) return true; return m.g[y][x] !== 0 || ehPortaCofre(m, x, y); };
const bate = (s, x, y) => { for (const [a, b] of [[-RL, -RL], [RL, -RL], [-RL, RL], [RL, RL]]) if (solido(s, Math.floor(x + a), Math.floor(y + b))) return true; return false; };
function andaLadrao(s, dt) {
  const l = s.l; l.anda = false;
  if (s.vez) { if (!l.mv) return; const tx = l.mv.x + .5, ty = l.mv.y + .5, d = Math.hypot(tx - l.x, ty - l.y), v = 5 * dt; l.anda = true; l.and += dt * 9; if (d <= v) { l.x = tx; l.y = ty; l.mv = null; pisou(s); s.g.forEach(g => { const k = veG(s, g); if (k) { g.ve += (g.st === 'cisma' ? .3 : .5) / Math.max(.8, s.c.calma); g.ult = { x: l.x, y: l.y }; g.mem = 1.6; viu(s, g); cisma(s, g); if (g.st === 'cisma') g.dir = Math.atan2(g.alvo.y - g.y, g.alvo.x - g.x); } }); s.m.cams.forEach(c => { if (veC(s, c)) { c.ve += .5; viuCam(s, c); } }); } else { l.x += (tx - l.x) / d * v; l.y += (ty - l.y) / d * v; } return; }
  let { x: ix, y: iy } = s.inp; const n = Math.hypot(ix, iy);
  if (l.faz) { if (n > .4) l.faz = null; else { l.faz.t -= dt; if (l.faz.t <= 0) { const i = l.faz.i; l.faz = null; pega(s, i); } return; } }
  if (n < .2 || s.aberto !== null || l.escondido >= 0) { l.corre = false; return; }
  ix /= n; iy /= n; l.corre = !!s.inp.c; const v = (l.corre ? VEL.corre : VEL.anda) * dt, x0 = l.x, y0 = l.y; l.dir = Math.atan2(iy, ix);
  const nx = l.x + ix * v, ny = l.y + iy * v;
  if (!bate(s, nx, l.y)) l.x = nx; else if (Math.abs(ix) > .55 && Math.abs(iy) < .62) desliza(s, 'y', Math.sign(ix), v);
  if (!bate(s, l.x, ny)) l.y = ny; else if (Math.abs(iy) > .55 && Math.abs(ix) < .62) desliza(s, 'x', Math.sign(iy), v);
  const and = Math.hypot(l.x - x0, l.y - y0); if (and > v * .2) { l.anda = true; l.and += dt * (l.corre ? 13 : 9); }
  pisou(s);
  if (l.corre && l.anda && !s.kit.sapato) { s.pas = (s.pas || 0) - dt; if (s.pas <= 0) { s.pas = .55; barulho(s, l.x, l.y, 6); } }
}
/* ajuda a encaixar na porta quando a pessoa erra por pouco */
function desliza(s, eixo, sg, v) { const l = s.l, cx = Math.floor(l.x), cy = Math.floor(l.y); if (eixo === 'y') { for (const k of [0, -1, 1]) { const y = cy + k; if (solido(s, cx + sg, y) || solido(s, cx, y)) continue; const d = y + .5 - l.y; if (Math.abs(d) > .85) continue; const p = lim(d, -v, v); if (!bate(s, l.x, l.y + p)) l.y += p; return; } } else { for (const k of [0, -1, 1]) { const x = cx + k; if (solido(s, x, cy + sg) || solido(s, x, cy)) continue; const d = x + .5 - l.x; if (Math.abs(d) > .85) continue; const p = lim(d, -v, v); if (!bate(s, l.x + p, l.y)) l.x += p; return; } } }
function pisou(s) {
  const l = s.l, x = Math.floor(l.x), y = Math.floor(l.y), k = x + ',' + y;
  for (const q of s.m.lasers) if (q.cs.some(c => c.x === x && c.y === y) && E.laserOn(s, q)) { const no = q.t === 'v' ? Math.abs(l.x - x - .5) < .3 : Math.abs(l.y - y - .5) < .3; if (no) { q.solta = 3; ev(s, 'laser', { i: q.id }); flagrante(s, 'laser', { nome: q.nome }); barulho(s, l.x, l.y, 30, true); } }
  if (s.m.pisos[k] && s.ultPiso !== k) { ev(s, 'piso', { x, y }); barulho(s, l.x, l.y, 18, true); }
  s.ultPiso = s.m.pisos[k] ? k : null;
}
/* desconfiou: para onde está e fica olhando para o ponto em que viu o ladrão, sem ir atrás. Sair da luz a tempo resolve; ficar nela é ser reconhecido */
function cisma(s, g) { if (g.ve < .05 || (g.st !== 'ronda' && g.st !== 'ver')) return; g.st = 'cisma'; g.cam = []; g.anda = false; g.alvo = { x: s.l.x, y: s.l.y }; g.fica = 1.2; ev(s, 'cismou', { g: g.id }); }
function viu(s, g) { if (g.ve >= 1) { g.ve = 1; if (g.st !== 'atras') { g.st = 'atras'; g.susto = .8; g.mem = 2.2; g.rep = 0; ev(s, 'viu', { g: g.id }); flagrante(s, 'guarda'); } } }
function viuCam(s, c) { if (c.ve >= 1) { c.ve = 0; c.folga = 5; ev(s, 'camera', { i: c.id }); flagrante(s, 'camera', { nome: c.id + 1 }); barulho(s, s.l.x, s.l.y, 40, true); } }
function prende(s) {
  const l = s.l; ev(s, 'preso', { x: l.x, y: l.y });
  if (s.sirene > 0) return acaba(s, false, 'preso');
  if (s.joia === 'comigo') { s.joia = 'chao'; s.solto = { x: l.x, y: l.y }; }
  s.aberto = null; l.escondido = -1; l.mv = null; l.faz = null; l.preso = 2.6; l.x = s.m.inicio.x; l.y = s.m.inicio.y; l.dir = -Math.PI / 2; s.inp = { x: 0, y: 0, c: 0 };
  s.g.forEach(g => { g.ve = 0; g.mem = 0; g.st = 'ronda'; g.cam = []; g.espera = 1.5; });
  flagrante(s, 'preso');
}
function vira(g, alvo, dt, v = 6) { const d = angDif(alvo, g.dir); g.dir += lim(d, -v * dt, v * dt); return Math.abs(d); }
function segue(s, g, vel, dt) {
  let v = vel * dt; g.anda = false;
  while (v > 0 && g.cam.length) { const p = g.cam[0], tx = p.x + .5, ty = p.y + .5, d = Math.hypot(tx - g.x, ty - g.y); if (d < .02) { g.cam.shift(); continue; } if (vira(g, Math.atan2(ty - g.y, tx - g.x), dt) > 1.1 && vel < 3) break; const q = Math.min(v, d); g.x += (tx - g.x) / d * q; g.y += (ty - g.y) / d * q; v -= q; g.anda = true; g.pas = (g.pas || 0) + dt * vel * 3; if (q === d) g.cam.shift(); }
  return !g.cam.length;
}
function pensa(s, g, dt) {
  const l = s.l, k = veG(s, g), pc = (a, b) => ehPortaCofre(s.m, a, b), turno = !!s.vez;
  if (k > 0) { g.ve += dt * k / (.5 * s.c.calma) * (g.st === 'cisma' && dist(g, l) > 1.2 ? E.CISMA : .75); g.mem = Math.max(g.mem, 1.6); g.ult = { x: l.x, y: l.y }; viu(s, g); cisma(s, g); } else { g.ve = Math.max(0, g.ve - dt * (g.st === 'cisma' || g.st === 'ver' ? .35 : .55)); if (g.st !== 'ronda') g.mem -= dt; }
  const d = dist(g, l), perigo = g.st === 'atras' || g.st === 'caca';
  if (perigo && !(g.susto > 0) && l.preso <= 0) { if (l.escondido >= 0) { if (l.visto && d < 1.4) return prende(s); } else if (d < .72 && E.livre(s, g, l)) return prende(s); }
  const pressa = s.joia === 'comigo' ? 1.15 : 1;
  if (g.st === 'atras' && g.susto > 0) { /* leva um susto antes de correr */ g.susto -= dt; g.anda = false; if (k > 0) vira(g, Math.atan2(l.y - g.y, l.x - g.x), dt, 5); }
  else if (g.st === 'atras') {
    g.rep -= dt; if (g.mem > 0) { if (g.rep <= 0) { g.rep = .25; g.ult = { x: l.x, y: l.y }; const e = l.escondido >= 0 ? { x: l.ox, y: l.oy } : l; g.cam = caminho(s.m, g, e, pc) || []; } segue(s, g, turno ? 2.6 : VEL.atras, dt); }
    else if (segue(s, g, turno ? 2.4 : 2.8, dt)) { g.st = s.sirene > 0 ? 'caca' : 'ver'; g.olha = 3; g.espera = 0; g.ve = 0; l.visto = false; ev(s, 'perdeuDeVista', { g: g.id }); }
  } else if (g.st === 'caca') {
    g.rep -= dt; if (g.rep <= 0) { g.rep = k > 0 ? .3 : 2.6; const e = l.escondido >= 0 && !l.visto ? { x: l.ox + (s.rnd() - .5) * 6, y: l.oy + (s.rnd() - .5) * 4 } : l; const x = lim(Math.floor(e.x), 1, s.m.W - 2), y = lim(Math.floor(e.y), 1, s.m.H - 2); if (!s.m.g[y][x]) g.cam = caminho(s.m, g, { x: x + .5, y: y + .5 }, pc) || g.cam; }
    if (segue(s, g, turno ? 2.2 : VEL.caca, dt)) g.dir += dt * 2;
  } else if (g.st === 'cisma') {
    g.anda = false; vira(g, Math.atan2(g.alvo.y - g.y, g.alvo.x - g.x), dt, 5); g.fica = k > 0 ? Math.max(g.fica, .8) : g.fica - dt;
    if (g.fica <= 0) { g.st = 'ronda'; g.cam = []; g.espera = 0; }
  } else if (g.st === 'ver') {
    if (g.espera > 0) { g.espera -= dt; g.anda = false; }
    else if (segue(s, g, VEL.busca, dt)) { g.olha -= dt; g.dir += Math.sin(g.olha * 2.6) * dt * 2.4; if (g.olha <= 0) { g.st = 'ronda'; g.cam = []; g.espera = 0; } }
  } else {
    if (g.espera > 0) { g.espera -= dt; g.anda = false; g.dir += Math.sin(g.espera * 3.4) * dt * 1.7; }
    else if (!g.cam.length) { const p = g.rota[g.ri]; if (Math.floor(g.x) === p.x && Math.floor(g.y) === p.y) g.ri = (g.ri + 1) % g.rota.length; const q = g.rota[g.ri]; g.cam = caminho(s.m, g, { x: q.x + .5, y: q.y + .5 }, pc) || []; if (!g.cam.length) { g.ri = (g.ri + 1) % g.rota.length; g.espera = .6; } }
    else if (segue(s, g, VEL.ronda * pressa, dt)) g.espera = 1.5;
  }
}
function mundo(s, dt) {
  s.t += dt; s.trava = Math.max(0, s.trava - dt); s.blec = Math.max(0, s.blec - dt);
  if (s.toca) { s.toca.t -= dt; if (s.toca.t <= 0) s.toca = null; }
  s.m.lasers.forEach(l => { l.solta = Math.max(0, l.solta - dt); });
  s.fumacas.forEach(f => { f.t -= dt; f.r = Math.min(2, f.r + dt * 5) * (f.t < 1 ? Math.max(.1, f.t) : 1); }); s.fumacas = s.fumacas.filter(f => f.t > 0);
  s.moedas.forEach(o => { const a = o.t; o.t += dt; if (a < .5 && o.t >= .5) barulho(s, o.x, o.y, 14); }); s.moedas = s.moedas.filter(o => o.t < 2);
  s.m.cams.forEach(c => { c.folga = Math.max(0, c.folga - dt); if (veC(s, c)) { c.ve += dt / (.6 * s.c.calma); viuCam(s, c); } else c.ve = Math.max(0, c.ve - dt * .8); });
  for (const g of s.g) { if (s.fim || s.l.preso > 0) break; pensa(s, g, dt); }
}
E.passa = (s, dt) => {
  if (s.fim) return; s.real += dt; const l = s.l;
  if (l.preso > 0) { l.preso -= dt; if (!s.vez) { s.t += dt; s.trava = Math.max(0, s.trava - dt); } return; }
  andaLadrao(s, dt); if (s.fim) return;
  if (s.aberto !== null) { const p = s.pz[s.aberto]; if (p && p.tipo === 'ondas') { if (igual(p)) { p.ok += dt; if (p.ok > 1.1) resolve(s, s.aberto); } else p.ok = 0; } }
  if (s.vez) {
    if (s.vez.de === 'ladrao') return;
    mundo(s, dt); if (s.fim) return; s.vez.t -= dt;
    if (s.vez.t <= 0 || l.preso > 0) { s.vez = { n: s.vez.n + 1, de: 'ladrao', passos: E.PASSOS, hk: E.HK, t: 0 }; s.fone = Math.max(0, s.fone - 1); if (s.sirene > 0) { s.sirene--; if (s.sirene <= 0) return acaba(s, false, 'policia'); } s.g.forEach(g => proximo(s, g)); ev(s, 'vezLadrao'); }
    return;
  }
  s.fone = Math.max(0, s.fone - dt); mundo(s, dt); if (s.fim) return;
  if (s.sirene > 0) { s.sirene -= dt; if (s.sirene <= 0) { s.sirene = 0; acaba(s, false, 'policia'); } }
  else if (s.tempo > 0) { s.tempo -= dt; if (s.tempo <= 0) { s.tempo = 0; tocaSirene(s, 'amanheceu'); } }
};
E.entrada = (s, i) => { const n = Math.hypot(+i.x || 0, +i.y || 0); s.inp = n > 1.01 ? { x: i.x / n, y: i.y / n, c: i.c ? 1 : 0 } : { x: +i.x || 0, y: +i.y || 0, c: i.c ? 1 : 0 }; };

/* ===== objetivo e dicas ===== */
E.meta = s => {
  const f = s.m.paineis.filter(p => !p.feito);
  if (s.sirene > 0 && s.joia !== 'comigo') return { txt: 'Fujam agora! Voltem para a van', p: [s.m.saida] };
  if (s.joia === 'comigo') return { txt: 'Joia na mão. Voltem para a van', p: [s.m.saida] };
  if (s.joia === 'chao') return { txt: 'A joia caiu. Peguem de volta', p: [{ x: s.solto.x - .5, y: s.solto.y - .5 }] };
  if (f.length) return { txt: `Desarmem ${f.length === 1 ? 'o painel ' + (f[0].id + 1) : 'os painéis ' + f.map(p => p.id + 1).join(' e ')} para abrir a sala do cofre`, p: f };
  return { txt: s.cofreAberto ? 'Cofre aberto. Pegue a joia' : 'A sala do cofre abriu. Abram o cofre', p: [s.m.cofrao] };
};
const salaDe = (s, p) => s.m.salas.find(q => p.x >= q.x && p.x < q.x + q.w && p.y >= q.y && p.y < q.y + q.h);
E.dicas = s => {
  const l = s.l, m = s.m, P = { ladrao: '', hacker: '' }; if (s.fim) return P;
  if (l.preso > 0) return { ladrao: 'Você foi pego e voltou para a van.', hacker: 'Ele foi pego e voltou para a van.' };
  if (s.aberto !== null) { const t = s.pz[s.aberto].tipo; return { ladrao: { cofre: 'Diga o desenho da maçaneta e descreva os símbolos, um por um.', fios: 'Descreva os fios de cima para baixo, os listrados e se a luz está acesa.', luzes: 'Peça a sequência de cores e toque na ordem.', ondas: 'Mexa nos controles até ficar igual à onda do hacker.' }[t], hacker: { cofre: 'Abra o manual em Cofre. Pergunte qual é a maçaneta.', fios: 'Abra o manual em Fios. Pergunte e leia as regras de cima para baixo.', luzes: 'Abra o manual em Luzes e dite a sequência.', ondas: 'Abra o manual em Ondas e descreva a sua onda.' }[t] }; }
  const gp = s.g.find(g => dist(g, l) < 5.5 && E.livre(s, g, l)), at = s.g.some(g => g.st === 'atras');
  if (l.escondido >= 0) return { ladrao: s.g.some(g => dist(g, l) < 4) ? 'Fique quieto até o guarda passar.' : 'Caminho livre. Pode sair.', hacker: m.fones.length && s.fone <= 0 ? 'Toque um telefone longe para afastar o guarda.' : 'Avise quando o caminho estiver livre.' };
  if (at) return { ladrao: 'Ele te viu! Corra, use fumaça ou suma numa porta.', hacker: 'Ajude: toque um telefone ou abra caminho.' };
  if (s.g.some(g => g.st === 'cisma')) return { ladrao: 'Um guarda parou e está olhando para você. Saia da luz dele.', hacker: 'Um guarda parou para olhar. Diga para onde ele foge.' };
  const la = m.lasers.map(q => ({ q, d: Math.min(...q.cs.map(c => Math.hypot(c.x + .5 - l.x, c.y + .5 - l.y))) })).filter(o => o.d < 2.6 && E.laserOn(s, o.q)).sort((a, b) => a.d - b.d)[0];
  if (la) return { ladrao: `Laser ${la.q.nome} na frente. Peça para desligar.`, hacker: `Ele está no laser ${la.q.nome}. Desligue agora.` };
  const q = salaDe(s, { x: Math.floor(l.x), y: Math.floor(l.y) }), cam = q && m.cams.find(c => m.salas[c.sala].g === q.g && E.camOn(s, c));
  if (cam) return { ladrao: `A câmera ${cam.id + 1} vigia aqui. Pergunte por onde passar.`, hacker: `A câmera ${cam.id + 1} vigia essa sala. Desligue ou guie ele.` };
  const piso = q && Object.keys(m.pisos).some(k => { const [x, y] = k.split(',').map(Number); return x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h; });
  if (piso) return { ladrao: 'O chão aqui é sensível. Siga o que o hacker disser.', hacker: 'O chão marcado faz barulho. Guie ele quadrado por quadrado.' };
  if (gp) return { ladrao: 'Guarda por perto. Fuja da luz ou se esconda.', hacker: 'Tem guarda perto dele. Um telefone tocando longe ajuda.' };
  return { ladrao: E.meta(s).txt + '.', hacker: s.joia === 'comigo' ? 'Leve ele de volta. Os guardas estão mais rápidos.' : 'Olhe a planta e avise o que vem pela frente.' };
};

/* ===== o que cada celular recebe ===== */
E.planta = s => ({ W: s.m.W, H: s.m.H, g: s.m.g.map(l => l.map(v => v ? 1 : 0).join('')), g0: s.m.g.map(l => l.map(v => v === 1 ? 1 : 0).join('')), pisos: Object.keys(s.m.pisos), saida: s.m.saida, cofrao: s.m.cofrao, portaCofre: s.m.portas.find(p => p.tipo === 'cofre').cs, tCofre: s.m.portas.find(p => p.tipo === 'cofre').t,
  cams: s.m.cams.map(({ x, y, base, amp, per, fase, alc, meia }) => ({ x, y, base, amp, per, fase, alc, meia })), lasers: s.m.lasers.map(({ nome, t, cs }) => ({ nome, t, cs })), fones: s.m.fones.map(({ x, y }) => ({ x, y })), paineis: s.m.paineis.map(({ x, y }) => ({ x, y })), escond: s.m.escond.map(({ x, y }) => ({ x, y })),
  man: { cofre: s.man.cofre, fios: s.man.fios.map(E.txtRegra), temFios: s.m.paineis.some(p => p.tipo === 'fios'), luzes: s.m.paineis.filter(p => p.tipo === 'luzes').map(p => ({ i: p.id, seq: s.pz[p.id].seq })), ondas: s.m.paineis.filter(p => p.tipo === 'ondas').map(p => Object.assign({ i: p.id }, s.pz[p.id].alvo)) } });
E.vistaLadrao = s => {
  const p = s.aberto !== null ? s.pz[s.aberto] : null; let z = null;
  if (p) z = p.tipo === 'fios' ? { tipo: 'fios', fios: p.fios, luz: p.luz } : p.tipo === 'luzes' ? { tipo: 'luzes', n: p.seq.length, dig: p.dig, troca: p.troca } : p.tipo === 'ondas' ? { tipo: 'ondas', v: p.v, formas: p.formas, certo: igual(p) } : { tipo: 'cofre', modelo: E.MODELOS[p.modelo], simb: p.simb, dig: p.dig };
  if (z) { z.i = s.aberto; z.erros = s.erros; }
  return { acao: s.aberto === null ? E.acao(s) : null, z, kit: { moeda: s.kit.moeda, fumaca: s.kit.fumaca, sapato: s.kit.sapato }, esc: s.l.escondido >= 0, preso: s.l.preso > 0 };
};
E.vistaHacker = s => ({ off: s.off.slice(), max: s.kit.linha ? 2 : 1, fone: s.fone <= 0, blecaute: s.kit.blecaute, blec: s.blec > 0, feitos: s.m.paineis.map(p => p.feito ? 1 : 0), portaCofre: !!s.m.portas.find(p => p.tipo === 'cofre').aberta, aberto: s.aberto === null ? null : s.aberto === 'cofre' ? 'cofre' : s.aberto + 1 });

root.Motor = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof globalThis !== 'undefined' ? globalThis : this);
