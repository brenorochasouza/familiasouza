/**
 * APP FAMÍLIA SOUZA - Backend (Google Apps Script)
 *
 * Banco de dados: planilha Google "Família Souza - Base de dados"
 * Arquivos: pasta "App Família Souza" no Google Drive, organizada por pessoa e categoria
 *
 * Primeira vez:
 *   1) Preencha o CONFIG abaixo (e-mails e ID do cliente OAuth)
 *   2) Rode a função setup() uma vez (menu "Executar") e autorize
 *   3) Rode instalarAvisoSemanal() para receber o e-mail de vencimentos às segundas
 *   4) Implantar > Nova implantação > App da Web
 *      Executar como: Eu | Quem pode acessar: Qualquer pessoa
 */

const CONFIG = {
  // Contas Google que podem entrar no app
  EMAILS_AUTORIZADOS: [
    'SEU_EMAIL@gmail.com',
    'EMAIL_DA_BARBARA@gmail.com'
  ],

  // ID do cliente OAuth criado no Google Cloud (o mesmo do config.js)
  GOOGLE_CLIENT_ID: 'COLE_AQUI.apps.googleusercontent.com',

  // Endereço do app no GitHub Pages (usado no link do e-mail semanal)
  URL_APP: 'https://brenorochasouza.github.io/familiasouza/',

  NOME_PASTA: 'App Família Souza',
  NOME_PLANILHA: 'Família Souza - Base de dados',
  DIAS_SESSAO: 30,     // tempo que o login fica salvo no celular
  DIAS_AVISO: 60       // antecedência dos avisos de vencimento
};

/* ------------------------------------------------------------------ */

const ABA_PESSOAS = 'Pessoas';
const ABA_REGISTROS = 'Registros';
const COLS_PESSOAS = ['id', 'nome', 'nascimento', 'cor', 'emergencia', 'ordem', 'criadoEm', 'atualizadoEm'];
const COLS_REGISTROS = ['id', 'modulo', 'pessoaId', 'tipo', 'titulo', 'numero', 'data', 'vencimento', 'valor', 'local', 'obs',
  'essencial', 'arquivos', 'capa', 'capaId', 'criadoPor', 'criadoEm', 'atualizadoEm'];
const COLS_JSON = ['emergencia', 'arquivos'];

const MODULOS = {
  documentos: 'Documentos',
  saude: 'Saúde',
  notas: 'Notas e garantias',
  casa: 'Casa e veículos'
};
const ROTULO_VENC = {
  documentos: 'Validade',
  saude: 'Retorno / próxima dose',
  notas: 'Fim da garantia',
  casa: 'Vencimento'
};

/* ============================ SETUP ============================ */

