/* Lista de jogos, usada na página dos jogos e no módulo Jogos do app da família.
   Para entrar um jogo novo: criar a pasta dele, com index.html e capa.webp, e somar um item aqui.
   letras = tamanho do código da sala; é por ele que a página sabe para qual jogo mandar o celular. */
const JOGOS = [
  { pasta: 'o-assalto', nome: 'O Assalto', letras: 4, gente: '2 jogadores', tela: 'TV e 2 celulares', frase: 'Um rouba, o outro guia. Só dá certo conversando.', fundo: '#E8452C', lado: '#A82A1A' },
  { pasta: 'hit-stay', nome: 'Hit, Stay', letras: 5, gente: '2 a 6 jogadores', tela: 'só celulares ou com TV', frase: 'Cartas, aposta e blefe. Chegue perto do limite sem passar.', fundo: '#17348F', lado: '#0C1F5C' }
];
