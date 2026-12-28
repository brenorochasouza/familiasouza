/**
 * APP FAMÍLIA SOUZA - Backend (Google Apps Script)
 *
 * Banco de dados: planilha Google "Família Souza - Base de dados"
 * Arquivos: pasta "App Família Souza" no Google Drive, organizada por pessoa e categoria
 *
 * As configurações (e-mails, ID do cliente e endereço do app) ficam no arquivo Config.gs.
 * Para atualizar o app no futuro, basta substituir este Code.gs e publicar uma nova versão.
 */

/* ------------------------------------------------------------------ */

const ABA_PESSOAS = 'Pessoas';
const ABA_REGISTROS = 'Registros';
const ABA_EPISODIOS = 'Episodios';
const ABA_CRESC = 'Crescimento';
const COLS_PESSOAS = ['id', 'nome', 'nascimento', 'cor', 'emergencia', 'ordem', 'criadoEm', 'atualizadoEm'];
const COLS_REGISTROS = ['id', 'modulo', 'pessoaId', 'tipo', 'titulo', 'numero', 'data', 'vencimento', 'valor', 'local', 'obs',
  'essencial', 'arquivos', 'capa', 'capaId', 'criadoPor', 'criadoEm', 'atualizadoEm', 'km'];
const COLS_EPISODIOS = ['id', 'pessoaId', 'sintoma', 'inicio', 'fim', 'status', 'obs', 'diagnostico', 'eventos',
  'criadoPor', 'criadoEm', 'atualizadoEm'];
const COLS_CRESC = ['id', 'pessoaId', 'data', 'peso', 'altura', 'cabeca', 'imc', 'obs', 'criadoPor', 'criadoEm', 'atualizadoEm'];
const ABA_M_LISTAS = 'MercadoListas';
const ABA_M_ITENS = 'MercadoItens';
const COLS_M_LISTAS = ['id', 'nome', 'status', 'criadaEm', 'concluidaEm', 'mercado', 'valorTotal', 'arquivos', 'obs', 'criadoPor', 'atualizadoEm'];
const COLS_M_ITENS = ['id', 'listaId', 'nome', 'qtd', 'unidade', 'preco', 'comprado', 'compradoEm', 'ordem', 'criadoPor', 'criadoEm', 'atualizadoEm'];
const ABA_CONTAS = 'Contas';
const COLS_CONTAS = ['id', 'nome', 'vencimento', 'dia', 'repetir', 'valor', 'pago', 'pagoEm', 'serieId', 'proximaId', 'obs',
  'criadoPor', 'criadoEm', 'atualizadoEm'];
const ABA_P_MODELO = 'PraiaModelo';
const ABA_P_VIAGENS = 'PraiaViagens';
const ABA_P_ITENS = 'PraiaItens';
const COLS_P_MODELO = ['id', 'nome', 'quem', 'regra', 'qtd', 'ordem', 'criadoPor', 'criadoEm', 'atualizadoEm'];
const COLS_P_VIAGENS = ['id', 'titulo', 'ida', 'volta', 'dias', 'domingos', 'quem', 'status', 'concluidaEm', 'obs',
  'criadoPor', 'criadoEm', 'atualizadoEm'];
const COLS_P_ITENS = ['id', 'viagemId', 'nome', 'quem', 'qtd', 'marcado', 'ordem', 'modeloId', 'criadoPor', 'criadoEm', 'atualizadoEm'];
const ABA_MOMENTOS = 'Momentos';
const COLS_MOMENTOS = ['id', 'data', 'titulo', 'historia', 'local', 'pessoas', 'fotos', 'criadoPor', 'criadoEm', 'atualizadoEm'];
const ABA_ALIM = 'Alimentacao';
const COLS_ALIM = ['id', 'email', 'chave', 'dados', 'atualizadoEm'];
const COLS_JSON = ['emergencia', 'arquivos', 'eventos', 'pessoas', 'fotos'];
const COLS_BOOL = ['essencial', 'comprado', 'pago', 'marcado'];
const ESTRUTURA = {};
ESTRUTURA[ABA_PESSOAS] = COLS_PESSOAS;
ESTRUTURA[ABA_REGISTROS] = COLS_REGISTROS;
ESTRUTURA[ABA_EPISODIOS] = COLS_EPISODIOS;
ESTRUTURA[ABA_CRESC] = COLS_CRESC;
ESTRUTURA[ABA_M_LISTAS] = COLS_M_LISTAS;
ESTRUTURA[ABA_M_ITENS] = COLS_M_ITENS;
ESTRUTURA[ABA_CONTAS] = COLS_CONTAS;
ESTRUTURA[ABA_P_MODELO] = COLS_P_MODELO;
ESTRUTURA[ABA_P_VIAGENS] = COLS_P_VIAGENS;
ESTRUTURA[ABA_P_ITENS] = COLS_P_ITENS;
ESTRUTURA[ABA_MOMENTOS] = COLS_MOMENTOS;
ESTRUTURA[ABA_ALIM] = COLS_ALIM;