function setup() {
  const props = PropertiesService.getScriptProperties();

  let pasta = null;
  const pastaId = props.getProperty('PASTA_ID');
  if (pastaId) { try { pasta = DriveApp.getFolderById(pastaId); if (pasta.isTrashed()) pasta = null; } catch (e) { pasta = null; } }
  if (!pasta) {
    pasta = DriveApp.createFolder(CONFIG.NOME_PASTA);
    props.setProperty('PASTA_ID', pasta.getId());
  }

  let ss = null;
  const planId = props.getProperty('PLANILHA_ID');
  if (planId) { try { ss = SpreadsheetApp.openById(planId); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create(CONFIG.NOME_PLANILHA);
    DriveApp.getFileById(ss.getId()).moveTo(pasta);
    props.setProperty('PLANILHA_ID', ss.getId());
  }

  prepararAba_(ss, ABA_PESSOAS, COLS_PESSOAS);
  prepararAba_(ss, ABA_REGISTROS, COLS_REGISTROS);
  ['Página1', 'Sheet1', 'Planilha1'].forEach(function (n) {
    const sh = ss.getSheetByName(n);
    if (sh && ss.getSheets().length > 2) ss.deleteSheet(sh);
  });

  if (!props.getProperty('SEGREDO_SESSAO')) {
    props.setProperty('SEGREDO_SESSAO', Utilities.getUuid() + Utilities.getUuid());
  }

  // Compartilha a pasta com os outros e-mails autorizados
  const dono = String(Session.getEffectiveUser().getEmail() || '').toLowerCase();
  emails_().forEach(function (em) {
    if (em === dono || em.indexOf('seu_email') === 0 || em.indexOf('email_da_') === 0) return;
    try { pasta.addEditor(em); } catch (err) { Logger.log('Não consegui compartilhar com ' + em + ': ' + err); }
  });

  Logger.log('Tudo pronto.');
  Logger.log('Pasta: ' + pasta.getUrl());
  Logger.log('Planilha: ' + ss.getUrl());
  testarConfiguracao();
}

function prepararAba_(ss, nome, cols) {
  let sh = ss.getSheetByName(nome);
  if (!sh) sh = ss.insertSheet(nome);
  if (sh.getMaxColumns() < cols.length) sh.insertColumnsAfter(sh.getMaxColumns(), cols.length - sh.getMaxColumns());
  sh.getRange(1, 1, 1, cols.length).setValues([cols])
    .setFontWeight('bold').setBackground('#24364F').setFontColor('#FFFFFF');
  sh.setFrozenRows(1);
  sh.getRange(1, 1, sh.getMaxRows(), cols.length).setNumberFormat('@');
}

function testarConfiguracao() {
  const props = PropertiesService.getScriptProperties();
  const avisos = [];
  if (CONFIG.GOOGLE_CLIENT_ID.indexOf('COLE_AQUI') === 0) avisos.push('Preencha GOOGLE_CLIENT_ID.');
  if (emails_().some(function (e) { return e.indexOf('seu_email') === 0 || e.indexOf('email_da_') === 0; })) avisos.push('Preencha EMAILS_AUTORIZADOS.');
  if (!props.getProperty('PASTA_ID') || !props.getProperty('PLANILHA_ID')) avisos.push('Rode a função setup().');
  Logger.log(avisos.length ? 'Pendências: ' + avisos.join(' ') : 'Configuração OK.');
}

/* ============================ HTTP ============================ */

function doGet() {
  const ok = !!PropertiesService.getScriptProperties().getProperty('PLANILHA_ID');
  return json_({ ok: true, app: 'Família Souza', configurado: ok });
}

function doPost(e) {
  let res;
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    res = rotear_(req);
  } catch (err) {
    res = { ok: false, erro: String((err && err.message) || err), codigo: (err && err.codigo) || 'ERRO' };
  }
  return json_(res);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function rotear_(req) {
  if (req.acao === 'login') return login_(req.idToken);
  const usuario = validarSessao_(req.sessao);
  switch (req.acao) {
    case 'carregar': return carregar_(usuario);
    case 'salvarPessoa': return salvarPessoa_(req.pessoa);
    case 'excluirPessoa': return excluirPessoa_(req.id);
    case 'salvarRegistro': return salvarRegistro_(req.registro, usuario);
    case 'excluirRegistro': return excluirRegistro_(req.id);
    case 'enviarArquivo': return enviarArquivo_(req);
    case 'baixarArquivo': return baixarArquivo_(req.fileId);
    case 'excluirArquivo': return excluirArquivo_(req.fileId);
    default: throw erro_('Ação inválida.');
  }
}

function erro_(msg, codigo) {
  const e = new Error(msg);
  e.codigo = codigo || 'ERRO';
  return e;
}

/* ============================ LOGIN ============================ */

function emails_() {
  return CONFIG.EMAILS_AUTORIZADOS.map(function (e) { return String(e).trim().toLowerCase(); }).filter(String);
}

function autorizado_(email) {
  return emails_().indexOf(String(email || '').toLowerCase()) >= 0;
}

function login_(idToken) {
  if (!idToken) throw erro_('Login do Google não recebido.', 'AUTH');
  const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken),
    { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw erro_('Não foi possível validar o login do Google. Tente de novo.', 'AUTH');
  const info = JSON.parse(r.getContentText());
  if (info.aud !== CONFIG.GOOGLE_CLIENT_ID) throw erro_('ID do cliente diferente do configurado no Apps Script.', 'AUTH');
  if (String(info.email_verified) !== 'true') throw erro_('E-mail do Google não verificado.', 'AUTH');
  const email = String(info.email).toLowerCase();
  if (!autorizado_(email)) throw erro_('A conta ' + email + ' não tem acesso a este app.', 'AUTH');
  const usuario = { email: email, nome: info.given_name || info.name || email, foto: info.picture || '' };
  return { ok: true, sessao: criarSessao_(usuario), usuario: usuario };
}

function segredo_() {
  const s = PropertiesService.getScriptProperties().getProperty('SEGREDO_SESSAO');
  if (!s) throw erro_('O Apps Script ainda não foi configurado. Rode a função setup().');
  return s;
}

function assinar_(texto) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(texto, segredo_()));
}

