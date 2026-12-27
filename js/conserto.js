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
      $('gVoltar').onclick = () => this.vai(this.i - 1); $('gAvancar').onclick = () => this.i < this.g.passos.length ? this.vai(this.i + 1) : this.fim(true);
      $('gFechar').onclick = () => this.fecha(); $('gAjuda').onclick = () => { const p = this.g.passos[this.i]; if (p) this.t.perguntar(`Travei no passo ${this.i + 1} (${p.titulo}): `); else this.fim(false); };
    }
    get ativo() { return !!this.g; }
    abre(g) { this.t.fechaOutros(); this.g = g; this.dono = g.noModelo ? this.t.modelo() : null; $('guia').hidden = false; this.vai(g.i || 0); }
    // fora do lugar depois do passo i
    fora(i) { const s = new Set(); for (const p of this.g.passos.slice(0, i + 1)) if (p.peca) { if (p.mover === 'tirar') s.add(p.peca); else if (p.mover === 'recolocar') s.delete(p.peca); } return s; }
    vai(i) {
      const g = this.g, n = g.passos.length; if (i < 0 || i > n) return; this.i = g.i = i; const p = g.passos[i], m = this.t.modelo(), vale = this.dono && this.dono === m;
      $('gOnde').textContent = p ? `Passo ${i + 1} de ${n}` : 'Pronto'; $('gBarra').style.width = `${i / n * 100}%`;
      $('gTit').textContent = p ? p.titulo : 'Funcionou?'; $('gTxt').textContent = p ? p.texto : g.conferir || 'Monte tudo, ligue e veja se o problema sumiu.';
      $('gCuidado').hidden = !p?.cuidado; $('gCuidado').textContent = p?.cuidado || ''; $('gVoltar').disabled = !i; $('gAvancar').textContent = p ? 'Feito' : 'Funcionou'; $('gAjuda').textContent = p ? 'Travei aqui' : 'Não funcionou'; $('guia').scrollTop = 0;
      if (!vale) return;
      const fora = p ? this.fora(i) : new Set(), peca = p && m.partes.find(q => q.id === p.peca); m.tira?.(fora);
      this.t.corte(!!peca && !peca.casca && ![...fora].some(id => m.partes.find(q => q.id === id)?.casca)); this.t.escolher(peca ? peca.id : null); this.t.enquadrar();
    }
    fim(sim) { const g = this.g, feitos = g.passos.map(p => p.titulo).join('; '); this.fecha(); g.i = 0; if (sim) this.t.funcionou(g); else this.t.falhou(g, feitos); }
    fecha() { if (!this.g) return; this.g = null; $('guia').hidden = true; const m = this.t.modelo(); m?.tira?.(null); this.t.escolher(null); this.t.enquadrar(); }
  }
  window.Conserto = Conserto;
})();
