// Quanto falta: média do que as mesmas tarefas demoraram para esta pessoa, corrigida pelo andamento.
(function () {
  const $ = id => document.getElementById(id);
  // segundos medidos em uso real, para quem ainda não tem histórico
  const PADRAO = { normal: 55, detalhes: 270, 'alteração': 45, placa: 25, 'princípio': 12, defeito: 15, conserto: 16 };
  const meio = l => [...l].sort((a, b) => a - b)[l.length >> 1];
  const cerca = s => s < 45 ? 'menos de 1 min' : `~${Math.max(1, Math.round(s / 60))} min`;

  class Prazo {
    // guarda(dados): leva o histórico para a conta da pessoa
    constructor(guarda) {
      this.guarda = guarda; this.t = {};
      try { this.junta(JSON.parse(localStorage.getItem('lc-tempos'))); } catch (e) { /* sem armazenamento */ }
      this.rotulos();
    }
    junta(t) { for (const k in PADRAO) { const l = t?.[k]; if (Array.isArray(l) && l.length > (this.t[k]?.length || 0)) this.t[k] = l.map(Number).filter(x => x > 0 && x < 1800).slice(-5); } this.rotulos(); }
    media(k) { const l = this.t[k]; return l?.length ? meio(l) : PADRAO[k]; }
    rotulos() { $('tNormal').textContent = cerca(this.media('normal')); $('tDetalhes').textContent = cerca(this.media('detalhes')); }
    conhece(k) { return k in PADRAO; }
    abre(k) {
      this.fecha(); this.k = k; this.t0 = Date.now(); this.total = this.media(k); this.resta = Infinity; this.frente = 0; this.obra = null; $('prazo').hidden = false;
      this.relogio = setInterval(() => this.mostra(), 1000); this.mostra();
    }
    // peças prontas de um total já fechado: o ritmo real corrige a média
    andou(feitas, total) { if (!this.k) return; const o = this.obra ||= { t: Date.now(), ja: feitas }; o.feitas = feitas; o.total = total; }
    mostra() {
      const s = (Date.now() - this.t0) / 1000, o = this.obra; let r = this.total - s;
      if (o?.total && o.feitas - o.ja >= 3) { const ritmo = (Date.now() - o.t) / 1000 / (o.feitas - o.ja), depois = this.k === 'detalhes' ? this.total * .3 : 0; r = (Math.max(0, r) + Math.max(0, o.total - o.feitas) * ritmo + depois) / 2; }
      this.resta = Math.max(0, Math.min(this.resta, r)); this.frente = Math.max(this.frente, Math.min(.97, s / (s + this.resta + 1)));
      const f = this.resta, txt = s > this.total * 1.25 + 5 && f < 5 ? 'Está demorando mais que o normal' : f >= 90 ? `Faltam cerca de ${Math.round(f / 60)} minutos` : f >= 45 ? 'Falta cerca de 1 minuto' : f >= 12 ? 'Falta menos de 1 minuto' : 'Falta pouco';
      if ($('pzTxt').textContent !== txt) $('pzTxt').textContent = txt; $('pzBarra').style.width = `${this.frente * 100}%`;
    }
    // valeu: terminou de verdade, então entra na média
    fecha(valeu) {
      if (!this.k) return; clearInterval(this.relogio); $('prazo').hidden = true; const k = this.k; this.k = null; if (!valeu) return;
      this.t[k] = [...(this.t[k] || []), Math.round((Date.now() - this.t0) / 1000)].slice(-5); this.rotulos();
      try { localStorage.setItem('lc-tempos', JSON.stringify(this.t)); } catch (e) { /* sem armazenamento */ } this.guarda(this.t);
    }
  }
  window.Prazo = Prazo;
})();