function criarSessao_(u) {
  const dados = { e: u.email, n: u.nome, f: u.foto, x: Date.now() + CONFIG.DIAS_SESSAO * 86400000 };
  const p = Utilities.base64EncodeWebSafe(JSON.stringify(dados), Utilities.Charset.UTF_8);
  return p + '.' + assinar_(p);
}

function validarSessao_(token) {
  if (!token || String(token).indexOf('.') < 0) throw erro_('Faça login novamente.', 'AUTH');
  const partes = String(token).split('.');
  if (assinar_(partes[0]) !== partes[1]) throw erro_('Sessão inválida. Faça login novamente.', 'AUTH');
  const dados = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(partes[0])).getDataAsString('UTF-8'));
  if (Date.now() > dados.x) throw erro_('Sessão expirada. Faça login novamente.', 'AUTH');
  if (!autorizado_(dados.e)) throw erro_('Acesso removido.', 'AUTH');
  return { email: dados.e, nome: dados.n, foto: dados.f };
}

/* ============================ DADOS ============================ */

function planilha_() {
  const id = PropertiesService.getScriptProperties().getProperty('PLANILHA_ID');
  if (!id) throw erro_('Rode a função setup() no Apps Script.');
  return SpreadsheetApp.openById(id);
}

function pastaRaiz_() {
  const id = PropertiesService.getScriptProperties().getProperty('PASTA_ID');
  if (!id) throw erro_('Rode a função setup() no Apps Script.');
  return DriveApp.getFolderById(id);
}

function aba_(nome) { return planilha_().getSheetByName(nome); }

function lerTabela_(sh) {
  const vals = sh.getDataRange().getValues();
  if (vals.length < 2) return [];
  const cab = vals[0].map(String);
  const tz = Session.getScriptTimeZone();
  return vals.slice(1).filter(function (l) { return l[0] !== '' && l[0] !== null; }).map(function (l) {
    const o = {};
    cab.forEach(function (c, i) {
      if (!c) return;
      let v = l[i];
      if (v instanceof Date) v = Utilities.formatDate(v, tz, 'yyyy-MM-dd');
      if (COLS_JSON.indexOf(c) >= 0) {
        const vazio = c === 'arquivos' ? [] : {};
        try { v = v ? JSON.parse(v) : vazio; } catch (e) { v = vazio; }
      } else if (c === 'essencial') {
        v = (v === true || String(v).toLowerCase() === 'true');
      } else {
        v = (v === null || v === undefined) ? '' : String(v);
      }
      o[c] = v;
    });
    return o;
  });
}

