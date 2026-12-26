// Modelos prontos, no mesmo formato que a IA escreve (ver js/agente.js).
(function () {
  const arco = (cx, cy, r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [+(cx + r * Math.cos(t)).toFixed(2), +(cy + r * Math.sin(t)).toFixed(2)]; });
  const V = 1, C = .5;      // voltas por segundo do virabrequim e dos comandos
  const cantos = (x, z) => [[x, z], [-x, z], [x, -z], [-x, -z]];

  const motor = { cabeca: {
    nome: 'Motor de quatro tempos', sub: 'monocilíndrico, refrigerado a ar', unidade: 'mm',
    resumo: 'Um motor de um cilindro com dois comandos de válvulas. A queima empurra o pistão, a biela converte o vaivém em rotação e o volante guarda o embalo até a próxima queima.',
    vista: { yaw: 33, pitch: 15 }, corte: { eixo: 'z', pos: 0 },
    aprox: 'Modelo didático, feito sem copiar um motor específico. As proporções e as medidas são ilustrativas.', fontes: [] },
  pecas: [
    { id: 'pistao', nome: 'Pistão', dado: 'curso de 50 mm', txt: 'Sobe e desce dentro do cilindro. Os três anéis vedam o gás da queima e raspam o óleo da parede.', sep: [0, 0, 130],
      mov: [{ tipo: 'vaivem', eixo: 'y', amp: 25, vel: V, fase: .25 }],
      formas: [{ tipo: 'torno', perfil: [[22, 100], [27, 100], [27, 134], [25.5, 136], [0, 136], [0, 129], [22, 129], [22, 100]] },
        { tipo: 'toro', R: 26.9, r: .9, pos: [0, 118, 0], repetir: { n: 3, passo: [0, 5, 0] }, tom: .7 },
        { tipo: 'cilindro', r: 6, h: 46, furo: 3.4, eixo: 'z', pos: [0, 115, 0], tom: .85 }] },
    { id: 'biela', nome: 'Biela', dado: '90 mm entre centros', txt: 'Liga o pistão ao virabrequim. É ela que transforma o sobe e desce em giro.', sep: [0, 0, 130],
      mov: [{ tipo: 'vaivem', eixo: 'y', amp: 25, vel: V, fase: .25 }, { tipo: 'vaivem', eixo: 'x', amp: 25, vel: V, fase: 0 }, { tipo: 'oscila', eixo: 'z', pivo: [0, 25, 0], amp: 16.1, vel: V, fase: 0 }],
      formas: [{ tipo: 'cilindro', r: 15, h: 13, furo: 9.2, eixo: 'z', pos: [0, 25, 0], chanfro: 1 }, { tipo: 'cilindro', r: 10, h: 13, furo: 6.2, eixo: 'z', pos: [0, 115, 0], chanfro: 1 },
        { tipo: 'extrusao', pontos: [[-7, 39], [7, 39], [5, 106], [-5, 106]], prof: 8, chanfro: 1 },
        { tipo: 'extrusao', pontos: [[-3.5, 44], [3.5, 44], [2.4, 101], [-2.4, 101]], prof: 9, tom: .82 },
        { tipo: 'cilindro', r: 2.4, h: 26, pos: [16, 25, 0], espelho: 'x', tom: .8 }] },
    { id: 'virabrequim', nome: 'Virabrequim', dado: '2 voltas por ciclo', txt: 'Eixo com um pino fora do centro, onde a biela se prende. Os contrapesos equilibram o pistão e a biela.', sep: [0, 0, 130], casca: true,
      mov: { tipo: 'gira', eixo: 'z', pivo: [0, 0, 0], vel: -V },
      formas: [{ tipo: 'cilindro', r: 9, h: 40, eixo: 'z', pos: [0, 25, 0] },
        { tipo: 'extrusao', pontos: [...arco(0, 25, 13, 160, 20, 8), ...arco(0, 0, 39, -20, -160, 16)], prof: 10, chanfro: 1, pos: [0, 0, -14] },
        { tipo: 'extrusao', pontos: [...arco(0, 25, 13, 160, 20, 8), ...arco(0, 0, 39, -20, -160, 16)], prof: 10, chanfro: 1, pos: [0, 0, 14] },
        { tipo: 'cilindro', r: 11, h: 82, eixo: 'z', pos: [0, 0, -60] }, { tipo: 'cilindro', r: 11, h: 30, eixo: 'z', pos: [0, 0, 34], chanfro: 2 },
        { tipo: 'engrenagem', r: 9.5, dentes: 12, h: 5, eixo: 'z', pos: [0, 0, -62], tom: .75 }] },
    { id: 'cilindro', nome: 'Cilindro', dado: '54 mm de diâmetro', txt: 'Tubo de parede lisa onde o pistão corre. As aletas de fora aumentam a área e entregam o calor ao ar.', sep: [0, 35, 0], casca: true,
      formas: [{ tipo: 'torno', perfil: [[28, 58], [32, 58], [32, 142], [28, 142], [28, 58]] },
        { tipo: 'caixa', tam: [104, 2.2, 88], raio: 14, pos: [0, 72, 0], repetir: { n: 9, passo: [0, 8, 0] }, furoCentral: 1 }] },
    { id: 'carter', nome: 'Cárter', dado: 'guarda o óleo', txt: 'Carcaça que apoia o virabrequim e reserva o óleo no fundo. As janelas laterais levam os rolamentos.', sep: [0, 0, 0], casca: true,
      formas: [{ tipo: 'extrusao', pontos: [...arco(0, 0, 50, 136, 404, 40), [38, 60], [-38, 60]], furos: [{ pontos: [...arco(0, 0, 44, 132, 408, 40), [32.2, 60 - .01], [-32.2, 60 - .01]] }], prof: 64 },
        { tipo: 'extrusao', pontos: [...arco(0, 0, 50, 136, 404, 40), [38, 60], [-38, 60]], furos: [{ c: [0, 0], r: 17 }], prof: 5, pos: [0, 0, 34.5], espelho: 'z' },
        { tipo: 'cilindro', r: 17, h: 7, furo: 11.3, eixo: 'z', pos: [0, 0, 34.5], espelho: 'z', tom: .8 },
        { tipo: 'caixa', tam: [96, 5, 78], raio: 6, pos: [0, 62.5, 0], furoCentral: 1 },
        { tipo: 'cilindro', r: 2.4, h: 3, eixo: 'z', pos: [0, 45, 38], espelho: 'z', repetir: { n: 10, eixo: 'z', ang: 300, centro: [0, 0, 0] }, tom: .75 }] },
    { id: 'cabecote', nome: 'Cabeçote', dado: 'fecha a câmara', txt: 'Tampa do cilindro. A cúpula de baixo é a câmara de combustão, onde a mistura queima.', sep: [0, 70, 0], casca: true,
      formas: [{ tipo: 'torno', perfil: [[0, 156], [12, 155], [22, 150], [28, 142], [48, 142], [48, 172], [0, 172]] },
        { tipo: 'torno', perfil: [[48, 0], [54, 0], [54, 2.4], [48, 2.4], [48, 0]], pos: [0, 144, 0], repetir: { n: 4, passo: [0, 7, 0] } },
        ...cantos(37, 25).map(([x, z]) => ({ tipo: 'cilindro', r: 3.4, h: 5, pos: [x, 174.5, z], tom: .75 }))] },
    { id: 'valvulas', nome: 'Válvula de admissão', dado: 'abre no 1º tempo', txt: 'Deixa entrar a mistura de ar e combustível enquanto o pistão desce. A mola a fecha de volta.', sep: [0, 78, 70],
      mov: { tipo: 'pulso', eixo: 'y', amp: -7, vel: C, fase: .62, dur: .3 },
      formas: [{ tipo: 'torno', perfil: [[0, 146], [9.5, 146], [9.5, 147.5], [2.5, 154], [2.2, 196], [0, 196]], pos: [-15, 0, 0] }, { tipo: 'cilindro', r: 7.5, h: 3, pos: [-15, 195, 0], chanfro: .6 }] },
    { id: 'escape-valvula', nome: 'Válvula de escape', dado: 'abre no 4º tempo', txt: 'Solta os gases queimados quando o pistão sobe pela segunda vez.', sep: [0, 78, 70],
      mov: { tipo: 'pulso', eixo: 'y', amp: -7, vel: C, fase: .38, dur: .3 },
      formas: [{ tipo: 'torno', perfil: [[0, 146], [9, 146], [9, 147.5], [2.5, 154], [2.2, 196], [0, 196]], pos: [15, 0, 0] }, { tipo: 'cilindro', r: 7.5, h: 3, pos: [15, 195, 0], chanfro: .6 }] },
    { id: 'molas', nome: 'Molas de válvula', dado: 'uma por válvula', txt: 'Puxam as válvulas para a posição fechada assim que o came passa.', sep: [0, 78, 70],
      formas: [{ tipo: 'mola', r: 5.8, fio: .95, voltas: 6, h: 18, pos: [-15, 184, 0], espelho: 'x', tom: .85 }, { tipo: 'cilindro', r: 8, h: 2, furo: 2.8, pos: [-15, 174, 0], espelho: 'x', tom: .8 }] },
    ...[['comando-admissao', 'Comando de admissão', -15, .62], ['comando-escape', 'Comando de escape', 15, .38]].map(([id, nome, x, fase]) => ({
      id, nome, dado: 'meia rotação do virabrequim', txt: 'Eixo com um came, a saliência que empurra a válvula para baixo uma vez a cada duas voltas do motor.', sep: [0, 135, 0],
      mov: { tipo: 'gira', eixo: 'z', pivo: [x, 204.5, 0], vel: -C },
      formas: [{ tipo: 'cilindro', r: 4, h: 104, eixo: 'z', pos: [x, 204.5, -14] },
        { tipo: 'extrusao', pontos: [...arco(0, 0, 8, 25, 335, 24), [13.4, -3], [15, 0], [13.4, 3]], prof: 10, chanfro: .6, pos: [x, 204.5, 0], rot: [0, 0, -90 + fase * 360] },
        { tipo: 'engrenagem', r: 13.6, dentes: 24, h: 5, eixo: 'z', pos: [x, 204.5, -62], tom: .85 }] })),
    { id: 'corrente', nome: 'Corrente de comando', dado: 'redução de 2 para 1', txt: 'Leva o giro do virabrequim aos comandos e mantém válvulas e pistão no mesmo compasso.', sep: [0, 40, -90],
      formas: [{ tipo: 'tubo', r: 1.7, fechado: true, suave: false, pontos: [...arco(0, 0, 9.5, 185, 355, 8), ...arco(15, 204.5, 13.6, -5, 90, 6), ...arco(-15, 204.5, 13.6, 90, 185, 6)].map(p => [...p, -62]), tom: .7 }] },
    { id: 'vela', nome: 'Vela de ignição', dado: 'uma faísca a cada 2 voltas', txt: 'Solta a faísca que acende a mistura comprimida, pouco antes de o pistão chegar ao topo.', sep: [0, 175, 70],
      formas: [{ tipo: 'torno', perfil: [[0, 150], [1.2, 150], [1.2, 155], [3.6, 155], [3.6, 178], [5.6, 178], [5.6, 186], [3.4, 187], [3, 226], [1.6, 227], [1.6, 233], [0, 233]] },
        { tipo: 'toro', R: 3.1, r: .5, pos: [0, 200, 0], repetir: { n: 5, passo: [0, 4.5, 0] }, tom: .8 }] },
    { id: 'tampa', nome: 'Tampa de válvulas', dado: 'contém o óleo', txt: 'Cobre os comandos e segura o óleo que os lubrifica.', sep: [0, 185, 0], casca: true,
      formas: [{ tipo: 'extrusao', pontos: [[-44, 173], [-44, 212], [-36, 224], [-8, 224], [-8, 216], [8, 216], [8, 224], [36, 224], [44, 212], [44, 173]], furos: [[[-40, 173.01], [-40, 211], [-34, 220], [-12, 220], [-12, 212], [12, 212], [12, 220], [34, 220], [40, 211], [40, 173.01]]], prof: 70 },
        { tipo: 'extrusao', pontos: [[-44, 173], [-44, 212], [-36, 224], [-8, 224], [-8, 216], [8, 216], [8, 224], [36, 224], [44, 212], [44, 173]], prof: 4, chanfro: 1, pos: [0, 0, 37], furos: [{ c: [-15, 204.5], r: 5 }, { c: [15, 204.5], r: 5 }], espelho: 'z' }] },
    { id: 'carburador', nome: 'Carburador', dado: 'mistura ar e combustível', txt: 'O ar acelera no estreitamento e suga o combustível, que se espalha em gotas finas.', sep: [-85, 30, 0], casca: true,
      formas: [{ tipo: 'torno', eixo: 'x', perfil: [[8, -128], [15, -128], [15, -124], [11, -118], [11, -56], [16, -56], [16, -51], [8, -51], [8, -80], [5.5, -92], [8, -106], [8, -128]], pos: [0, 159, 0] },
        { tipo: 'cilindro', r: 12, h: 20, oco: 2, pos: [-92, 137.5, 0], chanfro: 2 }, { tipo: 'cilindro', r: 7, h: 16, pos: [-92, 177.5, 0], chanfro: 1.5 },
        { tipo: 'cilindro', r: 24, h: 26, oco: 2.5, eixo: 'x', pos: [-141, 159, 0], chanfro: 3 }] },
    { id: 'escapamento', nome: 'Escapamento', dado: 'leva os gases quentes', txt: 'Conduz os gases para longe e abafa o estouro de cada queima no silenciador.', sep: [95, 0, 0],
      formas: [{ tipo: 'cilindro', r: 16, h: 5, eixo: 'x', pos: [56, 159, 0] }, { tipo: 'tubo', r: 8, pontos: [[58, 159, 0], [84, 159, 0], [102, 150, 0], [108, 130, 0], [108, 108, 0]] },
        { tipo: 'torno', perfil: [[0, -6], [9, -6], [18, 4], [18, 92], [9, 104], [9, 110], [0, 110]], pos: [108, 0, 0] }, { tipo: 'toro', R: 18, r: .9, pos: [108, 8, 0], repetir: { n: 2, passo: [0, 78, 0] }, tom: .8 },
        { tipo: 'tubo', r: 6, pontos: [[108, -4, 0], [108, -28, 0], [114, -44, 0], [134, -48, 0]] }, { tipo: 'caixa', tam: [12, 84, 26], pos: [96, -24, -26], tom: .92 }] },
    { id: 'volante', nome: 'Volante', dado: 'guarda energia', txt: 'Disco pesado que mantém o giro nos três tempos em que não há queima.', sep: [0, 0, -150],
      mov: { tipo: 'gira', eixo: 'z', pivo: [0, 0, 0], vel: -V },
      formas: [{ tipo: 'torno', eixo: 'z', perfil: [[11, -98], [20, -98], [20, -90], [46, -88], [46, -100], [60, -100], [60, -76], [46, -76], [46, -82], [20, -80], [20, -72], [11, -72], [11, -98]] },
        { tipo: 'engrenagem', r: 63, dentes: 72, h: 7, furo: 59.5, dente: 3, eixo: 'z', pos: [0, 0, -88], tom: .85 }] },
    { id: 'base', nome: 'Bancada', dado: 'suporte do modelo', txt: 'Base com pés e presilhas que mantém o motor de pé para a demonstração.', sep: [0, -45, 0],
      formas: [{ tipo: 'caixa', tam: [286, 11, 190], raio: 14, pos: [0, -74.5, -12] }, { tipo: 'caixa', tam: [24, 34, 60], pos: [44, -52, 0], espelho: 'x' },
        { tipo: 'cilindro', r: 9, h: 7, pos: [124, -83.5, 65], repetir: [{ n: 2, passo: [-248, 0, 0] }, { n: 2, passo: [0, 0, -154] }], tom: .7 },
        { tipo: 'cilindro', r: 3.4, h: 2.4, pos: [128, -68, 69], repetir: [{ n: 2, passo: [-256, 0, 0] }, { n: 2, passo: [0, 0, -162] }], tom: .75 },
        { tipo: 'caixa', tam: [230, 1.4, 8], pos: [0, -68.4, 72] }, { tipo: 'caixa', tam: [.7, .8, 4], pos: [-110, -67.5, 73], repetir: { n: 45, passo: [5, 0, 0] }, tom: .5 }] }
  ] };
  // aletas e flange têm o furo do cilindro no meio
  for (const p of motor.pecas) p.formas = p.formas.map(f => {
    if (!f.furoCentral) return f;
    const [w, h, d] = f.tam, r = f.raio, k = (x, y, a) => arco(x, y, r, a, a + 90, 5);
    return { tipo: 'extrusao', eixo: 'y', prof: h, pos: f.pos, repetir: f.repetir, pontos: [...k(w / 2 - r, d / 2 - r, 0), ...k(-w / 2 + r, d / 2 - r, 90), ...k(-w / 2 + r, -d / 2 + r, 180), ...k(w / 2 - r, -d / 2 + r, 270)], furos: [{ c: [0, 0], r: 32 }] };
  });

  // olho direito, eixo óptico em X (frente = +X)
  const olho = { cabeca: {
    nome: 'Olho humano', sub: '24 mm de diâmetro', unidade: 'mm',
    resumo: 'Uma câmera viva: a córnea e o cristalino focam a luz, a íris regula a quantidade e a retina a transforma em sinais elétricos.',
    vista: { yaw: 38, pitch: 16 }, corte: { eixo: 'z', pos: 0 },
    aprox: 'Medidas médias de um adulto. As camadas finas foram engrossadas para aparecer, e os vasos e músculos são simplificados. O humor vítreo, o gel que enche o olho, não foi desenhado.', fontes: [] },
  pecas: [
    { id: 'esclera', nome: 'Esclera', dado: 'cerca de 1 mm', txt: 'O branco do olho. Casca resistente que mantém a forma e onde os músculos se prendem.', casca: true, sep: [-6, 0, 0],
      formas: [{ tipo: 'esfera', r: 12, ate: 61, de: -83, oco: .8, eixo: 'x' }] },
    { id: 'coroide', nome: 'Coroide', dado: 'rica em vasos', txt: 'Camada escura cheia de vasos, que alimenta a retina e absorve a luz que sobra.', casca: true, sep: [10, 0, 0], tom: .72,
      formas: [{ tipo: 'esfera', r: 11.15, ate: 55, de: -82, oco: .35, eixo: 'x' }] },
    { id: 'retina', nome: 'Retina', dado: 'cerca de 126 milhões de receptores', txt: 'Película que converte luz em sinal elétrico, com bastonetes para o escuro e cones para as cores.', casca: true, sep: [25, 0, 0], tom: 1.06,
      formas: [{ tipo: 'esfera', r: 10.75, ate: 30, de: -81.5, oco: .35, eixo: 'x' }] },
    { id: 'vasos', nome: 'Vasos da retina', dado: 'saem do nervo óptico', txt: 'Artérias e veias que se abrem em leque sobre a retina. São o que o médico vê no exame de fundo de olho.', sep: [25, 0, 0], tom: .6,
      formas: [[1, 0], [-1, 0], [1, 1], [-1, 1]].flatMap(([s, k]) => [0, 1].map(b => ({ tipo: 'tubo', r: b ? .07 : .11, pontos: Array.from({ length: 9 }, (_, i) => { const a = (9 + i * (b ? 8 : 10.5)) * Math.PI / 180, g = (k ? 25 + b * 28 : -35 - b * 22) * Math.PI / 180 + (b ? i * .05 : 0), R = 10.3; return [-R * Math.cos(a), s * R * Math.sin(a) * Math.cos(g), -Math.abs(R * Math.sin(a) * Math.sin(g + (k ? 0 : .3))) - .05]; }) }))) },
    { id: 'macula', nome: 'Mácula', dado: 'visão de detalhe', txt: 'Pequena área no centro da retina, com a maior concentração de cones. É com ela que você lê esta frase.', sep: [25, 0, 0], tom: .6,
      formas: [{ tipo: 'cilindro', r: .95, h: .12, r2: .5, eixo: 'x', pos: [-10.2, 2.1, -.2], rot: [0, 0, -11] }] },
    { id: 'nervo', nome: 'Nervo óptico', dado: 'cerca de 1 milhão de fibras', txt: 'Leva os sinais da retina ao cérebro. No ponto em que ele sai não há receptores, por isso existe o ponto cego.', casca: true, sep: [-15, 0, 0],
      formas: [{ tipo: 'cilindro', eixo: 'x', r: 2.1, h: 9, furo: 1.45, pos: [-16.1, 0, 0] }, { tipo: 'cilindro', eixo: 'x', r: .16, h: 8.8, pos: [-16.1, 0, 0], tom: .85 },
        ...[.5, 1].map((r, i) => ({ tipo: 'cilindro', eixo: 'x', r: .19, h: 8.8, pos: [-16.1, r, 0], repetir: { n: 6 + i * 6, eixo: 'x' }, tom: .85 }))] },
    { id: 'cornea', nome: 'Córnea', dado: 'dois terços do foco', txt: 'Janela transparente e curva da frente. Desvia a luz mais do que o próprio cristalino.', casca: true, sep: [49, 0, 0], vidro: true, tom: 1.12,
      formas: [{ tipo: 'esfera', r: 7.8, de: 48, ate: 90, oco: .55, eixo: 'x', pos: [4.75, 0, 0] }] },
    { id: 'iris', nome: 'Íris', dado: 'pupila de 2 a 8 mm', txt: 'Anel colorido que abre e fecha a pupila, o furo por onde a luz entra.', casca: true, sep: [43, 0, 0], tom: .68,
      formas: [{ tipo: 'torno', eixo: 'x', perfil: [[1.9, 9.35], [2.4, 9.55], [5.7, 9.1], [5.7, 8.75], [2.3, 9.1], [1.9, 9.35]] },
        { tipo: 'tubo', r: .06, pontos: [[9.6, 2.5, 0], [9.38, 4, 0], [9.16, 5.6, 0]], repetir: { n: 48, eixo: 'x' }, tom: .6 }] },
    { id: 'cristalino', nome: 'Cristalino', dado: '9 mm por 4 mm', txt: 'Lente flexível que muda de forma para focar de perto ou de longe. Com a idade endurece, e a leitura pede óculos.', sep: [37, 0, 0], tom: 1.1,
      formas: [{ tipo: 'esfera', r: 4.5, esc: [.45, 1, 1], pos: [6.85, 0, 0] }] },
    { id: 'zonulas', nome: 'Zônulas', dado: 'fios de sustentação', txt: 'Fibras finas que prendem o cristalino ao músculo ciliar e transmitem o esforço do foco.', sep: [37, 0, 0], tom: .8,
      formas: [{ tipo: 'tubo', r: .045, pontos: [[7.2, 4.42, 0], [7.7, 6.5, 0]], repetir: { n: 36, eixo: 'x' } }, { tipo: 'tubo', r: .045, pontos: [[6.5, 4.42, 0], [7.3, 6.6, 0]], repetir: { n: 36, eixo: 'x' } }] },
    { id: 'ciliar', nome: 'Corpo ciliar', dado: 'ajusta o foco', txt: 'Anel de músculo em volta do cristalino. Também produz o líquido que enche a frente do olho.', casca: true, sep: [31, 0, 0], tom: .85,
      formas: [{ tipo: 'torno', eixo: 'x', perfil: [[9.2, 5.9], [8.1, 7.2], [6.4, 7.2], [6.3, 7.9], [6, 8.75], [6.6, 8.8], [8.2, 7.75], [9.2, 5.9]] }, { tipo: 'esfera', r: .3, esc: [2.2, 1, .7], pos: [7.55, 6.35, 0], repetir: { n: 44, eixo: 'x' } }] },
    { id: 'musculos', nome: 'Músculos retos', dado: 'quatro dos seis que movem o olho', txt: 'Puxam o olho para cima, para baixo e para os lados. Os dois oblíquos, não desenhados, ajudam a girar.', sep: [-6, 0, 0],
      formas: [[[1, 0], 'z'], [[-1, 0], 'z'], [[0, -1], 'y']].map(([[y, z]]) => ({ tipo: 'casco', eixo: 'z', rot: [z ? 90 : y < 0 ? 180 : 0, 0, 0], pos: [0, 0, 0],
        secoes: [[-3.2, .5, .5, 0], [3.2, .5, .5, 0]], arco: 1 })) }
  ] };
  // músculos: fitas que acompanham a curva do globo e se juntam atrás
  olho.pecas.at(-1).formas = [0, 90, 180].map(g => ({ tipo: 'extrusao', chanfro: .25, prof: 5.2, suave: true, rot: [g === 90 ? -90 : g, 0, 0],
    pontos: [...arco(0, 0, 12.15, 48, 128, 9), [-13.5, 6.6], [-19, 4.4], [-19, 5.6], [-13.2, 8.6], ...arco(0, 0, 13.1, 128, 56, 8)] }));
  window.EXEMPLOS = { motor, olho };
})();
