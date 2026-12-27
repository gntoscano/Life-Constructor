// Conserto: um guia de passos com o modelo ao lado. A peça do passo fica em destaque,
// e as que já foram tiradas ficam afastadas até a hora de voltar.
(function () {
  const $ = id => document.getElementById(id);
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  // avisos escritos por nós: não dependem de a IA lembrar
  const RISCO = {
    eletrico: 'Tire da tomada e, se houver, a bateria antes de encostar. Fonte, micro-ondas e TV guardam carga perigosa mesmo desligados: não abra.',
    gas: 'Cheiro de gás: feche o registro, abra as janelas, não acenda nada nem mexa em interruptor, e chame a companhia de gás.',
    agua: 'Feche o registro de água antes de soltar qualquer coisa e afaste o que for elétrico.',
    calor: 'Espere esfriar por completo.',
    pressao: 'Deixe a pressão sair por completo antes de abrir ou soltar.',
    corte: 'Há partes cortantes. Use luvas e trave o que possa girar.',
    queda: 'Apoie bem o objeto ou a escada e peça ajuda para o que for pesado.',
    mola: 'Há mola tensionada, que pode saltar. Use óculos e solte devagar.',
    quimico: 'Use luvas, abra as janelas e nunca misture produtos de limpeza.',
    transito: 'Não use o veículo até o conserto estar conferido por um mecânico.'
  };

  class Conserto {
    static aviso(l) { const s = [...new Set((l || []).filter(x => RISCO[x]))].slice(0, 3); return s.map(x => RISCO[x]); }
    // t: { modelo, escolher(id), corte(sim), enquadrar(), fechaOutros(), perguntar(texto), falhou(guia, feitos), funcionou(guia) }
    constructor(t) {
      this.t = t; this.g = null;
      $('gVoltar').onclick = () => { this.pausa(); this.vai(this.i - 1); }; $('gAvancar').onclick = () => { this.pausa(); this.i < this.g.passos.length ? this.vai(this.i + 1) : this.fim(true); };
      $('gVideo').onclick = () => this.toca ? this.pausa() : this.assiste(); $('gVoz').onclick = () => { const z = this.t.voz(); z.alterna(); z.cala(); this.botoes(); if (this.toca) this.assiste(); };
      $('gFechar').onclick = () => this.fecha(); $('gAjuda').onclick = () => { this.pausa(); const p = this.g.passos[this.i]; if (p) this.t.perguntar(`Travei no passo ${this.i + 1} (${p.titulo}): `); else this.fim(false); };
    }
    get ativo() { return !!this.g; }
    abre(g, video) { this.t.fechaOutros(); this.cena?.solta(); this.cena = null; this.g = g; g.dono ||= g.noModelo ? this.t.modelo() : null; this.dono = g.dono; $('guia').hidden = false; this.vai(video ? 0 : g.i || 0); if (video) this.assiste(); }
    // como um vídeo: cada passo fica na tela o tempo da fala e de um gesto inteiro
    async assiste() {
      const vez = this.vez = (this.vez || 0) + 1, z = this.t.voz(), vivo = () => this.g && this.toca && vez === this.vez, n = this.g.passos.length; this.toca = true; this.t.acordada(); if (z.tts && !this.som) { this.som = true; await z.botao(true, $('gSlot')); if (!vivo()) return; } if (this.i >= n) this.vai(0); else this.vai(this.i); this.botoes();
      while (vivo() && this.i < n) {
        const p = this.g.passos[this.i], c = this.cena, r = await z.diz([p.titulo, p.texto, p.cuidado].filter(Boolean).map(x => x.replace(/[.!?]?$/, '.')).join(' '), this.g.idioma || 'pt-BR'); if (!vivo()) return; if (r === 'pausa') return this.pausa();
        while (vivo() && c?.vive && !c.fim && !this.t.calmo) await new Promise(r => setTimeout(r, 100)); if (!vivo()) return;
        await new Promise(r => setTimeout(r, 500)); if (vivo()) this.vai(this.i + 1);
      }
      if (vivo()) this.pausa();
    }
    pausa() { if (!this.toca) return; this.toca = false; this.vez++; this.t.voz().cala(); this.t.dormir(); this.botoes(); }
    botoes() { const z = this.t.voz(), tem = !!this.dono && this.dono === this.t.modelo(); $('gVideo').hidden = !tem; $('gVideo').textContent = this.toca ? 'Pausar' : this.g && this.i >= this.g.passos.length ? 'Assistir de novo' : 'Assistir'; $('gSlot').hidden = !z.dela; $('gVoz').hidden = !tem || !z.existe || !!z.dela; $('gVoz').textContent = z.ligada ? 'Voz ligada' : 'Voz desligada'; $('gVoz').setAttribute('aria-pressed', z.ligada); }
    quadro(dt) { return !!this.cena?.anda(dt); }
    // fora do lugar depois do passo i
    fora(i) { const s = new Set(); for (const p of this.g.passos.slice(0, i + 1)) if (p.peca) { if (p.mover === 'tirar') s.add(p.peca); else if (p.mover === 'recolocar') s.delete(p.peca); } return s; }
    vai(i) {
      const g = this.g, n = g.passos.length; if (i < 0 || i > n) return; this.i = g.i = i; const p = g.passos[i], m = this.t.modelo(), vale = this.dono && this.dono === m;
      $('gOnde').textContent = p ? `Passo ${i + 1} de ${n}` : 'Pronto'; $('gBarra').style.width = `${i / n * 100}%`;
      $('gTit').textContent = p ? p.titulo : 'Funcionou?'; $('gTxt').textContent = p ? p.texto : g.conferir || 'Monte tudo, ligue e veja se o problema sumiu.';
      $('gCuidado').hidden = !p?.cuidado; $('gCuidado').textContent = p?.cuidado || ''; $('gVoltar').disabled = !i; $('gAvancar').textContent = p ? 'Feito' : 'Funcionou'; $('gAjuda').textContent = p ? 'Travei aqui' : 'Não funcionou'; $('guia').scrollTop = 0;
      this.cena?.solta(); this.cena = null; this.sai = false; this.botoes(); if (!vale) return;
      const fora = p ? this.fora(i) : new Set(), peca = p && m.partes.find(q => q.id === p.peca); m.tira?.(fora);
      this.t.corte(!!peca && !peca.casca && ![...fora].some(id => m.partes.find(q => q.id === id)?.casca)); this.t.escolher(peca ? peca.id : null);
      if (peca && m.pecas) { this.cena = new Cena(m, p, this.t.calmo); this.sai = this.cena.modo !== 'fica'; if (!m.temCorte || peca.casca) this.t.olhar(this.cena.d); this.t.realce(); }
      this.t.enquadrar();
    }
    fim(sim) { const g = this.g, feitos = g.passos.map(p => p.titulo).join('; '); this.fecha(); g.i = 0; delete g.dono; if (sim) this.t.funcionou(g); else this.t.falhou(g, feitos); }
    fecha() { if (!this.g) return; this.pausa(); if (this.som) { this.som = false; this.t.voz().botao(false); } this.cena?.solta(); this.cena = null; this.sai = false; this.g = null; $('guia').hidden = true; const m = this.t.modelo(); m?.tira?.(null); this.t.escolher(null); this.t.enquadrar(); }
  }
  window.Conserto = Conserto;
})();
