// Animação de um passo do conserto: a peça sai, volta, gira ou é limpa, e a ferramenta faz o gesto.
(function () {
  const T = THREE, Y = new T.Vector3(0, 1, 0), suave = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, trecho = (t, a, b) => suave((t - a) / (b - a));
  const ACO = '#aeb4bb', AMARELO = '#d9a02c', VERMELHO = '#c23b34', AZUL = '#3f78b5';
  // ferramentas: a ponta fica na origem e o corpo sobe em +Y, com cerca de 1 de comprimento
  const FERRAMENTAS = {
    fenda: [[{ tipo: 'cilindro', r: .022, h: .5, pos: [0, .28, 0] }, ACO], [{ tipo: 'caixa', tam: [.07, .06, .014], pos: [0, .03, 0] }, ACO], [{ tipo: 'torno', perfil: [[0, .5], [.05, .5], [.075, .58], [.06, .66], [.08, .78], [.08, .94], [.05, 1], [0, 1]] }, AMARELO]],
    chave: [[{ tipo: 'caixa', tam: [.08, .035, .72], pos: [0, .02, .5] }, ACO], [{ tipo: 'extrusao', pontos: [[-.13, -.1], [.13, -.1], [.15, .06], [.1, .16], [.065, .16], [.065, 0], [-.065, 0], [-.065, .16], [-.1, .16], [-.15, .06]], prof: .05, rot: [-90, 0, 0], pos: [0, .02, .06] }, ACO], [{ tipo: 'cilindro', r: .085, h: .05, furo: .045, pos: [0, .02, .9] }, ACO]],
    alicate: [[{ tipo: 'caixa', tam: [.05, .26, .06], pos: [-.035, .13, 0], rot: [0, 0, 4] }, ACO], [{ tipo: 'caixa', tam: [.05, .26, .06], pos: [.035, .13, 0], rot: [0, 0, -4] }, ACO], [{ tipo: 'cilindro', r: .07, h: .08, eixo: 'z', pos: [0, .29, 0] }, ACO], [{ tipo: 'tubo', pontos: [[.02, .32, 0], [.14, .5, 0], [.15, .75, 0], [.11, 1, 0]], r: .038 }, VERMELHO], [{ tipo: 'tubo', pontos: [[-.02, .32, 0], [-.14, .5, 0], [-.15, .75, 0], [-.11, 1, 0]], r: .038 }, VERMELHO]],
    pano: [[{ tipo: 'casco', secoes: [[-.26, .4, .05, .03, 0, 3], [-.12, .52, .13, .07, .02, 3], [.05, .5, .1, .05, -.02, 3], [.17, .54, .15, .08, .02, 3], [.28, .36, .05, .03, 0, 3]] }, '#e7dcc0'], [{ tipo: 'torno', perfil: [[0, .08], [.16, .1], [.1, .2], [.05, .3], [0, .32]] }, '#e7dcc0']],
    escova: [[{ tipo: 'caixa', tam: [.12, .05, .4], pos: [0, .16, .1], raio: .02 }, AMARELO], [{ tipo: 'caixa', tam: [.09, .04, .5], pos: [0, .17, .5], raio: .02 }, AMARELO], [{ tipo: 'cilindro', r: .008, h: .14, pos: [-.04, .07, -.07], repetir: [{ n: 5, passo: [.02, 0, 0] }, { n: 9, passo: [0, 0, .042] }] }, '#5a5f66']],
    oleo: [[{ tipo: 'torno', perfil: [[0, 0], [.012, 0], [.03, .3], [.05, .34], [.05, .4], [.17, .46], [.18, .95], [.15, 1], [0, 1]] }, AZUL]]
  };
  // sem gesto da IA, o movimento da peça já diz qual é
  const GESTOS = ['puxar', 'encaixar', 'girar', 'desparafusar', 'parafusar', 'limpar', 'lubrificar', 'trocar', 'olhar'];

  class Cena {
    static get gestos() { return GESTOS; }
    static get ferramentas() { return Object.keys(FERRAMENTAS); }
    constructor(m, passo, parada) {
      this.m = m; this.v = m.v; this.p = m.pecas?.get(passo.peca); this.parada = parada; this.t = 0; if (!this.p) return;
      const g = this.gesto = passo.gesto || { tirar: 'puxar', recolocar: 'encaixar' }[passo.mover] || 'olhar';
      this.modo = passo.mover === 'tirar' ? 'sai' : passo.mover === 'recolocar' ? 'volta' : g === 'trocar' ? 'troca' : 'fica'; this.acao = { limpar: 1, lubrificar: 1, desparafusar: 1, parafusar: 1 }[g] || (passo.ferramenta && passo.ferramenta !== 'mao') ? 2.4 : 0;
      this.dura = this.acao + (this.modo === 'troca' ? 3.4 : this.modo === 'fica' ? (this.acao ? .4 : 0) : 1.9); m.tira(m.foraJa);
      const f = this.f = m.fora.get(passo.peca) || { at: 0, alvo: 0 }; m.fora.set(passo.peca, f); f.preso = true; f.at = this.modo === 'volta' ? 1 : 0;
      this.monta(passo.ferramenta && FERRAMENTAS[passo.ferramenta] ? passo.ferramenta : { limpar: 'pano', lubrificar: 'oleo', desparafusar: 'fenda', parafusar: 'fenda' }[g]); this.anda(0);
    }
    get vive() { return !!this.p && this.dura > 0; }
    // direção em que a peça sai e o ponto da superfície em que a ferramenta trabalha
    monta(nome) {
      const m = this.m, p = this.p, c = p.caixa.getCenter(new T.Vector3()), s = p.caixa.getSize(new T.Vector3()), L = m.caixa.getSize(new T.Vector3()).length();
      const d = this.d = m.saida(p).clone().normalize(), alto = (Math.abs(d.x) * s.x + Math.abs(d.y) * s.y + Math.abs(d.z) * s.z) / 2;
      let topo = null, melhor = -1e9; for (const a of p.amostra) { const q = a.clone().sub(c), h = q.dot(d), k = h - .6 * q.addScaledVector(d, -h).length(); if (k > melhor) { melhor = k; topo = a; } }
      this.ponto = topo ? topo.clone() : c.clone().addScaledVector(d, alto); this.larga = Math.min(.12 * L, .3 * Math.max(s.x, s.y, s.z)); if (!nome) return;
      this.nome = nome; this.tam = Math.min(.34 * L, Math.max(.15 * L, .8 * s.length())); this.g = new T.Group(); this.dentro = new T.Group(); this.g.add(this.dentro); m.v.root.add(this.g);
      for (const [f, cor] of FERRAMENTAS[nome]) this.v.add(Formas.fazer(f, new T.Matrix4()), '_ferramenta', this.dentro, { cor });
      this.g.scale.setScalar(this.tam); this.g.quaternion.setFromUnitVectors(Y, d);
    }
    // fração do gesto já feita (0 a 1) e quanto a peça já saiu
    anda(dt) {
      if (!this.vive) return false; const D = this.dura, folga = 1.1, ciclo = D + folga; this.t += dt; this.fim = this.t >= D;
      const t = this.parada ? (this.modo === 'volta' || this.modo === 'troca' ? D : this.modo === 'sai' ? D : this.acao / 2) : this.t % ciclo, A = this.acao, f = this.f, volta = this.modo === 'volta', x = volta ? 1 - trecho(t, 0, 1.7) : this.modo === 'sai' ? trecho(t, A, A + 1.7) : this.modo === 'troca' ? trecho(t, A, A + 1.4) * (1 - trecho(t, A + 1.9, A + 3.3)) : 0;
      f.at = x; f.giro = this.gesto === 'girar' ? (this.modo === 'fica' ? suave((t % 2) / 2) * .5 : x * 1.5) * 2 * Math.PI : 0; f.eixo = this.d;
      if (this.g) this.usa(volta ? t - 1.8 : t, A); return true;
    }
    usa(t, A) {
      const on = this.parada || (t > 0 && t < A), g = this.g; g.visible = on; if (!on) return; if (this.parada) t = A / 2;
      const chega = Math.min(trecho(t, 0, .4), 1 - trecho(t, A - .35, A)), w = t * 2 * Math.PI, q = this.dentro; q.position.set(0, (1 - chega) * .5, 0); q.rotation.set(0, 0, 0);
      const lado = this.larga / this.tam;
      if (this.nome === 'pano' || this.nome === 'escova') { q.position.x = Math.sin(w * 1.1) * lado; q.position.z = Math.cos(w * .55) * lado * .5; }
      else if (this.nome === 'oleo') { q.rotation.z = .5; q.position.y += .04 + Math.abs(Math.sin(w * .8)) * .05; }
      else if (this.nome === 'alicate') { q.rotation.z = Math.sin(w) * .12; }
      else { const s = this.gesto === 'parafusar' || this.modo === 'volta' ? -1 : 1; q.rotation.y = this.nome === 'chave' ? s * (.9 * Math.abs((t * .9) % 1) - .45) : s * w * .8; }
      g.position.copy(this.ponto);
    }
    solta() { if (this.f) { this.f.preso = false; this.f.giro = 0; } if (this.g) { this.v.tira('_ferramenta'); this.v.root.remove(this.g); this.g = null; this.v.dirty = true; } }
  }
  window.Cena = Cena;
})();