const MODULOS = {
  documentos: 'Documentos',
  saude: 'Saúde',
  notas: 'Notas e garantias',
  casa: 'Casa',
  carro: 'Carro',
  mercado: 'Mercado'
};
const ROTULO_VENC = {
  documentos: 'Validade',
  saude: 'Retorno / próxima dose',
  notas: 'Fim da garantia',
  casa: 'Vencimento / renovação',
  carro: 'Garantia / validade'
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

  Object.keys(ESTRUTURA).forEach(function (n) { prepararAba_(ss, n, ESTRUTURA[n]); });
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

// Cria abas ou colunas que faltarem (atualizações do app não exigem rodar o setup de novo)
function garantirEstrutura_(ss) {
  Object.keys(ESTRUTURA).forEach(function (n) {
    const cols = ESTRUTURA[n];
    const sh = ss.getSheetByName(n);
    if (!sh) { prepararAba_(ss, n, cols); return; }
    const larg = Math.max(sh.getLastColumn(), 1);
    const cab = sh.getRange(1, 1, 1, larg).getValues()[0].map(String);
    if (cols.some(function (c, i) { return cab[i] !== c; })) prepararAba_(ss, n, cols);
  });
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
    case 'salvarEpisodio': return salvarEpisodio_(req.episodio, usuario);
    case 'excluirEpisodio': return excluirEpisodio_(req.id);
    case 'salvarEvento': return salvarEvento_(req.episodioId, req.evento, usuario);
    case 'excluirEvento': return excluirEvento_(req.episodioId, req.eventoId);
    case 'salvarMedicao': return salvarMedicao_(req.medicao, usuario);
    case 'excluirMedicao': return excluirMedicao_(req.id);
    case 'salvarItensMercado': return salvarItensMercado_(req.itens, usuario);
    case 'excluirItensMercado': return excluirItensMercado_(req.ids);
    case 'criarListaMercado': return criarListaMercado_(req.lista, req.itens, usuario);
    case 'salvarListaMercado': return salvarListaMercado_(req.lista, usuario);
    case 'excluirListaMercado': return excluirListaMercado_(req.id);
    case 'salvarContas': return salvarContas_(req.contas, usuario);
    case 'excluirContas': return excluirContas_(req.ids);
    case 'salvarPraia': return salvarPraia_(req.tipo, req.lista, usuario);
    case 'excluirPraia': return excluirPraia_(req.tipo, req.ids);
    case 'enviarFoto': return enviarFoto_(req);
    case 'baixarFotos': return baixarFotos_(req.ids);
    case 'salvarMomento': return salvarMomento_(req.momento, req.removidas, usuario);
    case 'excluirMomento': return excluirMomento_(req.id);
    case 'carregarAlimentacao': return carregarAlim_(req.desde, usuario);
    case 'salvarAlimentacao': return salvarAlim_(req.ops, usuario);
    case 'apagarAlimentacao': return apagarAlim_(usuario);
    case 'salvarChaveIA': return salvarChaveIA_(req.chave);
    case 'iaAlimentacao': return iaAlim_(req);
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

function aba_(nome) {
  const ss = planilha_();
  let sh = ss.getSheetByName(nome);
  if (!sh && ESTRUTURA[nome]) { prepararAba_(ss, nome, ESTRUTURA[nome]); sh = ss.getSheetByName(nome); }
  return sh;
}

function lerTabela_(sh) {
  const vals = sh.getDataRange().getValues();
  if (vals.length < 2) return [];
  const cab = vals[0].map(String);
  return vals.slice(1).filter(function (l) { return l[0] !== '' && l[0] !== null; }).map(function (l) { return objetoDe_(cab, l); });
}

function objetoDe_(cab, l) {
  const tz = Session.getScriptTimeZone();
  const o = {};
  cab.forEach(function (c, i) {
    if (!c) return;
    let v = l[i];
    if (v instanceof Date) v = Utilities.formatDate(v, tz, 'yyyy-MM-dd');
    if (COLS_JSON.indexOf(c) >= 0) {
      const vazio = c === 'emergencia' ? {} : [];
      try { v = v ? JSON.parse(v) : vazio; } catch (e) { v = vazio; }
    } else if (COLS_BOOL.indexOf(c) >= 0) {
      v = (v === true || String(v).toLowerCase() === 'true');
    } else {
      v = (v === null || v === undefined) ? '' : String(v);
    }
    o[c] = v;
  });
  return o;
}

function cabecalho_(sh) { return sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String); }

function acharLinha_(sh, id) {
  const ult = sh.getLastRow();
  if (ult < 2) return -1;
  const ids = sh.getRange(2, 1, ult - 1, 1).getValues().map(function (r) { return String(r[0]); });
  const i = ids.indexOf(String(id));
  return i < 0 ? -1 : i + 2;
}

function lerLinha_(sh, linha) {
  const cab = cabecalho_(sh);
  return objetoDe_(cab, sh.getRange(linha, 1, 1, cab.length).getValues()[0]);
}

function celula_(v) {
  if (v === undefined || v === null) return '';
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

// Grava sem pegar a trava (quem chama já está dentro de uma)
function escreverLinha_(sh, obj) {
  const cab = cabecalho_(sh);
  const linha = cab.map(function (c) { return celula_(obj[c]); });
  let n = acharLinha_(sh, obj.id);
  if (n < 0) {
    n = sh.getLastRow() + 1;
    if (n > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 50);
  }
  const rg = sh.getRange(n, 1, 1, linha.length);
  rg.setNumberFormat('@');
  rg.setValues([linha]);
}

function upsert_(sh, obj) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { escreverLinha_(sh, obj); } finally { lock.releaseLock(); }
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
  garantirEstrutura_(ss);
  return {
    ok: true,
    usuario: u,
    sessao: criarSessao_(u), // renova a sessão a cada sincronização
    pessoas: lerTabela_(ss.getSheetByName(ABA_PESSOAS)),
    registros: lerTabela_(ss.getSheetByName(ABA_REGISTROS)),
    episodios: lerTabela_(ss.getSheetByName(ABA_EPISODIOS)),
    medicoes: lerTabela_(ss.getSheetByName(ABA_CRESC)),
    mercadoListas: lerTabela_(ss.getSheetByName(ABA_M_LISTAS)),
    mercadoItens: lerTabela_(ss.getSheetByName(ABA_M_ITENS)),
    contas: lerTabela_(ss.getSheetByName(ABA_CONTAS)),
    praiaModelo: lerTabela_(ss.getSheetByName(ABA_P_MODELO)),
    praiaViagens: lerTabela_(ss.getSheetByName(ABA_P_VIAGENS)),
    praiaItens: lerTabela_(ss.getSheetByName(ABA_P_ITENS)),
    momentos: lerTabela_(ss.getSheetByName(ABA_MOMENTOS)),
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
  const daPessoa = function (r) { return r.pessoaId === id; };
  const qtd = lerTabela_(aba_(ABA_REGISTROS)).filter(daPessoa).length +
    lerTabela_(aba_(ABA_EPISODIOS)).filter(daPessoa).length + lerTabela_(aba_(ABA_CRESC)).filter(daPessoa).length;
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
  r.arquivos = moverArquivos_(r.arquivos, r.pessoaId, r.modulo);
}

function moverArquivos_(lista, pessoaId, modulo) {
  if (!lista || !lista.length) return [];
  const destino = pastaDestino_(pessoaId, modulo);
  return lista.filter(function (a) {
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

function lixeira_(lista) {
  (lista || []).forEach(function (a) {
    try { const f = DriveApp.getFileById(a.id); if (dentroDaPasta_(f)) f.setTrashed(true); } catch (e) { }
  });
}

function excluirArquivo_(fileId) {
  try {
    const f = DriveApp.getFileById(fileId);
    if (dentroDaPasta_(f)) f.setTrashed(true);
  } catch (e) { }
  return { ok: true };
}

/* ============================ DIÁRIO DE SAÚDE ============================ */

function txt_(v, max) { return String(v == null ? '' : v).trim().slice(0, max || 500); }

function limparEvento_(ev) {
  ev = ev || {};
  return {
    id: txt_(ev.id, 40) || novoId_(),
    tipo: ev.tipo === 'hospital' ? 'hospital' : 'registro',
    dataHora: txt_(ev.dataHora, 16),
    temp: txt_(ev.temp, 6),
    remedio: txt_(ev.remedio, 80),
    dose: txt_(ev.dose, 60),
    intervalo: txt_(ev.intervalo, 6),
    obs: txt_(ev.obs, 600),
    local: txt_(ev.local, 120),
    medico: txt_(ev.medico, 120),
    orientacao: txt_(ev.orientacao, 1500),
    arquivos: (Array.isArray(ev.arquivos) ? ev.arquivos : []).map(function (a) {
      return { id: txt_(a.id, 80), nome: txt_(a.nome, 150), rotulo: txt_(a.rotulo, 80), mime: txt_(a.mime, 80), tam: Number(a.tam) || 0 };
    }),
    criadoPor: txt_(ev.criadoPor, 120),
    atualizadoEm: txt_(ev.atualizadoEm, 30)
  };
}

function ordenarEventos_(l) {
  return l.sort(function (a, b) { return String(a.dataHora).localeCompare(String(b.dataHora)); });
}

function salvarEpisodio_(ep, u) {
  if (!ep || !txt_(ep.sintoma)) throw erro_('Informe o sintoma.');
  if (!ep.pessoaId) throw erro_('Escolha a pessoa.');
  const sh = aba_(ABA_EPISODIOS);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const agora = new Date().toISOString();
    let atual = null;
    if (ep.id) { const l = acharLinha_(sh, ep.id); if (l > 0) atual = lerLinha_(sh, l); }
    const novo = {
      id: atual ? atual.id : novoId_(),
      pessoaId: txt_(ep.pessoaId, 40),
      sintoma: txt_(ep.sintoma, 80),
      inicio: txt_(ep.inicio, 16),
      fim: ep.status === 'encerrado' ? txt_(ep.fim, 16) : '',
      status: ep.status === 'encerrado' ? 'encerrado' : 'aberto',
      obs: txt_(ep.obs, 1500),
      diagnostico: txt_(ep.diagnostico, 1500),
      eventos: atual ? atual.eventos : ordenarEventos_((Array.isArray(ep.eventos) ? ep.eventos : []).map(function (e) {
        const x = limparEvento_(e); x.criadoPor = x.criadoPor || u.email; x.atualizadoEm = agora; return x;
      })),
      criadoPor: atual ? atual.criadoPor : u.email,
      criadoEm: atual ? atual.criadoEm : agora,
      atualizadoEm: agora
    };
    // mudou a pessoa: leva os documentos para a pasta certa
    if (atual && atual.pessoaId !== novo.pessoaId) {
      novo.eventos.forEach(function (e) { e.arquivos = moverArquivos_(e.arquivos, novo.pessoaId, 'saude'); });
    }
    escreverLinha_(sh, novo);
    return { ok: true, episodio: novo };
  } finally {
    lock.releaseLock();
  }
}

function excluirEpisodio_(id) {
  const sh = aba_(ABA_EPISODIOS);
  const l = acharLinha_(sh, id);
  if (l > 0) {
    const ep = lerLinha_(sh, l);
    (ep.eventos || []).forEach(function (e) { lixeira_(e.arquivos); });
    removerLinha_(sh, id);
  }
  return { ok: true };
}

function salvarEvento_(episodioId, ev, u) {
  const sh = aba_(ABA_EPISODIOS);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const l = acharLinha_(sh, episodioId);
    if (l < 0) throw erro_('Episódio não encontrado. Sincronize o app.');
    const ep = lerLinha_(sh, l);
    const agora = new Date().toISOString();
    const e = limparEvento_(ev);
    e.criadoPor = e.criadoPor || u.email;
    e.atualizadoEm = agora;
    e.arquivos = moverArquivos_(e.arquivos, ep.pessoaId, 'saude');
    const i = ep.eventos.findIndex(function (x) { return x.id === e.id; });
    if (i >= 0) {
      lixeira_((ep.eventos[i].arquivos || []).filter(function (a) { return !e.arquivos.some(function (b) { return b.id === a.id; }); }));
      ep.eventos[i] = e;
    } else {
      ep.eventos.push(e);
    }
    ordenarEventos_(ep.eventos);
    if (JSON.stringify(ep.eventos).length > 45000) throw erro_('Este episódio chegou ao limite de registros. Encerre e abra um novo.');
    ep.atualizadoEm = agora;
    escreverLinha_(sh, ep);
    return { ok: true, episodio: ep };
  } finally {
    lock.releaseLock();
  }
}

function excluirEvento_(episodioId, eventoId) {
  const sh = aba_(ABA_EPISODIOS);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const l = acharLinha_(sh, episodioId);
    if (l < 0) throw erro_('Episódio não encontrado.');
    const ep = lerLinha_(sh, l);
    const ev = ep.eventos.filter(function (x) { return x.id === eventoId; })[0];
    if (ev) lixeira_(ev.arquivos);
    ep.eventos = ep.eventos.filter(function (x) { return x.id !== eventoId; });
    ep.atualizadoEm = new Date().toISOString();
    escreverLinha_(sh, ep);
    return { ok: true, episodio: ep };
  } finally {
    lock.releaseLock();
  }
}

/* ============================ CRESCIMENTO ============================ */

function num_(v) {
  const n = parseFloat(String(v == null ? '' : v).replace(',', '.'));
  return isNaN(n) ? '' : String(n);
}

function salvarMedicao_(m, u) {
  if (!m || !m.pessoaId) throw erro_('Escolha a pessoa.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(m.data || ''))) throw erro_('Informe a data.');
  const peso = num_(m.peso), altura = num_(m.altura), cabeca = num_(m.cabeca);
  if (!peso && !altura && !cabeca) throw erro_('Preencha pelo menos uma medida.');
  const agora = new Date().toISOString();
  const imc = (peso && altura) ? (Number(peso) / Math.pow(Number(altura) / 100, 2)).toFixed(1) : '';
  const o = {
    id: m.id || novoId_(), pessoaId: txt_(m.pessoaId, 40), data: m.data, peso: peso, altura: altura, cabeca: cabeca, imc: imc,
    obs: txt_(m.obs, 500), criadoPor: m.criadoPor || u.email, criadoEm: m.criadoEm || agora, atualizadoEm: agora
  };
  upsert_(aba_(ABA_CRESC), o);
  return { ok: true, medicao: o };
}

function excluirMedicao_(id) {
  removerLinha_(aba_(ABA_CRESC), id);
  return { ok: true };
}

/* ============================ MERCADO ============================ */

function idsDaAba_(sh) {
  const ult = sh.getLastRow();
  return ult > 1 ? sh.getRange(2, 1, ult - 1, 1).getValues().map(function (r) { return String(r[0]); }) : [];
}

function limparItemM_(it, u, agora) {
  it = it || {};
  return {
    id: txt_(it.id, 40) || novoId_(),
    listaId: txt_(it.listaId, 40),
    nome: txt_(it.nome, 80),
    qtd: num_(it.qtd) || '1',
    unidade: txt_(it.unidade, 6) || 'un',
    preco: num_(it.preco),
    comprado: it.comprado === true || String(it.comprado) === 'true',
    compradoEm: txt_(it.compradoEm, 16),
    ordem: txt_(it.ordem, 20),
    criadoPor: txt_(it.criadoPor, 120) || u.email,
    criadoEm: txt_(it.criadoEm, 30) || agora,
    atualizadoEm: agora
  };
}

function salvarItensMercado_(itens, u) {
  if (!Array.isArray(itens) || !itens.length) return { ok: true, itens: [] };
  const sh = aba_(ABA_M_ITENS);
  const listas = idsDaAba_(aba_(ABA_M_LISTAS));
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const cab = cabecalho_(sh);
    const ids = idsDaAba_(sh);
    const agora = new Date().toISOString();
    const novos = [], saida = [];
    itens.forEach(function (bruto) {
      const o = limparItemM_(bruto, u, agora);
      if (!o.nome) return;
      if (o.listaId !== 'padrao' && listas.indexOf(o.listaId) < 0) return; // lista apagada
      const linha = cab.map(function (c) { return celula_(o[c]); });
      const i = ids.indexOf(o.id);
      if (i >= 0) {
        const rg = sh.getRange(i + 2, 1, 1, linha.length); rg.setNumberFormat('@'); rg.setValues([linha]);
      } else {
        novos.push(linha);
      }
      saida.push(o);
    });
    if (novos.length) {
      const ini = sh.getLastRow() + 1;
      const falta = ini + novos.length - 1 - sh.getMaxRows();
      if (falta > 0) sh.insertRowsAfter(sh.getMaxRows(), falta + 50);
      const rg = sh.getRange(ini, 1, novos.length, cab.length); rg.setNumberFormat('@'); rg.setValues(novos);
    }
    return { ok: true, itens: saida };
  } finally {
    lock.releaseLock();
  }
}

function excluirLinhasOnde_(sh, teste) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const vals = sh.getDataRange().getValues();
    if (vals.length < 2) return 0;
    const cab = vals[0].map(String);
    let n = 0;
    for (let i = vals.length - 1; i >= 1; i--) {
      if (teste(objetoDe_(cab, vals[i]))) { sh.deleteRow(i + 1); n++; }
    }
    return n;
  } finally {
    lock.releaseLock();
  }
}