function upsert_(sh, obj) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const cab = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
    const linha = cab.map(function (c) {
      let v = obj[c];
      if (v === undefined || v === null) v = '';
      if (typeof v === 'object') v = JSON.stringify(v);
      return String(v);
    });
    const ult = sh.getLastRow();
    const ids = ult > 1 ? sh.getRange(2, 1, ult - 1, 1).getValues().map(function (r) { return String(r[0]); }) : [];
    const idx = ids.indexOf(String(obj.id));
    let linhaNum;
    if (idx >= 0) {
      linhaNum = idx + 2;
    } else {
      linhaNum = ult + 1;
      if (linhaNum > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 50);
    }
    const rg = sh.getRange(linhaNum, 1, 1, linha.length);
    rg.setNumberFormat('@');
    rg.setValues([linha]);
  } finally {
    lock.releaseLock();
  }
}

function removerLinha_(sh, id) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ult = sh.getLastRow();
    if (ult < 2) return false;
    const ids = sh.getRange(2, 1, ult - 1, 1).getValues().map(function (r) { return String(r[0]); });
    const idx = ids.indexOf(String(id));
    if (idx < 0) return false;
    sh.deleteRow(idx + 2);
    return true;
  } finally {
    lock.releaseLock();
  }
}

function novoId_() {
  return Utilities.getUuid().replace(/-/g, '').slice(0, 12);
}

function carregar_(u) {
  const ss = planilha_();
  return {
    ok: true,
    usuario: u,
    sessao: criarSessao_(u), // renova a sessão a cada sincronização
    pessoas: lerTabela_(ss.getSheetByName(ABA_PESSOAS)),
    registros: lerTabela_(ss.getSheetByName(ABA_REGISTROS)),
    links: { pasta: pastaRaiz_().getUrl(), planilha: ss.getUrl() },
    servidor: new Date().toISOString()
  };
}

/* ---------------- Pessoas ---------------- */

function salvarPessoa_(p) {
  if (!p || !String(p.nome || '').trim()) throw erro_('Informe o nome.');
  const agora = new Date().toISOString();
  p.id = p.id || novoId_();
  p.nome = String(p.nome).trim();
  p.criadoEm = p.criadoEm || agora;
  p.atualizadoEm = agora;
  p.emergencia = p.emergencia || {};
  upsert_(aba_(ABA_PESSOAS), p);
  // mantém o nome da pasta da pessoa atualizado
  const idPasta = PropertiesService.getScriptProperties().getProperty('PASTA_P_' + p.id);
  if (idPasta) { try { const f = DriveApp.getFolderById(idPasta); if (f.getName() !== p.nome) f.setName(p.nome); } catch (e) { } }
  return { ok: true, pessoa: p };
}

function excluirPessoa_(id) {
  const qtd = lerTabela_(aba_(ABA_REGISTROS)).filter(function (r) { return r.pessoaId === id; }).length;
  if (qtd) throw erro_('Essa pessoa tem ' + qtd + ' item(ns). Mova ou exclua os itens antes.');
  removerLinha_(aba_(ABA_PESSOAS), id);
  return { ok: true };
}

function nomePessoa_(id) {
  const p = lerTabela_(aba_(ABA_PESSOAS)).filter(function (x) { return x.id === id; })[0];
  return p ? p.nome : 'Sem nome';
}

/* ---------------- Registros ---------------- */

function salvarRegistro_(r, u) {
  if (!r || !String(r.titulo || '').trim()) throw erro_('Informe o título.');
  if (!MODULOS[r.modulo]) throw erro_('Categoria inválida.');
  const agora = new Date().toISOString();
  r.id = r.id || novoId_();
  r.titulo = String(r.titulo).trim();
  r.criadoEm = r.criadoEm || agora;
  r.criadoPor = r.criadoPor || u.email;
  r.atualizadoEm = agora;
  r.essencial = !!r.essencial;
  r.arquivos = Array.isArray(r.arquivos) ? r.arquivos : [];
  if (r.capa && String(r.capa).length > 45000) { r.capa = ''; r.capaId = ''; }
  organizarArquivos_(r);
  upsert_(aba_(ABA_REGISTROS), r);
  return { ok: true, registro: r };
}

