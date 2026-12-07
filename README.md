# PACIÊNCIA SALVADOR
Spider Solitaire em português com controle por voz ("Origem A5, destino B6").

## Rodar
`npm install` · `npm run dev` · `npm test` · `npm run build`

## Publicar (GitHub Pages)
Envie para o repositório `elimasramos25/paciencia-salvador` (branch `main`). Em Settings > Pages, escolha "GitHub Actions". Endereço: https://elimasramos25.github.io/paciencia-salvador/

## Estrutura
`src/engine` regras · `src/voice` interpretação e reconhecimento · `src/ui` interface · `tests` testes.

## Limitações
Voz usa a Web Speech API (Chrome/Edge/Android); no Chrome o áudio é processado pelo serviço do navegador. Android (Capacitor) e Windows (Electron) ficam para a próxima fase.