function excluirItensMercado_(ids) {
  ids = (ids || []).map(String);
  if (ids.length) excluirLinhasOnde_(aba_(ABA_M_ITENS), function (o) { return ids.indexOf(o.id) >= 0; });
  return { ok: true };
}

function criarListaMercado_(lista, itens, u) {
  lista = lista || {};
  const agora = new Date().toISOString();
  const l = {
    id: txt_(lista.id, 40) || novoId_(), nome: txt_(lista.nome, 60) || 'Compra', status: 'aberta',
    criadaEm: txt_(lista.criadaEm, 16), concluidaEm: '', mercado: '', valorTotal: '', arquivos: [], obs: '',
    criadoPor: u.email, atualizadoEm: agora
  };
  upsert_(aba_(ABA_M_LISTAS), l);
  const r = salvarItensMercado_((itens || []).map(function (i) { i.listaId = l.id; return i; }), u);
  return { ok: true, lista: l, itens: r.itens };
}

function salvarListaMercado_(lista, u) {
  if (!lista || !lista.id) throw erro_('Lista inválida.');
  const sh = aba_(ABA_M_LISTAS);
  const l0 = acharLinha_(sh, lista.id);
  if (l0 < 0) throw erro_('Lista não encontrada. Sincronize o app.');
  const atual = lerLinha_(sh, l0);
  const arquivos = moverArquivos_(Array.isArray(lista.arquivos) ? lista.arquivos : [], '', 'mercado');
  lixeira_((atual.arquivos || []).filter(function (a) { return !arquivos.some(function (b) { return b.id === a.id; }); }));
  const l = {
    id: atual.id, nome: txt_(lista.nome, 60) || atual.nome, status: lista.status === 'concluida' ? 'concluida' : 'aberta',
    criadaEm: atual.criadaEm, concluidaEm: lista.status === 'concluida' ? txt_(lista.concluidaEm, 10) : '',
    mercado: txt_(lista.mercado, 80), valorTotal: num_(lista.valorTotal), arquivos: arquivos, obs: txt_(lista.obs, 500),
    criadoPor: atual.criadoPor, atualizadoEm: new Date().toISOString()
  };
  upsert_(sh, l);
  return { ok: true, lista: l };
}

