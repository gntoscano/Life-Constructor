// Sputnik 1 (PS-1). Unidade: 1 = 100 mm. Eixo +Y = frente do satélite.
// "vista" é o ângulo e a separação usados quando a peça é escolhida.
// "aprox: true" marca peças cuja posição ou forma é interpretação, não medida publicada.
window.SPUTNIK = {
  nome: 'Sputnik 1',
  partes: [
    { id: 'escudo', nome: 'Escudo térmico', dado: '1 mm de espessura',
      txt: 'Calota de liga de alumínio polida que cobre a metade da frente. Reflete a luz do Sol e ajuda a segurar a temperatura lá dentro.' },
    { id: 'frente', nome: 'Casca da frente', dado: '2 mm de alumínio',
      txt: 'Meia esfera que sustenta quase tudo: nela se prendem as antenas, o bloco de baterias e o transmissor.' },
    { id: 'antenas', nome: 'Antenas', dado: '2 de 2,4 m e 2 de 2,9 m',
      txt: 'Quatro hastes de metal. No foguete iam dobradas para trás; na separação, molas as abriam até 35° do eixo.' },
    { id: 'parafusos', nome: 'Anel e parafusos', dado: '36 parafusos',
      txt: 'Unem as duas metades sobre um anel de borracha. A vedação mantém o nitrogênio dentro, a 1,3 atmosfera.' },
    { id: 'radio', nome: 'Transmissor D-200', dado: '3,5 kg e 1 W',
      txt: 'Caixa de 100 × 130 × 390 mm com dois transmissores a válvula, em 20,005 e 40,002 MHz. Um fala enquanto o outro se cala. É daqui que sai o bip.' },
    { id: 'baterias', nome: 'Baterias de prata-zinco', dado: '51 kg, 61% da massa',
      txt: 'Três baterias num bloco em forma de porca de oito lados, com o rádio no furo do meio. Duas alimentam o rádio e a terceira, o ventilador e o comutador. Duraram 22 dias.' },
    { id: 'comutador', nome: 'Comutador', dado: 'alterna os dois sinais', aprox: true,
      txt: 'Liga um transmissor de cada vez, em pulsos de cerca de 0,3 segundo.' },
    { id: 'sensores', nome: 'Sensores', dado: '0 °C, 50 °C e 0,35 atm', aprox: true, vista: { yaw: -.75, pitch: .35, e: .6 },
      txt: 'Se a temperatura saísse dessa faixa ou a pressão caísse abaixo do limite, a duração do bip mudava. Era assim que o satélite avisava de um problema, como um furo na casca.' },
    { id: 'ventilador', nome: 'Ventilador', dado: 'liga com o calor', aprox: true,
      txt: 'Faz o nitrogênio circular e leva o calor do rádio até a casca. As fontes divergem sobre quando ligava: acima de 30 °C ou de 36 °C.' },
    { id: 'tras', nome: 'Casca de trás', dado: '2 mm de alumínio',
      txt: 'A outra meia esfera, polida como um espelho. Também serve de radiador: o calor do interior sai por ela.' }
  ],

  montar(v) {
    const T = THREE, { merge, revolve } = Viewer, D = Math.PI / 180;
    const box = (w, h, d, x = 0, y = 0, z = 0) => new T.BoxGeometry(w, h, d).translate(x, y, z);
    const cyl = (r, h, x = 0, y = 0, z = 0, r2 = r, s = 24) => new T.CylinderGeometry(r2, r, h, s).translate(x, y, z);
    const grupo = (pai = v.root) => { const g = new T.Group(); pai.add(g); return g; };
    const arco = (r, a, b, tag, n = 48) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * D; return [Math.max(0, r * Math.cos(t)), r * Math.sin(t), tag]; });

    v.root.rotation.set(0, 0, 62 * D);
    const G = {}; for (const k of ['escudo', 'frente', 'radio', 'bloco', 'vent', 'tras']) G[k] = grupo();

    // ---- cascas (perfis reais: 2 mm de casca, 1 mm de escudo)
    const perfil = {
      escudo: [...arco(2.9, 1.5, 90, 'e'), ...arco(2.89, 90, 1.5, 'i')],
      frente: [...arco(2.86, 0, 90, 'e'), ...arco(2.84, 90, 0, 'i')],
      aba: [[2.85, 0], [2.85, .13], [2.66, .13], [2.66, 0]],
      tras: [...arco(2.86, 0, -90, 'e'), ...arco(2.84, -90, -2.6, 'i'), [2.66, -.13], [2.66, 0]]
    };
    const casca = {
      escudo: v.add(revolve(perfil.escudo, 0), 'escudo', G.escudo, { tone: 1.04 }),
      frente: v.add(revolve(perfil.frente, 0), 'frente', G.frente),
      aba: v.add(revolve(perfil.aba, 0), 'frente', G.frente),
      tras: v.add(revolve(perfil.tras, 0), 'tras', G.tras)
    };
    v.add(new T.TorusGeometry(2.875, .02, 10, 160).rotateX(Math.PI / 2), 'parafusos', G.frente, { tone: .7 });
    const parafusos = gap => {       // os 36, menos os que caem na fatia aberta
      const l = [];
      for (let i = 0; i < 36; i++) {
        const g = (i + .5) * 10, a = g * D, x = 2.74 * Math.sin(a), z = 2.74 * Math.cos(a);
        if (Math.min(g, 360 - g) < gap / 2) continue;
        l.push(cyl(.055, .09, x, .175, z, .055, 6), cyl(.026, .4, x, .02, z, .026, 8));
      }
      return merge(l);
    };
    const malhaParaf = v.add(parafusos(0), 'parafusos', G.frente, { tone: .85 });
    // entrada vedada de cabos, no polo de trás
    v.add(merge([cyl(.34, .1, 0, -2.88), cyl(.2, .16, 0, -2.98)]), 'tras', G.tras, { tone: .92 });

    // ---- antenas: base a 22° à frente da junta; dobradas ficam a 23° do eixo, abertas a 35°
    const hastes = [], LAT = 22 * D;
    [[45, 2.4], [225, 2.4], [135, 2.9], [315, 2.9]].forEach(([az, m]) => {
      const pivo = grupo(G.frente); pivo.rotation.y = az * D;
      const base = grupo(pivo); base.position.set(0, 2.9 * Math.sin(LAT), 2.9 * Math.cos(LAT)); base.rotation.x = Math.PI / 2 - LAT;
      v.add(merge([cyl(.3, .07, 0, .03), cyl(.24, .1, 0, .11, 0, .17)]), 'antenas', base, { tone: .97 });
      const giro = grupo(pivo); giro.position.set(0, 3.06 * Math.sin(LAT), 3.06 * Math.cos(LAT));
      v.add(merge([new T.SphereGeometry(.15, 24, 16), cyl(.1, .5, 0, .3, 0, .065)]), 'antenas', giro, { tone: .9 });
      const h = v.add(new T.CylinderGeometry(.018, .045, m * 10, 14, 12).translate(0, m * 5 + .5, 0), 'antenas', giro, { minPx: 1.3 });
      hastes.push({ giro, h, m });
    });

    // ---- transmissor: 100 × 130 × 390 mm, preso à casca da frente por amortecedores
    G.radio.position.y = .35;
    v.add(box(1, 3.9, 1.3), 'radio', G.radio);
    v.add(merge([box(1.06, .07, 1.36, 0, 1.92), box(1.06, .07, 1.36, 0, -1.92), box(1.06, .07, 1.36, 0, .05)]), 'radio', G.radio, { tone: .86 });
    const val = [], base = [];
    for (const y0 of [.98, -.95]) {
      for (const x of [-.24, .24]) for (const dy of [-.42, .42]) {
        val.push(cyl(.1, .42, x, y0 + dy, .74), new T.SphereGeometry(.1, 16, 8, 0, 7, 0, Math.PI / 2).translate(x, y0 + dy + .21, .74));
        base.push(cyl(.125, .1, x, y0 + dy - .24, .74));
      }
      base.push(box(.8, .05, .04, 0, y0, .67));
    }
    v.add(merge(val), 'radio', G.radio, { tone: 1.05 }); v.add(merge(base), 'radio', G.radio, { tone: .7 });
    v.add(merge([-.3, .3].flatMap(x => [cyl(.12, .16, x, -2.02), cyl(.07, .24, x, -2.1)])), 'radio', G.radio, { tone: .8 });
    const mola = [];
    for (const x of [-.36, .36]) for (const z of [-.45, .45]) { for (let i = 0; i < 4; i++) mola.push(new T.TorusGeometry(.09, .022, 8, 20).rotateX(Math.PI / 2).translate(x, 2 + i * .085, z)); mola.push(cyl(.045, .42, x, 2.14, z)); }
    v.add(merge(mola), 'radio', G.radio, { tone: .8 });

    // ---- bloco de energia: prisma de oito lados, 450 × 270 mm
    const oct = (ri, h, furo) => {
      const s = new T.Shape(), R = ri / Math.cos(22.5 * D);
      for (let i = 0; i < 8; i++) { const a = (22.5 + 45 * i) * D; s[i ? 'lineTo' : 'moveTo'](R * Math.cos(a), R * Math.sin(a)); }
      s.closePath();
      if (furo) { const p = new T.Path(); furo(p); s.holes.push(p); }
      return new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2);
    };
    const ret = (w, d) => p => { p.moveTo(-w / 2, -d / 2); p.lineTo(-w / 2, d / 2); p.lineTo(w / 2, d / 2); p.lineTo(w / 2, -d / 2); p.closePath(); };
    const octFuro = ri => p => { const R = ri / Math.cos(22.5 * D); for (let i = 7; i >= 0; i--) { const a = (22.5 + 45 * i) * D; p[i === 7 ? 'moveTo' : 'lineTo'](R * Math.cos(a), R * Math.sin(a)); } p.closePath(); };
    v.add(oct(2.25, .08, ret(1.1, 1.4)).translate(0, -1.35, 0), 'baterias', G.bloco, { tone: .95 });
    v.add(oct(2.25, .1, octFuro(2.1)).translate(0, 1.25, 0), 'baterias', G.bloco, { tone: .95 });
    const lado = 4.5 * Math.tan(22.5 * D), placas = [];
    for (let i = 0; i < 8; i++) {
      const g = grupo(G.bloco); g.rotation.y = i * 45 * D; g.position.y = 1.25;
      const f = i > 4 ? 8 - i : i;           // distância até a face voltada para o corte
      const m = v.add(merge([box(lado - .01, 2.52, .05, 0, -1.26, 2.22), ...(f % 2 ? [] : [box(lado * .62, 1.7, .02, 0, -1.26, 2.255)])]), 'baterias', g);
      placas.push({ m, f });
    }
    const bateria = (w, d, x, z, nx, nz) => {
      v.add(box(w, 2.2, d, x, -.15, z), 'baterias', G.bloco, { tone: 1.02 });
      v.add(merge([box(w + .03, .07, d + .03, x, .55, z), box(w + .03, .07, d + .03, x, -.85, z)]), 'baterias', G.bloco, { tone: .82 });
      const t = [];
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) t.push(cyl(.075, .13, x + ((i + .5) / nx - .5) * w * .9, 1.01, z + ((j + .5) / nz - .5) * d * .9));
      v.add(merge(t), 'baterias', G.bloco, { tone: .75 });
    };
    bateria(1.3, 2, -1.4, 0, 4, 6); bateria(1.3, 2, 1.4, 0, 4, 6); bateria(1.36, 1.1, 0, -1.45, 4, 3);
    v.add(merge([0, 1, 2, 3].map(i => box(.3, .12, .46, 0, .02, 2.45).rotateY((45 + 90 * i) * D))), 'baterias', G.bloco, { tone: .85 });
    // comutador
    v.add(box(1.1, .9, .9, 0, -.78, 1.32), 'comutador', G.bloco);
    v.add(merge([cyl(.27, .12, 0, 0, 0).rotateX(Math.PI / 2).translate(-.2, -.76, 1.82), box(.06, .3, .05, -.2, -.72, 1.9), ...[0, 1, 2].map(i => cyl(.05, .1).rotateX(Math.PI / 2).translate(.36, -.52 - i * .24, 1.8))]), 'comutador', G.bloco, { tone: .8 });
    // sensores de temperatura e pressão, sobre as baterias
    v.add(merge([cyl(.27, .1, -1.35, 1.38, .3), cyl(.2, .2, -1.35, 1.52, .3), cyl(.06, .16, -1.35, 1.68, .3), box(.44, .3, .36, 1.35, 1.36, .3), cyl(.07, .2, 1.24, 1.6, .3), cyl(.07, .2, 1.46, 1.6, .3)]), 'sensores', G.bloco, { tone: .92 });
    // cabos (somem na vista explodida)
    const cabos = grupo(), tubo = (p, r = .035) => new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q => new T.Vector3(...q))), 40, r, 8);
    v.add(merge([45, 135, 225, 315].map(a => { const s = Math.sin(a * D), c = Math.cos(a * D); return tubo([[.4 * s, 1.95, .5 * c], [1.0 * s, 2.12, 1.0 * c], [1.9 * s, 1.75, 1.9 * c], [2.6 * s, 1.05, 2.6 * c]]); })), 'radio', cabos, { tone: .6 });
    v.add(merge([tubo([[-1.35, 1.6, .5], [-1.0, 1.75, .8], [-.5, 1.5, .7]]), tubo([[1.35, 1.7, .3], [1.0, 1.85, .7], [.5, 1.5, .65]])]), 'sensores', cabos, { tone: .6 });

    // ---- ventilador
    G.vent.position.y = -2.12;
    v.add(revolve([[.92, -.2], [.92, .2], [.86, .2], [.86, -.2]], 0, 64), 'ventilador', G.vent);
    v.add(merge([...[0, 1, 2].map(i => box(1.76, .05, .09, 0, -.17).rotateY(i * 60 * D)), cyl(.24, .26, 0, -.3)]), 'ventilador', G.vent, { tone: .85 });
    v.add(merge([0, 1, 2, 3].map(i => box(.09, .62, .09, .96, .45).rotateY((45 + 90 * i) * D))), 'ventilador', G.vent, { tone: .85 });
    const helice = grupo(G.vent), pas = [cyl(.19, .22, 0, .02)];
    for (let i = 0; i < 6; i++) pas.push(box(.6, .025, .3, 0, 0, 0).rotateX(.5).translate(.5, .02, 0).rotateY(i * 60 * D));
    v.add(merge(pas), 'ventilador', helice, { tone: .93 });

    // ---- poses
    const desloc = { escudo: 10.4, frente: 7.1, radio: 4.35, bloco: 0, vent: -1.5, tras: -4.3 };
    let corteAtual = -1;
    const centro = { escudo: ['escudo', 2.4], frente: ['frente', 1.6], parafusos: ['frente', .1], radio: ['radio', 0], baterias: ['bloco', 0], comutador: ['bloco', -.78, 1.4], sensores: ['bloco', 1.5], ventilador: ['vent', 0], tras: ['tras', -1.7], antenas: ['frente', 0] };
    return {
      hastes,
      // e: explosão 0..1 · c: corte 0..1 · a: antenas abertas 0..1
      pose({ e, c, a }) {
        for (const k in desloc) G[k].position.y = desloc[k] * e + (k === 'radio' ? .35 : k === 'vent' ? -2.12 : 0);
        cabos.visible = e < .02;
        for (const h of hastes) h.giro.rotation.x = Math.PI - (23 + 12 * a) * D;
        if (Math.abs(c - corteAtual) > .001) {
          corteAtual = c;
          // na frente o corte passa entre as antenas (até 66°); atrás abre até 190°
          const ab = { escudo: 66, frente: 66, aba: 190, tras: 190 };
          for (const k in casca) { casca[k].geometry.dispose(); casca[k].geometry = revolve(perfil[k], ab[k] * D * c); }
          malhaParaf.geometry.dispose(); malhaParaf.geometry = parafusos(190 * c);
          for (const p of placas) { const s = p.f <= 1 ? Math.max(0, 1 - Math.max(0, c - .45) / .55) : 1; p.m.visible = s > .01; p.m.scale.y = Math.max(.01, s); }
        }
        v.root.updateMatrixWorld(true); v.dirty = true;
      },
      girar(t) { helice.rotation.y = t; v.dirty = true; },
      centro(id) { const [g, y, z = 0] = centro[id]; return G[g].localToWorld(new T.Vector3(0, y, z)); },
      ancora(id) {      // ponto de onde sai a linha do rótulo
        if (id === 'antenas') return hastes[3].giro.localToWorld(new T.Vector3(0, 2.2, 0));
        const p = { escudo: [0, 2.7, 1], frente: [-1.9, 1.7, 1.2], parafusos: [-2.7, .1, .4], radio: [.25, -.2, .66], baterias: [-1.4, .2, 1], comutador: [0, -.7, 1.8], sensores: [-1.35, 1.6, .3], ventilador: [-.8, 0, .4], tras: [-2, -2, 0] }[id];
        return G[centro[id][0]].localToWorld(new T.Vector3(...p));
      }
    };
  }
};
