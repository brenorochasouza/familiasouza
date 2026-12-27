# Jogos

Jogos para TV e celular, abertos pelo módulo Jogos do app da família ou direto pelo endereço desta pasta, sem login.

Os jogos não usam o Google Drive nem o Apps Script. A TV (ou o celular que criou a mesa) guarda a partida, e os aparelhos conversam entre si: direto pelo Wi-Fi quando dá, ou por retransmissores públicos com as mensagens cifradas.

- `index.html` e `jogos.js`: página e lista de jogos.
- `base/`: o que os jogos dividem (ligação entre aparelhos, QR Code, fontes).
- `o-assalto/`: O Assalto, para 2 jogadores.
- `hit-stay/`: Hit, Stay, de 2 a 6 jogadores.

## Para somar um jogo

1. Criar a pasta do jogo com `index.html` e `capa.webp`.
2. Somar um item em `jogos.js`. Ele aparece sozinho no app e na página dos jogos.
3. Usar um tamanho de código de sala que nenhum outro jogo use. É por ele que o app manda o celular para o jogo certo (O Assalto usa 4 letras, Hit, Stay usa 5).

Fontes: Londrina Solid e Figtree (licença SIL OFL). QR Code: Kazuhiko Arase (licença MIT).