function excluirListaMercado_(id) {
  const sh = aba_(ABA_M_LISTAS);
  const l = acharLinha_(sh, id);
  if (l > 0) lixeira_(lerLinha_(sh, l).arquivos);
  excluirLinhasOnde_(aba_(ABA_M_ITENS), function (o) { return o.listaId === id; });
  removerLinha_(sh, id);
  return { ok: true };
}

/* ============================ CONTAS A PAGAR ============================ */

// Grava vários registros de uma vez (atualiza os existentes e acrescenta os novos)
function gravarLote_(sh, objs) {
  const cab = cabecalho_(sh);
  const ids = idsDaAba_(sh);
  const novos = [];
  objs.forEach(function (o) {
    const linha = cab.map(function (c) { return celula_(o[c]); });
    const i = ids.indexOf(String(o.id));
    if (i >= 0) { const rg = sh.getRange(i + 2, 1, 1, linha.length); rg.setNumberFormat('@'); rg.setValues([linha]); }
    else { novos.push(linha); ids.push(String(o.id)); }
  });
  if (novos.length) {
    const ini = sh.getLastRow() + 1;
    const falta = ini + novos.length - 1 - sh.getMaxRows();
    if (falta > 0) sh.insertRowsAfter(sh.getMaxRows(), falta + 50);
    const rg = sh.getRange(ini, 1, novos.length, cab.length); rg.setNumberFormat('@'); rg.setValues(novos);
  }
}

