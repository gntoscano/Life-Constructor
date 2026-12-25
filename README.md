# Life Constructor

Um agente de IA que constrói objetos em 3D. A pessoa digita um objeto; a IA pesquisa, modela peça por peça como ilustração técnica, confere o próprio desenho e conversa sobre ele.

Abra `index.html` com dois cliques para explorar os modelos prontos. A conversa com a IA funciona no app publicado no claude.ai, com a conta de quem abre.

- `index.html`, `app.css`, `js/app.js`: tela, conversa, controles e modelos guardados
- `js/agente.js`: o agente (instruções, pesquisa, modelagem, conferência, alterações). Para usar outra IA, troque a função `pedir`
- `js/formas.js`: as formas que a IA pode usar, descritas em dados, nunca em código
- `js/modelo.js`: monta o modelo, com corte, vista separada e movimento
- `js/viewer.js`: motor de desenho e câmera
- `js/exemplos.js`: motor de quatro tempos e olho humano
- `sputnik.html`, `sputnik.css`, `js/sputnik.js`, `js/sputnik-app.js`: o Sputnik 1 feito à mão
- `vendor/three.min.js`: three.js r160 (licença MIT)

As regras de modelagem seguem os princípios da skill Anatomy: objeto real, muitas peças pequenas com função, nada flutuando.
