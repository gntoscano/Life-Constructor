{
  const $ = id => document.getElementById(id), T = THREE, D = Math.PI / 180;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const palco = $('palco'); let v;
  try { v = new Viewer(palco); } catch (e) { palco.classList.add('semgl'); throw e; }

  const pintar = () => {
    const n = el('i'); document.body.append(n);
    const cor = k => { n.style.color = `var(--${k})`; return getComputedStyle(n).color; };
    v.palette({ uPaper: cor('papel'), uInk: cor('traco'), uLit: cor('claro'), uShade: cor('sombra'), uAccent: cor('acento') }); n.remove();
  };
  pintar(); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', pintar);
  new MutationObserver(pintar).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // ---------- estado
  let m = null, idAtual = null, sel = null, sobre = null, anda = false, tempo = 0, construindo = false;
  const alvo = { e: 0, c: 0 }, at = { e: 0, c: 0 }, historico = [];

  // ---------- câmera
  const base = (yaw, pitch) => { const f = new T.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)), r = new T.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)); return { f, r, u: f.clone().cross(r) }; };
  const caber = (pts, yaw, pitch, folga = .84) => {
    const { f, r, u } = base(yaw, pitch), meio = a => { let x = 1e9, y = -1e9; for (const p of pts) { const k = p.dot(a); x = Math.min(x, k); y = Math.max(y, k); } return (x + y) / 2; };
    const c = r.clone().multiplyScalar(meio(r)).addScaledVector(u, meio(u)).addScaledVector(f, meio(f)); let dist = 4;
    for (const p of pts) { const w = p.clone().sub(c); dist = Math.max(dist, Math.abs(w.dot(r)) / v.tan.x / folga + w.dot(f), Math.abs(w.dot(u)) / v.tan.y / folga + w.dot(f)); }
    return { x: c.x, y: c.y, z: c.z, dist: Math.min(108, dist), yaw, pitch };
  };
  const enquadrar = () => {
    if (!m) return;
    const pts = m.cantos(alvo.e, sel); if (sel && m.fixo) m.pose(at); if (!pts.length) return;
    const k = caber(pts, v.w.yaw, v.w.pitch);
    if (sel) k.dist = Math.max(k.dist * 1.5, caber(m.cantos(alvo.e), v.w.yaw, v.w.pitch).dist * .42);
    Object.assign(v.w, k); v.dirty = true;
  };
  const angulo = (yaw, pitch) => { v.w.yaw = Math.round((v.w.yaw - yaw) / (2 * Math.PI)) * 2 * Math.PI + yaw; v.w.pitch = Math.min(1.45, Math.max(-1.45, pitch)); };

  // ---------- peças
  const parte = id => m && m.partes.find(p => p.id === id);
  const realce = () => v.highlight(x => x.userData.part === sel ? 1 : !sel && x.userData.part === sobre ? .45 : 0, sel ? 1 : 0);
  const escolher = (id, ler = true) => {
    const p = id && id !== sel ? parte(id) : null; sel = p ? p.id : null;
    for (const b of $('lista').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.p === sel);
    $('ficha').hidden = !p; $('tag').textContent = p ? p.nome : '';
    if (p) {
      $('fNome').textContent = p.nome; $('fDado').textContent = p.dado; $('fTxt').textContent = p.txt; $('fAprox').hidden = !p.aprox; $('perguntar').hidden = !ler || !agente;
      if (!p.casca && m.temCorte && alvo.c < .85 && alvo.e < .4) alvo.c = 1;
    }
    sincroniza(); enquadrar(); realce();
  };
  const listar = () => {
    $('nome').textContent = m.cabeca.nome || ''; $('sub').textContent = m.cabeca.sub || '';
    $('resumo').textContent = m.cabeca.resumo || ''; $('aprox').textContent = m.cabeca.aprox || '';
    $('lista').replaceChildren(...m.partes.map(p => { const li = el('li'), b = el('button'); b.type = 'button'; b.dataset.p = p.id; b.setAttribute('aria-pressed', p.id === sel); b.append(p.nome, el('span', '', p.dado)); li.append(b); return li; }));
    $('fontes').replaceChildren(...(m.cabeca.fontes?.length ? [ligacoes(m.cabeca.fontes)] : []));
    $('lCorte').hidden = !m.temCorte; $('funcionar').hidden = !m.temMov;
  };
  const ligacoes = l => {
    const d = el('details', 'links'), u = el('ul'); d.append(el('summary', '', `Fontes (${l.length})`), u);
    for (const f of l) { if (!/^https?:\/\//.test(f.url)) continue; const li = el('li'), a = el('a', '', f.titulo || f.url); a.href = f.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; li.append(a); u.append(li); }
    return d;
  };
  $('lista').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) escolher(b.dataset.p); });
  $('fechar').addEventListener('click', () => escolher(null));
  v.onpick = e => { const id = v.pick(e.clientX, e.clientY, e.pointerType === 'mouse' ? 4 : 9); if (id) { if (id !== sel) escolher(id); } else if (sel) escolher(null); };
  let hov = null; v.onhover = e => { hov = e; };
  v.canvas.addEventListener('pointerleave', () => { hov = null; if (sobre) { sobre = null; realce(); } });

  // ---------- controles
  const sincroniza = () => { $('corte').value = alvo.c * 100; $('separar').value = alvo.e * 100; $('funcionar').setAttribute('aria-pressed', anda); $('funcionar').textContent = anda ? 'Parar' : 'Funcionar'; $('desfazer').hidden = !historico.length; };
  $('corte').addEventListener('input', e => { alvo.c = e.target.value / 100; v.dirty = true; });
  $('separar').addEventListener('input', e => { alvo.e = e.target.value / 100; enquadrar(); });
  $('funcionar').addEventListener('click', () => { anda = !anda; sincroniza(); });
  const inicio = () => { alvo.e = 0; alvo.c = m.temCorte ? 1 : 0; sel = null; escolher(null); angulo(m.vista.yaw, m.vista.pitch); sincroniza(); enquadrar(); };
  $('inicio').addEventListener('click', () => { anda = false; tempo = 0; m.animar(0); inicio(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && sel && !$('modelos').open) escolher(null); });
  v.onresize = () => enquadrar();

  // ---------- abrir modelos
  const montar = spec => {
    if (spec.fixo) return new SputnikPronto(v);
    const o = new Modelo(v); o.aplicar({ t: 'modelo', ...spec.cabeca }); for (const p of spec.pecas || []) o.aplicar({ t: 'peca', ...p }); return o;
  };
  const abrir = (spec, id = null) => {
    m = montar(spec); idAtual = id; anda = false; tempo = 0; sel = null; historico.length = 0;
    Object.assign(at, { e: 0, c: m.temCorte ? 1 : 0 }); Object.assign(alvo, at); m.pose(at); listar(); inicio(); v.jump();
  };
  const EX = [['motor', 'Motor de quatro tempos', EXEMPLOS.motor], ['olho', 'Olho humano', EXEMPLOS.olho], ['sputnik', 'Sputnik 1', { fixo: 'sputnik' }]];

  // ---------- guardar: na conta da pessoa (db) ou, sem ela, neste navegador
  const caixa = {
    col: null, l: new Map(),
    async liga() {
      try { for (const x of JSON.parse(localStorage.getItem('lc-modelos') || '[]')) this.l.set(x.id, x); } catch (e) { /* sem armazenamento */ }
      this.mostra();
      const db = await window.claude?.use?.('db'), user = db && await claude.use('user'), id = user && await user.id(); if (!id) return;
      this.col = db.collection('data/users/' + id); this.log = db.collection('data/users/' + id + '/lists/diagnostico').doc('d' + Date.now().toString(36));
      this.col.onSnapshot(s => { this.l = new Map(s.docs.map(d => [d.id, { id: d.id, ...d.data() }])); this.mostra(); }, () => {});
    },
    // motivo das falhas, só na área particular da pessoa
    registro(d) {
      this.diag = d; if (!this.log || this.gravando) return; this.gravando = true;
      const x = JSON.stringify(d); this.log.set({ quando: Date.now(), chamadas: x }).catch(() => {}).then(() => { this.gravando = false; if (JSON.stringify(this.diag) !== x) this.registro(this.diag); });
    },
    async poe(x) {
      this.l.set(x.id, x); this.mostra();
      if (this.col) { const { id, ...r } = x; await this.col.doc(id).set(r); }
      else localStorage.setItem('lc-modelos', JSON.stringify([...this.l.values()].slice(-30)));
    },
    async tira(id) { this.l.delete(id); this.mostra(); if (this.col) await this.col.doc(id).delete(); else localStorage.setItem('lc-modelos', JSON.stringify([...this.l.values()])); },
    mostra() {
      const l = [...this.l.values()].sort((a, b) => (b.quando || 0) - (a.quando || 0)); $('mNada').hidden = l.length > 0;
      $('mMeus').replaceChildren(...l.map(x => {
        const li = el('li'), a = el('button', '', String(x.nome || 'Sem nome')), t = el('button', '', 'Apagar'); a.type = t.type = 'button';
        a.onclick = () => { if (construindo) return; try { const s = JSON.parse(x.spec); abrir(s, x.id); zeraConversa(x); $('modelos').close(); } catch (e) { a.textContent = 'Não consegui abrir este modelo'; } };
        t.onclick = () => { if (t.dataset.ok) this.tira(x.id).catch(() => {}); else { t.dataset.ok = 1; t.textContent = 'Apagar mesmo?'; t.classList.add('erro'); } };
        li.append(a, t); return li;
      }));
    }
  };
  const salvar = async () => {
    if (!m || m.fixo) return;
    idAtual ||= 'm' + Date.now().toString(36);
    try { await caixa.poe({ id: idAtual, nome: String(m.cabeca.nome || 'Modelo').slice(0, 80), quando: Date.now(), spec: JSON.stringify(m.spec), dossie: (agente?.dossie || '').slice(0, 14000), conversa: JSON.stringify((agente?.conversa || []).slice(-20)) }); }
    catch (e) { console.warn('salvar', e); passo('Não consegui guardar o modelo').erro('Não consegui guardar o modelo'); }
  };
  $('mEx').replaceChildren(...EX.map(([id, nome, s]) => { const li = el('li'), b = el('button', '', nome); b.type = 'button'; b.onclick = () => { if (construindo) return; abrir(s); zeraConversa(); $('modelos').close(); }; li.append(b); return li; }));
  $('abrirModelos').addEventListener('click', () => $('modelos').showModal());
  $('mFechar').addEventListener('click', () => $('modelos').close());

  // ---------- conversa
  const falas = $('falas'), boas = $('boasvindas');
  const poe = n => { const perto = falas.scrollHeight - falas.scrollTop - falas.clientHeight < 120; falas.append(n); if (perto) falas.scrollTop = 1e9; return n; };
  const desce = () => { if (falas.scrollHeight - falas.scrollTop - falas.clientHeight < 160) falas.scrollTop = 1e9; };
  const passo = t => {
    const n = poe(el('div', 'passo vivo')), s = n.appendChild(el('span', '', t)), t0 = Date.now(); let txt = t;
    const mostra = () => { const seg = Math.floor((Date.now() - t0) / 1000); s.textContent = txt + (seg > 4 ? ` · ${seg} s` : ''); };
    const r = setInterval(mostra, 1000), fim = (c, x) => { clearInterval(r); n.className = 'passo ' + c; s.textContent = x; vivos.delete(o); desce(); };
    const o = { texto(x) { txt = x; mostra(); }, fim: x => fim('feito', x), erro: x => fim('', x || txt + ': interrompido') }; vivos.add(o); return o;
  };
  const vivos = new Set(); let fala = null;
  const zeraConversa = x => {
    falas.replaceChildren(boas); if (!agente) return;
    agente.conversa = []; agente.dossie = x?.dossie || ''; try { agente.conversa = JSON.parse(x?.conversa || '[]'); } catch (e) { /* conversa antiga ilegível */ }
    for (const c of agente.conversa) if (!/^\(/.test(c.content)) falas.append(el('div', c.role === 'user' ? 'eu' : 'ia', c.content));
    boas.hidden = agente.conversa.length > 0; falas.scrollTop = 1e9;
  };
  const tela = {
    passo, modelo: () => m, salvar, registro: d => caixa.registro(d),
    oferecer: (r, fn) => oferecer(r, () => trabalhar(fn)),
    estado: () => ({ corte: Math.round(alvo.c * 100), separar: Math.round(alvo.e * 100), peca: sel, funcionar: anda }),
    fala(t, nova) { if (nova || !fala) fala = poe(el('div', 'ia')); if (t) { fala.textContent = t; fala.classList.remove('espera'); } desce(); },
    guardados: () => [...caixa.l.values()].map(x => String(x.nome || '').slice(0, 80)).filter(Boolean),
    abrir(nome) {            // abre um modelo guardado sem perder a conversa atual
      const x = [...caixa.l.values()].filter(x => x.nome === nome).sort((a, b) => (b.quando || 0) - (a.quando || 0))[0]; if (!x) return passo('Procurando').erro('Não achei esse modelo guardado');
      try { abrir(JSON.parse(x.spec), x.id); agente.dossie = x.dossie || ''; } catch (e) { passo('Abrindo').erro('Não consegui abrir esse modelo'); }
    },
    fontes: l => l.length && poe(ligacoes(l)),
    novo() { m = new Modelo(v); idAtual = null; sel = null; sobre = null; anda = false; tempo = 0; historico.length = 0; $('ficha').hidden = true; Object.assign(at, { e: 0, c: 0 }); Object.assign(alvo, at); angulo(m.vista.yaw, m.vista.pitch); return m; },
    mudou() { if (sel && !parte(sel)) escolher(null); m.pose(at); listar(); enquadrar(); realce(); sincroniza(); },
    pronto(manter) { if (!manter) inicio(); else { m.pose(at); listar(); enquadrar(); realce(); sincroniza(); } },
    guardar(s) { historico.push(s); if (historico.length > 20) historico.shift(); sincroniza(); },
    restaurar(s) { m = montar(s); if (sel && !parte(sel)) { sel = null; $('ficha').hidden = true; } m.pose(at); listar(); enquadrar(); realce(); sincroniza(); },
    vista(a) {
      const n = (x, d) => Number.isFinite(+x) && x !== null && x !== '' ? +x : d;
      if ('peca' in a && a.peca !== sel) escolher(parte(a.peca) ? a.peca : null);
      if ('corte' in a && m.temCorte) alvo.c = Math.min(1, Math.max(0, n(a.corte, alvo.c * 100) / 100));
      if ('separar' in a) alvo.e = Math.min(1, Math.max(0, n(a.separar, alvo.e * 100) / 100));
      if ('yaw' in a || 'pitch' in a) angulo(n(a.yaw, v.w.yaw / D) * D, n(a.pitch, v.w.pitch / D) * D);
      if ('funcionar' in a && m.temMov) anda = !!a.funcionar;
      sincroniza(); enquadrar();
    },
    async fotos() {          // quatro vistas do desenho, para a IA conferir
      const g = { ...v.c }, s = sel, { yaw, pitch } = m.vista, l = [], c1 = m.temCorte ? 1 : 0; sel = null; realce();
      for (const [e, c, y, p] of [[0, 0, yaw, pitch], [0, c1, yaw, pitch], [1, c1, yaw, pitch], [0, 0, yaw + 2.6, .35]]) {
        m.pose({ e, c }); Object.assign(v.c, caber(m.cantos(e), y, p, .92)); v.draw();
        const k = document.createElement('canvas'), f = Math.min(1, 1100 / Math.max(v.canvas.width, v.canvas.height)); k.width = v.canvas.width * f; k.height = v.canvas.height * f;
        k.getContext('2d').drawImage(v.canvas, 0, 0, k.width, k.height); l.push(new Promise(r => k.toBlob(r, 'image/png')));
      }
      sel = s; Object.assign(v.c, g); m.pose(at); realce(); v.draw();
      return (await Promise.all(l)).filter(Boolean);
    }
  };
  $('desfazer').addEventListener('click', () => { if (construindo || !historico.length) return; tela.restaurar(historico.pop()); salvar(); });

  const ERROS = {
    not_granted: 'Para eu responder, é preciso permitir que este app use o Claude. Recarregue a página e escolha permitir.',
    sampling_disabled: 'O Claude não está disponível nesta conta.', rate_limited: 'O limite de uso foi atingido agora. Espere um pouco e tente de novo.',
    session_expired: 'Sua sessão expirou. Entre de novo no Claude e tente outra vez.', refused: 'Não posso ajudar com esse pedido. Tente outro objeto.',
    sem_modelo: 'Não consegui montar esse modelo. Tente descrever o objeto com mais detalhes.', cancelled: 'Parei.'
  };
  let agente = null;
  const oferecer = (rotulo, fn) => { const b = poe(el('button', 'acao', rotulo)); b.type = 'button'; b.onclick = () => { if (construindo) return; b.remove(); fn(); }; desce(); };
  const enviar = texto => {
    texto = texto.trim(); if (!texto || !agente || construindo) return;
    boas.hidden = true; poe(el('div', 'eu', texto)); fala = poe(el('div', 'ia espera', 'Pensando…')); falas.scrollTop = 1e9;
    return trabalhar(() => agente.responder(texto), texto);
  };
  const trabalhar = async (fn, texto) => {
    construindo = true; agente.falha = null; agente.capricho = $('capricho').checked; $('enviar').textContent = 'Parar'; aba('conversa');
    try { await fn(); }
    catch (e) {
      const c = e && e.code; if (!c) console.error(e);
      for (const p of [...vivos]) p.erro();
      if (fala && fala.classList.contains('espera')) fala.remove();
      poe(el('div', c === 'cancelled' ? 'passo' : 'ia erro', ERROS[c] || 'A IA não conseguiu terminar esta etapa.'));
      const d = agente.falha; if (c !== 'cancelled') { if (d) poe(el('div', 'passo', `Detalhe: ${d.etapa}, ${d.codigo}, ${d.s} s`)); if (texto && !(m.partes.length && agente.faltam().length)) oferecer('Tentar de novo', () => enviar(texto)); }
      if (m && !m.fixo && !m.partes.length) abrir(EX[0][2]);
    }
    if (fala && fala.classList.contains('espera')) fala.remove();
    fala = null; construindo = false; $('enviar').textContent = 'Enviar';
  };
  $('form').addEventListener('submit', e => { e.preventDefault(); if (construindo) { agente.parar(); return; } const t = $('msg').value; if (!t.trim() || !agente) return; $('msg').value = ''; enviar(t); });
  $('msg').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!construindo) $('form').requestSubmit(); } });
  $('sugestoes').replaceChildren(...['Telescópio Hubble', 'Coração humano', 'Câmera fotográfica de filme', 'Relógio de pêndulo'].map(t => { const b = el('button', '', t); b.type = 'button'; b.onclick = () => enviar(t); return b; }));
  $('perguntar').addEventListener('click', () => { const p = parte(sel); if (!p) return; aba('conversa'); $('msg').value = `Sobre ${p.nome}: `; $('msg').focus(); });

  const aba = k => { for (const [b, p] of [['abaConversa', 'conversa'], ['abaPecas', 'pecas']]) { $(b).setAttribute('aria-selected', p === k); $(p).hidden = p !== k; } };
  $('abaConversa').addEventListener('click', () => aba('conversa')); $('abaPecas').addEventListener('click', () => aba('pecas'));

  // ---------- rascunho sobrevive a uma versão nova da página
  window.claude?.hot?.snapshot?.(() => ({ msg: $('msg').value })); window.claude?.hot?.ready?.(d => { if (d?.msg && !$('msg').value) $('msg').value = d.msg; });

  // ---------- liga a IA
  const semIA = () => { $('aviso').hidden = false; $('aviso').textContent = 'A conversa funciona com o app aberto no claude.ai, com a sua conta. Aqui você ainda pode explorar os modelos.'; for (const b of [$('enviar'), $('msg'), ...$('sugestoes').children]) b.disabled = true; };
  (async () => {
    caixa.liga().catch(e => console.warn('guardados', e));
    const sample = await window.claude?.use?.('sample'); if (!sample) return semIA();
    agente = new Agente(sample, await sample.limits().catch(() => ({})), tela);
  })().catch(semIA);

  // ---------- quadro a quadro
  let preso = null;
  const rotulo = parado => {
    const t = $('tag'), ln = $('linha'); if (!sel || !m) { t.hidden = true; ln.style.display = 'none'; return; }
    t.hidden = false; ln.style.display = ''; 
    if (!preso || preso.id !== sel || preso.m !== m || parado) {      // procura um ponto da peça que esteja à vista
      const { f, u } = base(v.c.yaw, v.c.pitch), l = m.ancoras(sel, f.multiplyScalar(.8).addScaledVector(u, .5)), b = palco.getBoundingClientRect();
      const ve = q => { const [x, y] = v.project(q[1]); return v.pick(b.left + x, b.top + y, 1) === sel; };
      if (!(preso && preso.id === sel && preso.m === m && preso.a && ve([0, m.noMundo(sel, preso.a)]))) {
        const alguns = l.filter((_, i) => i % Math.max(1, Math.floor(l.length / 24)) === 0), q = alguns.find(ve) || l[0]; preso = { id: sel, m, a: q ? q[0] : null };
      }
    }
    const [x, y] = v.project(preso.a || m.fixo ? m.noMundo(sel, preso.a) : new T.Vector3()), W = palco.clientWidth, H = palco.clientHeight, w = t.offsetWidth;
    const lx = Math.max(16, Math.min(W - w - 16, x > W / 2 ? x + 50 : x - 50 - w)), ly = Math.max(44, Math.min(H - 60, y - 80)), ax = Math.max(lx, Math.min(lx + w, x));
    t.style.transform = `translate(${lx}px,${ly}px)`; ln.innerHTML = `<path d="M${ax} ${ly + 28}L${x} ${y}"/><circle cx="${x}" cy="${y}" r="3"/>`;
  };
  let ant = performance.now(), vivo = true, assenta = false;
  const quadro = (agora, forca) => {
    const dt = Math.min(.05, (agora - ant) / 1000), k = calmo ? 1 : 1 - Math.exp(-dt * 6); ant = agora; let mexe = false;
    for (const i in at) { const d = alvo[i] - at[i]; if (d) { at[i] = Math.abs(d) > .0008 ? at[i] + d * k : alvo[i]; mexe = true; } }
    if (mexe) m.pose(at);
    if (anda) { tempo += dt; m.animar(tempo); }
    if (calmo) Object.assign(v.c, v.w);
    const move = v.step(dt); if (move) v.dirty = true;
    if (hov) { const id = v.pick(hov.clientX, hov.clientY); hov = null; if (id !== sobre) { sobre = id; v.canvas.style.cursor = id ? 'pointer' : ''; realce(); } }
    if (v.dirty || forca) { v.dirty = false; v.draw(); rotulo(!move && !mexe && !anda); if (move || mexe) assenta = true; }
    else if (assenta) { assenta = false; if (sel) rotulo(true); }
  };
  abrir(EX[0][2]);
  const laco = t => { if (!vivo) return; quadro(t); requestAnimationFrame(laco); }; requestAnimationFrame(laco);
  window.lcTeste = { parar() { vivo = false; }, quadro() { Object.assign(at, alvo); m.pose(at); v.jump(); quadro(performance.now(), true); }, abrir, EX, escolher, tela, alvo, get m() { return m; } };
}