function salvarContas_(contas, u) {
  if (!Array.isArray(contas) || !contas.length) return { ok: true, contas: [] };
  const agora = new Date().toISOString();
  const limpas = contas.map(function (c) {
    c = c || {};
    return {
      id: txt_(c.id, 40) || novoId_(),
      nome: txt_(c.nome, 80),
      vencimento: /^\d{4}-\d{2}-\d{2}$/.test(String(c.vencimento || '')) ? c.vencimento : '',
      dia: txt_(c.dia, 2),
      repetir: c.repetir === 'mensal' ? 'mensal' : '',
      valor: num_(c.valor),
      pago: c.pago === true || String(c.pago) === 'true',
      pagoEm: txt_(c.pagoEm, 16),
      serieId: txt_(c.serieId, 40),
      proximaId: txt_(c.proximaId, 40),
      obs: txt_(c.obs, 300),
      criadoPor: txt_(c.criadoPor, 120) || u.email,
      criadoEm: txt_(c.criadoEm, 30) || agora,
      atualizadoEm: agora
    };
  }).filter(function (c) { return c.nome && c.vencimento; });
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try { gravarLote_(aba_(ABA_CONTAS), limpas); } finally { lock.releaseLock(); }
  return { ok: true, contas: limpas };
}

function excluirContas_(ids) {
  ids = (ids || []).map(String);
  if (ids.length) excluirLinhasOnde_(aba_(ABA_CONTAS), function (o) { return ids.indexOf(o.id) >= 0; });
  return { ok: true };
}

