// Formas: transforma a descrição de uma peça (dados, nunca código) em geometria.
// Toda forma fechada sai com as faces voltadas para fora, porque o corte do viewer.js depende disso.
(function () {
  const T = THREE, D = Math.PI / 180, V = (a, d = [0, 0, 0]) => new T.Vector3(...[0, 1, 2].map(i => num(a && a[i], d[i])));
  const num = (x, d = 0, a = -1e6, b = 1e6) => { x = typeof x === 'string' ? parseFloat(x) : x; return Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : d; };
  const pos = (x, d) => Math.max(1e-4, num(x, d));
  const EIXO = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
  const eixo = (e, d = 'y') => { const v = Array.isArray(e) ? V(e) : new T.Vector3(...(EIXO[e] || EIXO[d])); return v.length() < 1e-6 ? new T.Vector3(...EIXO[d]) : v.normalize(); };

  const solta = g => g.index ? g.toNonIndexed() : g;
  const dePos = p => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p instanceof Float32Array ? p : new Float32Array(p), 3)); return g; };
  const volume = g => {
    const p = g.attributes.position.array; let s = 0;
    for (let i = 0; i < p.length; i += 9) s += p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) - p[i + 1] * (p[i + 3] * p[i + 8] - p[i + 5] * p[i + 6]) + p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6]);
    return s;
  };
  const avesso = g => {       // vira as faces e as normais
    for (const k of ['position', 'normal']) {
      const a = g.attributes[k]; if (!a) continue;
      const v = a.array;
      for (let i = 0; i < v.length; i += 9) for (let j = 0; j < 3; j++) { const t = v[i + 3 + j]; v[i + 3 + j] = v[i + 6 + j]; v[i + 6 + j] = t; }
      if (k === 'normal') for (let i = 0; i < v.length; i++) v[i] = -v[i];
    }
    return g;
  };
  const paraFora = g => {
    if (volume(g) < 0) avesso(g);
    const p = g.attributes.position.array, n = g.attributes.normal.array; let s = 0;
    for (let i = 0; i < p.length; i += 9) {
      const a = [p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]], b = [p[i + 6] - p[i], p[i + 7] - p[i + 1], p[i + 8] - p[i + 2]];
      s += (a[1] * b[2] - a[2] * b[1]) * n[i] + (a[2] * b[0] - a[0] * b[2]) * n[i + 1] + (a[0] * b[1] - a[1] * b[0]) * n[i + 2];
    }
    if (s < 0) for (let i = 0; i < n.length; i++) n[i] = -n[i];
    return g;
  };
  // normais suaves, com quina viva onde o ângulo passa do limite
  const quinas = (g, graus = 32) => {
    const p = g.attributes.position.array, n = new Float32Array(p.length), faces = new Map(), lim = Math.cos(graus * D), chaves = [];
    const e = new T.Vector3(), f = new T.Vector3();
    g.computeBoundingSphere(); const q = 2e4 / (g.boundingSphere.radius || 1);
    for (let i = 0; i < p.length; i += 9) {
      e.set(p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]); f.set(p[i + 6] - p[i], p[i + 7] - p[i + 1], p[i + 8] - p[i + 2]);
      e.cross(f); const L = e.length() || 1, r = [e.x, e.y, e.z, e.x / L, e.y / L, e.z / L];
      for (let j = 0; j < 9; j += 3) {
        const k = Math.round(p[i + j] * q) + '|' + Math.round(p[i + j + 1] * q) + '|' + Math.round(p[i + j + 2] * q);
        chaves.push(k, r); const l = faces.get(k); l ? l.push(r) : faces.set(k, [r]);
      }
    }
    for (let i = 0; i < chaves.length; i += 2) {
      const r = chaves[i + 1]; let x = 0, y = 0, z = 0;
      for (const s of faces.get(chaves[i])) if (s[3] * r[3] + s[4] * r[4] + s[5] * r[5] > lim) { x += s[0]; y += s[1]; z += s[2]; }
      const L = Math.hypot(x, y, z) || 1, o = i / 2 * 3; n[o] = x / L; n[o + 1] = y / L; n[o + 2] = z / L;
    }
    g.setAttribute('normal', new T.BufferAttribute(n, 3)); return g;
  };
  const junta = l => Viewer.merge(l);

  // ---------- torno: perfil [[raio, altura], ...] girado em volta de Y
  const torno = (perfil, seg, oco) => {
    let p = perfil.map(q => [Math.max(0, num(q[0])), num(q[1])]).filter((q, i, a) => !i || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > 1e-6);
    if (p.length < 2) throw Error('perfil curto');
    const R = Math.max(...p.map(q => q[0])), anel = p.length > 3 && Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < 1e-5 * R + 1e-9;
    if (oco > 0 && !anel) {   // parede: o perfil e sua paralela por dentro
      const lados = [1, -1].map(s => p.map((q, i) => {
        const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)];
        const n1 = i ? [q[1] - a[1], a[0] - q[0]] : null, n2 = i < p.length - 1 ? [b[1] - q[1], q[0] - b[0]] : null;
        const u = n => { const L = Math.hypot(...n) || 1; return [n[0] / L, n[1] / L]; };
        const A = n1 && u(n1), B = n2 && u(n2); let m = A && B ? u([A[0] + B[0], A[1] + B[1]]) : A || B;
        const k = A && B ? 1 / Math.max(.45, m[0] * A[0] + m[1] * A[1]) : 1;
        return [q[0] < 1e-6 * R ? 0 : Math.max(0, q[0] + s * m[0] * oco * k), q[1] + s * m[1] * oco * k];
      }));
      const media = l => l.reduce((s, q) => s + q[0], 0), dentro = media(lados[0]) < media(lados[1]) ? lados[0] : lados[1];
      p = [...p, ...dentro.reverse()]; p.push(p[0]);
    } else if (!anel) {
      if (p.at(-1)[0] > 1e-6) p.push([0, p.at(-1)[1]]);
      if (p[0][0] > 1e-6) p.unshift([0, p[0][1]]);
    }
    const out = []; let run = [p[0]];
    const fecha = () => { if (run.length > 1) out.push(solta(new T.LatheGeometry(run.map(q => new T.Vector2(q[0], q[1])), seg))); };
    for (let i = 1; i < p.length; i++) {
      const a = run.at(-1), b = p[i];
      if (a[0] < 1e-6 && b[0] < 1e-6) { fecha(); run = [b]; continue; }
      if (run.length > 1) {
        const z = run.at(-2), c = Math.atan2(a[1] - z[1], a[0] - z[0]), d = Math.atan2(b[1] - a[1], b[0] - a[0]);
        if (Math.cos(c - d) < Math.cos(32 * D)) { fecha(); run = [a]; }
      }
      run.push(b);
    }
    fecha();
    return paraFora(junta(out));
  };
  const arco = (r, a, b, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * D; return [Math.max(0, r * Math.cos(t)), r * Math.sin(t)]; });

  // ---------- extrusão de um contorno fechado
  const curva = (pts, suave) => {
    let p = pts.map(q => new T.Vector2(num(q[0]), num(q[1])));
    if (p.length > 2 && p[0].distanceTo(p.at(-1)) < 1e-6) p.pop();
    if (suave && p.length > 2) p = new T.CatmullRomCurve3(p.map(q => new T.Vector3(q.x, q.y, 0)), true).getPoints(Math.min(160, p.length * 8)).slice(0, -1).map(q => new T.Vector2(q.x, q.y));
    return p;
  };
  const extrusao = (f, seg) => {
    const p = curva(f.pontos || [], f.suave); if (p.length < 3) throw Error('contorno curto');
    const s = new T.Shape(p), prof = pos(f.prof, 1), ch = Math.min(num(f.chanfro, 0, 0), prof * .45);
    for (const h of (f.furos || []).slice(0, 60)) {
      const k = new T.Path();
      if (h.c) k.absarc(num(h.c[0]), num(h.c[1]), pos(h.r, 1), 0, 2 * Math.PI, true); else k.setFromPoints(curva(h.pontos || h, h.suave));
      s.holes.push(k);
    }
    const g = new T.ExtrudeGeometry(s, { depth: prof - 2 * ch, bevelEnabled: ch > 0, bevelThickness: ch, bevelSize: ch, bevelOffset: -ch, bevelSegments: 1, curveSegments: seg > 30 ? 20 : 10 }).translate(0, 0, -prof / 2 + ch);
    return paraFora(quinas(solta(g)));
  };
  const engrenagem = f => {
    const n = Math.round(num(f.dentes, 16, 4, 120)), r = pos(f.r, 10), h = Math.min(r * .5, pos(f.dente, 2.2 * r / n * 1.6)), p = [];
    for (let i = 0; i < n; i++) for (const [a, q] of [[-.27, r - h], [-.14, r], [.14, r], [.27, r - h]]) { const t = (i + a) / n * 2 * Math.PI; p.push([q * Math.cos(t), q * Math.sin(t)]); }
    return extrusao({ pontos: p, prof: pos(f.h, r * .3), chanfro: 0, furos: num(f.furo) > 0 ? [{ c: [0, 0], r: num(f.furo) }] : [] }, 40).rotateX(-Math.PI / 2);
  };

  // ---------- casco: seções [z, largura, altura, dy, dx, n] ligadas por uma superfície contínua, ao longo de Z
  const casco = (f, seg) => {
    let s = (f.secoes || []).map(q => [num(q[0]), Math.max(0, num(q[1], 1)), Math.max(0, num(q[2], q[1])), num(q[3]), num(q[4]), num(q[5], 2, .6, 12)]).sort((a, b) => a[0] - b[0]);
    if (s.length < 2) throw Error('casco precisa de 2 seções');
    if (f.suave !== false && s.length > 2) {
      const o = [], cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
      for (let i = 0; i < s.length - 1; i++) for (let k = 0; k < 6; k++) {
        const t = k / 6, A = s[Math.max(0, i - 1)], B = s[i], C = s[i + 1], E = s[Math.min(s.length - 1, i + 2)];
        o.push(B.map((_, j) => j ? cr(A[j], B[j], C[j], E[j], t) : B[0] + (C[0] - B[0]) * t).map((x, j) => j === 1 || j === 2 ? Math.max(0, x) : x));
      }
      o.push(s.at(-1)); s = o;
    }
    const N = Math.max(20, Math.min(56, seg)), e = num(f.oco, 0, 0);
    const anel = (q, d) => Array.from({ length: N }, (_, i) => {
      const t = i / N * 2 * Math.PI, c = Math.cos(t), z = Math.sin(t), k = 2 / q[5];
      return [q[4] + Math.max(0, q[1] / 2 - d) * Math.sign(c) * Math.abs(c) ** k, q[3] + Math.max(0, q[2] / 2 - d) * Math.sign(z) * Math.abs(z) ** k, q[0]];
    });
    const tira = (A, B, o) => { for (let i = 0; i < N; i++) { const j = (i + 1) % N; o.push(...A[i], ...A[j], ...B[j], ...A[i], ...B[j], ...B[i]); } };
    const lado = (l, d) => { const o = [], a = l.map(q => anel(q, d)); for (let i = 0; i < a.length - 1; i++) tira(a[i], a[i + 1], o); return [o, a]; };
    const tampa = (a, q, frente, o) => { const c = [q[4], q[3], q[0]]; for (let i = 0; i < N; i++) { const j = (i + 1) % N; o.push(...c, ...(frente ? a[i] : a[j]), ...(frente ? a[j] : a[i])); } };
    const solido = (l, d) => { const [o, a] = lado(l, d); tampa(a[0], l[0], false, o); tampa(a.at(-1), l.at(-1), true, o); return paraFora(quinas(dePos(o))); };
    if (!e) return solido(s, 0);
    if (f.aberto) {
      const [o, a] = lado(s, 0), [i, b] = lado(s, e);
      for (let k = 0; k < i.length; k += 9) o.push(...i.slice(k, k + 3), ...i.slice(k + 6, k + 9), ...i.slice(k + 3, k + 6));
      tira(b[0], a[0], o); tira(a.at(-1), b.at(-1), o);
      return paraFora(quinas(dePos(o)));
    }
    const z0 = s[0][0], z1 = s.at(-1)[0], m = (z0 + z1) / 2, k = Math.max(.1, 1 - 2 * e / (z1 - z0));
    return junta([solido(s, 0), avesso(solido(s.map(q => [m + (q[0] - m) * k, ...q.slice(1)]), e))]);
  };
  // ---------- asa, pá ou aleta: perfil aerodinâmico da raiz (x=0) à ponta (x=vao), corda ao longo de Z
  const asa = f => {
    const R = f.raiz || [2, .3], P = f.ponta || R, L = pos(f.vao, 5), n = 14, prof = [];
    const esp = x => 5 * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4);
    for (let i = 0; i <= n; i++) { const x = (1 - Math.cos(i / n * Math.PI)) / 2; prof.push([x, esp(x)]); }
    for (let i = n - 1; i > 0; i--) { const x = (1 - Math.cos(i / n * Math.PI)) / 2; prof.push([x, -esp(x)]); }
    const sec = (c, e, x, z, y, tor) => prof.map(q => { const a = (.5 - q[0]) * pos(c, 1), b = q[1] * pos(e, .1), t = num(tor) * D; return [x, y + b * Math.cos(t) - a * Math.sin(t), z + a * Math.cos(t) + b * Math.sin(t)]; });
    const K = 8, M = prof.length, l = Array.from({ length: K + 1 }, (_, i) => { const t = i / K, mix = (a, b) => num(a, 1) + (num(b, 1) - num(a, 1)) * t; return sec(mix(R[0], P[0]), mix(R[1], P[1]), L * t, -num(f.flecha) * t, num(f.diedro) * t, num(f.torcao) * t); }), o = [];
    for (let k = 0; k < K; k++) for (let i = 0; i < M; i++) { const j = (i + 1) % M; o.push(...l[k][i], ...l[k][j], ...l[k + 1][j], ...l[k][i], ...l[k + 1][j], ...l[k + 1][i]); }
    for (const [a, s] of [[l[0], 1], [l[K], 0]]) for (let i = 1; i < M - 1; i++) o.push(...a[0], ...(s ? a[i + 1] : a[i]), ...(s ? a[i] : a[i + 1]));
    return paraFora(quinas(dePos(o), 40));
  };
  const tubo = (f, seg) => {
    const p = (f.pontos || []).slice(0, 80).map(q => V(q)).filter((q, i, a) => !i || q.distanceTo(a[i - 1]) > 1e-6), r = pos(f.r, .1), N = seg > 30 ? 14 : 8;
    if (p.length < 2) throw Error('tubo precisa de 2 pontos');
    const bola = q => solta(new T.SphereGeometry(r, N, 8)).translate(q.x, q.y, q.z);
    if (f.suave !== false && p.length > 2) {
      const g = solta(new T.TubeGeometry(new T.CatmullRomCurve3(p, !!f.fechado, 'centripetal'), Math.min(220, p.length * 14), r, N, !!f.fechado));
      return f.fechado ? g : junta([g, bola(p[0]), bola(p.at(-1))]);
    }
    const l = p.map(bola); if (f.fechado) p.push(p[0]);
    for (let i = 1; i < p.length; i++) l.push(entre(solta(new T.CylinderGeometry(r, r, p[i].distanceTo(p[i - 1]), N, 1, true)), p[i - 1], p[i]));
    return junta(l);
  };
  const mola = f => {
    const R = pos(f.r, 1), h = pos(f.h, 4), n = num(f.voltas, 6, .5, 60), w = pos(f.fio, R * .15), k = Math.ceil(n * 14), p = [];
    for (let i = 0; i <= k; i++) { const t = i / k; p.push(new T.Vector3(R * Math.cos(t * n * 2 * Math.PI), (t - .5) * h, R * Math.sin(t * n * 2 * Math.PI))); }
    const b = q => solta(new T.SphereGeometry(w, 8, 6)).translate(q.x, q.y, q.z);
    return junta([solta(new T.TubeGeometry(new T.CatmullRomCurve3(p), k * 2, w, 8)), b(p[0]), b(p.at(-1))]);
  };
  const caixa = f => {
    const [w, h, d] = V(f.tam, [1, 1, 1]).toArray().map(x => Math.max(1e-4, Math.abs(x))), r = Math.min(num(f.raio, 0, 0), w * .49, d * .49), e = num(f.oco, 0, 0);
    const um = (w, h, d, r) => {
      if (!r) return solta(new T.BoxGeometry(w, h, d));
      const s = new T.Shape(), a = w / 2, b = d / 2, ch = Math.min(r * .35, h * .2);
      s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2);
      s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, 1.5 * Math.PI);
      return paraFora(quinas(solta(new T.ExtrudeGeometry(s, { depth: h - 2 * ch, bevelThickness: ch, bevelSize: ch, bevelOffset: -ch, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, ch - h / 2).rotateX(-Math.PI / 2))));
    };
    const g = um(w, h, d, r); if (!e || 2 * e >= Math.min(w, h, d)) return g;
    return junta([g, avesso(um(w - 2 * e, h - 2 * e, d - 2 * e, Math.max(0, r - e)))]);
  };
  const entre = (g, a, b) => { const d = b.clone().sub(a).normalize(); return g.applyMatrix4(new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d), new T.Vector3(1, 1, 1))); };

  const FORMAS = {
    caixa, asa, tubo, mola, engrenagem, extrusao, casco,
    torno: (f, s) => torno(f.perfil || [], s, num(f.oco)),
    esfera: (f, s) => torno(arco(pos(f.r, 1), num(f.de, -90, -90, 90), num(f.ate, 90, -90, 90)), s, num(f.oco)),
    toro: (f, s) => solta(new T.TorusGeometry(pos(f.R, 2), pos(f.r, .2), 14, Math.max(24, s))).rotateX(Math.PI / 2),
    cilindro: (f, s) => {
      const r = pos(f.r, 1), q = Math.max(0, num(f.r2, r)), h = pos(f.h, 1) / 2, c = Math.min(num(f.chanfro, 0, 0), h * .8, r * .8), b = Math.max(0, num(f.furo));
      const fora = c ? [[r - c, -h], [r, -h + c], [Math.max(0, q), h - c], [Math.max(0, q - c), h]] : [[r, -h], [q, h]];
      if (b > 0 && b < Math.max(r, q)) return torno([[b, -h], ...fora, [b, h], [b, -h]], s, 0);
      return torno([[0, -h], ...fora, [0, h]], s, num(f.oco));
    }
  };
  const PADRAO = { extrusao: 'z', casco: 'z' };

  // uma forma pronta, na posição final dentro do modelo
  const fazer = (f, matPeca) => {
    const fn = FORMAS[f.tipo]; if (!fn) throw Error('forma desconhecida: ' + String(f.tipo).slice(0, 30));
    const reps = (Array.isArray(f.repetir) ? f.repetir : f.repetir ? [f.repetir] : []).slice(0, 3);
    let mats = [new T.Matrix4()];
    for (const r of reps) {
      const n = Math.round(num(r.n, 1, 1, 240)), novos = [];
      for (let i = 0; i < n; i++) {
        const m = new T.Matrix4();
        if (r.passo) m.makeTranslation(...V(r.passo).multiplyScalar(i).toArray());
        else { const c = V(r.centro), a = num(r.ang, 360), t = a * i / (Math.abs(a) >= 359.9 ? n : Math.max(1, n - 1)) * D; m.makeTranslation(c.x, c.y, c.z).multiply(new T.Matrix4().makeRotationAxis(eixo(r.eixo), t)).multiply(new T.Matrix4().makeTranslation(-c.x, -c.y, -c.z)); }
        for (const o of mats) novos.push(m.clone().multiply(o));
      }
      mats = novos.slice(0, 600);
    }
    for (const k of String(f.espelho || '').replace(/[^xyz]/g, '').slice(0, 3)) {
      const s = new T.Matrix4().makeScale(k === 'x' ? -1 : 1, k === 'y' ? -1 : 1, k === 'z' ? -1 : 1);
      mats = [...mats, ...mats.map(m => s.clone().multiply(m))];
    }
    if (f.de && f.ate && f.tipo !== 'esfera') f = { ...f, h: V(f.de).distanceTo(V(f.ate)) };
    let g = solta(fn(f, mats.length > 24 ? 14 : mats.length > 6 ? 26 : 72));
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (f.de && f.ate && f.tipo !== 'esfera') g = entre(g, V(f.de), V(f.ate));
    else if (f.eixo) g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(...EIXO[PADRAO[f.tipo] || 'y']), eixo(f.eixo)));
    const e = V(f.esc, [1, 1, 1]).toArray().map(x => Math.abs(x) < 1e-3 ? 1 : x), r = V(f.rot).multiplyScalar(D);
    const base = new T.Matrix4().compose(V(f.pos), new T.Quaternion().setFromEuler(new T.Euler(r.x, r.y, r.z)), new T.Vector3(...e));
    if (mats.length * g.attributes.position.count > 1.2e6) throw Error('repetições demais');
    const l = mats.map(m => {
      const M = matPeca.clone().multiply(m).multiply(base), c = mats.length > 1 ? g.clone() : g;
      c.applyMatrix4(M);
      if (M.determinant() < 0) { avesso(c); const n = c.attributes.normal.array; for (let i = 0; i < n.length; i++) n[i] = -n[i]; }
      return c;
    });
    const o = l.length > 1 ? junta(l) : l[0];
    for (const x of o.attributes.position.array) if (!Number.isFinite(x)) throw Error('medida inválida');
    return o;
  };
  window.Formas = { fazer, num, V, eixo, tipos: Object.keys(FORMAS) };
})();
