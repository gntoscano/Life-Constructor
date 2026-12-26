// Aulas dos modelos que vêm com o app. Os outros modelos ganham a aula escrita pela IA (js/agente.js).
window.AULAS = (() => {
  const p = (peca, titulo, fala, corte, separar, mais) => ({ peca, titulo, fala, corte, separar, ...mais });
  const q = (pergunta, opcoes, porque) => ({ tipo: 'opcoes', pergunta, opcoes, certa: 0, porque });      // a certa vem primeiro; a tela embaralha
  const t = (pergunta, peca, porque) => ({ tipo: 'tocar', pergunta, peca, porque });
  return {
    placa: { idioma: 'pt-BR', passos: [
      p(null, 'A placa que liga tudo', 'Esta é uma placa-mãe típica de computador de mesa. A sua pode ter outra disposição, mas as partes são as mesmas. Vamos seguir a energia, depois os dados, e ver onde os defeitos aparecem.', 0, 0),
      p('forca-placa', 'A energia entra aqui', 'O cabo largo da fonte, com vinte e quatro pinos, alimenta a placa inteira. Se ele não estiver bem encaixado, o computador nem dá sinal.', 0, 0),
      p('regulador', 'A tensão baixa', 'A fonte manda doze volts, e o processador usa cerca de um. Quem faz essa conversão são os transistores debaixo destes dissipadores. Eles esquentam bastante.', 0, 0),
      p('capacitores', 'O defeito que se vê', 'Os capacitores mantêm a tensão firme. Olhe o topo deles: tem que ser plano. Se estiver estufado ou com vazamento, você achou um forte suspeito.', 0, 40),
      p('processador', 'Onde a conta é feita', 'O processador executa os programas. Ele raramente queima. Quando o computador desliga sozinho, desconfie primeiro do calor: poeira ou cooler parado.', 0, 60),
      p('memoria', 'O teste mais fácil', 'A memória guarda o que está em uso agora. Tela preta e bipes costumam vir de um pente mal encaixado. Com tudo desligado, retire, recoloque e teste um pente de cada vez.', 0, 60),
      p('chipset', 'O distribuidor', 'Debaixo deste dissipador está o chipset. Ele leva os dados entre o processador, os discos e as portas. Se várias portas somem juntas, ele é um suspeito.', 0, 0),
      p('bateria', 'A pilha do relógio', 'Esta pilha mantém a hora e as configurações quando falta energia. Se a hora se perde toda vez que você tira da tomada, ela provavelmente acabou.', 0, 0),
      p('painel', 'Antes de culpar a placa', 'O botão de ligar chega por estes pinos. Um fio solto aqui parece uma placa morta. Por isso, confira primeiro os cabos e encaixes, e só depois suspeite dos componentes.', 0, 0)
    ], perguntas: [
      t('Toque no conector que alimenta a placa inteira.', 'forca-placa', 'O conector de vinte e quatro pinos traz a energia da fonte.'),
      q('O computador perde a hora sempre que sai da tomada. Qual é o suspeito?', ['A bateria CR2032', 'O processador', 'O encaixe da placa de vídeo'], 'A bateria mantém o relógio quando não há energia.'),
      t('Toque nas peças que estufam no topo quando estragam.', 'capacitores', 'Topo estufado ou vazamento é o sinal visível de um capacitor ruim.'),
      q('Tela preta e bipes ao ligar. O que testar primeiro?', ['Recolocar a memória, um pente por vez', 'Trocar o processador', 'Trocar o chipset'], 'É o teste mais simples, não custa nada e resolve muitos casos.'),
      q('Para que serve o regulador de tensão?', ['Baixar os 12 V da fonte para o processador', 'Guardar os arquivos', 'Ligar os cabos dos discos'], 'O processador trabalha com cerca de 1 V.')
    ] },
    hubble: { idioma: 'pt-BR', passos: [
      p(null, 'Um telescópio em órbita', 'Este é o Hubble. Ele tem treze metros, o tamanho de um ônibus grande, e dá uma volta na Terra a cada noventa e cinco minutos. Lá em cima não há ar para embaçar as imagens.', 0, 0),
      p('tubo-frontal', 'A entrada da luz', 'A luz das estrelas entra por este tubo. Ele funciona como a mão que você põe sobre os olhos num dia claro: barra a luz lateral do Sol, da Terra e da Lua.', 0, 0),
      p('primario', 'O espelho grande', 'No fundo do tubo está o espelho primário, com dois metros e quarenta de largura. Ele recolhe a luz e a devolve para a frente, já se concentrando.', 100, 0),
      p('secundario', 'O espelho pequeno', 'A luz concentrada bate neste espelho, de só trinta centímetros, e volta. Ela passa pelo furo no meio do espelho grande e chega à traseira.', 100, 0),
      p('trelica', 'O esqueleto', 'Esta armação mantém os dois espelhos na distância certa. É de fibra de grafite, que quase não muda de tamanho entre o calor do Sol e o frio da sombra.', 100, 0),
      p('instrumentos', 'Os olhos eletrônicos', 'Aqui a luz vira informação. As câmeras fazem as imagens, e os espectrógrafos separam as cores da luz, o que revela do que as estrelas são feitas.', 100, 0),
      p('rodas', 'Mirar sem combustível', 'Para apontar, o Hubble gira rodas pesadas como esta. Quando a roda gira para um lado, o telescópio inteiro gira para o outro.', 100, 40),
      p('paineis', 'Energia do Sol', 'Os painéis solares geram a eletricidade. Eles também carregam as baterias, que sustentam o telescópio na parte de cada volta em que a Terra tapa o Sol.', 0, 0),
      p('antena', 'De volta para casa', 'Por fim, as antenas mandam as imagens a satélites de retransmissão, que as repassam para a Terra. Da estrela até a sua tela, esse é o caminho da luz.', 0, 0)
    ], perguntas: [
      t('Toque na peça que gera a energia do telescópio.', 'paineis', 'Os painéis transformam a luz do Sol em eletricidade e carregam as baterias.'),
      q('Qual é o caminho da luz dentro do Hubble?', ['Espelho grande, espelho pequeno, instrumentos', 'Espelho pequeno, espelho grande, instrumentos', 'Instrumentos, espelho grande, antena'], 'O espelho grande recolhe a luz, o pequeno a devolve pelo furo, e os instrumentos a registram.'),
      q('Como o Hubble vira para outra estrela?', ['Gira rodas pesadas dentro dele', 'Liga pequenos foguetes', 'Move os painéis como asas'], 'As rodas de reação giram para um lado e o telescópio gira para o outro, sem gastar combustível.'),
      t('Toque na peça que mantém os espelhos alinhados.', 'trelica', 'A treliça de grafite quase não muda de tamanho com o calor.')
    ] },
    motor: { idioma: 'pt-BR', passos: [
      p(null, 'Fogo que vira giro', 'Este é um motor de um cilindro, parecido com o de uma moto pequena. Ele queima combustível em pequenas explosões e transforma cada uma em giro. Vamos ver como.', 100, 0, { funcionar: true }),
      p('carburador', 'A mistura', 'Tudo começa aqui. O ar acelera ao passar por um estreitamento e suga o combustível, que se espalha em gotas bem finas.', 0, 0),
      p('valvulas', 'Primeiro tempo: admissão', 'A válvula de admissão abre e o pistão desce. Como uma seringa puxando líquido, ele suga a mistura de ar e combustível para dentro do cilindro.', 100, 0, { funcionar: true }),
      p('pistao', 'Segundo tempo: compressão', 'As válvulas fecham e o pistão sobe. A mistura fica espremida num espaço pequeno, e por isso vai queimar com muito mais força.', 100, 0, { funcionar: true }),
      p('vela', 'Terceiro tempo: a queima', 'A vela solta uma faísca. A mistura queima, o gás se expande e empurra o pistão para baixo. É o único dos quatro tempos que dá força ao motor.', 100, 0, { funcionar: true }),
      p('escape-valvula', 'Quarto tempo: escape', 'A válvula de escape abre, e o pistão sobe empurrando os gases queimados para fora. Depois, tudo recomeça.', 100, 0, { funcionar: true }),
      p('biela', 'Do sobe e desce ao giro', 'A biela faz o que a sua perna faz na bicicleta. O pistão sobe e desce como o joelho, e a biela leva esse empurrão para um eixo que gira.', 100, 0, { funcionar: true }),
      p('virabrequim', 'O eixo que gira', 'Este é o virabrequim. O pino fora do centro funciona como o pedal da bicicleta. Os contrapesos equilibram o movimento.', 100, 0, { funcionar: true }),
      p('volante', 'O embalo', 'Só um dos quatro tempos dá força. Quem mantém o motor girando nos outros três é este disco pesado, o volante, que guarda o embalo.', 100, 0, { funcionar: true })
    ], perguntas: [
      t('Toque na peça que solta a faísca.', 'vela', 'A vela acende a mistura pouco antes de o pistão chegar ao topo.'),
      q('Em qual dos quatro tempos o motor ganha força?', ['Na queima', 'Na admissão', 'Na compressão'], 'Só a queima empurra o pistão. Nos outros três tempos, o motor gira pelo embalo.'),
      t('Toque na peça que transforma o sobe e desce em giro.', 'biela', 'A biela liga o pistão ao virabrequim, como a perna liga o joelho ao pedal.'),
      q('Para que serve o volante pesado?', ['Guardar embalo até a próxima queima', 'Resfriar o cilindro', 'Abrir as válvulas'], 'Ele mantém o giro nos tempos em que não há queima.'),
      q('O que entra no cilindro no primeiro tempo?', ['Ar misturado com combustível', 'Só óleo', 'Gases já queimados'], 'O carburador prepara a mistura, e o pistão a suga ao descer.')
    ] },
    olho: { idioma: 'pt-BR', passos: [
      p(null, 'Uma câmera viva', 'O olho humano tem cerca de vinte e quatro milímetros de diâmetro, pouco menos que uma bola de pingue-pongue. A luz entra pela frente, é focada e vira sinal elétrico no fundo.', 100, 0),
      p('cornea', 'A janela da frente', 'A luz entra pela córnea, uma janela transparente e curva. Ela faz cerca de dois terços do foco, mais do que a lente que fica lá dentro.', 100, 0),
      p('iris', 'O controle da luz', 'A íris é a parte colorida. O furo no meio dela é a pupila: no escuro ela abre até oito milímetros, e no claro fecha até dois.', 100, 0),
      p('cristalino', 'A lente que muda de forma', 'O cristalino acerta o foco. Ele fica mais curvo para ver de perto e mais achatado para ver de longe. Com a idade endurece, e por isso muita gente precisa de óculos para ler.', 100, 0),
      p('ciliar', 'O músculo do foco', 'Quem muda a forma do cristalino é este anel de músculo, o corpo ciliar. Ele também produz o líquido que enche a frente do olho.', 100, 0),
      p('retina', 'A tela sensível', 'A imagem se forma na retina, uma película fina com cerca de cento e vinte e seis milhões de receptores. Os bastonetes servem para o escuro, e os cones, para as cores.', 100, 0),
      p('macula', 'O ponto do detalhe', 'Esta pequena área concentra os cones. É ela que você aponta para cada palavra quando lê.', 100, 0),
      p('nervo', 'O cabo para o cérebro', 'O nervo óptico leva os sinais ao cérebro, com cerca de um milhão de fibras. Por onde ele sai não há receptores: ali fica o ponto cego.', 100, 0),
      p('musculos', 'Mirar o olhar', 'Do lado de fora, seis músculos giram o olho. Aqui aparecem quatro deles, que puxam para cima, para baixo e para os lados.', 0, 0)
    ], perguntas: [
      t('Toque na lente que muda de forma para focar.', 'cristalino', 'O cristalino fica mais curvo para perto e mais achatado para longe.'),
      q('Qual parte faz a maior parte do foco?', ['A córnea', 'O cristalino', 'A retina'], 'A córnea responde por cerca de dois terços do foco. O cristalino faz o ajuste.'),
      q('Por que existe um ponto cego?', ['Onde o nervo sai não há receptores', 'A pupila tapa essa área', 'A mácula é escura'], 'No lugar em que o nervo óptico deixa o olho, não sobra espaço para receptores de luz.'),
      t('Toque na peça que leva os sinais ao cérebro.', 'nervo', 'O nervo óptico reúne cerca de um milhão de fibras.'),
      q('O que acontece com a pupila no escuro?', ['Abre para entrar mais luz', 'Fecha para proteger o olho', 'Não muda'], 'A íris abre a pupila até cerca de oito milímetros.')
    ] },
    garrafa: { idioma: 'pt-BR', passos: [
      p(null, 'Uma garrafa dentro da outra', 'A garrafa térmica não esquenta nem esfria nada. Ela só dificulta a passagem do calor. Por isso serve tanto para o café quente quanto para a água gelada.', 0, 0),
      p('interna', 'A parede de dentro', 'Por dentro há uma segunda garrafa, de aço. Ela toca a bebida e fica tão quente quanto ela. Só encosta na parede de fora lá em cima, na borda.', 100, 0),
      p('externa', 'O vazio entre as duas', 'Entre a parede de dentro e esta, de fora, quase não há ar. Sem ar, o calor quase não tem por onde passar. Por isso a garrafa cheia de café não queima a mão.', 100, 0),
      p('cobre', 'O espelho do calor', 'O calor também viaja como radiação, igual ao que você sente perto de uma fogueira, e isso atravessa o vazio. Esta folha brilhante manda a radiação de volta. Nem toda garrafa tem uma.', 100, 0),
      p('rolha', 'O ponto fraco', 'O calor escapa quase todo pelo gargalo. A rolha é de plástico, que conduz pouco calor, e tem espuma por dentro, cheia de ar parado.', 100, 40),
      p('vedacao', 'O anel que não deixa vazar', 'Este anel de silicone fica apertado entre a rolha e o gargalo. Se ele resseca, a garrafa vaza e perde calor.', 100, 60),
      p('selo', 'Onde o ar saiu', 'Na fábrica, o ar foi retirado por este furo, que depois foi fechado para sempre. Se uma pancada forte abre o selo, o vazio acaba e a garrafa deixa de funcionar.', 100, 0),
      p('copo', 'A tampa que vira copo', 'A tampa prende mais uma camada de ar por cima da rolha. Uma dica: garrafa cheia conserva a temperatura por mais tempo do que garrafa quase vazia.', 0, 40)
    ], perguntas: [
      q('O que há entre as duas paredes da garrafa?', ['Quase nada: o ar foi retirado', 'Água quente', 'Espuma'], 'Sem ar, o calor quase não tem por onde passar.'),
      t('Toque na peça que evita vazamento.', 'vedacao', 'O anel de silicone fica apertado entre a rolha e o gargalo.'),
      q('Por onde a bebida mais perde calor?', ['Pelo gargalo', 'Pelo fundo', 'Pelas laterais'], 'As laterais têm o vazio. No gargalo, só a rolha e a tampa isolam.'),
      q('A garrafa térmica serve para bebida gelada?', ['Sim, ela dificulta a passagem do calor nos dois sentidos', 'Não, ela só esquenta', 'Só se tiver gelo'], 'Para a água gelada, ela atrasa a entrada do calor de fora.'),
      t('Toque na peça que fica em contato com a bebida.', 'interna', 'A parede interna é uma segunda garrafa, de aço, dentro da primeira.')
    ] },
    sputnik: { idioma: 'pt-BR', passos: [
      p(null, 'O primeiro satélite', 'No dia quatro de outubro de mil novecentos e cinquenta e sete, a União Soviética pôs em órbita esta esfera de cinquenta e oito centímetros. Foi o primeiro satélite artificial.', 0, 0),
      p('antenas', 'As quatro hastes', 'As antenas são o que mais se vê. No foguete elas iam dobradas para trás. Na separação, molas as abriam.', 0, 0),
      p('radio', 'De onde sai o bip', 'Dentro há um rádio com dois transmissores. Um fala enquanto o outro se cala. Esse bip podia ser ouvido por radioamadores no mundo inteiro.', 100, 0),
      p('baterias', 'Quase tudo é bateria', 'De cada dez quilos do Sputnik, seis são de bateria. São cinquenta e um quilos, que mantiveram o rádio ligado por vinte e dois dias.', 100, 60),
      p('sensores', 'O bip também avisava', 'Se a temperatura ou a pressão saíssem do normal, estes sensores mudavam a duração do bip. Assim, quem estava na Terra saberia de um furo na casca.', 100, 60),
      p('ventilador', 'Vento dentro da esfera', 'A esfera era cheia de nitrogênio. O ventilador fazia o gás circular e levava o calor do rádio até a casca.', 100, 60),
      p('tras', 'A casca que solta calor', 'Esta metade da casca, polida como um espelho, servia de radiador: o calor de dentro saía por ela para o espaço.', 0, 60),
      p('parafusos', 'Tudo bem fechado', 'Trinta e seis parafusos uniam as duas metades sobre um anel de borracha, para o nitrogênio não escapar. Simples e bem vedado, assim começou a era espacial.', 0, 60)
    ], perguntas: [
      t('Toque na peça que enviava o bip para as antenas.', 'radio', 'O rádio tinha dois transmissores, que se alternavam.'),
      q('Qual parte pesava mais no Sputnik?', ['As baterias', 'O rádio', 'As antenas'], 'As baterias somavam cinquenta e um dos oitenta e três quilos.'),
      q('Como o Sputnik avisaria de um furo na casca?', ['Mudando a duração do bip', 'Acendendo uma luz', 'Mandando uma foto'], 'Os sensores de pressão e temperatura alteravam o tamanho dos pulsos.'),
      t('Toque na peça que fazia o gás circular.', 'ventilador', 'O ventilador levava o calor do rádio até a casca.')
    ] }
  };
})();
