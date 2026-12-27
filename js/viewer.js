// Motor de desenho: qualquer objeto em 3D com aparência de ilustração técnica
// (preenchimento claro em faixas de tom, contorno fino, um destaque de cor).
// Não sabe nada sobre o Sputnik: recebe malhas com o nome da peça a que pertencem.
(function () {
  const T = THREE;

  const VERT = `
    uniform float uMinPx, uPx;
    varying vec3 vN, vV; varying float vZ;
    void main(){
      vec3 p = position;
      if (uMinPx > 0.) {                       // hastes finas nunca somem de longe
        float z = -(modelViewMatrix * vec4(p,1.)).z;
        float r = length(p.xz);
        if (r > 1e-5) p.xz *= max(1., uMinPx * uPx * z / r);
      }
      vec4 mv = modelViewMatrix * vec4(p,1.);
      vN = normalMatrix * normal; vZ = -mv.z; vV = mv.xyz;
      gl_Position = projectionMatrix * mv;
    }`;
  // Corte por um plano (uCut, em coordenadas da câmera): some o que fica do lado de fora.
  // A face do corte é um retângulo no próprio plano, pintado só onde o estêncil diz que ele
  // passa por dentro de um sólido (mais avessos do que frentes daquele ponto em diante).
  const CUT = `
    uniform vec4 uCut; uniform float uCutOn, uFace, uVidro;
    varying vec3 vN, vV; varying float vZ;
    vec3 corte(){
      if (uCutOn > .5 && dot(uCut.xyz, vV) + uCut.w > 0.) discard;
      vec3 n = normalize(vN);
      if (uVidro > .5 && abs(dot(n, normalize(vV))) > .3) discard;   // vidro: só a borda aparece
      return gl_FrontFacing ? n : -n;
    }`;
  const COLOR = CUT + `
    uniform vec3 uLit, uShade, uPaper, uAccent;
    uniform float uTone, uSel, uDim, uCores; uniform vec4 uCor;
    void main(){
      vec3 n = corte();
      float l = dot(n, normalize(vec3(-.45,.75,.6))) * .5 + .5;
      float band = floor(l * 6. + .5) / 6.;
      l = clamp(mix(l, band, .55) * 1.12 * uTone, 0., 1.);
      float s = smoothstep(.12, .95, l);
      vec3 c = mix(uShade, uLit, s);
      if (uCores * uCor.a > .5) c = (uCor.rgb * .9 + .05) * mix(.5, 1.04, s) + .07 * s * s;   // cor opcional, com o mesmo sombreado
      if (uFace > .5) c = uCores * uCor.a > .5 ? uCor.rgb * .82 + .06 : mix(uLit, uShade, .42); else if (!gl_FrontFacing) c = uCores * uCor.a > .5 ? c * .72 : mix(c, uShade, .35);
      c = mix(c, uPaper, uDim * .72);
      c = mix(c, mix(uAccent, c, .62), uSel);
      gl_FragColor = vec4(c, 1. - uSel);   // alfa guarda o destaque
    }`;
  const GBUF = CUT + `
    uniform float uId;
    void main(){ gl_FragColor = vec4(corte().xy, uId, vZ);
    }`;
  const COMP = `
    uniform sampler2D tC, tG; uniform vec2 uRes, uTan;
    uniform vec3 uPaper, uInk, uAccent; uniform float uW, uAo, uDimAll;
    varying vec2 vUv;
    vec4 G(vec2 o){ return texture2D(tG, vUv + o / uRes); }
    vec3 N(vec4 g){ return vec3(g.xy, sqrt(max(0., 1. - dot(g.xy, g.xy)))); }
    vec3 P(vec2 uv, float z){ return vec3((uv * 2. - 1.) * uTan * z, -z); }
    void main(){
      vec4 c = texture2D(tC, vUv), g = G(vec2(0.));
      vec3 n = N(g); vec3 col = c.rgb;
      float strong = 0., soft = 0., red = 1. - c.a;
      for (int i = 0; i < 4; i++) {
        vec2 d = i == 0 ? vec2(1,0) : i == 1 ? vec2(0,1) : i == 2 ? vec2(.7,.7) : vec2(.7,-.7);
        vec4 a = G(d * uW), b = G(-d * uW);
        if (abs(a.z - g.z) > .5 || abs(b.z - g.z) > .5) strong = 1.;
        float dd = abs(a.w + b.w - 2. * g.w);
        if (g.z > .5) soft = max(soft, smoothstep(.012, .03, dd / g.w / max(n.z, .25)));
        soft = max(soft, smoothstep(.12, .4, 1. - dot(N(a), N(b))) * .75);
        red = max(red, 1. - min(texture2D(tC, vUv + d * uW / uRes).a, texture2D(tC, vUv - d * uW / uRes).a));
      }
      if (g.z > .5) {                          // sombra de contato entre as peças
        vec3 p = P(vUv, g.w); float occ = 0.;
        for (int i = 0; i < 40; i++) {
          float f = (float(i) + .5) / 40., an = float(i) * 2.39996;
          vec2 o = vec2(cos(an), sin(an)) * sqrt(f) * .5 / g.w / uTan * .5;
          vec4 s = texture2D(tG, vUv + o);
          if (s.z < .5) continue;
          vec3 v = P(vUv + o, s.w) - p; float L = length(v);
          occ += max(0., dot(n, v) / (L + 1e-4) - .2) * smoothstep(1.1, .2, L);
        }
        col *= 1. - clamp(occ / 40. * uAo, 0., .36) * (1. - .7 * uDimAll);
      }
      float e = max(strong * .9, soft * .62);
      if (red < .5) e *= 1. - .62 * uDimAll;
      col = mix(col, mix(uInk, uAccent, step(.5, red)), e);
      gl_FragColor = vec4(col, 1.);
    }`;
  const RINGS = `
    uniform sampler2D tG; uniform vec2 uRes; uniform vec3 uAccent; uniform float uT, uOn, uSize;
    varying vec2 vP; varying float vZ;
    void main(){
      vec4 g = texture2D(tG, gl_FragCoord.xy / uRes);
      if (g.z > .5 && g.w < vZ) discard;
      float r = length(vP), a = 0., w = fwidth(r);
      for (int i = 0; i < 4; i++) {
        float k = fract(uT + float(i) * .25), R = .12 + k * .88;
        a = max(a, (1. - smoothstep(w * .8, w * 2., abs(r - R))) * (1. - k) * .8);
      }
      a += .26 * exp(-r * r * 26.);
      gl_FragColor = vec4(uAccent, a * uOn);
    }`;

  class Viewer {
    constructor(host) {
      this.host = host;
      const r = this.r = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
      r.outputColorSpace = T.LinearSRGBColorSpace;   // cores já vêm prontas do CSS
      r.autoClear = false;
      this.canvas = r.domElement;
      host.prepend(this.canvas);
      this.cam = new T.PerspectiveCamera(26, 1, .5, 200);
      this.scene = new T.Scene();
      this.root = new T.Group(); this.scene.add(this.root);
      this.meshes = [];
      const v3 = () => ({ value: new T.Vector3() });
      this.u = { uLit: v3(), uShade: v3(), uPaper: v3(), uInk: v3(), uAccent: v3(), uPx: { value: 1 }, uCores: { value: 0 } };
      this.res = new T.Vector2(1, 1); this.tan = new T.Vector2();
      const o = { type: T.HalfFloatType, stencilBuffer: true, minFilter: T.NearestFilter, magFilter: T.NearestFilter };
      this.tC = new T.WebGLRenderTarget(4, 4, { samples: 4, stencilBuffer: true });
      this.tG = new T.WebGLRenderTarget(4, 4, o);
      this.comp = new T.ShaderMaterial({
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
        fragmentShader: COMP, depthTest: false, depthWrite: false,
        uniforms: { ...this.u, tC: { value: this.tC.texture }, tG: { value: this.tG.texture }, uRes: { value: this.res },
          uTan: { value: this.tan }, uW: { value: 1 }, uAo: { value: 1.6 }, uDimAll: { value: 0 } }
      });
      this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.comp); this.quad.frustumCulled = false;
      this.qs = new T.Scene(); this.qs.add(this.quad); this.qc = new T.Camera();
      // ondas de rádio, por cima do desenho
      this.ringU = { tG: { value: this.tG.texture }, uRes: { value: this.res }, uAccent: this.u.uAccent,
        uT: { value: 0 }, uOn: { value: 0 }, uSize: { value: 11 } };
      this.rings = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
        vertexShader: `uniform float uSize; varying vec2 vP; varying float vZ;
          void main(){ vP = position.xy; vec4 m = modelViewMatrix * vec4(0.,0.,0.,1.); m.xy += position.xy * uSize; vZ = -m.z; gl_Position = projectionMatrix * m; }`,
        fragmentShader: RINGS, uniforms: this.ringU, transparent: true, depthTest: false, depthWrite: false }));
      this.rings.frustumCulled = false;
      this.over = new T.Scene(); this.over.add(this.rings);
      // câmera em órbita: valores atuais (c) correm atrás dos desejados (w)
      this.c = { yaw: 0, pitch: 0, dist: 20, x: 0, y: 0, z: 0, sx: 0, sy: 0 };      // sx, sy: deslocamento na tela, em meias telas
      this.w = { ...this.c };
      this.dirty = true;
      new ResizeObserver(() => { this.size(); this.onresize && this.onresize(); }).observe(host);
      this.size(); this.bind();
    }
    palette(p) {
      for (const k in p) { const c = new T.Color(); c.setStyle(p[k], T.LinearSRGBColorSpace); this.u[k].value.set(c.r, c.g, c.b); }
      this.dirty = true;
    }
    size() {
      const w = Math.max(1, this.host.clientWidth), h = Math.max(1, this.host.clientHeight);
      const s = Math.max(2, Math.min(2.5, devicePixelRatio || 1));
      this.r.setPixelRatio(s); this.r.setSize(w, h, false);
      this.r.getDrawingBufferSize(this.res);
      this.tC.setSize(this.res.x, this.res.y); this.tG.setSize(this.res.x, this.res.y);
      this.scale = s; this.comp.uniforms.uW.value = s * .5;
      this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
      const t = Math.tan(this.cam.fov * Math.PI / 360);
      this.tan.set(t * this.cam.aspect, t); this.u.uPx.value = 2 * t / this.res.y;
      this.dirty = true;
    }
    // distância para caber uma área de meia-largura hw e meia-altura hh
    fit(hw, hh) { return Math.max(hw / this.tan.x, hh / this.tan.y); }
    add(geo, part, parent, { tone = 1, minPx = 0, corte = null, face = false, vidro = false, cor = null } = {}) {
      const own = { ...this.u, uTone: { value: tone }, uSel: { value: 0 }, uDim: { value: 0 },
        uId: { value: this.meshes.length + 1 },
        uCut: { value: new T.Vector4() }, uCutOn: { value: 0 }, uFace: { value: face ? 1 : 0 }, uVidro: { value: vidro ? 1 : 0 }, uMinPx: { value: minPx }, uCor: { value: new T.Vector4() } };
      if (cor) this.tinge(own, cor);
      const mk = f => new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: f, uniforms: own, side: T.DoubleSide, ...(face ? { stencilWrite: true, stencilFunc: T.NotEqualStencilFunc, stencilRef: 0, stencilFail: T.ZeroStencilOp, stencilZFail: T.ZeroStencilOp, stencilZPass: T.ZeroStencilOp } : {}) });
      const m = new T.Mesh(geo); m.userData = { part, own, corte, C: mk(COLOR), G: mk(GBUF) };
      m.material = m.userData.C; m.frustumCulled = false;
      (parent || this.root).add(m); this.meshes.push(m);
      return m;
    }
    // conta frentes e avessos de uma malha cortada, para a face do corte saber onde existir
    contar(m, ordem) {
      const { uCut, uCutOn } = m.userData.own;
      return [[T.BackSide, T.IncrementWrapStencilOp], [T.FrontSide, T.DecrementWrapStencilOp]].map(([side, op]) => {
        const c = new T.Mesh(m.geometry, new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: CUT + 'void main(){ corte(); gl_FragColor = vec4(0.); }',
          uniforms: { uMinPx: { value: 0 }, uPx: this.u.uPx, uCut, uCutOn, uFace: { value: 0 }, uVidro: { value: 0 } }, side, colorWrite: false, depthWrite: false, depthTest: false,
          stencilWrite: true, stencilFunc: T.AlwaysStencilFunc, stencilFail: op, stencilZFail: op, stencilZPass: op }));
        c.frustumCulled = false; c.renderOrder = ordem; m.parent.add(c); return c;
      });
    }
    // cores: cada malha pode ter uma; elas só aparecem com cores(true)
    tinge(own, hex) { const c = new T.Color().setStyle(hex, T.LinearSRGBColorSpace); own.uCor.value.set(c.r, c.g, c.b, 1); }
    pinta(part, hex) { for (const m of this.meshes) if (m.userData.part === part && !m.userData.propria) this.tinge(m.userData.own, hex); this.dirty = true; }
    cores(sim) { this.u.uCores.value = sim ? 1 : 0; this.dirty = true; }
    // tira do palco as malhas de uma peça
    tira(part) {
      this.meshes = this.meshes.filter(m => { if (m.userData.part !== part) return true; m.geometry.dispose(); m.userData.C.dispose(); m.userData.G.dispose(); return false; });
      this.meshes.forEach((m, i) => { m.userData.own.uId.value = i + 1; });
    }
    clear() {                // esvazia o palco para receber outro objeto
      for (const m of this.meshes) { m.geometry.dispose(); m.userData.C.dispose(); m.userData.G.dispose(); }
      this.meshes = []; this.root.clear();
      this.root.position.set(0, 0, 0); this.root.rotation.set(0, 0, 0); this.root.scale.set(1, 1, 1);
      this.comp.uniforms.uDimAll.value = 0; this.ringU.uOn.value = 0; this.dirty = true;
    }
    // corte: { grupo, n, d, on }, plano n·p = d nas coordenadas do grupo; some o lado de n
    planos() {
      const M = new T.Matrix4(), n = new T.Vector3(), p = new T.Vector3();
      for (const m of this.meshes) {
        const k = m.userData.corte, o = m.userData.own; if (!k) continue;
        o.uCutOn.value = k.on ? 1 : 0; if (!k.on) continue;
        M.multiplyMatrices(this.cam.matrixWorldInverse, k.grupo.matrixWorld);
        p.copy(k.n).multiplyScalar(k.d).applyMatrix4(M); n.copy(k.n).transformDirection(M);
        o.uCut.value.set(n.x, n.y, n.z, -n.dot(p));
      }
    }
    highlight(fn, dim) {     // fn(malha) → 0..1
      for (const m of this.meshes) { const s = fn(m); m.userData.own.uSel.value = s; m.userData.own.uDim.value = s || m.userData.part[0] === '_' ? 0 : dim; }
      this.comp.uniforms.uDimAll.value = dim; this.dirty = true;
    }
    draw() {
      const { r, cam, c } = this;
      cam.position.set(c.x + c.dist * Math.sin(c.yaw) * Math.cos(c.pitch), c.y + c.dist * Math.sin(c.pitch), c.z + c.dist * Math.cos(c.yaw) * Math.cos(c.pitch));
      cam.lookAt(c.x, c.y, c.z); cam.translateX(-c.sx * this.tan.x * c.dist); cam.translateY(-c.sy * this.tan.y * c.dist); cam.updateMatrixWorld(); this.root.updateMatrixWorld(true); this.planos();
      const p = this.u.uPaper.value;
      for (const m of this.meshes) m.material = m.userData.C;
      r.setRenderTarget(this.tC); r.setClearColor(new T.Color(p.x, p.y, p.z), 1); r.clear(true, true, true); r.render(this.scene, cam);
      for (const m of this.meshes) m.material = m.userData.G;
      r.setRenderTarget(this.tG); r.setClearColor(new T.Color(0, 0, 0), 0); r.clear(true, true, true); r.render(this.scene, cam);
      r.setRenderTarget(null); r.render(this.qs, this.qc);
      if (this.ringU.uOn.value > .01) r.render(this.over, cam);
    }
    step(dt) {               // devolve true enquanto a câmera ainda se move
      const k = 1 - Math.exp(-dt * 7); let mv = false;
      for (const a in this.c) { const d = this.w[a] - this.c[a]; if (Math.abs(d) > 1e-4) { this.c[a] += d * k; mv = true; } else this.c[a] = this.w[a]; }
      return mv;
    }
    jump() { Object.assign(this.c, this.w); this.dirty = true; }
    // peça sob o ponteiro, com folga para acertar hastes finas
    pick(x, y, slack = 5) {
      const b = this.canvas.getBoundingClientRect(), s = this.scale, k = Math.round(slack * s), n = 2 * k + 1;
      const px = Math.round((x - b.left) * s) - k, py = Math.round(this.res.y - (y - b.top) * s) - k;
      const buf = new Uint16Array(n * n * 4);
      this.r.readRenderTargetPixels(this.tG, px, py, n, n, buf);
      let best = null, bd = 1e9;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const id = Math.round(T.DataUtils.fromHalfFloat(buf[(j * n + i) * 4 + 2])); if (!id || this.meshes[id - 1]?.userData.part[0] === '_') continue;      // "_": não é peça do objeto
        const d = (i - k) ** 2 + (j - k) ** 2; if (d < bd) { bd = d; best = this.meshes[id - 1]; }
      }
      return best && best.userData.part;
    }
    project(v) {
      const q = v.clone().project(this.cam);
      return [(q.x + 1) / 2 * this.host.clientWidth, (1 - q.y) / 2 * this.host.clientHeight];
    }
    bind() {
      const el = this.canvas, pts = new Map(); let moved = 0, gap = 0;
      el.style.touchAction = 'none'; el.tabIndex = 0;
      const zoom = f => { this.w.dist = Math.min(110, Math.max(4, this.w.dist * f)); this.dirty = true; };
      const pan = (dx, dy) => {
        const k = 2 * this.tan.y * this.c.dist / this.host.clientHeight, m = this.cam.matrixWorld.elements;
        this.w.x += (-dx * m[0] + dy * m[4]) * k; this.w.y += (-dx * m[1] + dy * m[5]) * k; this.w.z += (-dx * m[2] + dy * m[6]) * k;
      };
      const orbit = (dx, dy) => { this.w.yaw -= dx * .0075; this.w.pitch = Math.min(1.45, Math.max(-1.45, this.w.pitch + dy * .0075)); };
      this.zoom = zoom;
      el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); if (!pts.size) moved = 0; pts.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; el.classList.add('drag'); });
      el.addEventListener('pointermove', e => {
        const p = pts.get(e.pointerId);
        if (!p) { if (e.pointerType === 'mouse') this.onhover && this.onhover(e); return; }
        const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy);
        pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (pts.size === 1) { if (e.buttons & 2 || e.shiftKey) pan(dx, dy); else orbit(dx, dy); }
        else {
          const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]);
          if (gap) zoom(gap / g); gap = g; pan(dx / 2, dy / 2);
        }
        this.dirty = true;
      });
      const up = e => { if (!pts.delete(e.pointerId)) return; gap = 0; if (!pts.size) { el.classList.remove('drag'); if (e.type === 'pointerup' && moved < 7 && e.button === 0) this.onpick && this.onpick(e); } };
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      el.addEventListener('contextmenu', e => e.preventDefault());
      el.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .0022)); }, { passive: false });
      el.addEventListener('keydown', e => {
        const k = { ArrowLeft: [30, 0], ArrowRight: [-30, 0], ArrowUp: [0, 30], ArrowDown: [0, -30] }[e.key];
        if (k) orbit(...k); else if (e.key === '+' || e.key === '=') zoom(.88); else if (e.key === '-') zoom(1.14); else return;
        e.preventDefault(); this.dirty = true;
      });
    }
  }

  // junta várias geometrias numa só (menos chamadas de desenho)
  function merge(list) {
    const pos = [], nor = [];
    for (let g of list) { if (g.index) g = g.toNonIndexed(); pos.push(g.attributes.position.array); nor.push(g.attributes.normal.array); }
    const cat = a => { const o = new Float32Array(a.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(cat(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(cat(nor), 3));
    return g;
  }
  // sólido de revolução com fatia removida (gap, em rad, centrada em φ=0) e as faces do corte fechadas
  function revolve(profile, gap, seg = 128) {
    const pts = profile.map(p => new T.Vector2(p[0], p[1])), out = [];
    for (let i = 0; i < pts.length; i++) {      // cada trecho à parte: quinas vivas
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if (a.distanceTo(b) < 1e-6 || (a.x < 1e-6 && b.x < 1e-6)) continue;
      const curve = profile[i][2] && profile[(i + 1) % pts.length][2] && profile[i][2] === profile[(i + 1) % pts.length][2];
      if (!curve) out.push(new T.LatheGeometry([a, b], seg, gap / 2, 2 * Math.PI - gap));
      else if (i === 0 || profile[i - 1][2] !== profile[i][2]) {
        const run = [a]; let j = i; while (j + 1 < pts.length && profile[j + 1][2] === profile[i][2]) run.push(pts[++j]);
        out.push(new T.LatheGeometry(run, seg, gap / 2, 2 * Math.PI - gap));
      }
    }
    if (gap > .001) {
      const s = new T.ShapeGeometry(new T.Shape(pts));
      for (const a of [gap / 2, -gap / 2]) out.push(s.clone().rotateY(a - Math.PI / 2));
    }
    return merge(out);
  }
  window.Viewer = Viewer; Viewer.merge = merge; Viewer.revolve = revolve;
})();
