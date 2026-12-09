/**
 * APP FAMÍLIA SOUZA - Configuração
 * Este arquivo fica separado do Code.gs para que as próximas atualizações
 * do app só precisem trocar o Code.gs, sem mexer nos e-mails.
 */

const CONFIG = {
  // Contas Google que podem entrar no app
  EMAILS_AUTORIZADOS: [
    'SEU_EMAIL@gmail.com',
    'EMAIL_DA_BARBARA@gmail.com'
  ],

  // ID do cliente OAuth criado no Google Cloud (o mesmo do config.js)
  GOOGLE_CLIENT_ID: '116110484346-a65b8p9m1rpfvmp6c9ubv768ql5420o9.apps.googleusercontent.com',

  // Endereço do app no GitHub Pages (usado no link do e-mail semanal)
  URL_APP: 'https://brenorochasouza.github.io/familiasouza/',

  NOME_PASTA: 'App Família Souza',
  NOME_PLANILHA: 'Família Souza - Base de dados',
  DIAS_SESSAO: 30,     // tempo que o login fica salvo no celular
  DIAS_AVISO: 60       // antecedência dos avisos de vencimento
};
