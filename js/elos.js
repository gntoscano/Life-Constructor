// Elos: mostra como uma peça age sobre a outra. Com uma peça escolhida, setas saem dela e chegam a ela.
// Em "Como funciona", as ações passam uma a uma, na ordem em que o objeto trabalha.
(function () {
  const $ = id => document.getElementById(id), NS = 'http://www.w3.org/2000/svg';
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const VERBO = { move: 'movimento', energia: 'energia', sinal: 'sinal', fluido: 'passagem', calor: 'calor', luz: 'luz', apoia: 'apoio' };

  class Elos {
    // t: { modelo, v, palco, ponto(id), sel(), escolher(id), mudou(), funcionar(sim), pedir(), oculta() }
    constructor(t) {
      this.t = t; this.i = null; this.so = false; this.setas = []; this.svg = $('linha');
      $('eVoltar').onclick = () => { this.pausa(true); this.mostra(this.i - 1); }; $('eAvancar').onclick = () => { this.pausa(true); this.mostra(this.i + 1); };
      $('ePausa').onclick = () => this.pausa(!this.parado); $('eFechar').onclick = () => this.fecha();
      $('comoFunciona').onclick = () => { if (this.i != null) this.fecha(); else if (this.lista.length) { this.pausa(false); this.mostra(0); } else t.pedir(); };
      for (const b of [$('fSo'), $('eSo')]) b.onclick = () => { this.so = !this.so; this.isola(); };
    }
    get lista() { const m = this.t.modelo(); if (!m?.relacoes) return []; const tem = new Set(m.partes.map(p => p.id)); return m.relacoes.filter(r => tem.has(r.de) && tem.has(r.em)); }
    get par() { return this.i == null ? null : this.lista[this.i]; }
    nome(id) { return this.t.modelo().partes.find(p => p.id === id)?.nome || id; }
    // o que a peça escolhida faz nas outras e o que fazem nela
    da(id) { const l = this.lista; return { faz: l.filter(r => r.de === id), recebe: l.filter(r => r.em === id) }; }
    ids() { const p = this.par, s = this.t.sel(); if (p) return new Set([p.de, p.em]); if (!s) return new Set(); return new Set(this.lista.flatMap(r => r.de === s ? [r.em] : r.em === s ? [r.de] : [])); }
    realce(id) { const p = this.par; return p ? (id === p.de ? 1 : id === p.em ? .55 : 0) : null; }

    ficha(id) {
      const { faz, recebe } = this.da(id), linha = (r, outro) => { const li = el('li'), b = el('button', '', this.nome(outro)); b.type = 'button'; b.onclick = () => { this.pausa(true); this.mostra(this.lista.indexOf(r)); }; li.append(b, el('span', '', r.como)); return li; };
      for (const [k, l, o] of [['fFaz', faz, 'em'], ['fRecebe', recebe, 'de']]) { $(k).hidden = !l.length; $(k).lastElementChild.replaceChildren(...l.map(r => linha(r, r[o]))); }
      $('fSo').hidden = !(faz.length || recebe.length) || !this.t.modelo().so; return faz.length + recebe.length;
    }
    isola() {
      const m = this.t.modelo(), s = this.t.sel(), ids = this.ids(); if (s) ids.add(s); if (!ids.size) this.so = false;
      m?.so?.(this.so ? ids : null); for (const b of [$('fSo'), $('eSo')]) { b.setAttribute('aria-pressed', this.so); b.textContent = this.so ? 'Mostrar todas as peças' : 'Ver só estas peças'; } $('eSo').hidden = !m?.so;
    }
    mostra(i) {
      const l = this.lista; if (i < 0) return; if (i >= l.length) { this.pausa(true); return; }
      this.t.escolher(null, true); this.i = i; const r = l[i];
      $('elo').hidden = false; $('eOnde').textContent = `${i + 1} de ${l.length} · ${VERBO[r.tipo] || 'ação'}`;
      $('eTxt').replaceChildren(this.nome(r.de), el('span', 'seta', ' → '), this.nome(r.em)); $('eComo').textContent = r.como[0].toUpperCase() + r.como.slice(1) + '.'; $('ePorque').textContent = r.porque || '';
      $('eVoltar').disabled = !i; $('eAvancar').disabled = i === l.length - 1; $('comoFunciona').setAttribute('aria-pressed', true);
      this.t.funcionar(['move', 'fluido', 'calor'].includes(r.tipo)); this.isola(); this.t.mudou(); this.conta();
    }
    // tempo para ler: cerca de 14 letras por segundo
    conta() { clearTimeout(this.rel); if (this.i == null || this.parado) return; const r = this.par, n = (r.como + (r.porque || '')).length + 24; this.rel = setTimeout(() => this.mostra(this.i + 1), Math.max(3500, n * 70)); }
    pausa(sim) { this.parado = sim; $('ePausa').textContent = sim ? 'Tocar' : 'Pausar'; if (!sim && this.i != null && this.i === this.lista.length - 1) return this.mostra(0); this.conta(); }
    fecha(quieto) { const tinha = this.i != null; clearTimeout(this.rel); this.i = null; $('elo').hidden = true; $('comoFunciona').setAttribute('aria-pressed', false); if (tinha) { this.t.funcionar(false); if (!quieto) { this.isola(); this.t.mudou(); } } }
    // modelo novo ou alterado
    zera() { this.fecha(true); this.so = false; this.botao(); }
    botao() { const m = this.t.modelo(); $('comoFunciona').hidden = !this.lista.length && !(this.t.pode() && m && !m.fixo && m.partes.length > 2); }

    // ---------- setas sobre o desenho, refeitas a cada quadro
    desenha() {
      const s = this.t.sel(), p = this.par, l = this.t.oculta() ? [] : p ? [p] : s ? this.lista.filter(r => r.de === s || r.em === s).slice(0, 8) : [];
      while (this.setas.length < l.length) { const g = document.createElementNS(NS, 'g'); g.innerHTML = '<path class="fio"/><path class="corre"/><path class="ponta"/><text/><text/>'; this.svg.after(this.camada ||= Object.assign(document.createElementNS(NS, 'svg'), { id: 'setas' })); this.camada.setAttribute('aria-hidden', true); this.camada.append(g); this.setas.push(g); }
      const W = this.t.palco.clientWidth, H = this.t.palco.clientHeight, usados = [], meu = $('tag'), n = v => v.toFixed(1);
      if (s && !meu.hidden) { const b = meu.getBoundingClientRect(), q = this.t.palco.getBoundingClientRect(); usados.push([b.left - q.left, b.top - q.top, b.width, b.height]); }
      this.setas.forEach((g, i) => {
        const r = l[i]; g.style.display = r ? '' : 'none'; if (!r) return;
        const [a, b] = [this.t.ponto(r.de), this.t.ponto(r.em)], volta = l.some((q, j) => j < i && q.de === r.em && q.em === r.de);
        let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy); const curto = d < 46;
        // peças encaixadas uma na outra: os pontos quase coincidem, então a seta faz um arco por fora
        const nx = d > 1 ? -dy / d : 1, ny = d > 1 ? dx / d : 0, lado = (volta ? -1 : 1) * (a[0] + nx > W / 2 ? 1 : 1), arco = curto ? 60 : Math.min(70, d * .24), cx = (a[0] + b[0]) / 2 + nx * arco * lado * 2 / 1.5, cy = (a[1] + b[1]) / 2 + ny * arco * lado * 2 / 1.5;
        let tx = b[0] - cx, ty = b[1] - cy; const t = Math.hypot(tx, ty) || 1; tx /= t; ty /= t; const ex = b[0] - tx * 9, ey = b[1] - ty * 9;
        const [fio, corre, ponta, t1, t2] = g.children, c = `M${n(a[0])} ${n(a[1])}Q${n(cx)} ${n(cy)} ${n(ex)} ${n(ey)}`, sai = p || r.de === s;
        g.setAttribute('class', sai ? 'sai' : 'chega'); fio.setAttribute('d', c); corre.setAttribute('d', c);
        ponta.setAttribute('d', `M${n(b[0])} ${n(b[1])}L${n(b[0] - tx * 13 - ty * 6)} ${n(b[1] - ty * 13 + tx * 6)}L${n(b[0] - tx * 13 + ty * 6)} ${n(b[1] - ty * 13 - tx * 6)}Z`);
        for (const [tt, q, id] of [[t1, a, r.de], [t2, b, r.em]]) {
          if (id === s || (W < 500 && l.length > 4)) { tt.style.display = 'none'; continue; }
          const nome = this.nome(id); if (tt.textContent !== nome) tt.textContent = nome; const w = nome.length * 8 + 6, h = 18; let achou = null;
          for (const [ox, oy] of [[12, -10], [12, 20], [-w - 6, -10], [-w - 6, 20], [-w / 2, -24], [-w / 2, 34], [12, 40], [-w - 6, -34]]) { const x = Math.max(6, Math.min(W - w - 4, q[0] + ox)), y = Math.max(62, Math.min(H - 8, q[1] + oy)), k = [x, y - 14, w, h]; if (!usados.some(u => u[0] < k[0] + k[2] && k[0] < u[0] + u[2] && u[1] < k[1] + k[3] && k[1] < u[1] + u[3])) { achou = k; break; } }
          tt.style.display = achou ? '' : 'none'; if (achou) { usados.push(achou); tt.setAttribute('x', n(achou[0])); tt.setAttribute('y', n(achou[1] + 14)); }
        }
      });
    }
  }
  window.Elos = Elos;
})();
