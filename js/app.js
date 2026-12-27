{
  const $ = id => document.getElementById(id), T = THREE, D = Math.PI / 180;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const palco = $('palco'); let v;
  try { v = new Viewer(palco); } catch (e) { palco.classList.add('semgl'); throw e; }

  const pintar = () => {
    const n = el('i'); document.body.append(n);
    const cor = k => { n.style.color = `var(--${k})`; return getComputedStyle(n).color; };
    const T = cor('traco'); v.palette({ uPaper: cor('papel'), uInk: v.u.uCores.value && cor('escuro') === cor('papel') ? '#0b0c0d' : T, uLit: cor('claro'), uShade: cor('sombra'), uAccent: cor('acento') }); n.remove();
  };
  pintar(); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', pintar);
  new MutationObserver(pintar).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // ---------- estado
  let m = null, idAtual = null, publico = null, pai = null, assunto = null, sel = null, sobre = null, anda = false, tempo = 0, construindo = false;
  const alvo = { e: 0, c: 0 }, at = { e: 0, c: 0 }, historico = [];

  // ---------- câmera
  const base = (yaw, pitch) => { const f = new T.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)), r = new T.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)); return { f, r, u: f.clone().cross(r) }; };
  const caber = (pts, yaw, pitch, folga = .84) => {
    const { f, r, u } = base(yaw, pitch), meio = a => { let x = 1e9, y = -1e9; for (const p of pts) { const k = p.dot(a); x = Math.min(x, k); y = Math.max(y, k); } return (x + y) / 2; };
    const c = r.clone().multiplyScalar(meio(r)).addScaledVector(u, meio(u)).addScaledVector(f, meio(f)); let dist = 4;
    for (const p of pts) { const w = p.clone().sub(c); dist = Math.max(dist, Math.abs(w.dot(r)) / v.tan.x / folga + w.dot(f), Math.abs(w.dot(u)) / v.tan.y / folga + w.dot(f)); }
    return { x: c.x, y: c.y, z: c.z, dist: Math.min(108, dist), yaw, pitch, sx: 0, sy: 0 };
  };
  const enquadrar = () => {
    if (!m) return;
    const par = !sel && elos.par, pts = par ? [...m.cantos(alvo.e, par.de), ...m.cantos(alvo.e, par.em)] : guia.ativo && sel ? [...m.cantos(0, sel, 0), ...m.cantos(0, sel, guia.sai ? 1 : 0)] : m.cantos(alvo.e, sel); if ((sel || par) && m.fixo) m.pose(at); if (!pts.length) return;
    const k = caber(pts, v.w.yaw, v.w.pitch);
    if (sel || par) {
      k.dist = Math.max(k.dist * (par ? 1.25 : 1.5), caber(m.cantos(alvo.e), v.w.yaw, v.w.pitch).dist * (guia.ativo ? .52 : par ? .5 : .42));
      const f = $(par ? 'elo' : guia.ativo ? 'guia' : 'ficha');      // no computador a ficha fica sobre o desenho: a peça vai para o espaço livre ao lado ou acima dela
      if (!f.hidden && palco.contains(f)) { const W = palco.clientWidth, H = palco.clientHeight, x = (f.offsetLeft + f.offsetWidth) / W, y = (H - f.offsetTop) / H; if (x < .6) { k.sx = x; k.dist /= Math.max(.6, 1 - x); } else { k.sy = y; k.dist /= Math.max(.5, 1 - y); } }
    }
    Object.assign(v.w, k); v.dirty = true;
  };
  const angulo = (yaw, pitch) => { v.w.yaw = Math.round((v.w.yaw - yaw) / (2 * Math.PI)) * 2 * Math.PI + yaw; v.w.pitch = Math.min(1.45, Math.max(-1.45, pitch)); };

  // ---------- peças
  const parte = id => m && m.partes.find(p => p.id === id);
  let ligadas = new Set();
  const realce = () => elos.par ? v.highlight(x => elos.realce(x.userData.part), 1) : v.highlight(x => x.userData.part === sel ? 1 : sel && ligadas.has(x.userData.part) ? .4 : !sel && x.userData.part === sobre ? .45 : 0, sel ? 1 : 0);
  // no celular a ficha ocupa o painel de baixo, para não cobrir a peça
  const estreita = matchMedia('(max-width:820px)'), casaFicha = () => { (estreita.matches ? document.querySelector('aside') : palco).append($('ficha'), $('elo'), $('guia')); if (m) enquadrar(); };
  estreita.addEventListener('change', () => casaFicha());
  const escolher = (id, daIA = false) => {
    const p = id && id !== sel ? parte(id) : null; elos.fecha(true); sel = p ? p.id : null;
    // vale nos dois sentidos: a quem ela se liga e quem se liga a ela
    ligadas = new Set(p ? m.partes.filter(q => q.id !== p.id && (p.liga?.includes(q.id) || q.liga?.includes(p.id))).map(q => q.id) : []); for (const i of elos.ids()) ligadas.add(i);
    for (const b of $('lista').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.p === sel);
    $('ficha').hidden = !p || (daIA && (estreita.matches || aula.ativa)) || guia.ativo; $('ficha').scrollTop = 0; $('tag').textContent = p ? p.nome : '';
    if (p) {
      $('fNome').textContent = p.nome; $('fDado').textContent = p.dado; $('fTxt').textContent = p.txt; $('fAprox').hidden = !p.aprox; $('fFalha').hidden = !p.falha; $('fFalha').lastElementChild.textContent = p.falha || '';
      $('fLiga').hidden = !!elos.ficha(p.id) || !ligadas.size; $('fLiga').lastElementChild.replaceChildren(...[...ligadas].map(i => { const b = el('button', '', parte(i).nome); b.type = 'button'; b.onclick = () => escolher(i); return b; })); $('perguntar').hidden = !agente;
      if (!p.casca && m.temCorte && alvo.c < .85 && alvo.e < .4) alvo.c = 1;
    }
    elos.isola(); sincroniza(); enquadrar(); realce();
  };
  const listar = () => {
    $('nome').textContent = m.cabeca.nome || ''; $('sub').textContent = (m.cabeca.sub || '') + (m.cabeca.tipica ? ' · montagem típica' : '');
    $('resumo').textContent = m.cabeca.resumo || ''; $('aprox').textContent = m.cabeca.aprox || '';
    $('lista').replaceChildren(...m.partes.map(p => { const li = el('li'), b = el('button'); b.type = 'button'; b.dataset.p = p.id; b.setAttribute('aria-pressed', p.id === sel); b.append(p.nome, el('span', '', p.dado)); li.append(b); return li; }));
    $('fontes').replaceChildren(...(m.cabeca.fontes?.length ? [ligacoes(m.cabeca.fontes)] : []));
    $('lCorte').hidden = !m.temCorte; $('funcionar').hidden = !m.temMov; elos.botao(); colorir();
  };
  const ligacoes = l => {
    const d = el('details', 'links'), u = el('ul'); d.append(el('summary', '', `Fontes (${l.length})`), u);
    for (const f of l) { if (!/^https?:\/\//.test(f.url)) continue; const li = el('li'), a = el('a', '', f.titulo || f.url); a.href = f.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; li.append(a); u.append(li); }
    return d;
  };
  // ---------- como uma peça age sobre a outra (js/elos.js)
  const elos = new Elos({
    modelo: () => m, v, palco, sel: () => sel, escolher: (id, q) => escolher(id, q), oculta: () => aula.ativa || guia.ativo, pode: () => !!agente && !construindo,
    ponto: id => v.project(m.meioDe(id)), funcionar(sim) { if (m.temMov) anda = sim; sincroniza(); },
    mudou() { if (elos.par && m.temCorte && alvo.e < .4) alvo.c = 1; sincroniza(); enquadrar(); realce(); },
    pedir: () => relacionar(m, true)
  });
  // ---------- conserto (js/conserto.js)
  const guia = new Conserto({
    modelo: () => m, voz: () => aula.voz, calmo, enquadrar: () => enquadrar(), realce: () => realce(), acordada: () => acordada(), dormir: () => dormir(),
    olhar(d) { const y = Math.atan2(d.x, d.z), k = base(v.w.yaw, 0).f.dot(d); if (k < -.25) angulo(y + (Math.sin(v.w.yaw - y) < 0 ? -1.1 : 1.1), v.w.pitch); },
    corte(sim) { alvo.e = 0; alvo.c = sim && m.temCorte ? 1 : 0; anda = false; sincroniza(); }, escolher(id) { if (id !== sel) escolher(id, true); },
    fechaOutros() { elos.fecha(); aula.sai(true); }, perguntar(t) { if (estreita.matches) $('guia').hidden = true; aba('conversa'); $('msg').value = t; $('msg').focus(); },
    funcionou(g) { poe(el('div', 'eu', 'Funcionou')); const t = 'Que bom. Se o problema voltar, me conte o que mudou.'; poe(el('div', 'ia', t)); desce(); agente?.conversa.push({ role: 'user', content: `O conserto funcionou: ${g.titulo}` }, { role: 'assistant', content: t }); },
    falhou(g, feitos) { if (!agente || construindo) return; aba('conversa'); eu('Fiz tudo e não funcionou'); trabalhar(() => { agente.conversa.push({ role: 'user', content: `Fiz o conserto "${g.titulo}" e não funcionou.` }); return agente.sozinho(() => agente.defeito({ ...g.a, tentou: [g.a.tentou, `Conserto feito sem sucesso: ${g.titulo} (${feitos})`].filter(Boolean).join('. ') })); }); }
  });
  // ---------- cores (opcionais): a escolha vale para todos os modelos que tiverem
  let querCor = false; try { querCor = localStorage.getItem('lc-cores') === 'sim'; } catch (e) { /* sem armazenamento */ }
  const colorir = () => { const tem = !!m?.temCores, b = $('cores'); v.cores(querCor && tem); pintar(); b.hidden = !tem && !agente; b.setAttribute('aria-pressed', querCor && tem); };
  const cores = sim => { querCor = sim; try { localStorage.setItem('lc-cores', sim ? 'sim' : 'nao'); } catch (e) { /* sem armazenamento */ } colorir(); };
  $('cores').addEventListener('click', async () => {
    const o = m, b = $('cores'); if (o.temCores) return cores(!querCor); if (!agente || construindo) return;
    b.disabled = true; b.textContent = 'Colorindo';
    try { if (!await agente.cores(o)) throw { code: 'vazio' }; if (o === m) { cores(true); if (idAtual) salvar(); } }
    catch (e) { if (e?.code !== 'cancelled') passo('Escolhendo as cores').erro('Não consegui escolher as cores agora. Tente de novo em Cores'); }
    finally { b.disabled = false; b.textContent = 'Cores'; }
  });
  const consertavel = () => !!agente && m && !['corpo', 'natureza', 'espaco'].includes(m.cabeca.categoria || EX.find(x => x.id === publico)?.cat);
  $('consertar').addEventListener('click', () => { if (construindo || !agente) return; const o = m; aba('conversa'); eu(`Consertar: ${o.cabeca.nome}`); trabalhar(() => agente.sozinho(() => agente.queixa(o.cabeca.nome))); });
  // depois de pronto o modelo, a IA diz como as peças agem; não segura a tela nem a conversa
  const relacionar = async (o, abre) => {
    if (!agente || !o || o.fixo || o.relacionando) return; const b = $('comoFunciona'); o.relacionando = true; if (o === m) { b.disabled = true; b.textContent = 'Ligando as peças'; }
    try { const l = await agente.relacoes(o); if (l.length) { o.relacoes = l; if (o === m) { if (idAtual) salvar(); if (sel) { const s = sel; sel = null; escolher(s, $('ficha').hidden); } if (abre && !sel) { elos.pausa(false); elos.mostra(0); } else if (!abre && o.cabeca.categoria === 'eletronica') { const q = poe(el('button', 'acao', 'Ver como este circuito funciona')); q.type = 'button'; q.onclick = () => { if (o !== m) return q.remove(); elos.pausa(false); elos.mostra(0); }; desce(); } } } else if (abre) throw { code: 'vazio' }; }
    catch (e) { if (abre && e?.code !== 'cancelled') passo('Ligando as peças').erro('Não consegui ligar as peças agora. Tente de novo em Como funciona'); }
    finally { o.relacionando = false; b.disabled = false; b.textContent = 'Como funciona'; elos.botao(); }
  };
  $('lista').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) escolher(b.dataset.p); });
  $('fechar').addEventListener('click', () => escolher(null));
  v.onpick = e => { const id = v.pick(e.clientX, e.clientY, e.pointerType === 'mouse' ? 4 : 9); if (aula.toque(id)) return; if (id) { if (id !== sel) escolher(id); else if ($('ficha').hidden) { $('ficha').hidden = false; enquadrar(); } } else if (sel) escolher(null); };
  let hov = null; v.onhover = e => { hov = e; };
  v.canvas.addEventListener('pointerleave', () => { hov = null; if (sobre) { sobre = null; realce(); } });

  // ---------- controles
  const sincroniza = () => { $('corte').value = alvo.c * 100; $('separar').value = alvo.e * 100; $('funcionar').setAttribute('aria-pressed', anda); $('funcionar').textContent = anda ? 'Parar' : 'Funcionar'; $('desfazer').hidden = !historico.length; };
  $('corte').addEventListener('input', e => { alvo.c = e.target.value / 100; v.dirty = true; });
  $('separar').addEventListener('input', e => { alvo.e = e.target.value / 100; enquadrar(); });
  $('funcionar').addEventListener('click', () => { anda = !anda; sincroniza(); });
  const inicio = () => { alvo.e = 0; alvo.c = m.temCorte ? 1 : 0; sel = null; escolher(null); angulo(m.vista.yaw, m.vista.pitch); sincroniza(); enquadrar(); };
  $('inicio').addEventListener('click', () => { anda = false; tempo = 0; m.animar(0); inicio(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !$('modelos').open) { if (guia.ativo) guia.fecha(); else if (elos.par) elos.fecha(); else if (sel) escolher(null); } });
  v.onresize = () => enquadrar();

  // ---------- abrir modelos
  const montar = spec => {
    if (spec.fixo) return new SputnikPronto(v);
    const o = new Modelo(v); o.aplicar({ t: 'modelo', ...spec.cabeca }); for (const p of spec.pecas || []) o.aplicar({ t: 'peca', ...p }); o.aula = spec.aula; o.relacoes = spec.relacoes; return o;
  };
  const abrir = (spec, id = null, pub = null) => {
    aula.sai(true); elos.fecha(true); guia.fecha(); m = montar(spec); if (RELACOES[pub]) m.relacoes = RELACOES[pub]; for (const i in CORES[pub] || {}) m.aplicar({ t: 'cor', id: i, cor: CORES[pub][i] }); idAtual = id; publico = pub; pai = id && caixa.l.get(id)?.pai || null; sobreQue(null); anda = false; tempo = 0; sel = null; historico.length = 0;
    Object.assign(at, { e: 0, c: m.temCorte ? 1 : 0 }); Object.assign(alvo, at); m.pose(at); elos.zera(); listar(); inicio(); v.jump(); bib.mudou(pub); botaoEletronica();
  };
  // modelos que vêm com o app; as peças entram na busca da biblioteca
  const EX = [['placa', 'eletronica', EXEMPLOS.placa], ['hubble', 'espaco', EXEMPLOS.hubble], ['motor', 'maquinas', EXEMPLOS.motor], ['olho', 'corpo', EXEMPLOS.olho], ['garrafa', 'casa', EXEMPLOS.garrafa],
    ['sputnik', 'espaco', { fixo: 'sputnik', cabeca: { nome: 'Sputnik 1', sub: '4 de outubro de 1957' }, pecas: [{ nome: 'satélite antena bateria transmissor' }] }]]
    .map(([id, cat, spec]) => ({ id, cat, spec, nome: spec.cabeca.nome, sub: spec.cabeca.sub, mini: `img/${id}.jpg`, busca: spec.pecas.map(p => p.nome).join(' ') }));

  // ---------- biblioteca pública e links (js/biblioteca.js)
  const bib = new Biblioteca({
    prontos: EX, meus: () => caixa.lista(), atual: () => ({ id: idAtual, pub: publico }), ocupado: () => construindo,
    abrir(spec, { pub, dossie = '', manter }) { abrir(spec, null, pub); if (!agente) dossieEspera = dossie; else if (manter) agente.dossie = dossie; else zeraConversa({ dossie }); },
    abrirMeu: x => abrirMeu(x), apagar: id => { caixa.tira(id).catch(() => {}); if (id === idAtual) { idAtual = null; bib.cabecalho(); } },
    soltar() { publico = null; bib.mudou(null); }, criar: t => enviar(t, [], true)
  });
  let dossieEspera = '';

  // ---------- guardar: na conta da pessoa (db) ou, sem ela, neste navegador
  const caixa = {
    col: null, l: new Map(),
    async liga() {
      try { for (const x of JSON.parse(localStorage.getItem('lc-modelos') || '[]')) this.l.set(x.id, x); } catch (e) { /* sem armazenamento */ }
      this.mostra();
      const db = await window.claude?.use?.('db'), user = db && await claude.use('user'); bib.liga(db, user).catch(e => console.warn('biblioteca', e));
      const id = user && await user.id(); if (!id) return;
      this.col = db.collection('data/users/' + id); this.log = db.collection('data/users/' + id + '/lists/diagnostico').doc('d' + Date.now().toString(36));
      this.and = db.collection('data/users/' + id + '/lists/andamento').doc('atual'); this.tem = db.collection('data/users/' + id + '/lists/tempos').doc('atual'); this.tem.get().then(d => { if (d.exists) prazo.junta(JSON.parse(d.data().dados)); }).catch(() => {}); if (this.ras) this.rascunhoJa();
      this.col.onSnapshot(s => { this.l = new Map(s.docs.map(d => [d.id, { id: d.id, ...d.data() }])); this.mostra(); }, () => {});
    },
    // motivo das falhas, só na área particular da pessoa
    registro(d) {
      this.diag = d; if (!this.log || this.gravando) return; this.gravando = true;
      const x = JSON.stringify(d); this.log.set({ quando: Date.now(), chamadas: x }).catch(() => {}).then(() => { this.gravando = false; if (JSON.stringify(this.diag) !== x) this.registro(this.diag); });
    },
    // criação em andamento: neste navegador na hora, na conta a cada poucos segundos
    rascunho(r) {
      const x = r ? { quando: Date.now(), dados: JSON.stringify({ ...r, fotos: undefined }) } : { quando: Date.now(), dados: '' }; this.ras = x;
      try { localStorage.setItem('lc-andamento', JSON.stringify(x)); } catch (e) { /* sem armazenamento */ }
      clearTimeout(this.rasT); const falta = r ? Math.max(0, 4000 - (Date.now() - (this.rasQ || 0))) : 0; this.rasT = setTimeout(() => this.rascunhoJa(), falta);
    },
    rascunhoJa() {
      const x = this.ras; clearTimeout(this.rasT); if (!x || !this.and || this.rasG || this.rasF === x) return; this.rasG = true; this.rasQ = Date.now();
      this.and.set(x).catch(e => console.warn('andamento', e)).then(() => { this.rasG = false; this.rasF = x; if (this.ras !== x) this.rascunhoJa(); });
    },
    async parado() {        // a criação que ficou pela metade na última visita, se houver
      const l = []; try { l.push(JSON.parse(localStorage.getItem('lc-andamento'))); } catch (e) { /* sem armazenamento */ }
      if (this.and) try { const d = await this.and.get(); if (d.exists) l.push(d.data()); } catch (e) { console.warn('andamento', e); }
      const x = l.filter(Boolean).sort((a, b) => b.quando - a.quando)[0]; if (!x || !x.dados || Date.now() - x.quando > 3 * 864e5) return null;
      try { return JSON.parse(x.dados); } catch (e) { return null; }
    },
    async poe(x) {
      this.l.set(x.id, x); this.mostra();
      if (this.col) { const { id, ...r } = x; await this.col.doc(id).set(r); }
      else localStorage.setItem('lc-modelos', JSON.stringify([...this.l.values()].slice(-30)));
    },
    async tira(id) { this.l.delete(id); this.mostra(); if (this.col) await this.col.doc(id).delete(); else localStorage.setItem('lc-modelos', JSON.stringify([...this.l.values()])); },
    lista() { return [...this.l.values()].sort((a, b) => (b.quando || 0) - (a.quando || 0)); },
    mostra() { bib.desenha(); bib.cabecalho(); botaoEletronica(); }
  };
  const prazo = new Prazo(t => { caixa.tem?.set({ quando: Date.now(), dados: JSON.stringify(t) }).catch(() => {}); });
  // foto pequena do modelo em corte, sempre em papel claro
  const miniatura = () => {
    const g = { ...v.c }, s = sel; sel = null; realce(); v.cores(false); m.pose({ e: 0, c: m.temCorte ? 1 : 0 });
    v.palette({ uPaper: '#fbfbf9', uInk: '#2a2b2c', uLit: '#ffffff', uShade: '#c9c9c2', uAccent: '#dc2f36' });
    const pts = m.cantos(0), W = 360, H = 240, k = document.createElement('canvas'), x = k.getContext('2d'); k.width = W; k.height = H; x.fillStyle = '#fbfbf9'; x.fillRect(0, 0, W, H);
    if (pts.length) {
      Object.assign(v.c, caber(pts, m.vista.yaw, m.vista.pitch, .92)); v.draw();
      const q = pts.map(p => v.project(p)), xs = q.map(p => p[0]), ys = q.map(p => p[1]), f = v.canvas.width / palco.clientWidth;
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = Math.max(x1 - x0, (y1 - y0) * W / H) * 1.1, h = w * H / W;
      x.imageSmoothingQuality = 'high'; x.drawImage(v.canvas, ((x0 + x1 - w) / 2) * f, ((y0 + y1 - h) / 2) * f, w * f, h * f, 0, 0, W, H);
    }
    sel = s; Object.assign(v.c, g); pintar(); colorir(); m.pose(at); realce(); v.dirty = true;
    return k.toDataURL('image/jpeg', .8);
  };
  const abrirMeu = x => {
    abrir(JSON.parse(x.spec), x.id); zeraConversa(x);
    if (!x.mini) { try { caixa.poe({ ...x, mini: miniatura(), sub: String(m.cabeca.sub || '').slice(0, 80) }).catch(() => {}); } catch (e) { console.warn('miniatura', e); } }
  };
  const salvar = async () => {
    if (!m || m.fixo) return;
    idAtual ||= 'm' + Date.now().toString(36); publico = null; bib.mudou(null);      // mudar um modelo da biblioteca cria uma cópia particular
    let mini = ''; try { mini = miniatura(); } catch (e) { console.warn('miniatura', e); }
    try { await caixa.poe({ id: idAtual, nome: String(m.cabeca.nome || 'Modelo').slice(0, 80), quando: Date.now(), mini, sub: String(m.cabeca.sub || '').slice(0, 80), cat: String(m.cabeca.categoria || ''), spec: JSON.stringify(m.spec), ...(pai ? { pai } : {}), dossie: (agente?.dossie || '').slice(0, 14000), conversa: JSON.stringify((agente?.conversa || []).slice(-20)) }); }
    catch (e) { console.warn('salvar', e); passo('Não consegui guardar o modelo').erro('Não consegui guardar o modelo'); }
  };
  // ---------- conversa
  const falas = $('falas'), boas = $('boasvindas');
  const poe = n => { const perto = falas.scrollHeight - falas.scrollTop - falas.clientHeight < 120; falas.append(n); if (perto) falas.scrollTop = 1e9; return n; };
  // resposta a um toque da pessoa: leva a conversa até ela, onde quer que estivesse
  const eu = t => { poe(el('div', 'eu', t)); falas.scrollTop = 1e9; };
  const desce = () => { if (falas.scrollHeight - falas.scrollTop - falas.clientHeight < 160) falas.scrollTop = 1e9; };
  const passo = t => {
    const n = poe(el('div', 'passo vivo')), s = n.appendChild(el('span', '', t)), t0 = Date.now(); let txt = t;
    const mostra = () => { const seg = Math.floor((Date.now() - t0) / 1000); s.textContent = txt + (seg > 4 ? ` · ${seg} s` : ''); };
    const r = setInterval(mostra, 1000), fim = (c, x) => { clearInterval(r); n.className = 'passo ' + c; s.textContent = x; vivos.delete(o); desce(); };
    const o = { texto(x) { txt = x; mostra(); }, fim: x => fim('feito', x), erro: x => fim('', x || txt + ': interrompido') }; vivos.add(o); return o;
  };
  const vivos = new Set(); let fala = null, depois = null;
  const zeraConversa = x => {
    falas.replaceChildren(boas); marcas = null; if (!agente) return;
    agente.conversa = []; agente.fotos = []; agente.placaLida = ''; agente.dossie = x?.dossie || ''; try { agente.conversa = JSON.parse(x?.conversa || '[]'); } catch (e) { /* conversa antiga ilegível */ }
    for (const c of agente.conversa) if (!/^\(/.test(c.content)) falas.append(el('div', c.role === 'user' ? 'eu' : 'ia', c.content));
    boas.hidden = agente.conversa.length > 0; falas.scrollTop = 1e9;
  };
  // ---------- tela apagada, outro aplicativo, rede que cai
  // O navegador do celular corta a ligação com a IA quando a página some. Enquanto há trabalho, pede para a
  // tela ficar acesa; se mesmo assim a página sumir, espera ela voltar e refaz só a etapa interrompida.
  let sumiu = 0, bate = Date.now(), trava = null, vigilia = '', retorno = null;
  const acordada = async () => {
    if (!(construindo || aula.ativa) || document.hidden || (trava && !trava.released)) return;
    try { trava = await navigator.wakeLock.request('screen'); vigilia = 'sim'; if (!construindo && !aula.ativa) dormir(); } catch (e) { vigilia = String(e?.name || 'sem suporte'); }
  };
  const dormir = () => { if (construindo || aula.ativa) return; trava?.release().catch(() => {}); trava = null; };
  document.addEventListener('visibilitychange', () => { sumiu = Date.now(); if (document.hidden) caixa.rascunhoJa(); else acordada(); });
  addEventListener('pagehide', () => caixa.rascunhoJa()); for (const n of ['online', 'offline']) addEventListener(n, () => { sumiu = Date.now(); });
  setInterval(() => { const n = Date.now(); if (n - bate > 15000 && !document.hidden) sumiu = n; bate = n; }, 1000);      // relógio parado: o aparelho dormiu
  const dorme = t => new Promise(r => setTimeout(r, t));
  const voltar = async (t0, sinal, rede) => {
    if (Date.now() - bate > 15000) sumiu = Date.now();
    if (!(document.hidden || !navigator.onLine || sumiu > t0 - 8000)) { if (!rede) return false; await dorme(4000); if (sinal.aborted) throw { code: 'cancelled' }; return true; }
    retorno ||= (async () => {
      const p = passo('A conexão caiu. Continuo assim que você voltar');
      do { while ((document.hidden || !navigator.onLine) && !sinal.aborted) await dorme(400); await dorme(1500); } while ((document.hidden || !navigator.onLine) && !sinal.aborted);
      if (!sinal.aborted) p.fim('A conexão caiu e eu continuei de onde parei');
    })().finally(() => { retorno = null; });
    await retorno; if (sinal.aborted) throw { code: 'cancelled' }; return true;
  };
  // ---------- eletrônica: um modelo à parte, ligado ao objeto de onde veio. ref: id do modelo, ou "pub:id" se for da biblioteca
  const ref = () => idAtual || (publico ? 'pub:' + publico : null);
  const doDono = r => !r ? null : r.startsWith('pub:') ? bib.todos().find(x => x.id === r.slice(4)) : caixa.l.get(r);
  const filho = () => { const r = ref(); return r ? caixa.lista().find(x => x.pai === r) : null; };
  const botaoEletronica = () => {
    const b = $('eletronica'); if (!m) return; const volta = pai && doDono(pai), c = m.cabeca.categoria || EX.find(x => x.id === publico)?.cat;
    $('consertar').hidden = !consertavel() || aula.ativa; b.textContent = volta ? 'Ver objeto' : 'Eletrônica'; b.hidden = !volta && !filho() && (!agente || ['corpo', 'natureza', 'eletronica'].includes(c) || publico === 'garrafa');
  };
  $('eletronica').addEventListener('click', async () => {
    if (construindo) return; const d = pai && doDono(pai), f = !d && filho(), dossie = agente?.dossie;
    if (d?.spec && !pai.startsWith('pub:')) { abrir(JSON.parse(d.spec), d.id); if (agente) agente.dossie = d.dossie || ''; }
    else if (d) await bib.abre(d.id, true);
    else if (f) { abrir(JSON.parse(f.spec), f.id); if (agente) agente.dossie = f.dossie || dossie || ''; }
    else enviar(`Mostre a parte eletrônica: ${m.cabeca.nome}`);
  });
  // ---------- foto de placa com marcas, e a lista de causas prováveis
  let marcas = null;
  const fotoMarcada = (img, r, grande) => {
    const d = el('div', 'fotoMarcada'), q = d.appendChild(el('div', 'quadro')), im = q.appendChild(el('img')), leg = el('p', 'legenda'), pinos = []; im.src = img; im.alt = `Foto enviada, com ${r.pontos.length} componentes marcados`; leg.setAttribute('role', 'status');
    const caixa1 = q.appendChild(el('span', 'area')); caixa1.hidden = true;
    const mostra = n => { const x = r.pontos[n]; if (!x) return; const [a, b, c, e] = x.area; Object.assign(caixa1.style, { left: a + '%', top: b + '%', width: c - a + '%', height: e - b + '%' }); caixa1.hidden = false; pinos.forEach((p, i) => p.setAttribute('aria-pressed', i === n)); leg.replaceChildren(el('strong', '', `${n + 1}. ${x.nome}. `), x.txt + (x.nota ? ` ${x.suspeito ? 'Suspeito' : 'Não dá para ter certeza'}: ${x.nota}` : '')); };
    r.pontos.forEach((x, i) => { const p = el('button', 'pino' + (x.suspeito ? ' suspeito' : ''), i + 1), [a, b, c, e] = x.area; p.type = 'button'; p.setAttribute('aria-label', `${i + 1}: ${x.nome}${x.suspeito ? ', suspeito' : ''}`); p.setAttribute('aria-pressed', false); p.style.left = (a + c) / 2 + '%'; p.style.top = (b + e) / 2 + '%'; p.onclick = () => mostra(i); q.append(p); pinos.push(p); });
    // seta de um componente a outro, em pixels da figura
    const fios = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); fios.setAttribute('class', 'fiosFoto'); fios.setAttribute('aria-hidden', true); q.append(fios); let par = null;
    const traca = () => {
      fios.replaceChildren(); if (!par) return; const W = q.clientWidth, H = q.clientHeight, c = k => { const [a, b, e, g] = r.pontos[k].area; return [(a + e) / 200 * W, (b + g) / 200 * H]; }, [a, b] = par.map(c), dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, ar = d < 80 ? 52 : Math.min(40, d * .25), k = [(a[0] + b[0]) / 2 - dy / d * ar, (a[1] + b[1]) / 2 + dx / d * ar];
      let tx = b[0] - k[0], ty = b[1] - k[1]; const t = Math.hypot(tx, ty) || 1; tx /= t; ty /= t; const f = [b[0] - tx * 17, b[1] - ty * 17], caminho = `M${a}Q${k} ${f[0] - tx * 8},${f[1] - ty * 8}`;
      for (const [cl, cam] of [['fio', caminho], ['corre', caminho], ['ponta', `M${f}L${f[0] - tx * 13 - ty * 7},${f[1] - ty * 13 + tx * 7}L${f[0] - tx * 13 + ty * 7},${f[1] - ty * 13 - tx * 7}Z`]]) { const p = document.createElementNS(fios.namespaceURI, 'path'); p.setAttribute('class', cl); p.setAttribute('d', cam); fios.append(p); }
    };
    new ResizeObserver(traca).observe(q);
    const liga = (a, b) => { par = [a, b]; caixa1.hidden = true; pinos.forEach((p, i) => p.setAttribute('aria-pressed', i === a || i === b)); traca(); };
    leg.textContent = r.pontos.length ? 'Toque em um número para ver o que é.' : ''; d.append(leg);
    if (!grande) { const b = el('button', 'ampliar', 'Ampliar'); b.type = 'button'; b.onclick = () => { const g = fotoMarcada(img, r, true); $('ampCorpo').replaceChildren(g.d); $('ampliada').showModal(); }; d.append(b); }
    return { d, mostra, liga, leg };
  };
  let placaFoto = null;
  $('ampFechar').addEventListener('click', () => $('ampliada').close());
  const tela = {
    ref,
    async placa(r, f) {
      const i = await createImageBitmap(f.grande || f.blob), url = reduz(i, 1600).toDataURL('image/jpeg', .86); i.close();
      placaFoto = url; const c = poe(el('div', 'laudo')), x = marcas = fotoMarcada(url, r), ruim = r.pontos.findIndex(p => p.suspeito); c.append(el('h3', '', r.nome), el('p', 'certeza', { lido: 'Modelo lido na placa', provavel: 'Modelo provável, não confirmado', tipo: 'Só dá para saber o tipo de placa' }[r.certeza] || 'Identificação incerta'), el('p', '', r.leitura), x.d);
      if (ruim >= 0) x.mostra(ruim); c.scrollIntoView({ block: 'start' });
    },
    // o caminho da energia e dos sinais, passo a passo, sobre a própria foto
    principio(r, { ideia, passos }) {
      const c = poe(el('div', 'laudo')), x = fotoMarcada(placaFoto, r, true), onde = el('p', 'certeza'), pe = el('div', 'passosPe'), [tras, frente] = ['Voltar', 'Avançar'].map(t => { const b = el('button', '', t); b.type = 'button'; pe.append(b); return b; }); let i = 0;
      const vai = n => { i = n; const s = passos[i]; onde.textContent = `Passo ${i + 1} de ${passos.length}`; x.liga(s.de - 1, s.em - 1); x.leg.replaceChildren(el('strong', '', `${s.de}. ${r.pontos[s.de - 1].nome} → ${s.em}. ${r.pontos[s.em - 1].nome}`), el('br'), `${s.como[0].toUpperCase()}${s.como.slice(1)}. `, el('span', 'porque', s.porque)); tras.disabled = !i; frente.disabled = i === passos.length - 1; };
      tras.onclick = () => vai(i - 1); frente.onclick = () => vai(i + 1); c.append(el('h3', '', 'Como ela funciona'), el('p', '', ideia), onde, x.d, pe); vai(0); c.scrollIntoView({ block: 'start' });
    },
    sintomas(l, fn) {
      if (!l.length) return; const d = poe(el('div', 'chips')); for (const s of l) { const b = el('button', '', s); b.type = 'button'; b.onclick = () => { if (construindo) return; d.remove(); poe(el('div', 'eu', s)); trabalhar(() => fn(s)); }; d.append(b); } desce();
    },
    defeito(r) {
      const c = poe(el('div', 'laudo')), l = el('ol'), foto = marcas, o = m; c.append(el('h3', '', 'O que pode ser'), el('p', '', r.resumo), ...Conserto.aviso(r.riscos).map(t => el('p', 'seguro', t)), l);
      for (const x of r.causas) {
        const li = el('li'), n = foto ? x.marcas.filter(k => foto.d.querySelectorAll('.pino')[k - 1]) : []; li.append(el('strong', '', x.nome), el('span', 'chance ' + x.chance, { alta: 'mais provável', media: 'possível', baixa: 'menos provável' }[x.chance]), el('p', '', x.porque), el('p', '', 'Como conferir: ' + x.teste));
        for (const k of n) { const b = el('button', '', `Ver ${k} na foto`); b.type = 'button'; b.onclick = () => { foto.mostra(k - 1); foto.d.scrollIntoView({ block: 'center', behavior: calmo ? 'auto' : 'smooth' }); }; li.append(b); }
        if (x.peca && parte(x.peca)) { const b = el('button', '', 'Ver a peça'); b.type = 'button'; b.onclick = () => { if (o === m && sel !== x.peca) escolher(x.peca, estreita.matches); }; li.append(b); }
        if (r.consertar) { const b = el('button', 'conserta', 'Como consertar'); b.type = 'button'; b.onclick = () => { if (construindo) return; eu(`Como consertar: ${x.nome}`); trabalhar(() => r.consertar(x)); }; li.append(b); }
        l.append(li);
      }
      if (r.parar) c.append(el('p', '', r.parar)); if (r.pergunta) c.append(el('p', 'pergunta', r.pergunta)); c.scrollIntoView({ block: 'start' });
    },
    conserto(g) {
      const c = poe(el('div', 'laudo')), tec = g.quem === 'tecnico'; c.append(el('h3', '', g.titulo), el('p', 'certeza', [tec ? 'Serviço para um técnico' : { facil: 'Fácil', medio: 'Exige atenção', dificil: 'Difícil' }[g.nivel], g.tempo].filter(Boolean).join(' · ')), el('p', '', g.resumo), ...Conserto.aviso(g.riscos).map(t => el('p', 'seguro', t)));
      for (const [t, l] of [['Ferramentas', g.ferramentas], ['Peças e materiais', g.materiais]]) if (l.length) { const p = el('p'); p.append(el('strong', '', t + ': '), l.join(', ')); c.append(p); }
      if (tec) { const l = el('ol'); l.append(...g.passos.map(p => { const li = el('li'); li.append(el('strong', '', p.titulo), el('p', '', p.texto)); return li; })); c.append(el('p', 'pergunta', 'O que fazer até lá'), l); }
      else { const d = el('div', 'dois'), b = el('button', 'acao', g.passos.length === 1 ? 'Ver o passo' : `Fazer os ${g.passos.length} passos`); b.type = 'button'; b.onclick = () => { guia.abre(g); b.textContent = 'Voltar aos passos'; };
        if (g.noModelo) { const a = el('button', 'acao cheia', 'Assistir ao conserto'); a.type = 'button'; a.onclick = () => guia.abre(g, true); d.append(a); } d.append(b); c.append(d); }
      if (g.trocar) c.append(el('p', '', g.trocar)); c.scrollIntoView({ block: 'start' });
    },
    volta: voltar, sinais: () => ({ telaAcesa: vigilia }),
    rascunho() { const r = agente.rascunho(); if (r && agente.obra?.ras === r && agente.obra.m === m && idAtual) r.id = idAtual; caixa.rascunho(r); },
    passo, modelo: () => m, salvar, registro: d => caixa.registro(d),
    oferecer: (r, fn) => oferecer(r, () => trabalhar(fn)),
    estado: () => ({ corte: Math.round(alvo.c * 100), separar: Math.round(alvo.e * 100), peca: sel, funcionar: anda }),
    fala(t, nova) { if (nova || !fala) fala = poe(el('div', 'ia')); if (t) { fala.textContent = t; fala.classList.remove('espera'); } desce(); },
    guardados: () => [...new Set([...caixa.lista(), ...bib.todos()].map(x => String(x.nome || '').slice(0, 80)))].filter(Boolean),
    async abrir(nome) {      // abre um modelo pronto sem perder a conversa atual
      const x = caixa.lista().find(x => x.nome === nome), y = !x && bib.todos().find(x => x.nome === nome); if (!x && !y) return passo('Procurando').erro('Não achei esse modelo guardado');
      if (y) { if (!await bib.abre(y.id, true)) passo('Abrindo').erro('Não consegui abrir esse modelo'); return; }
      try { abrir(JSON.parse(x.spec), x.id); agente.dossie = x.dossie || ''; } catch (e) { passo('Abrindo').erro('Não consegui abrir esse modelo'); }
    },
    sugerir: t => { const b = poe(el('button', 'acao', t)); b.type = 'button'; b.onclick = () => { if (construindo) return; b.remove(); enviar(t); }; desce(); },
    async recortar(f, [x0, y0, x1, y1]) {      // área em %, com folga
      const img = await createImageBitmap(f.grande || f.blob), W = img.width, H = img.height, g = .05 * Math.max((x1 - x0) * W, (y1 - y0) * H) / 100;
      const a = Math.max(0, x0 * W / 100 - g), b = Math.max(0, y0 * H / 100 - g), w = Math.min(W, x1 * W / 100 + g) - a, h = Math.min(H, y1 * H / 100 + g) - b;
      const k = document.createElement('canvas'); k.width = Math.round(w); k.height = Math.round(h); k.getContext('2d').drawImage(img, a, b, w, h, 0, 0, k.width, k.height); img.close();
      return new Promise(r => reduz(k, 1500).toBlob(r, 'image/jpeg', .9));
    },
    fontes: l => l.length && (falas.lastElementChild?.classList.contains('laudo') ? falas.append(ligacoes(l)) : poe(ligacoes(l))),
    aula: pedido => { depois = () => aula.abrir(pedido); },
    novo(id = null, dono = null) { aula.sai(true); elos.fecha(true); guia.fecha(); m = new Modelo(v); idAtual = id; pai = dono; botaoEletronica(); publico = null; sobreQue(null); bib.mudou(null); sel = null; sobre = null; anda = false; tempo = 0; historico.length = 0; $('ficha').hidden = true; Object.assign(at, { e: 0, c: 0 }); Object.assign(alvo, at); angulo(m.vista.yaw, m.vista.pitch); return m; },
    mudou() { m.aula = null; if (sel && !parte(sel)) escolher(null); m.pose(at); listar(); enquadrar(); realce(); sincroniza(); },
    pronto(manter) { if (!manter) inicio(); else { m.pose(at); listar(); enquadrar(); realce(); sincroniza(); } },
    guardar(s) { historico.push(s); if (historico.length > 20) historico.shift(); sincroniza(); },
    relacao(de, em) { const i = elos.lista.findIndex(r => r.de === de && r.em === em); if (i >= 0) { elos.pausa(true); elos.mostra(i); } else if (parte(de)) { if (sel !== de) escolher(de, true); } },
    relacionar: o => relacionar(o), cores: sim => cores(sim),
    // previsão de tempo: a criação inteira, ou uma etapa avulsa
    prazo: { criacao: fundo => prazo.abre(fundo ? 'detalhes' : 'normal'), tarefa(k) { if (prazo.k || !construindo || !prazo.conhece(k)) return false; prazo.abre(k); return true; }, andou: (a, b) => prazo.andou(a, b), fim: ok => prazo.fecha(ok) },
    restaurar(s) { elos.fecha(true); guia.fecha(); m = montar(s); if (sel && !parte(sel)) { sel = null; $('ficha').hidden = true; } m.pose(at); listar(); enquadrar(); realce(); sincroniza(); },
    vista(a) {
      const n = (x, d) => Number.isFinite(+x) && x !== null && x !== '' ? +x : d;
      if ('peca' in a && a.peca !== sel) escolher(parte(a.peca) ? a.peca : null, true);
      if ('corte' in a && m.temCorte) alvo.c = Math.min(1, Math.max(0, n(a.corte, alvo.c * 100) / 100));
      if ('separar' in a) alvo.e = Math.min(1, Math.max(0, n(a.separar, alvo.e * 100) / 100));
      if ('yaw' in a || 'pitch' in a) angulo(n(a.yaw, v.w.yaw / D) * D, n(a.pitch, v.w.pitch / D) * D);
      if ('funcionar' in a && m.temMov) anda = !!a.funcionar;
      if ('cores' in a) { if (m.temCores || !a.cores) cores(!!a.cores); else setTimeout(() => $('cores').click()); }
      sincroniza(); enquadrar();
    },
    async fotos() {          // quatro vistas do desenho, para a IA conferir
      const g = { ...v.c }, s = sel, { yaw, pitch } = m.vista, l = [], c1 = m.temCorte ? 1 : 0; sel = null; realce(); v.cores(false);
      for (const [e, c, y, p] of [[0, 0, yaw, pitch], [0, c1, yaw, pitch], [1, c1, yaw, pitch], [0, 0, yaw + 2.6, .35]]) {
        m.pose({ e, c }); Object.assign(v.c, caber(m.cantos(e), y, p, .92)); v.draw();
        const k = document.createElement('canvas'), f = Math.min(1, 1100 / Math.max(v.canvas.width, v.canvas.height)); k.width = v.canvas.width * f; k.height = v.canvas.height * f;
        k.getContext('2d').drawImage(v.canvas, 0, 0, k.width, k.height); l.push(new Promise(r => k.toBlob(r, 'image/png')));
      }
      sel = s; Object.assign(v.c, g); colorir(); m.pose(at); realce(); v.draw();
      return (await Promise.all(l)).filter(Boolean);
    }
  };
  // ---------- modo aula (js/aula.js)
  const aula = new Aula({
    modelo: () => m, agente: () => agente, pronta: () => AULAS[publico], salvar: () => { if (idAtual) salvar(); }, parar: () => agente?.parar(),
    async escrever(o, pedido, fn) { construindo = true; try { await agente.aula(o, pedido, fn); } finally { construindo = false; dormir(); } },
    vista(a) { tela.vista({ peca: null, ...a, yaw: a.yaw ?? m.vista.yaw / D, pitch: a.pitch ?? m.vista.pitch / D }); },
    fecharFicha() { if (sel) escolher(null); },
    mudou(ativa) { for (const id of ['abas', 'conversa', 'pecas']) $(id).inert = ativa; $('aulaAbre').hidden = ativa; if (ativa) { elos.fecha(); $('comoFunciona').hidden = true; } else elos.botao(); if (ativa) $('eletronica').hidden = true; else botaoEletronica(); if (ativa) { if (sel) escolher(null); acordada(); } else dormir(); }
  });
  $('aulaAbre').addEventListener('click', () => { if (!construindo) aula.abrir(); });
  $('desfazer').addEventListener('click', () => { if (construindo || !historico.length) return; tela.restaurar(historico.pop()); salvar(); });

  const ERROS = {
    not_granted: 'Para eu responder, é preciso permitir que este app use o Claude. Recarregue a página e escolha permitir.',
    sampling_disabled: 'O Claude não está disponível nesta conta.', rate_limited: 'O limite de uso foi atingido agora. Espere um pouco e tente de novo.',
    session_expired: 'Sua sessão expirou. Entre de novo no Claude e tente outra vez.', refused: 'Não posso ajudar com esse pedido. Tente outro objeto.',
    image_rejected: 'O Claude não aceitou essa foto. Tente outra, em JPG ou PNG.', images_unavailable: 'O envio de fotos não está disponível nesta conta. Escreva o nome do objeto.',
    sem_placa: 'Não consegui examinar essa foto. Tente outra, de cima, com boa luz e a placa inteira.', sem_conserto: 'Não consegui montar o passo a passo. Conte com mais detalhes o que acontece.', sem_principio: 'Não consegui montar a explicação desta placa. Tente de novo.', sem_defeito: 'Não consegui montar a lista de causas. Conte com mais detalhes o que acontece.',
    sem_modelo: 'Não consegui montar esse modelo. Tente descrever o objeto com mais detalhes.', cancelled: 'Parei.'
  };
  let agente = null;
  const oferecer = (rotulo, fn) => { const b = poe(el('button', 'acao', rotulo)); b.type = 'button'; b.onclick = () => { if (construindo) return; b.remove(); fn(); }; desce(); };
  // assunto: a peça de que a próxima mensagem trata. Só vale enquanto a etiqueta está no formulário.
  const sobreQue = p => { assunto = p ? { id: p.id, nome: p.nome } : null; $('assunto').hidden = !p; $('assuntoTxt').textContent = p ? 'Sobre ' + p.nome : ''; };
  // ---------- fotos: escolhidas, coladas ou arrastadas; reduzidas aqui, o que também tira local e data do arquivo
  let fotos = [], maxFotos = 0;
  const DICA = $('msg').placeholder;
  const mostraFotos = () => {
    $('fotos').hidden = !fotos.length; $('foto').disabled = fotos.length >= maxFotos; $('msg').placeholder = fotos.length ? 'Opcional. Ex.: notebook gamer' : DICA;
    $('fLista').replaceChildren(...fotos.map((f, i) => {
      const li = el('li'), im = el('img'), b = el('button', '', '×'); im.src = f.mini; im.alt = `Foto ${i + 1}`; b.type = 'button'; b.setAttribute('aria-label', `Tirar a foto ${i + 1}`);
      b.onclick = () => { fotos = fotos.filter(x => x !== f); mostraFotos(); $('msg').focus(); }; li.append(im, b); return li;
    }));
  };
  const aviso = t => { $('aviso').textContent = t; $('aviso').hidden = !t; };
  const reduz = (img, lado) => { const f = Math.min(1, lado / Math.max(img.width, img.height)), k = document.createElement('canvas'), x = k.getContext('2d'); k.width = Math.max(1, Math.round(img.width * f)); k.height = Math.max(1, Math.round(img.height * f)); x.fillStyle = '#fff'; x.fillRect(0, 0, k.width, k.height); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, k.width, k.height); return k; };
  // desfocada: nem os trechos mais detalhados da foto têm contornos nítidos
  const turva = img => {
    const k = reduz(img, 800), W = k.width, H = k.height, d = k.getContext('2d').getImageData(0, 0, W, H).data, c = Float32Array.from({ length: W * H }, (_, i) => .299 * d[4 * i] + .587 * d[4 * i + 1] + .114 * d[4 * i + 2]), l = [], bw = W >> 4, bh = H >> 4;
    if (bw < 8 || bh < 8) return false;
    for (let by = 0; by < 16; by++) for (let bx = 0; bx < 16; bx++) {
      let s = 0, q = 0, n = 0;
      for (let y = Math.max(1, by * bh); y < Math.min(H - 1, (by + 1) * bh); y++) for (let x = Math.max(1, bx * bw); x < Math.min(W - 1, (bx + 1) * bw); x++) { const i = y * W + x, v = 4 * c[i] - c[i - 1] - c[i + 1] - c[i - W] - c[i + W]; s += v; q += v * v; n++; }
      l.push(q / n - (s / n) ** 2);
    }
    return l.sort((a, b) => a - b)[Math.floor(l.length * .98)] < 250;
  };
  const juntar = async lista => {
    if (!maxFotos) return; aviso(''); aba('conversa'); let sobra = false, ruim = false, borrada = false;
    for (const a of lista) {
      if (fotos.length >= maxFotos) { sobra = true; break; }
      try {
        const img = await createImageBitmap(a, { imageOrientation: 'from-image' }), blob = await new Promise(r => reduz(img, 1500).toBlob(r, 'image/jpeg', .88)), mini = reduz(img, 200).toDataURL('image/jpeg', .75);
        borrada ||= turva(img); const grande = await new Promise(r => reduz(img, 3000).toBlob(r, 'image/jpeg', .9));      // guarda detalhe para o recorte
        img.close(); if (!blob) throw 0; if (fotos.length < maxFotos) fotos.push({ blob, grande, mini });
      } catch (e) { ruim = true; }
    }
    mostraFotos(); if (ruim) aviso('Não consegui ler esse arquivo. Envie a foto em JPG ou PNG.'); else if (sobra) aviso(`Cabem até ${maxFotos} fotos por vez.`); else if (borrada) aviso('Uma foto parece desfocada. Dá para enviar, mas uma nítida sai melhor.');
    if (fotos.length) $('msg').focus();
  };
  const imagens = l => [...(l || [])].filter(f => /^image\//.test(f.type));
  for (const id of ['foto', 'verFoto']) $(id).addEventListener('click', () => $('arquivo').click());
  $('arquivo').addEventListener('change', e => { const l = [...e.target.files]; e.target.value = ''; juntar(l); });
  addEventListener('paste', e => { const l = imagens(e.clipboardData?.files); if (l.length && maxFotos) { e.preventDefault(); juntar(l); } });
  addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
  addEventListener('drop', e => { if (!e.dataTransfer.files.length) return; e.preventDefault(); juntar(imagens(e.dataTransfer.files)); });

  const enviar = (texto, fs = [], direto = false) => {
    texto = texto.trim(); if (!(texto || fs.length) || !agente || construindo) return;
    boas.hidden = true; const eu = poe(el('div', 'eu', texto));
    if (fs.length) { const d = el('div', 'anexos'); d.append(...fs.map((f, i) => { const im = el('img'); im.src = f.mini; im.alt = `Foto ${i + 1} enviada`; return im; })); eu.prepend(d); } fala = poe(el('div', 'ia espera', 'Pensando…')); falas.scrollTop = 1e9;
    return trabalhar(() => direto ? agente.construir(texto) : agente.responder(texto, fs), () => enviar(texto, fs, direto));
  };
  const trabalhar = async (fn, denovo) => {
    construindo = true; depois = null; $('aulaAbre').disabled = $('eletronica').disabled = true; agente.falha = null; agente.capricho = $('capricho').checked; $('enviar').textContent = 'Parar'; aba('conversa'); acordada();
    try { await fn(); }
    catch (e) {
      const c = e && e.code; if (!c) console.error(e);
      for (const p of [...vivos]) p.erro();
      if (fala && fala.classList.contains('espera')) fala.remove();
      poe(el('div', c === 'cancelled' ? 'passo' : 'ia erro', ERROS[c] || 'A IA não conseguiu terminar esta etapa.'));
      const d = agente.falha; if (c !== 'cancelled') { if (d) poe(el('div', 'passo', `Detalhe: ${d.etapa}, ${d.codigo}, ${d.s} s`)); if (c !== 'image_rejected' && !(m.partes.length && agente.faltam().length)) { const r = agente.ras; if (r?.dossie) oferecer('Continuar de onde parou', () => trabalhar(() => agente.continuar(r), denovo)); else if (denovo) oferecer('Tentar de novo', denovo); } }
      if (agente.ctl?.signal.aborted) { agente.ras = null; caixa.rascunho(null); }
      if (m && !m.fixo && !m.partes.length) abrir(EX[2].spec, null, EX[2].id);
    }
    if (fala && fala.classList.contains('espera')) fala.remove();
    prazo.fecha(); fala = null; construindo = false; $('enviar').textContent = 'Enviar'; $('aulaAbre').disabled = $('eletronica').disabled = false; dormir(); botaoEletronica(); elos.botao();
    if (depois) { const f = depois; depois = null; f(); }
  };
  $('form').addEventListener('submit', e => { e.preventDefault(); if (construindo) { agente.parar(); return; } const t = $('msg').value.trim(), fs = fotos; if (!(t || fs.length) || !agente) return; const s = assunto; $('msg').value = ''; fotos = []; mostraFotos(); aviso(''); sobreQue(null); enviar(s && t ? `Sobre a peça ${s.nome}: ${t}` : t, fs); });
  $('tiraAssunto').addEventListener('click', () => { sobreQue(null); $('msg').focus(); });
  $('msg').addEventListener('keydown', e => { if (e.key === 'Backspace' && assunto && !$('msg').value) sobreQue(null); if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!construindo) $('form').requestSubmit(); } });
  $('sugestoes').replaceChildren(...['Máquina de café espresso', 'Coração humano', 'Câmera fotográfica de filme', 'Relógio de pêndulo'].map(t => { const b = el('button', '', t); b.type = 'button'; b.onclick = () => enviar(t, [], true); return b; }));
  $('perguntar').addEventListener('click', () => { const p = parte(sel); if (!p) return; if (estreita.matches) $('ficha').hidden = true; aba('conversa'); sobreQue(p); $('msg').focus(); });

  const aba = k => { for (const [b, p] of [['abaConversa', 'conversa'], ['abaPecas', 'pecas']]) { $(b).setAttribute('aria-selected', p === k); $(p).hidden = p !== k; } };
  $('abaConversa').addEventListener('click', () => aba('conversa')); $('abaPecas').addEventListener('click', () => aba('pecas'));

  // ---------- rascunho sobrevive a uma versão nova da página
  window.claude?.hot?.snapshot?.(() => ({ msg: $('msg').value })); window.claude?.hot?.ready?.(d => { if (d?.msg && !$('msg').value) $('msg').value = d.msg; });

  // ---------- liga a IA
  const semIA = () => { $('aviso').hidden = false; $('aviso').textContent = 'A conversa funciona com o app aberto no claude.ai, com a sua conta. Aqui você ainda pode explorar os modelos.'; for (const b of [$('enviar'), $('msg'), ...$('sugestoes').children]) b.disabled = true; };
  const ofereceContinuar = async () => {
    const r = await caixa.parado(); if (!r || construindo || agente.conversa.length) return;
    const n = r.plano.length, d = el('div', 'parado'), sim = el('button', 'acao', 'Continuar'), nao = el('button', '', 'Descartar'), tira = () => d.remove();
    d.append(el('p', '', `A criação de “${r.objeto}” parou no meio${n ? `, com ${r.pecas.length} de ${r.fechado ? n : 'pelo menos ' + n} peças prontas` : ''}.${r.visto ? ' As fotos não ficam guardadas: sigo pela descrição que fiz delas.' : ''}`), sim, nao);
    sim.type = nao.type = 'button'; sim.onclick = () => { if (construindo) return; tira(); boas.hidden = true; trabalhar(() => agente.continuar(r)); }; nao.onclick = () => { tira(); caixa.rascunho(null); };
    falas.prepend(d); falas.scrollTop = 0;
  };
  (async () => {
    const guardados = caixa.liga().catch(e => console.warn('guardados', e));
    const sample = await window.claude?.use?.('sample'); if (!sample) return semIA();
    const lim = await sample.limits().catch(() => ({})); agente = new Agente(sample, lim, tela); agente.dossie = dossieEspera;
    maxFotos = Math.min(4, lim.images?.maxCount || 0); $('foto').hidden = $('verFoto').hidden = !maxFotos;
    botaoEletronica(); elos.botao(); colorir(); guardados.then(ofereceContinuar).catch(e => console.warn('andamento', e));
  })().catch(semIA);

  // ---------- quadro a quadro
  let preso = null;
  const rotulo = parado => {
    elos.desenha(); const t = $('tag'), ln = $('linha'); if (!sel || !m) { t.hidden = true; ln.style.display = 'none'; return; }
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
    if (guia.quadro(dt)) mexe = true; if (m.andaFora?.(k)) mexe = true; if (mexe) m.pose(at);
    if (anda) { tempo += dt; m.animar(tempo); }
    if (calmo) Object.assign(v.c, v.w);
    const move = v.step(dt); if (move) v.dirty = true;
    if (hov) { const id = v.pick(hov.clientX, hov.clientY); hov = null; if (id !== sobre) { sobre = id; v.canvas.style.cursor = id ? 'pointer' : ''; realce(); } }
    if (v.dirty || forca) { v.dirty = false; v.draw(); rotulo(!move && !mexe && !anda); if (move || mexe) assenta = true; }
    else if (assenta) { assenta = false; if (sel) rotulo(true); }
  };
  casaFicha(); abrir(EX[2].spec, null, EX[2].id); bib.chegou();
  const laco = t => { if (!vivo) return; quadro(t); requestAnimationFrame(laco); }; requestAnimationFrame(laco);
  window.lcTeste = { parar() { vivo = false; }, quadro() { Object.assign(at, alvo); m.pose(at); v.jump(); quadro(performance.now(), true); }, abrir, EX, escolher, tela, alvo, miniatura, bib, caixa, aula, guia, pegar: (x, y) => v.pick(x, y, 1), get m() { return m; } };
}