/* ============================ CASA DE PRAIA ============================ */

const REGRAS_PRAIA = ['viagem', 'dia', 'noite', 'cada2', 'domingo', 'sedomingo'];
const ISO_ = function (v) { return /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : ''; };
const PRAIA = {
  modelo: {
    aba: ABA_P_MODELO,
    limpar: function (o) {
      return { nome: txt_(o.nome, 80), quem: txt_(o.quem, 40) || 'geral', regra: REGRAS_PRAIA.indexOf(o.regra) >= 0 ? o.regra : 'viagem',
        qtd: num_(o.qtd) || '1', ordem: txt_(o.ordem, 20) };
    },
    valido: function (o) { return !!o.nome; }
  },
  viagens: {
    aba: ABA_P_VIAGENS,
    limpar: function (o) {
      return { titulo: txt_(o.titulo, 80), ida: ISO_(o.ida), volta: ISO_(o.volta), dias: num_(o.dias), domingos: num_(o.domingos),
        quem: txt_(o.quem, 500), status: o.status === 'concluida' ? 'concluida' : 'aberta', concluidaEm: ISO_(o.concluidaEm), obs: txt_(o.obs, 500) };
    },
    valido: function (o) { return !!o.ida; }
  },
  itens: {
    aba: ABA_P_ITENS,
    limpar: function (o) {
      return { viagemId: txt_(o.viagemId, 40), nome: txt_(o.nome, 80), quem: txt_(o.quem, 40) || 'geral', qtd: num_(o.qtd) || '1',
        marcado: o.marcado === true || String(o.marcado) === 'true', ordem: txt_(o.ordem, 20), modeloId: txt_(o.modeloId, 44) };
    },
    valido: function (o) { return !!(o.nome && o.viagemId); }
  }
};

function salvarPraia_(tipo, lista, u) {
  const t = PRAIA[tipo];
  if (!t) throw erro_('Tipo inválido.');
  if (!Array.isArray(lista) || !lista.length) return { ok: true, lista: [] };
  const agora = new Date().toISOString();
  const limpas = lista.map(function (o) {
    o = o || {};
    const l = t.limpar(o);
    l.id = txt_(o.id, 40) || novoId_();
    l.criadoPor = txt_(o.criadoPor, 120) || u.email;
    l.criadoEm = txt_(o.criadoEm, 30) || agora;
    l.atualizadoEm = agora;
    return l;
  }).filter(t.valido);
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try { gravarLote_(aba_(t.aba), limpas); } finally { lock.releaseLock(); }
  return { ok: true, lista: limpas };
}

function excluirPraia_(tipo, ids) {
  const t = PRAIA[tipo];
  if (!t) throw erro_('Tipo inválido.');
  ids = (ids || []).map(String);
  if (!ids.length) return { ok: true };
  excluirLinhasOnde_(aba_(t.aba), function (o) { return ids.indexOf(o.id) >= 0; });
  if (tipo === 'viagens') excluirLinhasOnde_(aba_(ABA_P_ITENS), function (o) { return ids.indexOf(o.viagemId) >= 0; });
  return { ok: true };
}

/* ============================ MOMENTOS ============================ */
// Foto original: App Família Souza / Momentos / ano
// Versão leve (a que aparece no app): App Família Souza / Momentos / Versões leves (usadas pelo app)

function pastaFixa_(pai, nome, chave) {
  const props = PropertiesService.getScriptProperties();
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const id = props.getProperty(chave);
    if (id) { try { const p = DriveApp.getFolderById(id); if (!p.isTrashed()) return p; } catch (e) { } }
    const it = pai.getFoldersByName(nome);
    const nova = it.hasNext() ? it.next() : pai.createFolder(nome);
    props.setProperty(chave, nova.getId());
    return nova;
  } finally { lock.releaseLock(); }
}
function pastaMomentos_() { return pastaFixa_(pastaRaiz_(), 'Momentos', 'PASTA_MOMENTOS'); }
function pastaLeves_() { return pastaFixa_(pastaMomentos_(), 'Versões leves (usadas pelo app)', 'PASTA_LEVES'); }
function pastaAno_(data) {
  const ano = ISO_(data) ? String(data).slice(0, 4) : 'Sem data';
  return pastaFixa_(pastaMomentos_(), ano, 'PASTA_MOM_' + ano);
}