function excluirRegistro_(id) {
  const r = lerTabela_(aba_(ABA_REGISTROS)).filter(function (x) { return x.id === id; })[0];
  if (r) {
    (r.arquivos || []).forEach(function (a) {
      try { const f = DriveApp.getFileById(a.id); if (dentroDaPasta_(f)) f.setTrashed(true); } catch (e) { }
    });
  }
  removerLinha_(aba_(ABA_REGISTROS), id);
  return { ok: true };
}

/* ============================ ARQUIVOS ============================ */

function pastaDestino_(pessoaId, modulo) {
  const props = PropertiesService.getScriptProperties();
  const chave = 'PASTA_P_' + (pessoaId || 'familia');
  const nomeP = pessoaId ? nomePessoa_(pessoaId) : 'Família (geral)';
  let pPasta = null;
  const id = props.getProperty(chave);
  if (id) { try { pPasta = DriveApp.getFolderById(id); if (pPasta.isTrashed()) pPasta = null; } catch (e) { pPasta = null; } }
  if (!pPasta) {
    pPasta = pastaRaiz_().createFolder(nomeP);
    props.setProperty(chave, pPasta.getId());
  }
  const nomeM = MODULOS[modulo] || 'Outros';
  const it = pPasta.getFoldersByName(nomeM);
  return it.hasNext() ? it.next() : pPasta.createFolder(nomeM);
}

function organizarArquivos_(r) {
  if (!r.arquivos.length) return;
  const destino = pastaDestino_(r.pessoaId, r.modulo);
  r.arquivos = r.arquivos.filter(function (a) {
    try {
      const f = DriveApp.getFileById(a.id);
      if (!dentroDaPasta_(f)) return false;
      const pais = f.getParents();
      const pai = pais.hasNext() ? pais.next() : null;
      if (!pai || pai.getId() !== destino.getId()) f.moveTo(destino);
      return true;
    } catch (e) {
      return false;
    }
  });
}

function dentroDaPasta_(f) {
  const raiz = PropertiesService.getScriptProperties().getProperty('PASTA_ID');
  let atuais = [f];
  for (let nivel = 0; nivel < 5; nivel++) {
    const proximos = [];
    for (let i = 0; i < atuais.length; i++) {
      const it = atuais[i].getParents();
      while (it.hasNext()) {
        const p = it.next();
        if (p.getId() === raiz) return true;
        proximos.push(p);
      }
    }
    if (!proximos.length) return false;
    atuais = proximos;
  }
  return false;
}

function limparNome_(n) {
  return String(n || 'arquivo').replace(/[\\/:*?"<>|#%]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) || 'arquivo';
}

function enviarArquivo_(req) {
  if (!req.dados) throw erro_('Arquivo vazio.');
  if (!MODULOS[req.modulo]) throw erro_('Categoria inválida.');
  const blob = Utilities.newBlob(Utilities.base64Decode(req.dados), req.mime || 'application/octet-stream', limparNome_(req.nome));
  const f = pastaDestino_(req.pessoaId || '', req.modulo).createFile(blob);
  return { ok: true, arquivo: { id: f.getId(), nome: f.getName(), mime: f.getMimeType(), tam: f.getSize() } };
}

function baixarArquivo_(fileId) {
  const f = DriveApp.getFileById(fileId);
  if (!dentroDaPasta_(f)) throw erro_('Arquivo fora da pasta do app.');
  const blob = f.getBlob();
  return { ok: true, nome: f.getName(), mime: blob.getContentType(), dados: Utilities.base64Encode(blob.getBytes()) };
}

function excluirArquivo_(fileId) {
  try {
    const f = DriveApp.getFileById(fileId);
    if (dentroDaPasta_(f)) f.setTrashed(true);
  } catch (e) { }
  return { ok: true };
}

/* ============================ AVISO SEMANAL ============================ */

function instalarAvisoSemanal() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'enviarAvisoVencimentos') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('enviarAvisoVencimentos').timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(7).create();
  Logger.log('Aviso semanal instalado (segundas, por volta das 7h).');
}

