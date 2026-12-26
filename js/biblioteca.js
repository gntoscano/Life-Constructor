// Biblioteca pública: cartões com busca e categorias, publicação e um link para cada modelo.
// No banco do artifact, "biblioteca/<id>" guarda o cartão e "modelos/<id>" guarda o desenho.
// Só quem edita o app publica; quem abre o link só lê. O link é o endereço do app + #m-<id>.
(function () {
  const APP = 'https://claude.ai/artifact/VTNrT81dzQfdCXHkLjkvWY';
  const CATS = { espaco: 'Espaço', corpo: 'Corpo humano', maquinas: 'Máquinas', eletronica: 'Eletrônica', casa: 'Casa', transporte: 'Transporte', natureza: 'Natureza', historia: 'História', outros: 'Outros' };
  const $ = id => document.getElementById(id);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const botao = (txt, fn, cls = '') => { const b = el('button', cls, txt); b.type = 'button'; b.onclick = () => fn(b); return b; };
  const plano = t => String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const cat = c => Object.hasOwn(CATS, c) ? c : 'outros';
  const imagem = m => typeof m === 'string' && (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(m) || /^img\/[a-z]+\.jpg$/.test(m)) ? m : '';
  const prazo = (p, ms) => Promise.race([p, new Promise((_, r) => setTimeout(() => r({ code: 'prazo' }), ms))]);
  // ação que não tem volta pede um segundo toque
  const duasVezes = (txt, certeza, fn) => botao(txt, b => { if (b.dataset.ok) return fn(b); b.dataset.ok = 1; b.textContent = certeza; b.classList.add('erro'); });

  class Biblioteca {
    // app: { prontos, meus(), atual(), ocupado(), abrir(spec, {pub, dossie}), abrirMeu(x), apagar(id), criar(texto) }
    constructor(app) {
      this.app = app; this.cartoes = new Map(); this.cat = ''; this.estado = 'carregando'; this.edita = false; this.hash = ''; this.vez = 0;
      this.ligada = new Promise(r => { this.avisa = r; });
      for (const [k, t] of Object.entries(CATS)) { const o = el('option', '', t); o.value = k; $('pCat').append(o); }
      $('abrirModelos').onclick = () => this.mostrar(); $('verBiblioteca').onclick = () => this.mostrar(); $('mFechar').onclick = () => $('modelos').close();
      $('tBib').onclick = () => this.aba('bib'); $('tMeus').onclick = () => this.aba('meus');
      $('busca').oninput = () => this.desenha(); $('pCancela').onclick = () => this.aba('meus');
      $('publicar').onsubmit = e => { e.preventDefault(); this.publicar(); };
      $('lCopia').onclick = () => this.copiar(this.linkId, $('lCopia'));
      $('compartilhar').onclick = () => { const id = this.publicoAtual(); if (id) this.copiar(id, $('compartilhar')); else this.formulario(); };
      addEventListener('hashchange', () => this.chegou());
    }
    async liga(db, user) {
      if (!db) { this.estado = 'fora'; this.avisa(null); this.desenha(); return; }
      this.db = db; this.avisa(db); this.edita = !!(await user?.canEdit().catch(() => false)); this.cabecalho();
      const demora = setTimeout(() => { this.estado = 'falhou'; this.desenha(); }, 10000);
      db.collection('biblioteca').limit(500).onSnapshot(s => {
        this.cartoes = new Map(s.docs.map(d => { const x = d.data(); return [d.id, { ...x, id: d.id, nome: String(x.nome || 'Sem nome').slice(0, 80), cat: cat(x.cat) }]; }));
        if (s.docs.length || !s.metadata.fromCache) { clearTimeout(demora); this.estado = 'ok'; }
        this.desenha(); this.cabecalho();
      }, () => { clearTimeout(demora); this.estado = 'falhou'; this.desenha(); });
    }

    // ---------- lista
    todos() { return [...this.app.prontos, ...[...this.cartoes.values()].sort((a, b) => (b.quando || 0) - (a.quando || 0))]; }
    nomes() { return this.todos().map(x => x.nome); }
    doMeu(id) { return id && [...this.cartoes.values()].find(c => c.origem === id); }
    mostrar() { this.aba('bib'); if (!$('modelos').open) $('modelos').showModal(); }
    aba(k) {
      for (const [id, q] of [['mBib', 'bib'], ['mMeusP', 'meus'], ['publicar', 'form'], ['mLink', 'link']]) $(id).hidden = q !== k;
      $('tBib').setAttribute('aria-selected', k === 'bib'); $('tMeus').setAttribute('aria-selected', k !== 'bib'); this.desenha(true);
    }
    cartao(x, abre, acoes) {
      const li = el('li', 'cartao'), b = botao('', abre, 'abre'), m = imagem(x.mini), quadro = el('span', 'mini');
      if (m) { const i = el('img'); i.src = m; i.alt = ''; i.loading = 'lazy'; i.width = 360; i.height = 240; quadro.append(i); }
      b.append(quadro, el('strong', '', String(x.nome || 'Sem nome')), el('span', 'leg', String(x.sub || CATS[x.cat] || ''))); li.append(b);
      if (acoes.length) { const d = el('div', 'acoes'); d.append(...acoes); li.append(d); } return li;
    }
    desenha(forca) {
      if (!$('modelos').open && !forca) return;
      const l = this.todos(), q = plano($('busca').value).split(/\s+/).filter(Boolean), tem = new Set(l.map(x => x.cat)); if (!tem.has(this.cat)) this.cat = '';
      const chips = [['', 'Tudo'], ...Object.entries(CATS).filter(([k]) => tem.has(k))], assina = chips.join();
      if (this.chips !== assina) { this.chips = assina; $('cats').replaceChildren(...chips.map(([k, t]) => { const b = botao(t, () => { this.cat = k; this.desenha(); }); b.dataset.k = k; return b; })); }
      for (const b of $('cats').children) b.setAttribute('aria-pressed', b.dataset.k === this.cat);
      const v = l.filter(x => { const t = plano(`${x.nome} ${x.sub} ${CATS[x.cat]} ${x.busca}`); return (!this.cat || x.cat === this.cat) && q.every(p => t.includes(p)); });
      $('mGrade').replaceChildren(...v.map(x => this.cartao(x, () => this.abre(x.id), [botao('Copiar link', b => this.copiar(x.id, b)),
        ...(this.edita && !x.spec ? [duasVezes('Tirar', 'Tirar mesmo?', b => this.tirar(x.id, b))] : [])])));
      const pedido = $('busca').value.trim(); $('mNao').hidden = v.length > 0;
      $('mNao').replaceChildren(el('p', '', pedido ? `Ninguém publicou “${pedido}” ainda.` : 'Nada nesta categoria.'),
        ...(pedido && this.app.criar ? [botao('Criar agora', () => { if (this.app.ocupado()) return; $('modelos').close(); $('busca').value = ''; this.app.criar(pedido); }, 'forte')] : []));
      $('mEstado').textContent = { carregando: 'Carregando os modelos publicados…', fora: 'Para ver também os modelos publicados, abra o app no claude.ai com a sua conta.', falhou: 'Não consegui carregar os modelos publicados. Estes são os que vêm com o app.' }[this.estado] || '';
      const meus = this.app.meus(); $('mNada').hidden = meus.length > 0;
      $('mMeus').replaceChildren(...meus.map(x => {
        const c = this.doMeu(x.id), a = [];
        if (c) a.push(botao('Copiar link', b => this.copiar(c.id, b)));
        if (this.edita && (!c || (x.quando || 0) > (c.quando || 0))) a.push(botao(c ? 'Atualizar' : 'Publicar', () => { if (this.abreMeu(x)) this.formulario(); }));
        a.push(duasVezes('Apagar', 'Apagar mesmo?', () => this.app.apagar(x.id)));
        return this.cartao({ ...x, sub: c ? 'Na biblioteca' : x.sub }, () => { if (this.abreMeu(x)) $('modelos').close(); }, a);
      }));
    }
    abreMeu(x) { if (this.app.ocupado()) return false; try { this.app.abrirMeu(x); return true; } catch (e) { $('mEstado').textContent = 'Não consegui abrir este modelo.'; return false; } }

    // ---------- abrir pelo cartão, pela conversa ou pelo link
    async abre(id, manter) {
      if (this.app.ocupado() && !manter) return false;
      const p = this.app.prontos.find(x => x.id === id), vez = ++this.vez, diz = t => { $('chegando').textContent = t; $('chegando').hidden = !t; };
      if ($('modelos').open) $('modelos').close();
      if (p) { diz(''); this.app.abrir(p.spec, { pub: id, manter }); return true; }
      diz('Abrindo o modelo…');
      try {
        const db = await prazo(this.ligada, 20000); if (vez !== this.vez) return false;
        if (!db) { diz('Para abrir este modelo, entre na sua conta do Claude e recarregue a página.'); return false; }
        const s = await prazo(db.doc('modelos/' + id).get(), 15000); if (vez !== this.vez) return false;
        if (this.app.ocupado() && !manter) { diz(''); return false; }
        if (!s.exists) { diz('Este modelo não está mais na biblioteca.'); return false; }
        const d = s.data(); this.app.abrir(JSON.parse(d.spec), { pub: id, manter, dossie: String(d.dossie || '') }); diz(''); return true;
      } catch (e) { if (vez === this.vez) diz('Não consegui abrir este modelo agora. Tente de novo em instantes.'); return false; }
    }
    // o app avisa qual modelo público está na tela (ou nenhum)
    mudou(pub) {
      if (!this.pronta) return;
      this.vez++; $('chegando').hidden = true; this.hash = pub ? 'm-' + pub : '';
      if (location.hash.slice(1) !== this.hash && (this.hash || /^#m-/.test(location.hash))) location.hash = this.hash;
      this.cabecalho();
    }
    chegou() {
      this.pronta = true; const h = location.hash.slice(1);
      if (h !== this.hash && /^m-[a-z0-9-]{1,90}$/.test(h) && !this.app.ocupado()) { this.hash = h; this.abre(h.slice(2)); }
      this.cabecalho();
    }

    // ---------- link
    publicoAtual() { const a = this.app.atual(); return a.pub || this.doMeu(a.id)?.id || null; }
    cabecalho() { const id = this.publicoAtual(), b = $('compartilhar'); if (b.dataset.copiou) return; b.hidden = !id && !(this.edita && this.app.atual().id); b.textContent = id ? 'Copiar link' : 'Publicar'; }
    async copiar(id, b) {
      const url = `${APP}#m-${id}`;
      try { await navigator.clipboard.writeText(url); }
      catch (e) { this.linkId = id; $('lUrl').value = url; $('lTit').textContent = 'Link do modelo'; $('lNota').textContent = 'Selecione e copie o endereço.'; this.aba('link'); if (!$('modelos').open) $('modelos').showModal(); $('lUrl').select(); return; }
      if (b.dataset.copiou) return; const t = b.textContent; b.dataset.copiou = 1; b.textContent = 'Copiado'; setTimeout(() => { delete b.dataset.copiou; b.textContent = t; this.cabecalho(); }, 1800);
    }

    // ---------- publicar
    formulario() {
      const x = this.app.meus().find(x => x.id === this.app.atual().id); if (!x || !this.db) return;
      const c = this.doMeu(x.id); this.alvo = x; $('pNome').value = c?.nome || x.nome || ''; $('pCat').value = cat(c?.cat || x.cat);
      $('pTit').textContent = c ? 'Atualizar na biblioteca' : 'Publicar na biblioteca'; $('pVai').textContent = c ? 'Atualizar' : 'Publicar'; $('pErro').textContent = ''; $('pVai').disabled = false;
      this.aba('form'); if (!$('modelos').open) $('modelos').showModal(); $('pNome').focus();
    }
    async publicar() {
      const x = this.alvo, nome = $('pNome').value.trim().slice(0, 80); if (!nome || $('pVai').disabled) return;
      $('pVai').disabled = true; $('pErro').textContent = '';
      try {
        const spec = JSON.parse(x.spec); spec.cabeca = { ...spec.cabeca, nome }; const k = this.doMeu(x.id);
        const id = k?.id || `${Modelo.slug(nome).slice(0, 40).replace(/-$/, '') || 'modelo'}-${Math.random().toString(36).slice(2, 7)}`;
        await prazo(this.db.doc('modelos/' + id).set({ spec: JSON.stringify(spec), dossie: String(x.dossie || '').replace(/^FOTO DA PESSOA:[^\n]*\n+/, '') }), 30000);
        await prazo(this.db.doc('biblioteca/' + id).set({ nome, cat: cat($('pCat').value), sub: String(spec.cabeca.sub || '').slice(0, 80), mini: imagem(x.mini), busca: spec.pecas.map(p => p.nome).join(' ').slice(0, 900), quando: Math.max(Date.now(), x.quando || 0), origem: x.id }), 30000);
        this.cat = ''; $('busca').value = ''; this.linkId = id; $('lUrl').value = `${APP}#m-${id}`; $('lTit').textContent = 'Está na biblioteca';
        $('lNota').textContent = 'Este é o link do modelo. Outras pessoas só conseguem abri-lo se o app estiver compartilhado no menu Compartilhar do Claude.'; this.aba('link'); this.cabecalho();
      } catch (e) { console.warn('publicar', e); $('pErro').textContent = e?.code === 'quota_exceeded' ? 'A biblioteca está cheia. Tire um modelo antes de publicar outro.' : 'Não consegui publicar. Tente de novo.'; $('pVai').disabled = false; }
    }
    async tirar(id, b) {
      b.disabled = true;
      try { await prazo(this.db.doc('biblioteca/' + id).delete(), 20000); await prazo(this.db.doc('modelos/' + id).delete(), 20000); if (this.app.atual().pub === id) this.app.soltar(); }
      catch (e) { console.warn('tirar', e); $('mEstado').textContent = 'Não consegui tirar o modelo. Tente de novo.'; b.disabled = false; }
    }
  }
  Biblioteca.CATS = CATS; window.Biblioteca = Biblioteca;
})();
