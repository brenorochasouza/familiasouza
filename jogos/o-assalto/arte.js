/* O Assalto: desenhos. Formas chapadas, como cartaz de filme de assalto. */
const COR = { noite: '#1B0F31', muro: '#2C1A4A', topo: '#3B2562', frente: '#5B3E8F', rodape: '#1B0F31', papel: '#FFF4DC', sol: '#FFC02E', brasa: '#E8452C', azul: '#2457C5', pele: '#F0B48A', tinta: '#1B0F31', facho: '255,226,122' };
const PISOS = [['#1B6C73', '#207980'], ['#2A6B57', '#307763'], ['#2D5C86', '#346896'], ['#80492D', '#8B5235'], ['#4B4F6D', '#555A7B']];
const FIO = { vermelho: '#E8452C', azul: '#2F6BE0', amarelo: '#FFC02E', verde: '#2FA866', branco: '#FFFFFF' };

const Arte = (() => {
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const bola = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const poli = (g, p, c) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fill(); };
  const letra = (g, t, x, y, px, c, peso = 900) => { g.fillStyle = c; g.font = `${peso} ${px}px Londrina, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); };

  /* ---- gente ---- */
  function ladrao(g, x, y, u, o = {}) {
    const lado = Math.cos(o.dir || 0) < -.05 ? -1 : 1, p = Math.sin(o.and || 0), a = o.anda ? 1 : 0, y0 = y - Math.abs(p) * a * u * .05;
    g.save(); g.translate(x, y0); g.scale(lado, 1);
    g.fillStyle = 'rgba(12,5,28,.38)'; g.beginPath(); g.ellipse(0, u * .34 + (y - y0), u * .27, u * .09, 0, 0, 7); g.fill();
    g.fillStyle = COR.tinta; rr(g, -u * .15 + p * a * u * .07, u * .14, u * .12, u * .2, u * .04); g.fill(); rr(g, u * .03 - p * a * u * .07, u * .14, u * .12, u * .2, u * .04); g.fill();
    if (o.joia) { g.fillStyle = '#B9812B'; g.beginPath(); g.ellipse(-u * .27, -u * .02, u * .17, u * .2, -.3, 0, 7); g.fill(); bola(g, -u * .27, 0, u * .055, COR.papel); }
    g.save(); rr(g, -u * .2, -u * .12, u * .4, u * .34, u * .1); g.fillStyle = COR.papel; g.fill(); g.clip(); g.fillStyle = COR.tinta; for (let k = 0; k < 3; k++) g.fillRect(-u * .22, -u * .05 + k * u * .115, u * .44, u * .055); g.restore();
    bola(g, 0, -u * .23, u * .2, COR.pele); g.fillStyle = COR.tinta; g.beginPath(); g.arc(0, -u * .27, u * .205, Math.PI, 0); g.fill(); bola(g, 0, -u * .48, u * .05, COR.brasa);
    rr(g, -u * .2, -u * .27, u * .41, u * .12, u * .05); g.fillStyle = COR.tinta; g.fill(); bola(g, u * .0, -u * .21, u * .042, '#fff'); bola(g, u * .13, -u * .21, u * .042, '#fff');
    g.restore();
  }
  function guarda(g, x, y, u, o = {}) {
    const lado = Math.cos(o.dir || 0) < -.05 ? -1 : 1, p = Math.sin(o.and || 0), a = o.anda ? 1 : 0, y0 = y - Math.abs(p) * a * u * .05;
    g.save(); g.translate(x, y0); g.scale(lado, 1);
    g.fillStyle = 'rgba(12,5,28,.38)'; g.beginPath(); g.ellipse(0, u * .36 + (y - y0), u * .3, u * .1, 0, 0, 7); g.fill();
    g.fillStyle = '#5E1712'; rr(g, -u * .16 + p * a * u * .07, u * .14, u * .13, u * .22, u * .04); g.fill(); rr(g, u * .03 - p * a * u * .07, u * .14, u * .13, u * .22, u * .04); g.fill();
    rr(g, -u * .24, -u * .14, u * .48, u * .38, u * .1); g.fillStyle = COR.brasa; g.fill(); g.fillStyle = '#5E1712'; g.fillRect(-u * .24, u * .1, u * .48, u * .06); bola(g, u * .1, -u * .03, u * .045, COR.sol);
    bola(g, 0, -u * .27, u * .2, COR.pele); g.fillStyle = '#5E1712'; rr(g, -u * .22, -u * .5, u * .44, u * .17, u * .07); g.fill(); rr(g, 0, -u * .38, u * .32, u * .065, u * .03); g.fill(); g.fillStyle = COR.sol; g.fillRect(-u * .03, -u * .47, u * .09, u * .07);
    bola(g, u * .05, -u * .25, u * .03, COR.tinta); bola(g, u * .15, -u * .25, u * .03, COR.tinta); rr(g, u * .02, -u * .18, u * .18, u * .05, u * .02); g.fillStyle = COR.tinta; g.fill();
    rr(g, u * .2, -u * .02, u * .2, u * .11, u * .03); g.fillStyle = COR.papel; g.fill();
    g.restore();
  }
  /* ---- objetos (x, y são o centro do quadrado, u o tamanho dele) ---- */
  const joia = (g, x, y, u, c = '#6FE3FF') => { const r = u * .3; poli(g, [[x - r, y - r * .25], [x - r * .55, y - r * .8], [x + r * .55, y - r * .8], [x + r, y - r * .25], [x, y + r]], c); poli(g, [[x - r * .4, y - r * .25], [x + r * .4, y - r * .25], [x, y + r]], 'rgba(255,255,255,.55)'); poli(g, [[x - r, y - r * .25], [x - r * .55, y - r * .8], [x - r * .4, y - r * .25]], 'rgba(255,255,255,.3)'); };
  const OBJ = {
    armario(g, x, y, u) { rr(g, x - u * .4, y - u * .52, u * .8, u * .96, u * .06); g.fillStyle = '#A8622C'; g.fill(); g.fillStyle = '#7C431B'; g.fillRect(x - u * .02, y - u * .46, u * .04, u * .82); g.strokeStyle = '#7C431B'; g.lineWidth = u * .04; g.strokeRect(x - u * .32, y - u * .42, u * .24, u * .74); g.strokeRect(x + u * .08, y - u * .42, u * .24, u * .74); bola(g, x - u * .07, y, u * .035, COR.sol); bola(g, x + u * .07, y, u * .035, COR.sol); },
    cortina(g, x, y, u) { g.fillStyle = '#5E1712'; g.fillRect(x - u * .46, y - u * .5, u * .92, u * .08); for (let k = 0; k < 5; k++) { rr(g, x - u * .43 + k * u * .172, y - u * .44, u * .185, u * .88, u * .08); g.fillStyle = k % 2 ? '#C93722' : '#A82A1A'; g.fill(); } },
    planta(g, x, y, u) { [[-.24, -.2, -.6], [.24, -.2, .6], [-.13, -.36, -.25], [.13, -.36, .25], [0, -.42, 0]].forEach(([a, b, r], k) => { g.save(); g.translate(x + a * u * .8, y + b * u * .8); g.rotate(r); g.fillStyle = k % 2 ? '#3FB56F' : '#2C9159'; g.beginPath(); g.ellipse(0, 0, u * .15, u * .32, 0, 0, 7); g.fill(); g.restore(); }); poli(g, [[x - u * .26, y + u * .08], [x + u * .26, y + u * .08], [x + u * .18, y + u * .44], [x - u * .18, y + u * .44]], '#D9772E'); },
    coluna(g, x, y, u) { g.fillStyle = 'rgba(12,5,28,.35)'; g.fillRect(x - u * .42, y + u * .36, u * .9, u * .12); rr(g, x - u * .42, y - u * .5, u * .84, u * .14, u * .03); g.fillStyle = '#D9CBE8'; g.fill(); for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#B9A8D1' : '#D9CBE8'; g.fillRect(x - u * .32 + k * u * .16, y - u * .36, u * .16, u * .68); } rr(g, x - u * .42, y + u * .3, u * .84, u * .14, u * .03); g.fillStyle = '#D9CBE8'; g.fill(); },
    fone(g, x, y, u, o = {}) { rr(g, x - u * .36, y + u * .02, u * .72, u * .4, u * .05); g.fillStyle = '#A8622C'; g.fill(); g.fillStyle = '#7C431B'; g.fillRect(x - u * .36, y + u * .14, u * .72, u * .04); const v = o.toca ? Math.sin(o.toca * 60) * u * .05 : 0; poli(g, [[x - u * .24 + v, y + u * .05], [x - u * .16 + v, y - u * .2], [x + u * .16 + v, y - u * .2], [x + u * .24 + v, y + u * .05]], COR.papel); rr(g, x - u * .28 + v, y - u * .36 - Math.abs(v), u * .56, u * .13, u * .06); g.fill(); bola(g, x + v, y - u * .07, u * .075, COR.brasa); },
    quadro(g, x, y, u) { rr(g, x - u * .34, y - u * .02, u * .68, u * .44, u * .02); g.fillStyle = COR.sol; g.fill(); g.fillStyle = '#7FD0E8'; g.fillRect(x - u * .27, y + u * .04, u * .54, u * .32); poli(g, [[x - u * .27, y + u * .36], [x - u * .08, y + u * .14], [x + u * .08, y + u * .36]], '#2C9159'); poli(g, [[x - u * .06, y + u * .36], [x + u * .14, y + u * .2], [x + u * .27, y + u * .36]], '#1B6C73'); bola(g, x + u * .15, y + u * .12, u * .05, COR.brasa); },
    relogio(g, x, y, u) { bola(g, x, y + u * .2, u * .25, COR.sol); bola(g, x, y + u * .2, u * .19, COR.papel); g.strokeStyle = COR.tinta; g.lineWidth = u * .05; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y + u * .07); g.lineTo(x, y + u * .2); g.lineTo(x + u * .1, y + u * .24); g.stroke(); },
    pedestal(g, x, y, u) { rr(g, x - u * .3, y + u * .08, u * .6, u * .12, u * .02); g.fillStyle = '#D9CBE8'; g.fill(); g.fillStyle = '#B9A8D1'; g.fillRect(x - u * .22, y + u * .2, u * .44, u * .24); },
    vaso(g, x, y, u) { g.fillStyle = '#2F6BE0'; g.beginPath(); g.ellipse(x, y - u * .1, u * .18, u * .2, 0, 0, 7); g.fill(); g.fillRect(x - u * .08, y - u * .4, u * .16, u * .14); rr(g, x - u * .13, y - u * .44, u * .26, u * .07, u * .02); g.fill(); g.fillStyle = COR.papel; g.fillRect(x - u * .17, y - u * .13, u * .34, u * .05); },
    busto(g, x, y, u) { g.fillStyle = COR.papel; bola(g, x, y - u * .28, u * .14, COR.papel); poli(g, [[x - u * .22, y + u * .08], [x - u * .14, y - u * .12], [x + u * .14, y - u * .12], [x + u * .22, y + u * .08]], COR.papel); g.fillStyle = '#B9A8D1'; g.fillRect(x - u * .1, y - u * .3, u * .06, u * .03); g.fillRect(x + u * .04, y - u * .3, u * .06, u * .03); },
    cofre(g, x, y, u, o = {}) { rr(g, x - u * .46, y - u * .5, u * .92, u * .95, u * .07); g.fillStyle = '#8D93B5'; g.fill(); if (o.aberto) { rr(g, x - u * .36, y - u * .4, u * .72, u * .74, u * .04); g.fillStyle = COR.tinta; g.fill(); if (o.joia) joia(g, x, y - u * .02, u * (.95 + Math.sin(o.t * 4) * .06)); poli(g, [[x + u * .46, y - u * .5], [x + u * .72, y - u * .36], [x + u * .72, y + u * .52], [x + u * .46, y + u * .45]], '#6A7096'); } else { rr(g, x - u * .36, y - u * .4, u * .72, u * .74, u * .04); g.fillStyle = '#B4BAD8'; g.fill(); bola(g, x, y - u * .03, u * .19, '#6A7096'); bola(g, x, y - u * .03, u * .08, COR.sol); g.strokeStyle = COR.sol; g.lineWidth = u * .05; g.beginPath(); for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3 + .3; g.moveTo(x - Math.cos(a) * u * .19, y - u * .03 - Math.sin(a) * u * .19); g.lineTo(x + Math.cos(a) * u * .19, y - u * .03 + Math.sin(a) * u * .19); } g.stroke(); } },
    painel(g, x, y, u, o = {}) { rr(g, x - u * .3, y - u * .28, u * .6, u * .66, u * .06); g.fillStyle = o.feito ? '#2C9159' : COR.papel; g.fill(); letra(g, o.n, x, y + u * .07, u * .5, o.feito ? '#CFF5DF' : COR.tinta); },
    camera(g, x, y, u, o = {}) { g.save(); g.translate(x, y); g.rotate(o.ang === undefined ? .8 : o.ang); g.globalAlpha = o.on ? 1 : .55; rr(g, -u * .16, -u * .13, u * .4, u * .26, u * .05); g.fillStyle = COR.papel; g.fill(); bola(g, u * .24, 0, u * .09, o.on ? COR.brasa : '#6A7096'); g.restore(); },
    van(g, x, y, u) { rr(g, x - u * 1.15, y - u * .1, u * 2.3, u * .95, u * .16); g.fillStyle = COR.sol; g.fill(); rr(g, x + u * .42, y + u * .02, u * .56, u * .34, u * .06); g.fillStyle = '#7FD0E8'; g.fill(); g.fillStyle = COR.tinta; g.fillRect(x - u * 1.15, y + u * .5, u * 2.3, u * .07); letra(g, 'Pães', x - u * .38, y + u * .23, u * .42, COR.brasa); bola(g, x - u * .65, y + u * .85, u * .2, COR.tinta); bola(g, x + u * .65, y + u * .85, u * .2, COR.tinta); }
  };

  /* ---- parte do mapa que não muda ---- */
  function fundo(s, u, dpr) {
    const m = s.m, cv = document.createElement('canvas'); cv.width = m.W * u * dpr; cv.height = (m.H + 1) * u * dpr; const g = cv.getContext('2d'); g.scale(dpr, dpr);
    const cor = PISOS[s.c.n % PISOS.length], sala = (x, y) => m.salas.find(q => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h);
    for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) if (m.g[y][x] !== 1) {
      const q = sala(x, y), cof = q && q.id === m.cofre; let a = cor[0], b = cor[1]; if (cof) { a = '#7E2420'; b = '#8B2B25'; }
      const alt = q ? (s.c.n % 5 === 3 ? (x + (y % 2) * 3) % 4 === 0 : (x + y) % 2) : 0; g.fillStyle = alt ? b : a; g.fillRect(x * u, y * u, u + .5, u + .5);
      if (m.g[y - 1] && m.g[y - 1][x] === 1) { g.fillStyle = 'rgba(12,5,28,.28)'; g.fillRect(x * u, y * u, u + .5, u * .16); }
    }
    for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) if (m.g[y][x] === 1) {
      const frente = y + 1 < m.H && m.g[y + 1][x] !== 1; g.fillStyle = COR.muro; g.fillRect(x * u, y * u, u + .5, u + .5);
      if (frente) { g.fillStyle = COR.frente; g.fillRect(x * u, y * u + u * .36, u + .5, u * .64 + .5); g.fillStyle = COR.topo; g.fillRect(x * u, y * u + u * .3, u + .5, u * .08); g.fillStyle = COR.rodape; g.fillRect(x * u, y * u + u * .92, u + .5, u * .08 + .5); }
    }
    m.colunas.forEach(q => OBJ.coluna(g, (q.x + .5) * u, (q.y + .5) * u, u)); m.escond.forEach(q => OBJ[q.tipo](g, (q.x + .5) * u, (q.y + .5) * u, u));
    return cv;
  }

  /* ---- tela da TV, quadro a quadro ---- */
  function cena(g, s, u, F, tt) {
    const m = s.m, X = v => v * u, l = s.l; g.drawImage(F, 0, 0, m.W * u, (m.H + 1) * u);
    /* laje da van */
    OBJ.van(g, X(m.saida.x + .5), X(m.saida.y + 1.02), u);
    /* pisos já descobertos */
    (s.vistos || []).forEach(k => { const [x, y] = k.split(',').map(Number); g.fillStyle = 'rgba(232,69,44,.55)'; g.fillRect(X(x) + u * .12, X(y) + u * .12, u * .76, u * .76); });
    /* porta do cofre */
    const pc = m.portas.find(p => p.tipo === 'cofre'), q = pc.cs[0];
    if (!pc.aberta) { rr(g, X(q.x), X(q.y), u, u, u * .06); g.fillStyle = '#8D93B5'; g.fill(); rr(g, X(q.x) + u * .1, X(q.y) + u * .1, u * .8, u * .8, u * .05); g.fillStyle = '#B4BAD8'; g.fill(); const n = m.paineis.length; m.paineis.forEach((p, k) => bola(g, X(q.x + .5) + (k - (n - 1) / 2) * u * .25, X(q.y + .5), u * .1, p.feito ? '#2FC476' : COR.brasa)); }
    else { g.fillStyle = '#8D93B5'; pc.t === 'v' ? g.fillRect(X(q.x), X(q.y), u, u * .1) : g.fillRect(X(q.x), X(q.y), u * .1, u); }
    m.fones.forEach((f, k) => { const t = s.toca && s.toca.i === k; OBJ.fone(g, X(f.x + .5), X(f.y + .5), u, { toca: t ? s.toca.t : 0 }); if (t) [1, 2, 3].forEach(n => { g.strokeStyle = `rgba(255,244,220,${.75 - n * .2})`; g.lineWidth = u * .05; g.beginPath(); g.arc(X(f.x + .5), X(f.y + .3), u * (.4 + n * .25 + (tt * 1.6 % 1) * .25), 0, 7); g.stroke(); }); letra(g, k + 1, X(f.x + .5), X(f.y + .78), u * .3, COR.papel); });
    m.saques.forEach(o => { const x = X(o.x + .5), y = X(o.y + .5); if (!o.parede) OBJ.pedestal(g, x, y, u); if (!o.pego) OBJ[o.tipo](g, x, y, u); });
    OBJ.cofre(g, X(m.cofrao.x + .5), X(m.cofrao.y + .5), u, { aberto: s.cofreAberto, joia: s.joia === 'cofre', t: tt });
    m.paineis.forEach(p => OBJ.painel(g, X(p.x + .5), X(p.y + .5), u, { n: p.id + 1, feito: p.feito }));
    m.saques.forEach(o => { if (o.parede && !o.pego) { g.strokeStyle = 'rgba(255,244,220,.5)'; g.lineWidth = u * .05; g.beginPath(); g.ellipse(X(o.fx + .5), X(o.fy + .5), u * .26, u * .16, 0, 0, 7); g.stroke(); } });
    /* fachos dos guardas */
    s.g.forEach(k => { const A = Motor.alcG(s), al = k.st === 'atras' || k.st === 'caca', ci = k.st === 'cisma'; for (const [r, op] of [[1, .26], [.62, .26]]) { g.fillStyle = al ? `rgba(255,110,80,${op + .08})` : ci ? `rgba(255,160,60,${op + .08})` : `rgba(${COR.facho},${op})`; g.beginPath(); g.moveTo(X(k.x), X(k.y)); for (let i = -13; i <= 13; i++) { const a = k.dir + Motor.MEIA_G * i / 13, d = Motor.raio(s, k.x, k.y, a, A * r); g.lineTo(X(k.x + Math.cos(a) * d), X(k.y + Math.sin(a) * d)); } g.closePath(); g.fill(); } });
    /* câmera só mostra o facho quando está pegando o ladrão */
    m.cams.forEach(c => { const on = Motor.camOn(s, c), a = Motor.angCam(c, s.t); if (c.ve > .12 || c.folga > 3.5) { g.fillStyle = 'rgba(255,110,80,.38)'; g.beginPath(); g.moveTo(X(c.x), X(c.y)); for (let i = -9; i <= 9; i++) { const b = a + c.meia * i / 9, d = Motor.raio(s, c.x, c.y, b, c.alc); g.lineTo(X(c.x + Math.cos(b) * d), X(c.y + Math.sin(b) * d)); } g.closePath(); g.fill(); } OBJ.camera(g, X(c.x), X(c.y), u, { on, ang: a }); { const lx = X(c.x) + (Math.cos(c.base) > 0 ? -.34 : .34) * u, ly = X(c.y) - u * .3; bola(g, lx, ly, u * .24, on ? COR.sol : '#6A7096'); letra(g, c.id + 1, lx, ly + u * .02, u * .36, on ? COR.tinta : '#fff'); } });
    /* lasers */
    m.lasers.forEach(o => { const on = Motor.laserOn(s, o), a = o.cs[0], b = o.cs[o.cs.length - 1]; g.lineWidth = u * .07; g.lineCap = 'round'; const v = o.t === 'v', p0 = v ? [X(a.x + .5), X(a.y)] : [X(a.x), X(a.y + .5)], p1 = v ? [X(b.x + .5), X(b.y + 1)] : [X(b.x + 1), X(b.y + .5)]; if (on) { for (const k of [-.18, 0, .18]) { g.strokeStyle = k ? '#FF6A4D' : '#FFD9CF'; g.beginPath(); g.moveTo(p0[0] + (v ? k * u : 0), p0[1] + (v ? 0 : k * u)); g.lineTo(p1[0] + (v ? k * u : 0), p1[1] + (v ? 0 : k * u)); g.stroke(); } } const cx = v ? p0[0] : p0[0] - u * .3, cy = v ? p0[1] - u * .3 : p0[1]; bola(g, cx, cy, u * .25, on ? COR.brasa : '#2C9159'); letra(g, o.nome, cx, cy + u * .02, u * .36, '#fff'); });
    /* rastro dos guardas no modo por turnos */
    if (s.vez) s.g.forEach(k => { const c = k.cam.slice(0, k.st === 'ronda' ? 4 : 6); if (!c.length) return; g.strokeStyle = 'rgba(255,244,220,.8)'; g.lineWidth = u * .08; g.setLineDash([u * .02, u * .2]); g.lineCap = 'round'; g.beginPath(); g.moveTo(X(k.x), X(k.y)); c.forEach(p => g.lineTo(X(p.x + .5), X(p.y + .5))); g.stroke(); g.setLineDash([]); const f = c[c.length - 1]; bola(g, X(f.x + .5), X(f.y + .5), u * .12, COR.papel); });
    if (s.solto) { g.fillStyle = 'rgba(111,227,255,.3)'; bola(g, X(s.solto.x), X(s.solto.y), u * (.45 + Math.sin(tt * 5) * .06), 'rgba(111,227,255,.28)'); joia(g, X(s.solto.x), X(s.solto.y), u * .9); }
    /* ladrão */
    if (l.preso > 0) { ladrao(g, X(l.x), X(l.y), u * 1.1, { dir: 0 }); letra(g, 'pego!', X(l.x), X(l.y) - u * .85, u * .5, COR.sol); }
    else if (l.escondido >= 0) { const e = m.escond[l.escondido], x = X(e.x + .5), y = X(e.y + .5) - u * .08; rr(g, x - u * .24, y - u * .12, u * .48, u * .22, u * .1); g.fillStyle = COR.tinta; g.fill(); const pis = Math.sin(tt * 2.3) > .96 ? .15 : 1; [-.1, .1].forEach(k => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x + k * u, y, u * .07, u * .08 * pis, 0, 0, 7); g.fill(); }); }
    else { g.strokeStyle = COR.sol; g.lineWidth = u * .06; g.beginPath(); g.ellipse(X(l.x), X(l.y) + u * .3, u * .36, u * .15, 0, 0, 7); g.stroke(); ladrao(g, X(l.x), X(l.y), u * 1.12, { dir: l.dir, and: l.and, anda: l.anda, joia: s.joia === 'comigo' }); if (l.faz) { g.strokeStyle = COR.sol; g.lineWidth = u * .1; g.beginPath(); g.arc(X(l.x), X(l.y) - u * .85, u * .2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - l.faz.t / 1.1)); g.stroke(); } if (s.aberto !== null) balao(g, X(l.x), X(l.y) - u * .9, u, '...', COR.papel, COR.tinta); }
    s.g.forEach(k => { guarda(g, X(k.x), X(k.y), u * 1.15, { dir: k.dir, and: k.pas, anda: k.anda }); const x = X(k.x), y = X(k.y) - u * .95; if (k.st === 'atras' || k.st === 'caca') balao(g, x, y, u, '!', COR.brasa, '#fff'); else if (k.st === 'ver' || k.st === 'cisma') { balao(g, x, y, u, '?', COR.sol, COR.tinta); if (k.ve > .03) { g.lineCap = 'round'; g.lineWidth = u * .13; g.strokeStyle = COR.tinta; g.beginPath(); g.arc(x, y - u * .02, u * .42, 0, 7); g.stroke(); g.strokeStyle = COR.brasa; g.lineWidth = u * .09; g.beginPath(); g.arc(x, y - u * .02, u * .42, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, k.ve)); g.stroke(); } } else if (k.ve > .05) { bola(g, x, y, u * .22, COR.tinta); g.fillStyle = COR.brasa; g.beginPath(); g.moveTo(x, y); g.arc(x, y, u * .18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k.ve); g.fill(); } });
    s.moedas.forEach(o => { const k = Math.min(1, o.t / .5), x = o.x0 + (o.x - o.x0) * k, y = o.y0 + (o.y - o.y0) * k - Math.sin(k * Math.PI) * 1.2; bola(g, X(x), X(y), u * .13, COR.sol); });
    s.fumacas.forEach(f => { for (let i = 0; i < 9; i++) { const a = i * .7 + tt * .4, r = i ? f.r * .62 : 0; bola(g, X(f.x + Math.cos(a) * r), X(f.y + Math.sin(a) * r), u * f.r * .55, 'rgba(230,222,240,.5)'); } });
  }
  function balao(g, x, y, u, t, c, tx) { rr(g, x - u * .24, y - u * .27, u * .48, u * .5, u * .14); g.fillStyle = c; g.fill(); poli(g, [[x - u * .1, y + u * .2], [x + u * .1, y + u * .2], [x, y + u * .34]], c); letra(g, t, x, y - (t === '...' ? u * .1 : 0), u * .46, tx); }

  /* onde ficar em pé para mexer no painel */
  function marca(g, x, y, u, tt) { const k = (Math.sin(tt * 4) + 1) / 2; rr(g, x + u * .1, y + u * .1, u * .8, u * .8, u * .16); g.fillStyle = `rgba(255,192,46,${.22 + k * .3})`; g.fill(); g.strokeStyle = COR.sol; g.lineWidth = u * .07; g.stroke(); }

  /* seta que pula em cima do objetivo */
  function seta(g, x, y, u, tt) { const d = Math.abs(Math.sin(tt * 3.2)) * u * .18; poli(g, [[x - u * .28, y - u * .95 - d], [x + u * .28, y - u * .95 - d], [x, y - u * .5 - d]], COR.sol); }

  /* ---- símbolos do cofre ---- */
  const T = d => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`, P = (x, y, r = 3.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor"/>`;
  const raios = (n, a, b, f = 0) => Array.from({ length: n }, (_, k) => { const t = (k + f) * 2 * Math.PI / n; return `M${(24 + Math.cos(t) * a).toFixed(1)} ${(24 + Math.sin(t) * a).toFixed(1)}L${(24 + Math.cos(t) * b).toFixed(1)} ${(24 + Math.sin(t) * b).toFixed(1)}`; }).join('');
  const SIMB = [
    T('M32 8A17 17 0 1 0 32 40A21 21 0 0 1 32 8Z'), T('M28 8A17 17 0 1 0 28 40A21 21 0 0 1 28 8Z') + P(36, 24, 4),
    T('M5 24Q24 6 43 24Q24 42 5 24Z') + P(24, 24, 5.5), T('M5 30Q24 12 43 30Q24 46 5 30Z') + P(24, 30, 4.5) + T('M24 14V5M12 17L8 9M36 17L40 9'),
    T('M24 7L42 40H6Z') + P(24, 29, 4), T('M24 7L42 40H6Z') + T('M4 27H44'),
    T('M24 24a4 4 0 0 1 8 2a10 10 0 0 1-18 3a14 14 0 0 1 21-18a19 19 0 0 1 5 21'), T('M24 25h6v7H17V17h21v23H9V9h31'),
    T('M24 43V6M9 8v10q0 10 15 10t15-10V8'), T('M24 14V42M14 20H34M7 28q2 14 17 14t17-14') + `<circle cx="24" cy="9" r="5" fill="none" stroke="currentColor" stroke-width="4"/>`,
    T('M10 7H38L10 41H38Z'), T('M7 10V38L41 10V38Z'),
    T('M6 24Q20 8 34 24Q20 40 6 24ZM34 24L43 14V34Z') + P(16, 22, 2.8), T(raios(8, 14, 20)) + `<circle cx="24" cy="24" r="8" fill="none" stroke="currentColor" stroke-width="4"/>`,
    T(raios(6, 0, 19, .5)), T('M6 24A18 18 0 0 1 42 24ZM24 24V38q0 5-5 5t-5-5'), T('M28 5L11 27H23L19 43L37 20H25Z'), T('M24 43V8M24 28H12V16M24 34H36V20')
  ];
  const simb = (i, c = '') => `<svg class="simb ${c}" viewBox="0 0 48 48" aria-hidden="true">${SIMB[i]}</svg>`;
  const maca = id => `<svg class="maca" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="#8D93B5"/>${id === 'estrela' ? '<path d="M24 6l5.2 11.4 12.4 1.4-9.2 8.5 2.5 12.3L24 33.4l-10.9 6.2 2.5-12.3-9.2-8.5 12.4-1.4z" fill="#FFC02E"/>' : id === 'volante' ? '<circle cx="24" cy="24" r="14" fill="none" stroke="#FFC02E" stroke-width="5"/><path d="M24 24V10M24 24L12 31M24 24L36 31" stroke="#FFC02E" stroke-width="5"/>' : '<path d="M24 7V41M7 24H41" stroke="#FFC02E" stroke-width="9" stroke-linecap="round"/>'}</svg>`;
  function onda(g, w, h, o, cor, grade) {
    g.clearRect(0, 0, w, h); g.strokeStyle = grade; g.lineWidth = 1; for (let k = 0; k <= 16; k++) { g.beginPath(); g.moveTo(k * w / 16, 0); g.lineTo(k * w / 16, h); g.stroke(); } for (let k = 0; k <= 8; k++) { g.beginPath(); g.moveTo(0, k * h / 8); g.lineTo(w, k * h / 8); g.stroke(); }
    g.strokeStyle = cor; g.lineWidth = Math.max(4, h * .03); g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); const A = o.a * h / 16 * .94;
    for (let i = 0; i <= 400; i++) { const p = i / 400 * o.o, f = p % 1, y = o.f === 1 ? (f < .25 ? f * 4 : f < .75 ? 2 - f * 4 : f * 4 - 4) : o.f === 2 ? (f < .5 ? 1 : -1) : Math.sin(p * Math.PI * 2); g[i ? 'lineTo' : 'moveTo'](i / 400 * w, h / 2 - y * A); } g.stroke();
  }
  return { ladrao, guarda, OBJ, fundo, cena, seta, marca, simb, maca, onda, joia, letra, rr, bola };
})();

/* a cena do cartaz: a luz do guarda e o ladrão fugindo dela */
function cartaz(c) {
  const g = c.getContext('2d'), w = c.width, h = c.height, u = Math.min(w, h); g.fillStyle = COR.brasa; g.fillRect(0, 0, w, h); g.fillStyle = COR.sol; g.beginPath(); g.moveTo(w * .02, h * .2); g.lineTo(w * 1.02, h * .3); g.lineTo(w * 1.02, h * 1.02); g.lineTo(w * .3, h * 1.02); g.closePath(); g.fill();
  g.fillStyle = COR.tinta; g.fillRect(0, h * .87, w, h * .13); Arte.OBJ.cofre(g, w * .82, h * .87 - u * .15, u * .34, { aberto: true, joia: false, t: 0 }); Arte.ladrao(g, w * .52, h * .87 - u * .27, u * .72, { dir: Math.PI, and: 1.2, anda: 1, joia: true }); Arte.joia(g, w * .3, h * .87 - u * .55, u * .2); Arte.guarda(g, w * .1, h * .87 - u * .13, u * .34, { dir: 0 });
}
