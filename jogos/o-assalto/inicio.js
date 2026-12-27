/* O Assalto: primeira tela, na TV ou no celular. */
const Inicio = {
  mostra(nota) {
    const code = codigoDoLink(LETRAS_SALA), cel = store.get('oa_cel'), salva = store.get('oa_mesa'), recente = x => x && Date.now() - x.ts < 30 * 864e5;
    Cel.con = null; Cel.u = null; if (!code) history.replaceState(null, '', location.href.split('#')[0]);
    this.grande = !this.forca && innerWidth >= 820 && innerWidth > innerHeight && !code; document.body.className = 'inicio' + (this.grande ? ' grande' : '');
    const n = nota ? `<p class="nota alerta" role="status">${esc(nota)}</p>` : '';
    if (this.grande) { const c = recente(salva) && (salva.camp.fase > 0 || salva.camp.grana > 0) ? salva : null; $('#app').innerHTML = `<main class="abre"><canvas data-cartaz width="1000" height="1000"></canvas><section><h1>O Assalto</h1><p class="sub">Um jogo para dois. O ladrão anda pelo mapa, o hacker vê o que ele não vê. Esta tela fica à vista dos dois.</p>${n}${c ? `<button class="btn sol" data-i="continua">Continuar na fase ${c.camp.fase + 1}</button><button class="btn liso" data-i="nova">Começar do zero</button>` : '<button class="btn sol" data-i="nova">Abrir a mesa nesta tela</button>'}<p class="links"><a href="../">Todos os jogos</a><button class="lnk" data-i="celular">Usar esta tela como controle</button></p></section></main>`; }
    else $('#app').innerHTML = `<main class="cheio entra"><canvas data-cartaz width="600" height="420"></canvas><h1>O Assalto</h1>${n}<form><label>Seu nome<input id="nm" maxlength="12" autocomplete="nickname" value="${esc(store.get('jg_nome') || store.get('hs_name') || '')}"></label><label>Código que está na TV<input id="cd" maxlength="${LETRAS_SALA}" autocapitalize="characters" autocomplete="off" spellcheck="false" value="${esc(code || (cel && Date.now() - cel.ts < 6 * 36e5 ? cel.code : ''))}" placeholder="${LETRAS_SALA} letras"></label><p class="erro" id="er" role="alert"></p><button class="btn sol">Entrar</button></form><p class="ajuda">Para começar, abra este mesmo endereço no notebook ligado à TV. O código aparece lá.</p><p class="links"><a href="../">Todos os jogos</a>${this.forca ? '<button class="lnk" data-i="tv">Usar como TV</button>' : ''}</p></main>`;
    const cz = $('canvas[data-cartaz]'); if (cz) (document.fonts ? document.fonts.load('900 40px Londrina') : Promise.resolve()).finally(() => cartaz(cz));
  }
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const D = b.dataset;
  if (D.i !== undefined && document.body.classList.contains('inicio')) { if (D.i === 'nova') TV.abre(null); else if (D.i === 'continua') TV.abre(store.get('oa_mesa')); else if (D.i === 'celular') { Inicio.forca = true; Inicio.mostra(); } else if (D.i === 'tv') { Inicio.forca = false; Inicio.mostra(); } return; }
  if (D.c && document.body.classList.contains('tv')) { Som.liga(); if (D.c === 'som') { Som.alterna(); TV.pinta(); } else TV.age(-1, { t: 'm', c: D.c, v: D.v }); }
  else if (document.body.classList.contains('cel') && (D.a || D.m)) Cel.toque(b);
});
/* no jogo, o botão vale assim que o dedo encosta */
document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('button'); if (!document.body.classList.contains('cel') || !b) return; Cel.dedo = !!(b.dataset.a || b.dataset.m); if (b.dataset.p && !b.disabled) { e.preventDefault(); b.classList.add('ap'); setTimeout(() => b.classList.remove('ap'), 140); Cel.toque(b); } });
const soltou = () => { if (!Cel.dedo) return; setTimeout(() => { Cel.dedo = false; if (Cel.atrasada) { Cel.atrasada = false; Cel.pinta(); } }, 40); };
document.addEventListener('pointerup', soltou); document.addEventListener('pointercancel', soltou);
document.addEventListener('submit', e => { e.preventDefault(); const n = $('#nm').value.trim(), c = $('#cd').value.toUpperCase().replace(/[^A-Z]/g, ''); if (!n) { $('#er').textContent = 'Escreva seu nome para o outro saber quem é.'; return $('#nm').focus(); } if (c.length !== LETRAS_SALA) { $('#er').textContent = `O código tem ${LETRAS_SALA} letras e aparece na TV.`; return $('#cd').focus(); } document.activeElement.blur(); Cel.entra(c, n); });
document.addEventListener('keydown', e => { if (!document.body.classList.contains('tv') || e.repeat) return; if (e.key === ' ' || e.key === 'Escape') { if (TV.tela === 'jogo' && !(e.target.tagName === 'BUTTON' && e.key === ' ')) { e.preventDefault(); TV.age(-1, { t: 'm', c: TV.pausa ? 'volta' : 'pausa' }); } } else if (e.key === 'm') { Som.alterna(); TV.pinta(); } else if (e.key === 'f') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); });
document.addEventListener('contextmenu', e => { if (document.body.classList.contains('cel')) e.preventDefault(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') return; telaAcesa(); if (TV.mesa) TV.mesa.acorda(); if (Cel.con) Cel.con.acorda(); });
addEventListener('online', () => { if (TV.mesa) TV.mesa.acorda(); if (Cel.con) Cel.con.acorda(); });
addEventListener('hashchange', () => { if (document.body.classList.contains('inicio')) Inicio.mostra(); });
addEventListener('resize', () => { if (document.body.classList.contains('inicio') && !(document.activeElement && document.activeElement.tagName === 'INPUT')) Inicio.mostra(); });
(() => { const g = store.get('oa_cel'), c = codigoDoLink(LETRAS_SALA), nome = store.get('jg_nome'); if (g && nome && Date.now() - g.ts < 6 * 36e5 && c && c === g.code) return Cel.entra(c, nome); Inicio.mostra(); })();
