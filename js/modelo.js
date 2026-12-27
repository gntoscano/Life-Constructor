// Monta no palco um modelo descrito em dados: { cabeca, pecas }.
// Aceita peças uma a uma, para o desenho crescer enquanto a IA ainda escreve.
(function () {
  const T = THREE, D = Math.PI / 180, ZERO = new THREE.Vector3(), { num, V, eixo } = Formas;
  const txt = (x, n) => String(x ?? '').trim().slice(0, n);
  const slug = x => txt(x, 60).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  const cor = x => /^#[0-9a-f]{6}$/i.test(x) ? x : null;

  class Modelo {
    static slug(x) { return slug(x); }
    constructor(v) { this.v = v; v.clear(); this.cabeca = {}; this.pecas = new Map(); this.erros = []; this.e = 0; this.c = 0; this.t = 0; this.eixoCorte(); }
    get spec() { return { cabeca: this.cabeca, pecas: [...this.pecas.values()].map(p => p.dados), ...(this.aula ? { aula: this.aula } : {}), ...(this.relacoes ? { relacoes: this.relacoes } : {}) }; }
    get partes() { return [...this.pecas.values()].map(p => p.ficha); }
    get temCorte() { return this.partes.some(p => p.casca); }
    get temMov() { return [...this.pecas.values()].some(p => p.movs.length); }
    get temCores() { return [...this.pecas.values()].some(p => cor(p.dados.cor) || p.dados.formas?.some(f => cor(f.cor))); }
    get vista() { const a = this.cabeca.vista || {}; return { yaw: num(a.yaw, 32) * D, pitch: num(a.pitch, 18, -80, 80) * D }; }
    eixoCorte() { const k = this.cabeca.corte || {}; this.n = eixo(k.eixo, 'z'); this.d0 = num(k.pos, 0); }

    // recebe um objeto da IA; devolve o que mudou
    aplicar(o) {
      if (!o || typeof o !== 'object') return null;
      if (o.t === 'modelo') { const { t, ...r } = o; this.cabeca = { ...this.cabeca, ...r }; this.eixoCorte(); this.medir(); return 'modelo'; }
      if (o.t === 'remover') { const p = this.pecas.get(slug(o.id)); if (!p) return null; this.tirar(p); this.pecas.delete(slug(o.id)); this.medir(); return 'remover'; }
      if (o.t === 'cor') { const p = this.pecas.get(slug(o.id)); if (!p || !cor(o.cor)) return null; p.dados.cor = o.cor; for (const f of p.dados.formas || []) delete f.cor; for (const m of p.malhas) m.userData.propria = false; this.v.pinta(p.ficha.id, o.cor); return 'cor'; }
      if (o.t === 'peca') return this.peca(o) ? 'peca' : null;
      return null;
    }
    tirar(p) {
      this.v.root.remove(p.grupo); this.v.tira(p.ficha.id);
    }
    peca(o) {
      const id = slug(o.id || o.nome); if (!id) return false;
      const { t, ...dados } = o; dados.id = id;
      const ficha = { id, nome: txt(o.nome, 60) || id, dado: txt(o.dado, 80), txt: txt(o.txt, 600), aprox: !!o.aprox, casca: !!o.casca, falha: txt(o.falha, 400), liga: (Array.isArray(o.liga) ? o.liga : []).slice(0, 6).map(slug).filter(x => x && x !== id) };
      const r = V(o.rot).multiplyScalar(D), M = new T.Matrix4().compose(V(o.pos), new T.Quaternion().setFromEuler(new T.Euler(r.x, r.y, r.z)), new T.Vector3(1, 1, 1));
      const geos = [];
      for (const f of (Array.isArray(o.formas) ? o.formas : []).slice(0, 60)) {
        try { geos.push([Formas.fazer(f, M), num(f.tom, num(o.tom, 1), .45, 1.15), !!(f.vidro ?? o.vidro), cor(f.cor)]); }
        catch (e) { this.erros.push(`${id}: ${e.message}`); }
      }
      if (!geos.length) { this.erros.push(`${id}: nenhuma forma válida`); return false; }
      const velha = this.pecas.get(id); if (velha) this.tirar(velha);
      const grupo = new T.Group(), dentro = new T.Group(); grupo.add(dentro); this.v.root.add(grupo);
      const p = { dados, ficha, grupo, dentro, malhas: [], corte: ficha.casca ? { grupo, n: this.n, d: 0, on: false } : null, sep: o.sep ? V(o.sep) : null, caixa: new T.Box3(),
        movs: (Array.isArray(o.mov) ? o.mov : o.mov ? [o.mov] : []).slice(0, 5).map(m => ({ tipo: m.tipo, eixo: eixo(m.eixo, 'y'), pivo: V(m.pivo), amp: num(m.amp, 0), vel: num(m.vel, .5, -8, 8), fase: num(m.fase, 0), dur: num(m.dur, .3, .02, 1) })) };
      for (const [g, tone, vidro, propria] of geos) { const a = this.v.add(g, id, dentro, { tone, vidro, corte: p.corte, cor: propria || cor(o.cor) }); a.userData.propria = !!propria; p.malhas.push(a); g.computeBoundingBox(); p.caixa.union(g.boundingBox); }
      if (p.corte) {            // face do corte desta peça
        const ordem = 10 + 2 * (this.ordem = (this.ordem || 0) + 1), malhas = [...p.malhas];
        p.contas = malhas.flatMap(m => this.v.contar(m, ordem));
        p.face = this.v.add(new T.PlaneGeometry(2, 2), id, grupo, { face: true, cor: cor(o.cor) }); p.face.renderOrder = ordem + 1; p.malhas.push(p.face);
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
      for (const p of this.pecas.values()) p.vetor = null;      // a vista separada é calculada quando for usada
      this.pose({ e: this.e, c: this.c });
    }
    // Vista separada: cada peça sai na direção pedida pela IA, mas só para quando não encosta
    // em nenhuma das outras nem fica dentro de uma delas, com uma folga entre as duas.
    separar() {
      const P = [...this.pecas.values()]; if (P.every(p => p.vetor)) return;
      const tam = this.caixa.getSize(new T.Vector3()), L = Math.max(tam.x, tam.y, tam.z), h = L / 56, S = 256, O = 96, folga = 2;
      const ocupado = new Uint32Array(S ** 3 / 32), marca = (x, y, z) => { if (((x | y | z) & ~255) === 0) { const i = x + S * (y + S * z); ocupado[i >> 5] |= 1 << (i & 31); } };
      const livre = (l, d, t) => {
        const a = Math.round(d.x * t / h), b = Math.round(d.y * t / h), c = Math.round(d.z * t / h);
        for (let i = 0; i < l.length; i += 3) { const x = l[i] + a, y = l[i + 1] + b, z = l[i + 2] + c; if (((x | y | z) & ~255) === 0) { const k = x + S * (y + S * z); if (ocupado[k >> 5] >>> (k & 31) & 1) return false; } }
        return true;
      };
      const passo = h, longe = 2.2 * L, sai = (l, d, t0, atras) => {      // atras: vão livre que a peça deixa para trás, maior nas peças largas, para uma não tapar a outra
        for (let t = t0; t <= longe; t += passo) if (livre(l, d, t) && (t < h / 2 || (livre(l, d, t - atras / 2) && livre(l, d, t - atras)))) return t; return Infinity;
      };
      const eixos = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(a => new T.Vector3(...a));
      const fila = P.map(p => {
        const centro = p.caixa.getCenter(new T.Vector3()).sub(this.meio), s = p.sep || centro.clone().multiplyScalar(1.1), t = Math.min(s.length(), longe), parada = t < h / 2;
        const d = !parada ? s.clone().normalize() : centro.length() > h ? centro.clone().normalize() : new T.Vector3(0, 1, 0), v = p.caixa.getSize(new T.Vector3());
        return { p, d, t: parada ? 0 : t, parada, ordem: centro.dot(d), larga: a => Math.min(.1 * L, .2 * Math.max(...['x', 'y', 'z'].map(k => v[k] * (1 - Math.abs(a[k]))))), vol: (v.x + h) * (v.y + h) * (v.z + h), cel: this.celulas(p, h, O) };
      }).sort((a, b) => a.parada !== b.parada ? (a.parada ? -1 : 1) : a.parada ? b.vol - a.vol : Math.abs(a.t - b.t) > h ? a.t - b.t : a.ordem - b.ordem);
      for (const f of fila) {
        let d = f.d, t = sai(f.cel.l, d, f.t, f.larga(d));
        if (t - f.t > .75 * L) for (const a of eixos) {      // nessa direção sairia longe demais: procura outra mais curta
          const u = sai(f.cel.l, a, Math.min(f.t, .1 * L), f.larga(a)); if (u * 1.6 < t) { d = a; t = u * 1.6; f.curto = u; }
        }
        t = f.curto ?? t; f.p.vetor = d.clone().multiplyScalar(Number.isFinite(t) ? t : f.t);
        const [a, b, c] = ['x', 'y', 'z'].map(k => Math.round(f.p.vetor[k] / h)), { g, n, o } = f.cel, m = n.map(k => k + 2 * folga), G = new Uint8Array(m[0] * m[1] * m[2]);
        for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++) if (g[x + n[0] * (y + n[1] * z)]) G[x + folga + m[0] * (y + folga + m[1] * (z + folga))] = 1;
        for (const [q, k] of [[1, 0], [m[0], 1], [m[0] * m[1], 2]]) {      // engorda a peça pela folga, um eixo por vez
          const F = G.slice(), w = [0, 0, 0];
          for (w[2] = 0; w[2] < m[2]; w[2]++) for (w[1] = 0; w[1] < m[1]; w[1]++) for (w[0] = 0; w[0] < m[0]; w[0]++) { const i = w[0] + m[0] * (w[1] + m[1] * w[2]); if (F[i]) for (let j = -folga; j <= folga; j++) if (w[k] + j >= 0 && w[k] + j < m[k]) G[i + j * q] = 1; }
        }
        for (let i = 0, z = 0; z < m[2]; z++) for (let y = 0; y < m[1]; y++) for (let x = 0; x < m[0]; x++, i++) if (G[i]) marca(x + o[0] - folga + a, y + o[1] - folga + b, z + o[2] - folga + c);
      }
    }
    // células que a peça ocupa numa grade de lado h; o vão cercado em dois eixos (dentro de um anel ou copo) conta como ocupado
    celulas(p, h, O) {
      const min = p.caixa.min.clone().sub(this.caixa.min).divideScalar(h).floor(), max = p.caixa.max.clone().sub(this.caixa.min).divideScalar(h).floor();
      const o = [min.x, min.y, min.z], n = [max.x - min.x + 1, max.y - min.y + 1, max.z - min.z + 1], g = new Uint8Array(n[0] * n[1] * n[2]);
      const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), q = new T.Vector3();
      const poe = v => { const x = Math.floor((v.x - this.caixa.min.x) / h) - o[0], y = Math.floor((v.y - this.caixa.min.y) / h) - o[1], z = Math.floor((v.z - this.caixa.min.z) / h) - o[2]; if (x >= 0 && y >= 0 && z >= 0 && x < n[0] && y < n[1] && z < n[2]) g[x + n[0] * (y + n[1] * z)] = 1; };
      for (const m of p.malhas) {
        if (m === p.face) continue; const pos = m.geometry.attributes.position, ix = m.geometry.index, N = ix ? ix.count : pos.count, k = i => ix ? ix.getX(i) : i;
        for (let i = 0; i < N; i += 3) {
          a.fromBufferAttribute(pos, k(i)); b.fromBufferAttribute(pos, k(i + 1)).sub(a); c.fromBufferAttribute(pos, k(i + 2)).sub(a);
          const u = Math.min(120, Math.ceil(b.length() / h * 1.3)) || 1, w = Math.min(120, Math.ceil(c.length() / h * 1.3)) || 1;
          for (let r = 0; r <= u; r++) for (let s = 0; s <= w && r / u + s / w <= 1.0001; s++) poe(q.copy(a).addScaledVector(b, r / u).addScaledVector(c, s / w));
        }
      }
      const cerca = new Uint8Array(g.length), pulo = [1, n[0], n[0] * n[1]];
      for (let e = 0; e < 3; e++) { const f = (e + 1) % 3, i2 = (e + 2) % 3;
        for (let y = 0; y < n[f]; y++) for (let z = 0; z < n[i2]; z++) { const i0 = y * pulo[f] + z * pulo[i2]; let x0 = 0, x1 = n[e] - 1; while (x0 <= x1 && !g[i0 + x0 * pulo[e]]) x0++; while (x1 > x0 && !g[i0 + x1 * pulo[e]]) x1--; for (let x = x0; x <= x1; x++) cerca[i0 + x * pulo[e]]++; } }
      const l = []; for (let i = 0, z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++, i++) if (g[i] || cerca[i] > 1) { g[i] = 1; l.push(x + o[0] + O, y + o[1] + O, z + o[2] + O); }
      return { g, n, o: o.map(v => v + O), l };
    }
    pose({ e, c }) {
      this.e = e; this.c = c; if (!this.caixa) return; if (e > 0 || this.fora?.size) this.separar();
      const b = this.caixa, n = this.n;
      const max = [0, 1, 2].reduce((s, i) => s + n.getComponent(i) * (n.getComponent(i) > 0 ? b.max : b.min).getComponent(i), 0);
      for (const p of this.pecas.values()) {
        const f = this.fora?.get(p.ficha.id), k = f?.at || 0; if (k > e) p.grupo.position.copy(this.saida(p)).multiplyScalar(k); else if (e > 0) p.grupo.position.copy(p.vetor).multiplyScalar(e); else p.grupo.position.set(0, 0, 0);
        p.grupo.quaternion.identity(); if (f?.giro) { const c = p.caixa.getCenter(new T.Vector3()); p.grupo.quaternion.setFromAxisAngle(f.eixo, f.giro); p.grupo.position.add(c).sub(c.clone().applyQuaternion(p.grupo.quaternion)); }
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
    // peças tiradas uma a uma (conserto): cada uma vai e volta sozinha, sem separar o resto
    tira(ids) { this.foraJa = ids; this.fora ||= new Map(); for (const [, f] of this.fora) f.alvo = 0; for (const id of ids || []) if (this.pecas.has(id)) { const f = this.fora.get(id) || { at: 0 }; f.alvo = 1; this.fora.set(id, f); } this.v.dirty = true; }
    // a peça que na vista separada fica parada também precisa sair, se for a do conserto
    saida(p) { if (!p.vetor) this.separar(); const L = this.caixa.getSize(new T.Vector3()).length(); return p.vetor.length() > .03 * L ? p.vetor : p.saida ||= new T.Vector3(0, .35 * L, 0); }
    andaFora(k) { let mexe = false; for (const [id, f] of this.fora || []) { if (f.preso) continue; if (f.at === f.alvo) { if (!f.alvo) this.fora.delete(id); continue; } f.at = Math.abs(f.alvo - f.at) > .002 ? f.at + (f.alvo - f.at) * k : f.alvo; mexe = true; } return mexe; }
    // deixa à vista só estas peças; sem lista, todas
    so(ids) { for (const [id, p] of this.pecas) p.grupo.visible = !ids || ids.has(id); this.v.dirty = true; }
    // ponto da peça mais perto do centro dela, para as setas
    meioDe(id) {
      const p = this.pecas.get(id); if (!p) return null;
      if (!p.nucleo) { const c = new T.Vector3(); for (const a of p.amostra) c.add(a); c.divideScalar(p.amostra.length || 1); p.nucleo = p.amostra.reduce((b, a) => a.distanceToSquared(c) < b.distanceToSquared(c) ? a : b, p.amostra[0]); }
      return this.noMundo(id, p.nucleo);
    }
    // cantos (no mundo) do que precisa caber na tela
    cantos(e, id, vai) {
      const o = [], alvo = p => vai ?? (this.fora?.get(p.ficha.id)?.alvo || 0); if (!this.caixa) return o; if (e > 0 || this.fora?.size) this.separar();
      for (const p of id && this.pecas.get(id) ? [this.pecas.get(id)] : this.pecas.values())
        for (let i = 0; i < 8; i++) o.push(new T.Vector3(i & 1 ? p.caixa.max.x : p.caixa.min.x, i & 2 ? p.caixa.max.y : p.caixa.min.y, i & 4 ? p.caixa.max.z : p.caixa.min.z).addScaledVector(...(alvo(p) > e ? [this.saida(p), alvo(p)] : [p.vetor || ZERO, e])).applyMatrix4(this.v.root.matrixWorld));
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
    aplicar(o) { if (o.t !== 'cor') return null; this.temCores = true; this.v.pinta(o.id, o.cor); return 'cor'; }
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
    meioDe(id) { return this.o.ancora(id); }
  }
  window.Modelo = Modelo; window.SputnikPronto = SputnikPronto;
})();