function enviarAvisoVencimentos() {
  const ss = planilha_();
  const nomes = {};
  lerTabela_(ss.getSheetByName(ABA_PESSOAS)).forEach(function (p) { nomes[p.id] = p.nome; });
  const tz = Session.getScriptTimeZone();
  const hojeTxt = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  const hoje = new Date(hojeTxt + 'T12:00:00Z').getTime();

  const itens = lerTabela_(ss.getSheetByName(ABA_REGISTROS))
    .filter(function (r) { return /^\d{4}-\d{2}-\d{2}$/.test(r.vencimento); })
    .map(function (r) {
      r.dias = Math.round((new Date(r.vencimento + 'T12:00:00Z').getTime() - hoje) / 86400000);
      return r;
    })
    .filter(function (r) { return r.dias >= -30 && r.dias <= CONFIG.DIAS_AVISO; })
    .sort(function (a, b) { return a.dias - b.dias; });

  if (!itens.length) return;

  const linhas = itens.map(function (r) {
    const venc = r.vencimento.split('-').reverse().join('/');
    let situacao, cor;
    if (r.dias < 0) { situacao = 'Venceu há ' + (-r.dias) + ' dia(s)'; cor = '#8A2E33'; }
    else if (r.dias === 0) { situacao = 'Vence hoje'; cor = '#8A2E33'; }
    else if (r.dias <= 30) { situacao = 'Faltam ' + r.dias + ' dia(s)'; cor = '#9C7433'; }
    else { situacao = 'Faltam ' + r.dias + ' dias'; cor = '#4F5E3A'; }
    return '<tr>' +
      '<td style="padding:10px;border-bottom:1px solid #eee"><b>' + esc_(r.titulo) + '</b><br>' +
      '<span style="color:#777;font-size:13px">' + esc_(MODULOS[r.modulo] || '') + ' · ' + esc_(nomes[r.pessoaId] || 'Família') + '</span></td>' +
      '<td style="padding:10px;border-bottom:1px solid #eee;font-size:13px">' + esc_(ROTULO_VENC[r.modulo] || 'Vencimento') + '<br><b>' + venc + '</b></td>' +
      '<td style="padding:10px;border-bottom:1px solid #eee;color:' + cor + ';font-weight:bold;font-size:13px">' + situacao + '</td>' +
      '</tr>';
  }).join('');

  const html = '<div style="font-family:Arial,sans-serif;max-width:620px;margin:auto;color:#2A2620">' +
    '<div style="background:#24364F;color:#fff;padding:18px 20px;border-radius:12px 12px 0 0">' +
    '<div style="font-size:20px;font-weight:bold;letter-spacing:1px">FAMÍLIA SOUZA</div>' +
    '<div style="font-size:14px;opacity:.85">Vencimentos dos próximos ' + CONFIG.DIAS_AVISO + ' dias</div></div>' +
    '<table style="width:100%;border-collapse:collapse;background:#FFFBF3">' + linhas + '</table>' +
    '<div style="padding:16px;text-align:center;background:#F4EAD8;border-radius:0 0 12px 12px">' +
    '<a href="' + CONFIG.URL_APP + '" style="background:#24364F;color:#fff;padding:10px 18px;border-radius:20px;text-decoration:none;font-weight:bold">Abrir o app</a>' +
    '</div></div>';

  MailApp.sendEmail({
    to: emails_().join(','),
    subject: 'Família Souza: ' + itens.length + ' vencimento(s) próximo(s)',
    htmlBody: html,
    name: 'App Família Souza'
  });
}

function esc_(s) {
  return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
}
