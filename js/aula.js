// Modo aula: um passeio narrado pelas peças e um quiz. Não sabe como o modelo é desenhado: pede vistas ao app.
// Aula: { idioma, passos: [{ peca, titulo, fala, corte, separar, funcionar, yaw, pitch }], perguntas: [{ tipo, pergunta, opcoes, certa, peca, porque }] }
(function () {
  const $ = id => document.getElementById(id), txt = (x, n) => String(x ?? '').replace(/\*\*/g, '').trim().slice(0, n);
  const embaralha = l => { const r = [...l]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

  // A voz do Claude, onde o claude.ai a oferece; senão, a do navegador; senão, só o texto, no ritmo de leitura.
  class Voz {
    constructor(mudou) {
      this.mudou = mudou; this.ligada = true; this.solta = () => {};
      try { this.ligada = localStorage.getItem('lc-voz') !== 'nao'; } catch (e) { /* sem armazenamento */ }
      this.nav = window.speechSynthesis || null; this.nav?.getVoices();
    }
    async liga(slot) {
      const t = await window.claude?.use?.('tts'); if (!t) return;
      this.tts = t; this.slot = slot;
      t.onSound?.(e => { if (!e.drawn) return; const antes = this.som; this.som = e.on; if (antes !== e.on) this.mudou(e.on); });
      this.mudou();
    }
    // no celular, quem liga o som é um botão do próprio claude.ai, posto no lugar do nosso
    async botao(mostra, onde = this.slot) { if (!this.tts?.soundButton) return; try { this.dela = await this.tts.soundButton(mostra ? onde : null) && mostra; } catch (e) { this.dela = false; } this.mudou(); }
    get existe() { return !this.negada && !!(this.tts || (this.nav && !this.navRuim)); }
    get fala() { return this.existe && (this.dela ? !!this.som : this.ligada); }
    alterna() { this.ligada = !this.ligada; try { localStorage.setItem('lc-voz', this.ligada ? 'sim' : 'nao'); } catch (e) { /* sem armazenamento */ } }
    cala() { this.tts?.stop().catch(() => {}); this.nav?.cancel(); this.solta('parou'); }
    // 'fim': disse tudo; 'parou': foi trocada ou calada pelo app; 'pausa': a pessoa ou o aparelho interrompeu
    async diz(texto, lingua, espera = true) {
      this.solta('parou'); const lento = () => espera ? this.conta(texto) : 'fim';
      if (!this.fala) return lento();
      if (this.tts) {
        try { await this.tts.speak(texto.slice(0, 2000), { language: lingua }); return 'fim'; }
        catch (e) {
          if (e?.code === 'stopped') return ['replaced', 'stopped'].includes(e.reason) ? 'parou' : this.dela && !this.som ? lento() : 'pausa';
          if (e?.code === 'busy') return 'pausa';
          if (['not_granted', 'unavailable'].includes(e?.code)) { this.negada = true; this.mudou(); } else console.warn('voz', e?.code, e?.message);
          return lento();
        }
      }
      return await this.navegador(texto, lingua) || lento();
    }
    conta(texto) { return new Promise(r => { const t = setTimeout(() => r('fim'), 1800 + texto.split(/\s+/).length * 400); this.solta = x => { clearTimeout(t); r(x); }; }); }
    navegador(texto, lingua) {
      const base = lingua.slice(0, 2).toLowerCase(), nota = v => (v.lang.replace('_', '-').toLowerCase() === lingua.toLowerCase() ? 4 : 0) + (/natural|neural|online|google|enhanced|premium|luciana/i.test(v.name) ? 2 : 0);
      const voz = this.nav.getVoices().filter(v => v.lang.toLowerCase().startsWith(base)).sort((a, b) => nota(b) - nota(a))[0];
      if (!voz && this.nav.getVoices().length) return null;      // sem voz neste idioma: melhor só o texto
      return new Promise(r => {
        let acabou = false; const fim = x => { if (acabou) return; acabou = true; clearTimeout(vigia); r(x); };
        const ruim = () => { this.navRuim = true; this.mudou(); this.nav.cancel(); fim(null); }, vigia = setTimeout(ruim, 3500);
        this.solta = fim; this.nav.cancel();
        const frases = texto.match(/[^.!?]+[.!?]*\s*/g) || [texto];      // frases curtas: alguns navegadores cortam falas longas
        frases.forEach((f, i) => { const u = this.u = new SpeechSynthesisUtterance(f); u.lang = lingua; if (voz) u.voice = voz; u.onstart = () => clearTimeout(vigia); u.onerror = e => { if (!acabou && !['canceled', 'interrupted'].includes(e.error)) ruim(); }; if (i === frases.length - 1) u.onend = () => fim('fim'); this.nav.speak(u); });
      });
    }
  }

  class Aula {
    // app: { modelo(), pronta(), agente(), escrever(m, pedido, fn), parar(), vista(a), mudou(ativa), salvar() }
    constructor(app) {
      this.app = app; this.ativa = false; this.vez = 0;
      this.voz = new Voz(som => { this.botoes(); if (som !== undefined && this.ativa && this.fase === 'passeio' && this.tocando) this.passo(this.i); });
      this.voz.liga($('aSlot')).catch(e => console.warn('voz', e));
      $('aSair').onclick = () => this.sai(); $('aVoltar').onclick = () => this.volta(); $('aAvancar').onclick = () => this.avanca();
      $('aPausa').onclick = () => this.tocando ? this.pausa() : this.toca();
      $('aVoz').onclick = () => { this.voz.alterna(); this.voz.cala(); this.botoes(); if (this.fase === 'passeio' && this.tocando) this.passo(this.i); };
      document.addEventListener('visibilitychange', () => { if (document.hidden && this.ativa) this.pausa(); });
    }
    // deixa só o que dá para mostrar neste modelo
    junta(a, x) {
      const tem = id => a.m.partes.some(p => p.id === id), n = (v, d) => Number.isFinite(+v) && v !== null && v !== '' ? Math.min(100, Math.max(0, +v)) : d;
      if (x.t === 'aula' && /^[a-z]{2}(-[A-Za-z]{2})?$/.test(x.idioma || '')) a.idioma = x.idioma;
      if (x.t === 'passo' && txt(x.fala, 700) && a.passos.length < 12) a.passos.push({ peca: tem(x.peca) ? x.peca : null, titulo: txt(x.titulo, 80), fala: txt(x.fala, 700), corte: n(x.corte, 0), separar: n(x.separar, 0), ...(x.funcionar ? { funcionar: true } : {}) });
      if (x.t !== 'pergunta' || a.perguntas.length >= 8 || !txt(x.pergunta, 200)) return;
      const q = { tipo: x.tipo === 'tocar' ? 'tocar' : 'opcoes', pergunta: txt(x.pergunta, 200), porque: txt(x.porque, 300) };
      if (q.tipo === 'tocar') { if (tem(x.peca)) a.perguntas.push({ ...q, peca: x.peca }); }
      else { const o = (Array.isArray(x.opcoes) ? x.opcoes : []).slice(0, 4).map(v => txt(v, 140)); if (o.length > 1 && o.every(Boolean) && new Set(o).size === o.length && o[+x.certa]) a.perguntas.push({ ...q, opcoes: o, certa: +x.certa }); }
    }
    // sem IA, a aula sai das fichas das peças
    simples(m) {
      const a = { m, idioma: 'pt-BR', passos: [], perguntas: [] }, l = m.partes.filter(p => p.txt), passo = Math.max(1, l.length / 8), escolhidas = l.filter((_, i) => Math.floor(i / passo) !== Math.floor((i - 1) / passo)).slice(0, 8);
      this.junta(a, { t: 'passo', titulo: m.cabeca.nome, fala: `${m.cabeca.nome}. ${m.cabeca.resumo || ''}` });
      for (const p of escolhidas) this.junta(a, { t: 'passo', peca: p.id, titulo: p.nome, fala: p.txt, corte: p.casca ? 0 : 100 });
      embaralha(escolhidas).slice(0, 5).forEach((p, i) => { const outras = embaralha(l.filter(x => x.id !== p.id && x.nome !== p.nome)).slice(0, 2);
        this.junta(a, i % 2 ? { t: 'pergunta', tipo: 'tocar', pergunta: `Toque nesta peça: ${p.nome}.`, peca: p.id, porque: p.txt } : { t: 'pergunta', pergunta: `De que peça é esta descrição? ${p.txt}`.slice(0, 200), opcoes: [p, ...outras].map(x => x.nome), certa: 0, porque: '' }); });
      return a;
    }
    async abrir(pedido = '') {
      const m = this.app.modelo(); if (!m || !m.partes.length) return; this.sai(true);
      const feita = !pedido && (m.aula || this.app.pronta()), vez = ++this.vez;
      this.ativa = true; this.m = m; this.i = 0; this.fase = 'passeio'; this.tocando = true; this.escrevendo = false; this.a = { passos: [], perguntas: [] }; $('aula').hidden = false; this.app.mudou(true); this.voz.dela = undefined; this.botoes(); const botao = this.voz.botao(true);
      if (feita) this.a = { ...feita, m }; else if (!this.app.agente()) this.a = this.simples(m);
      else {
        const a = this.a = { m, idioma: 'pt-BR', passos: [], perguntas: [] }; this.escrevendo = true; this.espera('Preparando a aula');
        this.app.escrever(m, pedido, x => { if (this.a !== a) return; const n = a.passos.length; this.junta(a, x); if (this.faltava && a.passos.length > n) this.passo(this.i); else this.botoes(); })
          .catch(e => { console.warn('aula', e); a.erro = e; }).then(() => {
            if (this.a !== a) return; this.escrevendo = false;
            if (a.passos.length < 3) { const s = this.simples(m); a.passos.splice(0, 99, ...s.passos); a.perguntas.splice(0, 99, ...s.perguntas); a.reserva = true; if (this.i) this.i = 0; this.passo(0); return; }
            if (!a.perguntas.length) a.perguntas.push(...this.simples(m).perguntas);
            if (!a.erro) { const { m: _, ...guarda } = a; m.aula = guarda; this.app.salvar(); }
            if (this.faltava) this.avancaPara(this.i); else this.botoes();
          });
        return;
      }
      $('aSair').focus({ preventScroll: true }); await Promise.race([botao, new Promise(r => setTimeout(r, 800))]); if (vez === this.vez) this.passo(0);
    }
    sai(quieta) {
      if (!this.ativa) return; this.vez++; this.voz.cala(); this.voz.botao(false); if (this.escrevendo) this.app.parar();
      this.ativa = this.escrevendo = this.faltava = false; this.a = null; $('aula').hidden = true; this.app.mudou(false);
      if (!quieta) { this.app.vista({ peca: null, separar: 0, funcionar: false }); $('aulaAbre').focus({ preventScroll: true }); }
    }
    espera(t) { this.faltava = true; this.texto(t, 'Leva alguns segundos.', []); $('aOnde').textContent = 'Aula'; $('aFala').classList.add('escrevendo'); this.botoes(); }
    texto(titulo, fala, extras = []) { $('aTit').textContent = titulo; $('aFala').textContent = fala; $('aFala').classList.remove('escrevendo'); $('aMais').replaceChildren(...extras); $('aCorpo').scrollTop = 0; }

    // ---------- passeio
    async passo(i) {
      const vez = ++this.vez, p = this.a.passos[i]; if (!p) return; this.i = i; this.fase = 'passeio'; this.faltava = false; this.voz.solta('parou');
      this.texto(p.titulo || this.m.partes.find(x => x.id === p.peca)?.nome || this.m.cabeca.nome, p.fala); $('aOnde').textContent = `Parte ${i + 1}${this.escrevendo ? '' : ' de ' + this.a.passos.length}`;
      this.app.vista({ peca: p.peca, corte: p.corte, separar: p.separar, funcionar: !!p.funcionar, yaw: p.yaw, pitch: p.pitch }); this.botoes();
      if (!this.tocando) { this.voz.cala(); return; }
      const r = await this.voz.diz(p.fala, this.a.idioma); if (vez !== this.vez) return;
      if (r === 'pausa') return this.pausa(); if (r !== 'fim') return;
      await new Promise(r => setTimeout(r, 900)); if (vez === this.vez && this.tocando) this.avanca();
    }
    pausa() { if (!this.tocando) return; this.tocando = false; if (this.fase === 'passeio') this.vez++; this.voz.cala(); this.botoes(); }
    toca() { this.tocando = true; this.app.fecharFicha(); if (this.faltava) this.botoes(); else this.passo(this.i); }
    volta() { if (this.fase === 'passeio') this.passo(Math.max(0, this.i - 1)); else if (this.fase === 'quiz' && this.n === 0) this.passo(this.a.passos.length - 1); }
    avanca() { if (this.fase === 'passeio') this.avancaPara(this.i + 1); else if (this.fase === 'quiz') this.n + 1 < this.lista.length ? this.pergunta(this.n + 1) : this.fim(); }
    avancaPara(i) {
      if (i < this.a.passos.length) return this.passo(i);
      if (this.escrevendo) { this.vez++; this.voz.cala(); this.i = i; this.espera('Preparando a próxima parte'); return; }
      this.quiz();
    }

    // ---------- quiz
    quiz() {
      this.fase = 'quiz'; this.faltava = false; this.certas = 0; this.lista = this.a.perguntas; if (!this.lista.length) return this.fim(); this.pergunta(0);
    }
    pergunta(n) {
      this.vez++; this.voz.cala(); this.n = n; this.respondida = false; const q = this.lista[n], toque = q.tipo === 'tocar';
      this.app.vista({ peca: null, corte: 0, separar: toque ? 100 : 0, funcionar: false }); $('aOnde').textContent = `Pergunta ${n + 1} de ${this.lista.length}`;
      const nome = id => this.m.partes.find(p => p.id === id)?.nome || '', b = document.createElement('button'); b.type = 'button'; b.textContent = 'Responder por uma lista'; b.className = 'aLista';
      b.onclick = () => { const outras = embaralha(this.m.partes.filter(p => p.id !== q.peca && p.nome !== nome(q.peca))).slice(0, 3); $('aMais').replaceChildren(...this.opcoes([{ t: nome(q.peca), id: q.peca, ok: true }, ...outras.map(p => ({ t: p.nome, id: p.id }))])); $('aMais').firstChild?.focus(); };
      this.texto(q.pergunta, toque ? 'Responda no desenho. Arraste para girar.' : '', toque ? [b] : this.opcoes(q.opcoes.map((t, i) => ({ t, ok: i === q.certa })))); this.botoes();
      if (this.voz.fala) this.voz.diz(q.pergunta, this.a.idioma, false);
    }
    opcoes(l) { return embaralha(l).map(o => { const b = document.createElement('button'); b.type = 'button'; b.className = 'aOpcao'; b.textContent = o.t; if (o.ok) b.dataset.ok = '1'; b.onclick = () => this.responde(!!o.ok, o.id, b); return b; }); }
    responde(ok, id, b) {
      if (this.respondida) return; this.respondida = true; if (ok) this.certas++;
      const q = this.lista[this.n], nome = x => this.m.partes.find(p => p.id === x)?.nome || '';
      for (const o of $('aMais').querySelectorAll('.aOpcao')) { o.disabled = true; if (o.dataset.ok) o.classList.add('certa'); else if (o === b) o.classList.add('errada'); } $('aMais').querySelector('.aLista')?.remove();
      const fala = ok ? 'Isso mesmo.' : q.tipo === 'tocar' ? `${id ? `Essa é: ${nome(id)}. ` : ''}A certa é: ${nome(q.peca)}.` : 'Não é essa.';
      const r = document.createElement('p'); r.className = 'aResposta ' + (ok ? 'ok' : 'nao'); r.setAttribute('role', 'status'); r.append(Object.assign(document.createElement('strong'), { textContent: fala }), ' ' + q.porque); $('aMais').append(r);
      if (q.tipo === 'tocar') { $('aFala').textContent = ''; this.app.vista({ peca: q.peca }); }
      this.botoes(); r.scrollIntoView({ block: 'nearest' }); $('aAvancar').focus({ preventScroll: true });
      if (this.voz.fala) this.voz.diz(`${fala} ${q.porque}`, this.a.idioma, false);
    }
    fim() {
      this.vez++; this.fase = 'fim'; const n = this.lista?.length || 0, c = this.certas, bt = (t, fn, k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = k || 'aOpcao'; b.onclick = fn; return b; };
      this.app.vista({ peca: null, corte: 0, separar: 0, funcionar: this.m.temMov }); $('aOnde').textContent = 'Fim da aula';
      const t = !n ? 'Fim da aula' : `Você acertou ${c} de ${n}`, f = !n ? '' : c === n ? 'Acertou tudo.' : 'Reveja a aula e tente de novo.';
      this.texto(t, f, [...(n ? [bt('Refazer o quiz', () => this.quiz())] : []), bt('Rever a aula', () => { this.tocando = true; this.passo(0); }), bt('Sair da aula', () => this.sai())]); this.botoes();
      if (this.voz.fala) this.voz.diz(`${t}. ${f}`, this.a.idioma, false);
    }

    // toque numa peça do desenho; devolve true se a aula cuidou dele
    toque(id) {
      if (!this.ativa) return false;
      if (this.fase === 'passeio') { if (id) this.pausa(); return false; }
      if (this.fase === 'quiz') { if (id && !this.respondida && this.lista[this.n].tipo === 'tocar') this.responde(id === this.lista[this.n].peca, id); return true; }
      return false;
    }
    botoes() {
      if (!this.ativa || !this.a) return; const f = this.fase, passeio = f === 'passeio', v = $('aVoz');
      v.hidden = !this.voz.existe || !!this.voz.dela; v.setAttribute('aria-pressed', this.voz.ligada); v.textContent = this.voz.ligada ? 'Voz ligada' : 'Voz desligada'; $('aSlot').hidden = !this.voz.tts?.soundButton || this.voz.dela === false;
      $('aPe').hidden = f === 'fim'; $('aPausa').hidden = !passeio; $('aPausa').textContent = this.tocando ? 'Pausar' : 'Continuar'; $('aPausa').disabled = $('aAvancar').disabled = this.faltava;
      $('aVoltar').disabled = passeio ? this.i === 0 : this.n > 0; $('aAvancar').textContent = passeio ? (!this.escrevendo && this.i >= this.a.passos.length - 1 ? 'Ir para o quiz' : 'Próxima') : f === 'quiz' && !this.respondida ? 'Pular' : this.n + 1 < this.lista?.length ? 'Próxima' : 'Ver resultado';
      const total = this.a.passos.length + this.a.perguntas.length, feito = passeio ? this.i + 1 : f === 'quiz' ? this.a.passos.length + this.n + 1 : total; $('aBarra').style.width = this.escrevendo ? '' : `${100 * feito / Math.max(1, total)}%`; $('aTrilho').classList.toggle('escrevendo', this.escrevendo && this.faltava);
    }
  }
  window.Aula = Aula;
})();
