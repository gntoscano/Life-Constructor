{
  const $ = id => document.getElementById(id), M = window.SPUTNIK;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const palco = $('palco');
  let v;
  try { v = new Viewer(palco); } catch (e) { palco.classList.add('semgl'); throw e; }
  const obj = M.montar(v);

  // ---------- cores: vêm do CSS, nos dois temas
  const pintar = () => {
    const s = getComputedStyle(document.body), n = document.createElement('i'); document.body.append(n);
    const cor = k => { n.style.color = `var(--${k})`; return getComputedStyle(n).color; };
    v.palette({ uPaper: cor('papel'), uInk: cor('traco'), uLit: cor('claro'), uShade: cor('sombra'), uAccent: cor('acento') });
    n.remove();
  };
  pintar();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', pintar);
  new MutationObserver(pintar).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // ---------- estado
  const alvo = { e: 0, c: .85, a: 1 }, at = { ...alvo };
  let sel = null, sobre = null, inteiro = false;
  const INTERNAS = ['radio', 'baterias', 'comutador', 'sensores', 'ventilador', 'parafusos'];

  const enquadrar = () => {
    const w = v.w, e = alvo.e;
    let p, hw, hh;
    if (sel) {
      p = centroFinal(sel);
      const r = { antenas: 7, escudo: 4, frente: 4.2, tras: 4.2, baterias: 3.5, radio: 3.2, parafusos: 3.8 }[sel] || 3;
      hw = hh = r;
    } else if (inteiro) { p = new THREE.Vector3(0, -9.5 + e * 6, 0); hw = 15.5 + 3 * e; hh = 18; }
    else { p = new THREE.Vector3(0, -.9 + e * 3.6, 0); hw = 4.7 + e * 7.2; hh = 4.1 + e * 3.6; }
    if (!sel) p.applyEuler(v.root.rotation);
    Object.assign(w, { x: p.x, y: p.y, z: p.z, dist: v.fit(hw, hh) }); v.dirty = true;
  };
  // centro da peça na pose para a qual o desenho está indo
  const centroFinal = id => { obj.pose(alvo); const p = obj.centro(id); obj.pose(at); return p; };
  const angulo = (yaw = .42, pitch = .3) => { v.w.yaw = Math.round((v.w.yaw - yaw) / (2 * Math.PI)) * 2 * Math.PI + yaw; v.w.pitch = pitch; };

  // ---------- lista e ficha
  $('lista').innerHTML = M.partes.map(p => `<li><button type="button" data-p="${p.id}" aria-pressed="false">${p.nome}</button></li>`).join('');
  const botoes = [...document.querySelectorAll('[data-p]')];
  const parte = id => M.partes.find(p => p.id === id);
  const realce = () => {
    const vis = sel || null, on = Math.max(0, parAtivo);   // par 0 = 20 MHz, hastes longas
    v.highlight(m => {
      if (transmitindo && (obj.hastes[2 - on * 2].h === m || obj.hastes[3 - on * 2].h === m)) return 1;
      if (m.userData.part === vis) return 1;
      return !vis && m.userData.part === sobre ? .45 : 0;
    }, vis ? 1 : 0);
  };
  const escolher = id => {
    sel = id === sel ? null : id;
    botoes.forEach(b => b.setAttribute('aria-pressed', b.dataset.p === sel));
    const p = sel && parte(sel);
    $('ficha').hidden = !p; $('intro').hidden = !!p;
    if (p) {
      $('fNome').textContent = p.nome; $('fDado').textContent = p.dado; $('fTxt').textContent = p.txt; $('fAprox').hidden = !p.aprox;
      if (INTERNAS.includes(sel) && alvo.c < .85 && alvo.e < .5) alvo.c = .85;
      if (p.vista) { alvo.e = Math.max(alvo.e, p.vista.e); angulo(p.vista.yaw, p.vista.pitch); }
      else if (INTERNAS.includes(sel) && alvo.e < .5) angulo();
      const b = botoes.find(b => b.dataset.p === sel), l = $('lista');
      if (l.scrollWidth > l.clientWidth) l.scrollTo({ left: b.offsetLeft - 16, behavior: calmo ? 'auto' : 'smooth' });
    }
    $('tag').textContent = p ? p.nome : '';
    sincroniza(); enquadrar(); realce();
  };
  $('lista').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) escolher(b.dataset.p); });
  $('fechar').addEventListener('click', () => escolher(sel));
  v.onpick = e => { const id = v.pick(e.clientX, e.clientY, e.pointerType === 'mouse' ? 4 : 9); if (id) { if (id !== sel) escolher(id); } else if (sel) escolher(sel); };
  let hov = null; v.onhover = e => { hov = e; };
  v.canvas.addEventListener('pointerleave', () => { hov = null; if (sobre) { sobre = null; realce(); } });

  // ---------- controles
  const sincroniza = () => {
    $('corte').value = alvo.c * 100; $('explodir').value = alvo.e * 100;
    $('antenas').setAttribute('aria-pressed', alvo.a < .5); $('inteiro').setAttribute('aria-pressed', inteiro);
  };
  $('corte').addEventListener('input', e => { alvo.c = e.target.value / 100; v.dirty = true; });
  $('explodir').addEventListener('input', e => { alvo.e = e.target.value / 100; enquadrar(); });
  $('antenas').addEventListener('click', () => { alvo.a = alvo.a < .5 ? 1 : 0; sincroniza(); v.dirty = true; });
  $('inteiro').addEventListener('click', () => { inteiro = !inteiro; if (sel) escolher(sel); sincroniza(); enquadrar(); });
  $('inicio').addEventListener('click', () => { Object.assign(alvo, { e: 0, c: .85, a: 1 }); inteiro = false; if (sel) escolher(sel); angulo(); sincroniza(); enquadrar(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && sel) escolher(sel); });
  v.onresize = () => enquadrar();

  // ---------- segurar para transmitir: 0,3 s em cada frequência, uma de cada vez
  let transmitindo = false, parAtivo = 0, t0 = 0, ctx, ganho;
  const tx = $('tx'), leitura = $('leitura'), PADRAO = leitura.textContent;
  const ligar = () => {
    if (transmitindo) return; transmitindo = true; t0 = performance.now(); parAtivo = -1; tx.classList.add('on');
    try {
      ctx ||= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume();
      const o = ctx.createOscillator(); ganho = ctx.createGain(); ganho.gain.value = 0; ganho.o = o;
      o.frequency.value = 1450; o.connect(ganho).connect(ctx.destination); o.start();
    } catch (e) { ganho = null; }
    v.dirty = true;
  };
  const desligar = () => {
    if (!transmitindo) return; transmitindo = false; tx.classList.remove('on'); leitura.textContent = PADRAO;
    if (ganho) { ganho.gain.setTargetAtTime(0, ctx.currentTime, .01); ganho.o.stop(ctx.currentTime + .1); ganho = null; }
    parAtivo = 0; realce();
  };
  tx.addEventListener('pointerdown', e => { if (e.button === 0) { tx.setPointerCapture(e.pointerId); ligar(); } });
  for (const k of ['pointerup', 'pointercancel', 'blur']) tx.addEventListener(k, desligar);
  tx.addEventListener('contextmenu', e => e.preventDefault());
  tx.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); ligar(); } });
  tx.addEventListener('keyup', desligar);
  addEventListener('blur', desligar);

  // ---------- quadro a quadro (só desenha quando algo muda)
  const rotulo = () => {
    const el = $('tag'), ln = $('linha');
    if (!sel) { el.hidden = true; ln.style.display = 'none'; return; }
    el.hidden = false; ln.style.display = '';
    const [x, y] = v.project(obj.ancora(sel)), W = palco.clientWidth, H = palco.clientHeight, w = el.offsetWidth;
    const lx = Math.max(16, Math.min(W - w - 16, x > W / 2 ? x + 60 : x - 60 - w)), ly = Math.max(64, Math.min(H - 90, y - 90));
    el.style.transform = `translate(${lx}px,${ly}px)`;
    const ax = Math.max(lx, Math.min(lx + w, x));
    ln.innerHTML = `<path d="M${ax} ${ly + 30}L${x} ${y}"/><circle cx="${x}" cy="${y}" r="3"/>`;
  };
  let ant = performance.now(), giro = 0;
  const passo = (agora, forca) => {
    const dt = Math.min(.05, (agora - ant) / 1000); ant = agora;
    let mexe = false; const k = calmo ? 1 : 1 - Math.exp(-dt * 6);
    for (const i in at) { const d = alvo[i] - at[i]; if (Math.abs(d) > .0008) { at[i] += d * k; mexe = true; } else if (d) { at[i] = alvo[i]; mexe = true; } }
    if (mexe) obj.pose(at);
    if (calmo) Object.assign(v.c, v.w);
    if (v.step(dt)) v.dirty = true;
    if (hov) { const id = v.pick(hov.clientX, hov.clientY); hov = null; if (id !== sobre) { sobre = id; v.canvas.style.cursor = id ? 'pointer' : ''; realce(); } }
    const r = v.ringU;
    if (transmitindo) {
      const t = (agora - t0) / 1000, par = Math.floor(t / .3) % 2;
      if (par !== parAtivo) { parAtivo = par; realce(); leitura.textContent = par ? '40,002 MHz · onda de 7,5 m' : '20,005 MHz · onda de 15 m'; }
      if (ganho) ganho.gain.setTargetAtTime(par ? 0 : .09, ctx.currentTime, .006);
      r.uT.value = calmo ? .4 : t * .55; r.uOn.value = 1; v.dirty = true;
    } else if (r.uOn.value > .01) { r.uOn.value = calmo ? 0 : r.uOn.value * Math.exp(-dt * 7); v.dirty = true; }
    if (sel === 'ventilador' && !calmo) { giro += dt * 9; obj.girar(giro); }
    if (v.dirty || forca) { v.dirty = false; v.rings.position.copy(obj.centro('antenas')); v.draw(); rotulo(); }
  };
  obj.pose(at); angulo(); sincroniza(); enquadrar(); v.jump(); realce();
  let vivo = true;
  const laco = t => { if (!vivo) return; passo(t); requestAnimationFrame(laco); };
  requestAnimationFrame(laco);
  // usado pelos testes: para o laço e desenha a pose final de uma vez
  window.sputnikTeste = { parar() { vivo = false; }, quadro() { Object.assign(at, alvo); obj.pose(at); v.jump(); passo(performance.now(), true); }, alvo, v, escolher, ligar, desligar, obj };
}
