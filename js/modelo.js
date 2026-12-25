// Monta no palco um modelo descrito em dados: { cabeca, pecas }.
// Aceita peças uma a uma, para o desenho crescer enquanto a IA ainda escreve.
(function () {
  const T = THREE, D = Math.PI / 180, { num, V, eixo } = Formas;
  const txt = (x, n) => String(x ?? '').trim().slice(0, n);
  const slug = x => txt(x, 60).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  class Modelo {
    static slug(x) { return slug(x); }
    constructor(v) { this.v = v; v.clear(); this.cabeca = {}; this.pecas = new Map(); this.erros = []; this.e = 0; this.c = 0; this.t = 0; this.eixoCorte(); }
    get spec() { return { cabeca: this.cabeca, pecas: [...this.pecas.values()].map(p => p.dados) }; }
    get partes() { return [...this.pecas.values()].map(p => p.ficha); }
    get temCorte() { return this.partes.some(p => p.casca); }
    get temMov() { return [...this.pecas.values()].some(p => p.movs.length); }
    get vista() { const a = this.cabeca.vista || {}; return { yaw: num(a.yaw, 32) * D, pitch: num(a.pitch, 18, -80, 80) * D }; }
    eixoCorte() { const k = this.cabeca.corte || {}; this.n = eixo(k.eixo, 'z'); this.d0 = num(k.pos, 0); }

    // recebe um objeto da IA; devolve o que mudou
    aplicar(o) {
      if (!o || typeof o !== 'object') return null;
      if (o.t === 'modelo') { const { t, ...r } = o; this.cabeca = { ...this.cabeca, ...r }; this.eixoCorte(); this.medir(); return 'modelo'; }
      if (o.t === 'remover') { const p = this.pecas.get(slug(o.id)); if (!p) return null; this.tirar(p); this.pecas.delete(slug(o.id)); this.medir(); return 'remover'; }
      if (o.t === 'peca') return this.peca(o) ? 'peca' : null;
      return null;
    }
    tirar(p) {
      const v = this.v; v.root.remove(p.grupo);
      v.meshes = v.meshes.filter(m => { if (m.userData.part !== p.ficha.id) return true; m.geometry.dispose(); m.userData.C.dispose(); m.userData.G.dispose(); return false; });
      v.meshes.forEach((m, i) => { m.userData.own.uId.value = i + 1; });
    }
    peca(o) {
      const id = slug(o.id || o.nome); if (!id) return false;
      const { t, ...dados } = o; dados.id = id;
      const ficha = { id, nome: txt(o.nome, 60) || id, dado: txt(o.dado, 80), txt: txt(o.txt, 600), aprox: !!o.aprox, casca: !!o.casca };
      const r = V(o.rot).multiplyScalar(D), M = new T.Matrix4().compose(V(o.pos), new T.Quaternion().setFromEuler(new T.Euler(r.x, r.y, r.z)), new T.Vector3(1, 1, 1));
      const geos = [];
      for (const f of (Array.isArray(o.formas) ? o.formas : []).slice(0, 60)) {
        try { geos.push([Formas.fazer(f, M), num(f.tom, num(o.tom, 1), .45, 1.15), !!(f.vidro ?? o.vidro)]); }
        catch (e) { this.erros.push(`${id}: ${e.message}`); }
      }
      if (!geos.length) { this.erros.push(`${id}: nenhuma forma válida`); return false; }
      const velha = this.pecas.get(id); if (velha) this.tirar(velha);
      const grupo = new T.Group(), dentro = new T.Group(); grupo.add(dentro); this.v.root.add(grupo);
      const p = { dados, ficha, grupo, dentro, malhas: [], corte: ficha.casca ? { grupo, n: this.n, d: 0, on: false } : null, sep: o.sep ? V(o.sep) : null, caixa: new T.Box3(),
        movs: (Array.isArray(o.mov) ? o.mov : o.mov ? [o.mov] : []).slice(0, 5).map(m => ({ tipo: m.tipo, eixo: eixo(m.eixo, 'y'), pivo: V(m.pivo), amp: num(m.amp, 0), vel: num(m.vel, .5, -8, 8), fase: num(m.fase, 0), dur: num(m.dur, .3, .02, 1) })) };
      for (const [g, tone, vidro] of geos) { p.malhas.push(this.v.add(g, id, dentro, { tone, vidro, corte: p.corte })); g.computeBoundingBox(); p.caixa.union(g.boundingBox); }
      if (p.corte) {            // face do corte desta peça
        const ordem = 10 + 2 * (this.ordem = (this.ordem || 0) + 1), malhas = [...p.malhas];
        p.contas = malhas.flatMap(m => this.v.contar(m, ordem));
        p.face = this.v.add(new T.PlaneGeometry(2, 2), id, grupo, { face: true }); p.face.renderOrder = ordem + 1; p.malhas.push(p.face);
      }
      this.pecas.set(id, p);
      p.amostra = []; for (const [g] of geos) { const a = g.attributes.position, k = Math.max(1, Math.floor(a.count / 60)); for (let i = 0; i < a.count; i += k) p.amostra.push(new T.Vector3().fromBufferAttribute(a, i)); }
      this.medir(); return true;
    }
    // escala tudo para caber em raio 3, a medida para a qual o traço do viewer foi afinado
    medir() {
      const b = new T.Box3(); for (const p of this.pecas.values()) b.union(p.caixa);
      if (b.isEmpty()) return;
      const s = new T.Vector3(); b.getSize(s); b.getCenter(this.meio = new T.Vector3());
      this.esc = 3 / Math.max(1e-6, s.length() / 2); this.caixa = b;
      this.v.root.scale.setScalar(this.esc); this.v.root.position.copy(this.meio).multiplyScalar(-this.esc);
      for (const p of this.pecas.values()) {      // sem direção dada, separa para longe do centro
        if (p.sep) { p.vetor = p.sep; continue; }
        const c = p.caixa.getCenter(new T.Vector3()).sub(this.meio); p.vetor = c.multiplyScalar(1.1);
      }
      this.pose({ e: this.e, c: this.c });
    }
    pose({ e, c }) {
      this.e = e; this.c = c; if (!this.caixa) return;
      const b = this.caixa, n = this.n;
      const max = [0, 1, 2].reduce((s, i) => s + n.getComponent(i) * (n.getComponent(i) > 0 ? b.max : b.min).getComponent(i), 0);
      for (const p of this.pecas.values()) {
        p.grupo.position.copy(p.vetor).multiplyScalar(e);
        if (p.corte) { p.corte.n = n; p.corte.on = c > .005; p.corte.d = max + (this.d0 - max) * c;
          for (const m of p.contas) m.visible = p.corte.on;
          const L = b.getSize(new T.Vector3()).length() * 1.2;
          p.face.visible = p.corte.on; p.face.scale.set(L, L, 1); p.face.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), n);
          p.face.position.copy(this.meio).addScaledVector(n, p.corte.d - n.dot(this.meio)); }
      }
      this.v.root.updateMatrixWorld(true); this.v.dirty = true;
    }
    animar(t) {
      this.t = t; const q = new T.Quaternion(), W = 2 * Math.PI;
      for (const p of this.pecas.values()) {
        if (!p.movs.length) continue;
        const M = new T.Matrix4(), des = new T.Vector3();
        for (const m of p.movs) {
          const f = m.vel * t + m.fase, s = Math.sin(W * f) - Math.sin(W * m.fase);
          if (m.tipo === 'vaivem') des.addScaledVector(m.eixo, m.amp * s);
          else if (m.tipo === 'pulso') { const x = Math.abs((((m.vel * t - m.fase) % 1) + 1.5) % 1 - .5); if (x < m.dur / 2) des.addScaledVector(m.eixo, m.amp * (.5 + .5 * Math.cos(W * x / m.dur))); }
          else { const a = m.tipo === 'gira' ? W * m.vel * t : m.amp * D * s; q.setFromAxisAngle(m.eixo, a); M.multiply(new T.Matrix4().makeTranslation(m.pivo.x, m.pivo.y, m.pivo.z)).multiply(new T.Matrix4().makeRotationFromQuaternion(q)).multiply(new T.Matrix4().makeTranslation(-m.pivo.x, -m.pivo.y, -m.pivo.z)); }
        }
        M.premultiply(new T.Matrix4().makeTranslation(des.x, des.y, des.z)); M.decompose(p.dentro.position, p.dentro.quaternion, p.dentro.scale);
      }
      this.v.dirty = true;
    }
    // cantos (no mundo) do que precisa caber na tela
    cantos(e, id) {
      const o = []; if (!this.caixa) return o;
      for (const p of id && this.pecas.get(id) ? [this.pecas.get(id)] : this.pecas.values())
        for (let i = 0; i < 8; i++) o.push(new T.Vector3(i & 1 ? p.caixa.max.x : p.caixa.min.x, i & 2 ? p.caixa.max.y : p.caixa.min.y, i & 4 ? p.caixa.max.z : p.caixa.min.z).addScaledVector(p.vetor, e).applyMatrix4(this.v.root.matrixWorld));
      return o;
    }
    // pontos da peça fora da parte cortada, do mais voltado para quem olha ao menos; devolve [local, mundo]
    ancoras(id, para) {
      const p = this.pecas.get(id); if (!p) return [];
      return p.amostra.filter(a => !(p.corte && p.corte.on && p.corte.n.dot(a) > p.corte.d))
        .map(a => { const w = a.clone().applyMatrix4(p.dentro.matrixWorld); return [a, w, w.dot(para)]; }).sort((a, b) => b[2] - a[2]);
    }
    noMundo(id, a) { const p = this.pecas.get(id); return a.clone().applyMatrix4(p.dentro.matrixWorld); }
  }

  // o Sputnik feito à mão, com a mesma interface
  class SputnikPronto {
    constructor(v) {
      v.clear(); this.v = v; this.o = window.SPUTNIK.montar(v); this.fixo = true; this.erros = []; this.temCorte = true; this.temMov = true;
      this.partes = window.SPUTNIK.partes.map(p => ({ ...p, casca: ['escudo', 'frente', 'tras', 'antenas'].includes(p.id) }));
      this.cabeca = { nome: 'Sputnik 1', sub: '4 de outubro de 1957', resumo: 'O primeiro satélite artificial: esfera de 58 cm e 83,6 kg, cheia de nitrogênio.', fontes: [{ titulo: 'The Space Review', url: 'https://thespacereview.com/article/3341/1' }, { titulo: 'RussianSpaceWeb', url: 'https://mail.russianspaceweb.com/sputnik_design.html' }, { titulo: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Sputnik_1' }] };
      this.vista = { yaw: .42, pitch: .3 }; this.pose({ e: 0, c: 0 });
    }
    get spec() { return { fixo: 'sputnik' }; }
    pose(a) { this.o.pose({ e: a.e, c: a.c, a: 1 }); }
    animar(t) { this.o.girar(t * 9); }
    cantos(e, id) {
      const r = { antenas: 6, escudo: 3.4, frente: 3.6, tras: 3.6, baterias: 3, radio: 2.8 }[id] || 2.4;
      const c = new T.Vector3(0, -.9 + e * 3.6, 0), h = id ? [r, r, r] : [3.6, 3.9 + e * 7.4, 3.6];
      if (id) { this.o.pose({ e, c: .85, a: 1 }); c.copy(this.o.centro(id)); }
      return Array.from({ length: 8 }, (_, i) => { const q = new T.Vector3(i & 1 ? h[0] : -h[0], i & 2 ? h[1] : -h[1], i & 4 ? h[2] : -h[2]); return id ? q.add(c) : q.add(c).applyEuler(this.v.root.rotation); });
    }
    ancoras(id) { return [[null, this.o.ancora(id)]]; }
    noMundo(id) { return this.o.ancora(id); }
  }
  window.Modelo = Modelo; window.SputnikPronto = SputnikPronto;
})();
