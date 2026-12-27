# Life Constructor

Um agente de IA que constrói objetos em 3D. A pessoa digita um objeto; a IA pesquisa, modela peça por peça como ilustração técnica, confere o próprio desenho e conversa sobre ele.

Abra `index.html` com dois cliques para explorar os modelos prontos. A conversa com a IA funciona no app publicado no claude.ai, com a conta de quem abre.

- `index.html`, `app.css`, `js/app.js`: tela, conversa, controles, miniaturas e modelos guardados
- `js/agente.js`: o agente (instruções, reconhecimento por foto, pesquisa, modelagem, conferência, alterações). Para usar outra IA, troque a função `pedir`
- Eletrônica (em `js/agente.js` e `js/app.js`): a foto de uma placa ganha marcas nos componentes; os sintomas viram uma lista de causas prováveis com testes seguros; o botão Eletrônica abre o circuito do objeto como um modelo à parte. Sem dados da placa exata, o circuito é marcado como montagem típica. O aviso de segurança é fixo, não depende da IA
- `js/formas.js`: as formas que a IA pode usar, descritas em dados, nunca em código
- `js/modelo.js`: monta o modelo, com corte, movimento e vista separada (afasta as peças até nenhuma encostar em outra)
- `js/aula.js`, `js/aulas.js`: modo aula (passeio narrado e quiz) e as aulas dos modelos prontos. A voz é a do Claude, onde o claude.ai a oferece, ou a do navegador; sem nenhuma, a aula segue em texto
- `js/elos.js`, `js/relacoes.js`: como uma peça age sobre a outra. Setas no desenho, lista na ficha e o passeio "Como funciona"; nos modelos novos quem escreve as relações é a IA, depois do modelo pronto
- `js/conserto.js`: conserto passo a passo de qualquer objeto, com a peça de cada passo destacada e as já tiradas afastadas no modelo. Os avisos de segurança são fixos, escolhidos pelo tipo de risco
- `js/cena.js`: animação de cada passo do conserto (a peça sai, volta, gira ou é limpa) e as ferramentas desenhadas
- `js/cores.js`: cores opcionais dos modelos prontos; nos outros, a IA escolhe
- `js/prazo.js`: previsão de tempo, pela média do uso da própria pessoa
- `js/viewer.js`: motor de desenho e câmera
- `js/biblioteca.js`: biblioteca pública (busca, categorias, publicar) e o link de cada modelo, `#m-<id>`. Cartões em `biblioteca/<id>` e desenhos em `modelos/<id>` no banco do artifact; só editores escrevem
- `js/exemplos.js`, `js/acervo.js`, `js/placa.js`: motor de quatro tempos, olho humano, telescópio Hubble, garrafa térmica e placa-mãe; miniaturas em `img/`
- `sputnik.html`, `sputnik.css`, `js/sputnik.js`, `js/sputnik-app.js`: o Sputnik 1 feito à mão
- `vendor/three.min.js`: three.js r160 (licença MIT)

Se a tela apagar ou a rede cair durante uma criação, o app espera a pessoa voltar e refaz só a etapa interrompida. O que já ficou pronto é guardado na área particular dela, para continuar mesmo depois de recarregar.

As regras de modelagem seguem os princípios da skill Anatomy: objeto real, muitas peças pequenas com função, nada flutuando.