function enviarFoto_(req) {
  if (!req.dados || !req.leve) throw erro_('Foto vazia.');
  if (!/^image\//.test(String(req.mime || ''))) throw erro_('Só é possível enviar fotos.');
  const nome = limparNome_(req.nome);
  const orig = pastaAno_(req.data).createFile(Utilities.newBlob(Utilities.base64Decode(req.dados), req.mime, nome));
  try {
    const leve = pastaLeves_().createFile(Utilities.newBlob(Utilities.base64Decode(req.leve), 'image/jpeg', nome.replace(/\.[a-z0-9]{2,5}$/i, '') + ' (leve).jpg'));
    return { ok: true, foto: { id: orig.getId(), leveId: leve.getId(), nome: orig.getName(), mime: req.mime, tam: orig.getSize(), w: Number(req.w) || 0, h: Number(req.h) || 0 } };
  } catch (e) {
    orig.setTrashed(true);
    throw e;
  }
}

function baixarFotos_(ids) {
  const leves = PropertiesService.getScriptProperties().getProperty('PASTA_LEVES');
  const fotos = {};
  (ids || []).slice(0, 8).forEach(function (id) {
    try {
      const f = DriveApp.getFileById(String(id));
      const pais = f.getParents();
      const direto = pais.hasNext() && pais.next().getId() === leves;
      if (f.isTrashed() || (!direto && !dentroDaPasta_(f))) return;
      fotos[id] = Utilities.base64Encode(f.getBlob().getBytes());
    } catch (e) { }
  });
  return { ok: true, fotos: fotos };
}

function limparFoto_(f) {
  return { id: txt_(f.id, 80), leveId: txt_(f.leveId, 80), nome: txt_(f.nome, 130), mime: txt_(f.mime, 40), tam: Number(f.tam) || 0, w: Number(f.w) || 0, h: Number(f.h) || 0 };
}
function lixeiraFotos_(l) {
  lixeira_((l || []).reduce(function (t, f) { return t.concat([{ id: f.id }, { id: f.leveId }]); }, []));
}

function salvarMomento_(m, removidas, u) {
  if (!m) throw erro_('Momento vazio.');
  if (!ISO_(m.data)) throw erro_('Informe a data.');
  const titulo = txt_(m.titulo, 120), historia = txt_(m.historia, 20000);
  if (!titulo) throw erro_('Dê um título ao momento.');
  removidas = (removidas || []).map(String);
  const agora = new Date().toISOString();
  let descartadas = [], o = null, antes = null;
  const sh = aba_(ABA_MOMENTOS);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const linha = m.id ? acharLinha_(sh, m.id) : -1;
    antes = linha > 0 ? lerLinha_(sh, linha) : null;
    if (m.id && !antes) throw erro_('Este momento foi excluído em outro celular.');
    const fotos = (m.fotos || []).map(limparFoto_).filter(function (f) { return f.id && f.leveId && removidas.indexOf(f.id) < 0; });
    // fotos que outra pessoa acrescentou enquanto este celular editava continuam no momento
    (antes ? antes.fotos : []).forEach(function (f) {
      if (removidas.indexOf(f.id) >= 0) descartadas.push(f);
      else if (!fotos.some(function (x) { return x.id === f.id; })) fotos.push(f);
    });
    o = {
      id: antes ? antes.id : novoId_(), data: m.data, titulo: titulo, historia: historia, local: txt_(m.local, 120),
      pessoas: (m.pessoas || []).map(function (x) { return txt_(x, 40); }).filter(String), fotos: fotos,
      criadoPor: antes ? antes.criadoPor : u.email, criadoEm: antes ? antes.criadoEm : agora, atualizadoEm: agora
    };
    if (JSON.stringify(o.fotos).length > 49000) throw erro_('São fotos demais em um momento só. Divida em dois.');
    escreverLinha_(sh, o);
  } finally { lock.releaseLock(); }
  lixeiraFotos_(descartadas);
  if (antes && String(antes.data).slice(0, 4) !== o.data.slice(0, 4)) {
    const destino = pastaAno_(o.data);
    o.fotos.forEach(function (f) { try { const a = DriveApp.getFileById(f.id); if (dentroDaPasta_(a)) a.moveTo(destino); } catch (e) { } });
  }
  return { ok: true, momento: o };
}

function excluirMomento_(id) {
  const sh = aba_(ABA_MOMENTOS);
  const l = acharLinha_(sh, id);
  if (l > 0) {
    const m = lerLinha_(sh, l);
    removerLinha_(sh, id);
    lixeiraFotos_(m.fotos);
  }
  return { ok: true };
}

/* ============================ ALIMENTAÇÃO ============================ */
// Um documento por linha (perfil, pesos, leitura e um por dia). Cada pessoa só recebe os próprios dados.

function chaveAlim_(c) { return /^(perfil|pesos|leitura|dias\/\d{4}-\d{2}-\d{2})$/.test(String(c || '')) ? String(c) : ''; }
function ehObj_(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
function juntar_(a, b) {
  const o = {};
  if (ehObj_(a)) Object.keys(a).forEach(function (k) { o[k] = a[k]; });
  Object.keys(b || {}).forEach(function (k) { o[k] = ehObj_(b[k]) ? juntar_(o[k], b[k]) : b[k]; });
  return o;
}
function lerJson_(t) { try { return JSON.parse(t) || {}; } catch (e) { return {}; } }

function carregarAlim_(desde, u) {
  desde = ISO_(desde) || '0000-00-00';
  const docs = {};
  lerTabela_(aba_(ABA_ALIM)).forEach(function (o) {
    if (o.email !== u.email || !chaveAlim_(o.chave) || o.dados === '{}') return;
    if (o.chave.indexOf('dias/') === 0 && o.chave.slice(5) < desde) return;
    docs[o.chave] = lerJson_(o.dados);
  });
  return { ok: true, docs: docs, ia: !!PropertiesService.getScriptProperties().getProperty('CHAVE_IA'), sessao: criarSessao_(u) };
}

function salvarAlim_(ops, u) {
  const agora = new Date().toISOString();
  ops = (Array.isArray(ops) ? ops : []).slice(0, 200).filter(function (o) { return o && chaveAlim_(o.c); });
  if (!ops.length) return { ok: true };
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const sh = aba_(ABA_ALIM), atuais = {};
    lerTabela_(sh).forEach(function (o) { if (o.email === u.email) atuais[o.chave] = lerJson_(o.dados); });
    ops.forEach(function (o) { atuais[o.c] = juntar_(o.x ? {} : atuais[o.c], ehObj_(o.p) ? o.p : {}); });
    const feitas = {};
    gravarLote_(sh, ops.filter(function (o) { return feitas[o.c] ? false : (feitas[o.c] = true); }).map(function (o) {
      return { id: u.email + '|' + o.c, email: u.email, chave: o.c, dados: caberAlim_(atuais[o.c]), atualizadoEm: agora };
    }));
  } finally { lock.releaseLock(); }
  return { ok: true };
}

