/* O Assalto: tela grande. É ela que guarda a partida e aplica as regras. */
const JOGO = 'oassalto1', LETRAS_SALA = 4;
const CAMPO_NOVO = () => ({ fase: 0, grana: 0, kit: Motor.kitInicial(), modo: 'real', lad: 0, dicas: null, hist: {} });
const mil = v => v ? `R$ ${v} mil` : 'R$ 0';
const relogio = t => { t = Math.max(0, Math.ceil(t)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
const POR = { guarda: 'Um guarda viu o ladrão', laser: 'O ladrão passou no laser', camera: 'A câmera viu o ladrão', preso: 'O guarda pegou o ladrão' };

const TV = {
  tela: 'abre', pausa: null, s: null, fid: 0, prontos: [0, 0], conta: 0, ondas: [], falas: [], aviso: null, html: {},
  camp: CAMPO_NOVO(),
  /* ---- sala ---- */
  async abre(salvo) {
    Som.liga(); Som.passa(); if (document.documentElement.requestFullscreen && !window.OA_TESTE) document.documentElement.requestFullscreen().catch(() => {});
    this.camp = salvo ? salvo.camp : CAMPO_NOVO();
    this.mesa = new Mesa({ jogo: JOGO, code: salvo ? salvo.code : codigo(LETRAS_SALA), lugares: salvo ? salvo.lugares : [], onAct: (i, a) => this.age(i, a), onIn: (i, m) => { if (this.papel(i) === 'ladrao' && this.s && this.tela === 'jogo' && !this.pausa) Motor.entrada(this.s, m); }, onMuda: () => this.mudou() });
    this.mesa.livreParaSair = () => this.tela === 'sala';
    this.tela = 'sala'; history.replaceState(null, '', location.href.split('#')[0]); this.monta(); this.guarda(); telaAcesa();
    try { await this.mesa.abre(); } catch (e) { console.error(e); $('#capa').innerHTML = '<div class="folha"><h2>Não deu para abrir a mesa</h2><p>Use o Chrome atualizado e abra a página pelo endereço que começa com https.</p></div>'; }
    this.ult = performance.now(); requestAnimationFrame(t => this.quadro(t)); this.tic = setInterval(() => this.manda(), 100);
  },
  guarda() { store.set('oa_mesa', { code: this.mesa.code, lugares: this.mesa.lugares.map(({ pid, nome }) => ({ pid, nome })), camp: this.camp, ts: Date.now() }); },
  papel(i) { return i === this.camp.lad ? 'ladrao' : 'hacker'; },
  nome(p) { const i = p === 'ladrao' ? this.camp.lad : 1 - this.camp.lad, l = this.mesa.lugares[i]; return l ? l.nome : p === 'ladrao' ? 'Ladrão' : 'Hacker'; },
  mudou() { const L = this.mesa.lugares; if (this.tela === 'jogo' && L.filter(l => l.on).length < 2 && !this.pausa) { const f = L.find(l => !l.on); this.pausa = { caiu: f ? f.nome : 'Alguém' }; } else if (this.pausa && this.pausa.caiu && L.length === 2 && L.every(l => l.on)) this.pausa = { voltou: true }; this.guarda(); this.pinta(); },
  dicasOn() { return this.camp.dicas === null ? this.camp.fase < 2 : this.camp.dicas; },
  /* ---- comandos ---- */
  age(i, a) {
    if (a.t !== 'm') { if (this.tela === 'jogo' && !this.pausa && this.s) { Motor.faz(this.s, this.papel(i), a); this.eventos(); this.manda(); } return; }
    const c = a.c, C = this.camp;
    if (c === 'troca' && (this.tela === 'sala' || this.tela === 'intro')) { C.lad = 1 - C.lad; this.prontos = [0, 0]; }
    else if (c === 'modo' && this.tela === 'sala' && ['real', 'turno'].includes(a.v)) C.modo = a.v;
    else if (c === 'zera' && this.tela === 'sala') { const m = C.modo, l = C.lad; this.camp = Object.assign(CAMPO_NOVO(), { modo: m, lad: l }); }
    else if (c === 'comeca' && this.tela === 'sala' && this.mesa.lugares.filter(l => l.on).length === 2) this.intro();
    else if (c === 'pronto' && (this.tela === 'intro' || this.tela === 'loja')) { this.prontos[i] = 1; Som.passa(); if (this.prontos[0] && this.prontos[1]) this.tela === 'loja' ? this.intro() : this.comeca(); }
    else if (c === 'pausa' && this.tela === 'jogo' && !this.pausa) this.pausa = { por: i };
    else if (c === 'volta' && this.pausa && this.mesa.lugares.filter(l => l.on).length === 2) { this.pausa = null; if (this.s) this.s.inp = { x: 0, y: 0, c: 0 }; }
    else if (c === 'som') Som.alterna();
    else if (c === 'dicas') C.dicas = !this.dicasOn();
    else if (c === 'refaz' && this.tela === 'jogo') { C.kit = Object.assign({}, this.kitAntes); this.intro(); }
    else if (c === 'sala' && this.tela !== 'sala') { if (this.tela === 'jogo') C.kit = Object.assign({}, this.kitAntes); this.tela = 'sala'; this.pausa = null; this.s = null; Som.trilha(false); }
    else if (c === 'segue' && this.tela === 'fim') { if (this.s.fim.ok) { C.fase++; C.lad = 1 - C.lad; } this.prontos = [0, 0]; if (C.grana >= 20) this.tela = 'loja'; else this.intro(); }
    else if (c === 'compra' && this.tela === 'loja') { const k = Motor.ITENS[a.k]; if (k && k.papel === this.papel(i) && C.grana >= k.preco && C.kit[a.k] < k.max) { C.grana -= k.preco; C.kit[a.k]++; Som.moeda(); } }
    else return;
    this.guarda(); this.pinta(); this.manda();
  },
  intro() {
    const C = this.camp; C.kit.moeda = Math.max(1, C.kit.moeda); this.kitAntes = Object.assign({}, C.kit);
    this.s = Motor.cria({ semente: window.OA_SEMENTE || 1 + Math.floor(Math.random() * 1e6), fase: C.fase, modo: C.modo, kit: C.kit }); this.fid++; this.s.vistos = [];
    this.tela = 'intro'; this.pausa = null; this.prontos = [0, 0]; this.F = null; this.ondas = []; this.falas = []; this.aviso = null; Som.trilha(true); Som.clima(0); this.guarda();
  },
  comeca() { this.tela = 'conta'; this.conta = window.OA_TESTE ? .2 : 3.2; this.nConta = 0; },
  acabou() {
    const C = this.camp, f = this.s.fim; C.grana += f.valorJoia + f.valorSaques; C.kit = Object.assign({}, this.s.kit);
    if (f.ok) { const h = C.hist[C.fase] || {}; C.hist[C.fase] = { joia: 1, fantasma: h.fantasma || f.medalhas.fantasma ? 1 : 0, limpou: h.limpou || f.medalhas.limpou ? 1 : 0 }; }
    this.tela = 'fim'; Som.trilha(false); f.ok ? Som.vitoria() : Som.derrota(); this.guarda(); this.pinta();
  },
  /* ---- o que aconteceu vira som e desenho ---- */
  eventos() {
    const s = this.s; for (const e of s.ev.splice(0)) {
      if (e.t === 'barulho') this.ondas.push({ x: e.x, y: e.y, t: 0, r: Math.min(5, 1.2 + e.raio / 9) });
      else if (e.t === 'ouviu' || e.t === 'cismou') Som.hein(); else if (e.t === 'erro') Som.erro(); else if (e.t === 'fone') Som.fone(); else if (e.t === 'liga' || e.t === 'desliga') Som.chave(); else if (e.t === 'moeda') Som.moeda(); else if (e.t === 'fumaca') Som.fumaca();
      else if (e.t === 'painelOk') { Som.ok(); this.fala(s.m.paineis[e.i].x + .5, s.m.paineis[e.i].y, 'Desarmado'); } else if (e.t === 'portaCofre') { Som.porta(); this.avisa('A sala do cofre abriu', 'Um guarda também vai passar por lá.', 'bom'); }
      else if (e.t === 'cofreAberto') { Som.porta(); this.fala(s.m.cofrao.x + .5, s.m.cofrao.y, 'Aberto'); } else if (e.t === 'joia') { Som.joia(); this.avisa(s.c.alvo + ' na mão', 'Agora voltem para a van sem serem vistos.', 'bom'); }
      else if (e.t === 'saque') { Som.moeda(); this.fala(s.l.x, s.l.y - .6, '+ ' + mil(e.valor)); } else if (e.t === 'piso') { const k = e.x + ',' + e.y; if (!s.vistos.includes(k)) s.vistos.push(k); this.fala(e.x + .5, e.y, 'Creeec'); Som.hein(); }
      else if (e.t === 'flagrante') { Som.flagrante(); if (s.flag < 3) this.avisa(`Flagrante ${e.n} de 3`, (POR[e.por] || '') + (e.nome ? ` ${e.nome}` : '') + '.', 'mau'); }
      else if (e.t === 'sirene') { Som.flagrante(); this.avisa('A polícia está vindo', (e.por === 'amanheceu' ? 'Amanheceu. ' : '') + (s.vez ? `Vocês têm ${s.sirene} turnos para chegar à van.` : `Vocês têm ${Math.round(s.sirene)} segundos para chegar à van.`), 'mau'); }
      else if (e.t === 'vezLadrao') Som.passa(); else if (e.t === 'ganhou' || e.t === 'perdeu') { this.acabou(); return; }
    }
  },
  fala(x, y, txt) { this.falas.push({ x, y, txt, t: 0 }); }, avisa(t, d, c) { this.aviso = { t, d, c, ate: performance.now() + 2600 }; },
  /* ---- celulares ---- */
  manda() {
    const M = this.mesa; if (!M) return; if (this.aviso && performance.now() > this.aviso.ate) this.aviso = null;
    M.lugares.forEach((l, i) => { M.tela(i, this.vista(i)); if ((this.tela === 'jogo' || this.tela === 'conta') && this.s) { if (this.papel(i) === 'hacker') M.mapa(i, this.fid, () => Motor.planta(this.s)); const s = this.s; M.rapido(i, { x: +s.l.x.toFixed(2), y: +s.l.y.toFixed(2), T: +s.t.toFixed(2), r: this.pausa || (s.vez && s.vez.de === 'ladrao') || this.tela !== 'jogo' ? 0 : 1, c: s.vez ? (s.sirene > 0 ? s.sirene : -1) : Math.ceil(s.sirene > 0 ? s.sirene : s.tempo > 0 ? s.tempo : -1), f: Math.ceil(s.fone), ve: +Math.max(0, ...s.g.map(g => g.ve), ...s.m.cams.map(c => c.ve)).toFixed(1) }); } });
  },
  vista(i) {
    const C = this.camp, s = this.s, L = this.mesa.lugares, p = this.papel(i), u = { tela: this.tela, eu: i, papel: p, par: L[1 - i] ? L[1 - i].nome : null, parOn: !!(L[1 - i] && L[1 - i].on), modo: C.modo, dicas: this.dicasOn(), fid: this.fid };
    const f = Motor.fase(C.fase); u.fase = { n: C.fase, nome: f.nome, alvo: f.alvo, treino: !!f.treino };
    if (this.tela === 'sala') u.grana = C.grana;
    if (this.tela === 'intro' || this.tela === 'loja') u.prontos = this.prontos.slice();
    if (this.tela === 'loja') { u.grana = C.grana; u.itens = Object.entries(Motor.ITENS).filter(([, o]) => o.papel === p).map(([k, o]) => ({ k, nome: o.nome, preco: o.preco, txt: o.txt, tem: C.kit[k], max: o.max, unico: !!o.unico })); }
    if ((this.tela === 'jogo' || this.tela === 'conta') && s) { u.flag = s.flag; u.sir = s.sirene > 0; u.vez = s.vez ? { de: s.vez.de, passos: s.vez.passos, hk: s.vez.hk, n: s.vez.n } : null; u.dica = this.dicasOn() ? Motor.dicas(s)[p] : Motor.meta(s).txt + '.'; u.v = p === 'ladrao' ? Motor.vistaLadrao(s) : Motor.vistaHacker(s); u.pausa = this.pausa; u.som = !Som.mudo(); }
    if (this.tela === 'fim') u.fim = s.fim;
    return u;
  },
  /* ---- desenho ---- */
  monta() { document.body.className = 'tv'; $('#app').innerHTML = '<header id="alto"></header><canvas id="mapa"></canvas><footer id="baixo"></footer><div id="capa"></div><div id="faixa" hidden></div>'; this.html = {}; this.pinta(); },
  poe(id, h) { if (this.html[id] !== h) { this.html[id] = h; $('#' + id).innerHTML = h; } },
  quadro(agora) {
    requestAnimationFrame(t => this.quadro(t)); const dt = Math.min(.05, (agora - this.ult) / 1000); this.ult = agora; const s = this.s;
    if (this.tela === 'conta') { this.conta -= dt; const n = Math.ceil(this.conta); if (n !== this.nConta && n > 0 && n < 4) { this.nConta = n; Som.conta(); } if (this.conta <= 0) { this.tela = 'jogo'; Som.ja(); this.manda(); } }
    if (this.tela === 'jogo' && s && !this.pausa && !document.hidden) {
      const l = this.mesa.lugares[this.camp.lad], pr = l && this.mesa.peers.get(l.pid); if (!s.vez && pr && Date.now() - (pr.inEm || 0) > 900) s.inp = { x: 0, y: 0, c: 0 };
      const T = window.OA_VEL || 1; for (let k = 0; k < T && !s.fim; k++) Motor.passa(s, dt); this.eventos(); Som.clima(s.sirene > 0 ? 2 : s.g.some(g => g.st !== 'ronda') ? 1 : 0);
    }
    this.pinta(); if (s && ['jogo', 'conta', 'fim'].includes(this.tela)) this.mapa(agora / 1000, dt);
  },
  mapa(tt, dt) {
    const cv = $('#mapa'), s = this.s, d = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; if (!W) return; if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); this.F = null; }
    const u = Math.floor(Math.min(W / (s.m.W + .4), H / (s.m.H + .85))), ox = Math.round((W - u * s.m.W) / 2), oy = Math.round((H - u * (s.m.H + .8)) / 2); if (!this.F || this.Fu !== u || this.Fid !== this.fid) { this.F = Arte.fundo(s, u, d); this.Fu = u; this.Fid = this.fid; }
    const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); g.save(); g.translate(ox, oy); Arte.cena(g, s, u, this.F, tt);
    if (s.l.preso <= 0 && !s.fim) Motor.meta(s).p.forEach(p => { if (p.fx !== undefined) return Arte.marca(g, p.fx * u, p.fy * u, u, tt); const v = p === s.m.saida; Arte.seta(g, (p.x + .5) * u, (p.y + (v ? .2 : .35)) * u, u, tt); });
    this.ondas.forEach(o => { o.t += dt; g.strokeStyle = `rgba(255,192,46,${Math.max(0, .8 - o.t)})`; g.lineWidth = u * .08; g.beginPath(); g.arc(o.x * u, o.y * u, u * o.r * Math.min(1, o.t * 1.6), 0, 7); g.stroke(); }); this.ondas = this.ondas.filter(o => o.t < .8);
    this.falas.forEach(o => { o.t += dt; g.globalAlpha = Math.min(1, 2 * (1.5 - o.t)); g.lineWidth = u * .16; g.strokeStyle = COR.tinta; g.lineJoin = 'round'; g.font = `900 ${u * .6}px Londrina`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText(o.txt, o.x * u, (o.y - o.t * .6) * u); Arte.letra(g, o.txt, o.x * u, (o.y - o.t * .6) * u, u * .6, COR.sol); g.globalAlpha = 1; }); this.falas = this.falas.filter(o => o.t < 1.5);
    g.restore(); if (s.blec > 0) { g.fillStyle = 'rgba(10,4,24,.45)'; g.fillRect(0, 0, W, H); } if (s.sirene > 0 && !s.fim) { const k = (Math.sin(tt * 3) + 1) / 2; g.fillStyle = `rgba(232,69,44,${.05 + k * .13})`; g.fillRect(0, 0, W, H); }
  },
  pinta() {
    if (!$('#alto')) return; const s = this.s, C = this.camp, emJogo = s && ['jogo', 'conta', 'fim'].includes(this.tela); document.body.classList.toggle('jogando', !!emJogo);
    if (emJogo) {
      const D = Motor.dicas(s), on = this.dicasOn(), z = s.vez, meio = this.tela === 'jogo' && z ? `<strong>${z.de === 'ladrao' ? `Vez de vocês: ${z.passos} ${z.passos === 1 ? 'passo' : 'passos'}, ${z.hk} ${z.hk === 1 ? 'ação' : 'ações'} do hacker` : 'Vez dos guardas'}</strong><span>${Motor.meta(s).txt}</span>` : `<strong>${Motor.meta(s).txt}</strong>`;
      this.poe('alto', `<div class="onde"><strong>${esc(s.c.nome)}</strong><span>${esc(s.c.alvo)}</span></div><div class="meta">${meio}</div><div class="risco"><div class="flags" role="img" aria-label="${s.flag} de 3 flagrantes">${[1, 2, 3].map(k => `<i class="${k <= s.flag ? 'on' : ''}"></i>`).join('')}<span>${s.sirene > 0 ? 'Polícia' : 'Flagrantes'}</span></div>${z ? `<b>${s.sirene > 0 ? s.sirene + ' turnos' : 'Turno ' + z.n}</b>` : s.sirene > 0 ? `<b class="corre">${relogio(s.sirene)}</b>` : s.tempo > 0 ? `<b>${relogio(s.tempo)}</b>` : ''}</div>`);
      const chip = p => `<div class="chip ${p}"><strong>${esc(this.nome(p))}</strong><span>${on ? D[p] : p === 'ladrao' ? 'ladrão' : 'hacker'}</span></div>`; this.poe('baixo', chip('ladrao') + chip('hacker'));
    }
    const fx = $('#faixa'), a = this.aviso; if (a && this.tela === 'jogo') { this.poe('faixa', `<div class="${a.c}"><strong>${esc(a.t)}</strong><span>${esc(a.d)}</span></div>`); fx.hidden = false; } else fx.hidden = true;
    this.poe('capa', this.capa()); $('#capa').hidden = !this.html.capa;
  },
  capa() {
    const C = this.camp, L = this.mesa ? this.mesa.lugares : [], f = Motor.fase(C.fase);
    if (this.tela === 'sala') {
      const cad = [0, 1].map(i => { const l = L[i], p = this.papel(i); return `<li class="${l ? p : 'vago'} ${l && !l.on ? 'fora' : ''}">${l ? `<canvas data-r="${p}" width="180" height="180"></canvas><div><strong>${esc(l.nome)}</strong><span>${l.on ? (p === 'ladrao' ? 'vai ser o ladrão' : 'vai ser o hacker') : 'saiu do ar'}</span></div>` : `<div><strong>${i ? 'Falta mais um celular' : 'Esperando os celulares'}</strong><span>Aponte a câmera para o código.</span></div>`}</li>`; }).join('');
      const jogados = C.fase > 0 || C.grana > 0;
      return `<main class="sala"><section class="convite">${location.protocol.startsWith('http') ? qrSvg(enderecoSala(this.mesa.code), COR.tinta) : ''}<p>ou digite no celular</p><div class="cod">${this.mesa.code}</div></section><section class="lado"><h1>O Assalto</h1><p class="sub">Um entra. O outro abre caminho.</p><ul class="cadeiras">${cad}</ul>
      <div class="seg" role="group" aria-label="Ritmo">${[['real', 'Tempo real', 'os guardas não param'], ['turno', 'Por turnos', 'pensem antes de andar']].map(([k, t, d]) => `<button data-c="modo" data-v="${k}" class="${C.modo === k ? 'on' : ''}" aria-pressed="${C.modo === k}"><b>${t}</b><span>${d}</span></button>`).join('')}</div>
      <div class="acoes"><button class="btn sol" data-c="comeca" ${L.filter(l => l.on).length < 2 ? 'disabled' : ''}>${L.filter(l => l.on).length < 2 ? 'Faltam celulares' : `Começar: ${f.nome}`}</button>${L.length === 2 ? '<button class="btn liso" data-c="troca">Trocar os papéis</button>' : ''}${jogados ? `<button class="btn liso" data-c="zera">Voltar à fase 1</button>` : ''}</div>${jogados ? `<p class="nota">Fase ${C.fase + 1}, com ${mil(C.grana)} no bolso.</p>` : ''}${this.mesa.up ? '' : '<p class="nota alerta">Ligando a mesa à internet...</p>'}</section></main>`;
    }
    if (this.tela === 'intro') return `<main class="intro"><p class="nfase">Fase ${C.fase + 1}${f.treino ? ', para aprender' : ''}</p><h1>${esc(f.nome)}</h1><p class="sub">${esc(f.alvo)}, avaliado em ${mil(f.valor)}</p><div class="papeis">${[['ladrao', ['Anda pelo mapa e mexe nos painéis.', 'Vê os símbolos e os fios, mas não sabe o que fazer com eles.']], ['hacker', ['Vê o que a TV esconde: a mira das câmeras e o chão que range.', f.treino ? 'Desliga uma coisa por vez, toca telefones e lê o manual.' : 'Desliga alarmes, toca telefones e tem o manual dos painéis.']]].map(([p, t]) => `<section class="${p}"><canvas data-r="${p}" width="220" height="220"></canvas><div><h2>${esc(this.nome(p))}</h2><h3>${p === 'ladrao' ? 'Ladrão' : 'Hacker'}</h3>${t.map(x => `<p>${x}</p>`).join('')}<b>${this.prontos[p === 'ladrao' ? C.lad : 1 - C.lad] ? 'Pronto' : 'Toque em “Estou pronto” no celular'}</b></div></section>`).join('')}</div><p class="regra">Não vale mostrar o celular para o outro. Conversem.</p></main>`;
    if (this.tela === 'conta') return `<div class="contagem">${Math.max(1, Math.min(3, Math.ceil(this.conta)))}</div>`;
    if (this.tela === 'jogo' && this.pausa) { const p = this.pausa; return `<div class="folha"><h2>Pausa</h2><p>${p.caiu ? `O celular de ${esc(p.caiu)} saiu do ar. Abra o jogo nele de novo.` : p.voltou ? 'Os dois celulares voltaram.' : 'O tempo e os guardas estão parados.'}</p><div class="acoes">${p.caiu ? '' : '<button class="btn sol" data-c="volta">Continuar</button>'}<button class="btn liso" data-c="refaz">Recomeçar a fase</button><button class="btn liso" data-c="dicas">Dicas ${this.dicasOn() ? 'ligadas' : 'desligadas'}</button><button class="btn liso" data-c="som">Som ${Som.mudo() ? 'desligado' : 'ligado'}</button><button class="btn liso" data-c="sala">Voltar à sala</button></div>${p.caiu ? `<div class="cod peq">${this.mesa.code}</div>` : ''}</div>`; }
    if (this.tela === 'fim') { const r = this.s.fim, porq = { fuga: 'Vocês saíram sem a joia.', preso: 'O ladrão foi pego com a polícia chegando.', policia: 'A polícia chegou antes de vocês saírem.' }[r.por]; const med = [['joia', 'Joia na van'], ['fantasma', 'Ninguém viu'], ['limpou', 'Levaram tudo']];
      return `<div class="folha fim ${r.ok ? 'ok' : ''}"><h2>${r.ok ? (r.medalhas.fantasma && r.medalhas.limpou ? 'Golpe perfeito!' : 'Conseguiram fugir!') : 'Não foi dessa vez'}</h2><p>${r.ok ? `${esc(this.s.c.alvo)} vale ${mil(r.valorJoia)}.` : porq}${r.valorSaques ? ` ${r.saques} de ${r.total} objetos extras renderam ${mil(r.valorSaques)}.` : ''}</p>${r.ok ? `<ul class="medalhas">${med.map(([k, t]) => `<li class="${r.medalhas[k] ? 'tem' : ''}"><i></i><span>${t}</span></li>`).join('')}</ul>` : ''}<p class="nota">${r.voltas ? `${r.voltas} turnos` : relogio(r.tempo)} e ${r.flag} ${r.flag === 1 ? 'flagrante' : 'flagrantes'}. Vocês têm ${mil(C.grana)}.</p><div class="acoes"><button class="btn sol" data-c="segue">${r.ok ? 'Próximo assalto' : 'Tentar de novo'}</button><button class="btn liso" data-c="sala">Voltar à sala</button></div></div>`; }
    if (this.tela === 'loja') return `<main class="intro loja"><p class="nfase">Loja do Beco</p><h1>${mil(C.grana)}</h1><p class="sub">O dinheiro é dos dois. Combinem o que comprar no celular.</p><div class="papeis">${['ladrao', 'hacker'].map(p => `<section class="${p}"><canvas data-r="${p}" width="220" height="220"></canvas><div><h2>${esc(this.nome(p))}</h2><h3>${p === 'ladrao' ? 'Será o ladrão' : 'Será o hacker'}</h3>${Object.entries(Motor.ITENS).filter(([, o]) => o.papel === p).map(([k, o]) => `<p>${o.nome}: ${o.unico ? (C.kit[k] ? 'tem' : 'não tem') : C.kit[k]}</p>`).join('')}<b>${this.prontos[p === 'ladrao' ? C.lad : 1 - C.lad] ? 'Pronto' : 'Escolhendo'}</b></div></section>`).join('')}</div><p class="regra">Próximo alvo: ${esc(f.nome)}</p></main>`;
    return '';
  },
  retratos() { document.querySelectorAll('canvas[data-r]:not([data-ok])').forEach(c => { c.dataset.ok = 1; retrato(c, c.dataset.r); }); }
};
/* retrato de cada papel */
function retrato(c, p) {
  const g = c.getContext('2d'), w = c.width; g.clearRect(0, 0, w, w); if (p === 'ladrao') return Arte.ladrao(g, w / 2, w * .58, w * .98, { dir: 0 });
  Arte.rr(g, w * .24, w * .5, w * .52, w * .42, w * .12); g.fillStyle = '#8FB3FF'; g.fill(); Arte.bola(g, w / 2, w * .33, w * .19, COR.pele); g.fillStyle = '#7C431B'; g.beginPath(); g.arc(w / 2, w * .29, w * .2, Math.PI, 0); g.fill(); g.strokeStyle = COR.tinta; g.lineWidth = w * .035; g.beginPath(); g.arc(w / 2, w * .3, w * .235, Math.PI * 1.02, -Math.PI * .02); g.stroke(); [-.235, .235].forEach(k => { Arte.rr(g, w * (.5 + k) - w * .045, w * .27, w * .09, w * .15, w * .04); g.fillStyle = COR.sol; g.fill(); });
  g.strokeStyle = COR.tinta; g.lineWidth = w * .022; [-.085, .085].forEach(k => { g.fillStyle = '#fff'; g.beginPath(); g.arc(w * (.5 + k), w * .35, w * .062, 0, 7); g.fill(); g.stroke(); Arte.bola(g, w * (.5 + k), w * .355, w * .02, COR.tinta); }); Arte.rr(g, w * .2, w * .68, w * .6, w * .28, w * .03); g.fillStyle = COR.papel; g.fill(); Arte.bola(g, w / 2, w * .82, w * .035, COR.azul);
}
new MutationObserver(() => TV.retratos()).observe(document.documentElement, { childList: true, subtree: true });