// Uma célula aceita até 50 mil caracteres: se um dia passar disso, saem as conversas mais antigas (as refeições ficam)
function caberAlim_(d) {
  let t = JSON.stringify(d);
  if (t.length < 45000 || !ehObj_(d.r)) return t;
  Object.keys(d.r).filter(function (k) { return !d.r[k] || d.r[k].tipo === 'conv'; })
    .sort(function (a, b) { return String((d.r[a] || {}).t || '').localeCompare(String((d.r[b] || {}).t || '')); })
    .some(function (k) { delete d.r[k]; t = JSON.stringify(d); return t.length < 45000; });
  return t;
}

function apagarAlim_(u) {
  excluirLinhasOnde_(aba_(ABA_ALIM), function (o) { return o.email === u.email; });
  return { ok: true };
}

/* IA: aceita chave do Gemini (Google) ou do Claude (Anthropic, começa com sk-ant-). Fica guardada só aqui no Apps Script. */
const MODELOS_GEMINI = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
const MODELO_CLAUDE = 'claude-haiku-5-5';

function salvarChaveIA_(chave) {
  chave = String(chave || '').trim();
  if (!/^[\w.\-]{20,300}$/.test(chave)) throw erro_('Essa chave parece incompleta. Copie e cole de novo.');
  try { chamarIA_(chave, 'Responda apenas: ok', '', false); } catch (e) {
    if (e.codigo === 'IA_CHAVE') throw erro_('Essa chave não foi aceita. Confira se copiou inteira.');
    if (e.codigo !== 'IA_LIMITE') throw erro_('Não consegui testar a chave agora. Tente de novo em um minuto.');
  }
  PropertiesService.getScriptProperties().setProperty('CHAVE_IA', chave);
  return { ok: true };
}

function iaAlim_(req) {
  const chave = PropertiesService.getScriptProperties().getProperty('CHAVE_IA');
  if (!chave) throw erro_('A IA ainda não foi ligada.', 'IA_CHAVE');
  const texto = String(req.texto || '').slice(0, 80000), img = String(req.imagem || '');
  if (!texto) throw erro_('Mensagem vazia.');
  if (img.length > 4000000) throw erro_('Foto muito grande.');
  return { ok: true, texto: chamarIA_(chave, texto, img, req.json === true) };
}

function chamarIA_(chave, texto, img, json) {
  const pedir = function (url, cab, corpo) {
    let r;
    try {
      r = UrlFetchApp.fetch(url, { method: 'post', contentType: 'application/json', headers: cab, payload: JSON.stringify(corpo), muteHttpExceptions: true });
    } catch (e) { return { n: 0, j: {} }; }
    return { n: r.getResponseCode(), j: lerJson_(r.getContentText()) };
  };
  const conferir = function (x) {
    const m = JSON.stringify(x.j.error || '');
    if (x.n === 401 || x.n === 403 || (x.n === 400 && /api.?key/i.test(m))) throw erro_('Chave da IA não aceita.', 'IA_CHAVE');
    if (x.n === 429 || x.n === 402) return 'IA_LIMITE';
    return x.n === 200 ? '' : 'IA_ERRO';
  };
  if (chave.indexOf('sk-ant-') === 0) {
    const cont = [{ type: 'text', text: texto }];
    if (img) cont.unshift({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: img } });
    const x = pedir('https://api.anthropic.com/v1/messages', { 'x-api-key': chave, 'anthropic-version': '2023-06-01' },
      { model: MODELO_CLAUDE, max_tokens: 4000, messages: [{ role: 'user', content: cont }] });
    const cod = conferir(x);
    if (cod) throw erro_('A IA não respondeu (' + x.n + ').', cod);
    const t = (x.j.content || []).filter(function (c) { return c.type === 'text'; }).map(function (c) { return c.text; }).join('');
    if (!t) throw erro_('A IA não respondeu a isso.', 'IA_RECUSA');
    return t;
  }
  const partes = [{ text: texto }];
  if (img) partes.unshift({ inline_data: { mime_type: 'image/jpeg', data: img } });
  let falha = 'IA_ERRO', n = 0;
  for (let i = 0; i < MODELOS_GEMINI.length; i++) {
    const x = pedir('https://generativelanguage.googleapis.com/v1beta/models/' + MODELOS_GEMINI[i] + ':generateContent', { 'x-goog-api-key': chave },
      { contents: [{ role: 'user', parts: partes }], generationConfig: json ? { responseMimeType: 'application/json' } : {} });
    n = x.n; falha = conferir(x);
    if (falha) continue; // limite ou instabilidade: tenta o modelo mais leve
    const c = (x.j.candidates || [])[0] || {};
    const t = ((c.content || {}).parts || []).filter(function (p) { return p.text && !p.thought; }).map(function (p) { return p.text; }).join('');
    if (!t) throw erro_('A IA não respondeu a isso.', 'IA_RECUSA');
    return t;
  }
  throw erro_('A IA não respondeu (' + n + ').', falha);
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
