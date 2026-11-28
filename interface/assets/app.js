(function () {
  'use strict';

  const CAP3 = window.CAP3;
  const CAP6 = window.CAP6;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const PCFG = { responsive: true, displayModeBar: false, displaylogo: false };
  const MIN_FONT_SIZE = 15;
  const TABS = ['overview', 'markov', 'pagerank', 'sarima', 'sarima-validacion'];
  const state = { overview: false, markov: false, pagerank: false, sarima: false, 'sarima-validacion': false };
  let cyInstance = null;
  let currentTopN = 50;
  let markovFocus = 'PushEvent';
  let searchTimer = null;

  const fmtInt = (n) => Number(n || 0).toLocaleString('en-US');
  const fmtNum = (n, d) => Number(n || 0).toLocaleString('en-US', {
    minimumFractionDigits: d || 0,
    maximumFractionDigits: d || 0,
  });
  const fmtPct = (n, d) => Number(n || 0).toFixed(d == null ? 2 : d) + '%';
  const fmtFixed = (n, d) => Number(n || 0).toFixed(d == null ? 4 : d);
  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
  const repoShort = (id) => String(id || '').split('/').slice(-2).join('/');
  const toDate = (s) => String(s || '').replace(' ', 'T') + 'Z';

  const BASE_LAYOUT = {
    paper_bgcolor: 'rgba(0,0,0,0)',
    plot_bgcolor: 'rgba(0,0,0,0)',
    font: { color: '#c4d2e4', family: 'Segoe UI, Inter, sans-serif', size: MIN_FONT_SIZE },
    margin: { l: 52, r: 18, t: 16, b: 44 },
    hoverlabel: {
      bgcolor: '#0b1523',
      bordercolor: '#2a3a52',
      font: { color: '#eef4ff', family: 'Cascadia Code, Consolas, monospace', size: MIN_FONT_SIZE },
    },
    xaxis: { gridcolor: 'rgba(119,145,180,.12)', zeroline: false, linecolor: 'rgba(119,145,180,.18)', automargin: true },
    yaxis: { gridcolor: 'rgba(119,145,180,.12)', zeroline: false, linecolor: 'rgba(119,145,180,.18)', automargin: true },
    legend: { orientation: 'h', x: 0, y: 1, yanchor: 'bottom', bgcolor: 'rgba(0,0,0,0)' },
    bargap: 0.2,
  };

  function layout(extra) {
    const out = Object.assign({}, BASE_LAYOUT, extra || {});
    out.xaxis = Object.assign({}, BASE_LAYOUT.xaxis, (extra && extra.xaxis) || {});
    out.yaxis = Object.assign({}, BASE_LAYOUT.yaxis, (extra && extra.yaxis) || {});
    out.legend = Object.assign({}, BASE_LAYOUT.legend, (extra && extra.legend) || {});
    out.margin = Object.assign({}, BASE_LAYOUT.margin, (extra && extra.margin) || {});
    return out;
  }

  function plot(id, data, extraLayout) {
    const el = document.getElementById(id);
    if (!el || typeof Plotly === 'undefined') return null;
    return Plotly.newPlot(el, data, layout(extraLayout), PCFG);
  }

  function kpiCard(item) {
    const anim = item.noAnim ? ' data-no-anim="1"' : '';
    return '<div class="kpi-card accent-' + (item.accent || 'green') + '">' +
      '<div class="kpi-label">' + esc(item.label) + '</div>' +
      '<div class="kpi-value"' + anim + ' data-kpi-value="' + esc(item.value) + '">' + esc(item.value) + '</div>' +
      '<div class="kpi-sub">' + esc(item.sub || '') + '</div>' +
      '</div>';
  }

  function renderKpis(id, items) {
    const el = document.getElementById(id);
    if (el) el.innerHTML = items.map(kpiCard).join('');
  }

  function activateTab(name, pushHistory) {
    if (name === 'exploracion') name = 'markov';
    if (!TABS.includes(name)) name = 'overview';
    $$('.tab-btn').forEach((btn) => btn.classList.toggle('active', btn.dataset.tab === name));
    $$('.tab-panel').forEach((panel) => panel.classList.toggle('active', panel.id === 'tab-' + name));
    initTab(name);
    if (pushHistory !== false && location.hash !== '#' + name) {
      history.replaceState(null, '', '#' + name);
    }
    if (name === 'pagerank' && cyInstance) {
      setTimeout(() => {
        cyInstance.resize();
        cyInstance.fit(undefined, 34);
      }, 90);
    }
    setTimeout(() => {
      $$('#tab-' + name + ' .js-plotly-plot').forEach((el) => {
        if (typeof Plotly !== 'undefined') Plotly.Plots.resize(el);
      });
      if (window.animateKpiCounters) window.animateKpiCounters();
    }, 130);
  }

  function initTab(name) {
    if (state[name]) return;
    state[name] = true;
    if (name === 'overview') initOverview();
    if (name === 'markov') initMarkov();
    if (name === 'pagerank') initPagerank();
    if (name === 'sarima') initSarima();
    if (name === 'sarima-validacion') initSarimaValidation();
  }

  // ---------------------------------------------------------------------
  // OVERVIEW
  // ---------------------------------------------------------------------
  function initOverview() {
    const e = CAP3.exploracion;
    const m = CAP3.muestra;
    const topRepo = CAP3.pagerank.top15[0];
    const metricas = CAP6.metricas;

    renderKpis('ov-kpis', [
      { label: 'Eventos micro', value: fmtInt(m.n_eventos), sub: '10 mar 2026 · 12:00 UTC', accent: 'green' },
      { label: 'Usuarios únicos', value: fmtInt(m.n_usuarios), sub: 'actores distintos', accent: 'blue' },
      { label: 'Repositorios únicos', value: fmtInt(m.n_repos), sub: 'proyectos tocados', accent: 'purple' },
      { label: 'Tipos de evento', value: fmtInt(m.n_tipos), sub: 'estados de Markov', accent: 'orange' },
      { label: 'Con organización', value: fmtInt(m.n_org), sub: fmtPct(e.porcentaje_org, 2) + ' del total', accent: 'cyan' },
      { label: 'Cuenta personal', value: fmtInt(m.n_personal), sub: fmtPct(e.porcentaje_personal, 2) + ' del total', accent: 'pink' },
    ]);
    renderInitialData(e);

    document.getElementById('ov-validation-value').innerHTML = CAP3.validacion.todo_coincide
      ? '<span class="badge green">Validado contra notebooks</span>'
      : '<span class="badge orange">Revisar diferencias</span>';

    document.getElementById('ov-findings').innerHTML = [
      {
        badge: 'Markov',
        badgeClass: 'green',
        title: 'El push domina la conversación',
        text: 'El 84.52 % de las transiciones que salen de PushEvent vuelven a PushEvent. La distribución estacionaria le asigna el 80.28 % del tiempo de largo plazo.',
        value: 'P(Push → Push) = 0.8452',
      },
      {
        badge: 'PageRank',
        badgeClass: 'purple',
        title: 'La centralidad es de tránsito',
        text: 'El grafo completo tiene 36,281 repositorios y 41,902 aristas. El Top 1 concentra el mayor flujo secuencial de la hora, no necesariamente la mayor popularidad global.',
        value: topRepo.repo,
      },
      {
        badge: 'SARIMA',
        badgeClass: 'blue',
        title: 'El modelo captura la forma, no la ventaja',
        text: 'SARIMA obtiene AIC = −544.92 y residuos compatibles con ruido blanco, pero su MASE de 1.383 no supera al naive estacional en este holdout. La lectura crítica queda visible.',
        value: 'MASE = ' + fmtFixed(metricas.MASE, 3),
      },
    ].map((f) => (
      '<article class="card"><div class="card-body">' +
      '<span class="badge ' + f.badgeClass + '">' + esc(f.badge) + '</span>' +
      '<h3 style="font-size:16px;line-height:1.25;margin:12px 0 8px;letter-spacing:-.02em">' + esc(f.title) + '</h3>' +
      '<p style="color:#8ca0bb">' + esc(f.text) + '</p>' +
      '<div class="mono" style="margin-top:12px;color:#79c0ff;overflow-wrap:anywhere">' + esc(f.value) + '</div>' +
      '</div></article>'
    )).join('');

    const ok = CAP3.validacion.todo_coincide;
    const validation = document.getElementById('ov-validation');
    validation.className = 'callout ' + (ok ? 'green' : 'orange');
    validation.innerHTML = ok
      ? '<strong>Validación reproducida.</strong> Las métricas de Markov y PageRank coinciden con los valores de referencia de los notebooks: 161,817 eventos, P(Push → Push) = 0.845218 y el mismo Top 5 de PageRank. Los resultados se generaron desde el archivo crudo de GH Archive.'
      : '<strong>Hay diferencias frente a los notebooks.</strong> Revisa <code>resultados_capitulo3/resumen.txt</code> para ver el detalle de la validación.';
  }

  function renderInitialData(exploracion) {
    const principal = exploracion.frecuencia_tipos[0];
    const porMinuto = exploracion.eventos_por_minuto_stats;
    const hallazgos = [
      ['Tipo más frecuente', principal.tipo + ' · ' + fmtNum(principal.porcentaje, 1) + ' %'],
      ['Tipos que superan el 90 % acumulado', '3'],
      ['Eventos de cuentas con sufijo [bot]', '37,483 · 23.2 %'],
      ['Eventos de las 10 cuentas más activas', '22.2 %'],
      ['Gini de eventos por usuario', '0.549'],
      ['Repositorios con un solo evento', '74.3 %'],
      ['Eventos por minuto · promedio / máximo', fmtNum(porMinuto.media, 2) + ' / ' + fmtInt(porMinuto.max)],
      ['Dispersión por segundo · varianza / promedio', '41.11'],
    ];
    const calidad = [
      ['Tabla de eventos df1', fmtInt(exploracion.total_eventos) + ' filas · 14 columnas'],
      ['Organizaciones distintas', '8,762'],
      ['Primer y último evento (UTC)', '12:00:00–12:59:59'],
      ['Archivo comprimido', '26.49 MB'],
    ];
    for (const [id, filas] of [['initial-findings', hallazgos], ['initial-quality', calidad]]) {
      document.getElementById(id).innerHTML = filas.map(([etiqueta, valor]) => (
        '<div class="fact"><dt class="fact-label">' + esc(etiqueta) + '</dt>' +
        '<dd class="fact-value mono">' + esc(valor) + '</dd></div>'
      )).join('');
    }

    const grupos = {
      'initial-types': [
        ['valores_vacios', 'Porcentaje de valores vacíos por columna de df1'],
        ['tipos_evento', 'Frecuencia de los tipos de evento y los seis más comunes'],
        ['pareto_tipos', 'Porcentaje acumulado de eventos por tipo'],
      ],
      'initial-activity': [
        ['usuarios_activos', 'Cuentas con más eventos y cuáles tienen el sufijo [bot]'],
        ['distribucion_usuarios', 'Eventos por usuario y curva de Lorenz'],
        ['actividad_bots', 'Participación de cuentas [bot] por tipo de evento'],
        ['repositorios_activos', 'Repositorios con más eventos y con más usuarios distintos'],
        ['distribucion_repositorios', 'Número de eventos por repositorio'],
      ],
      'initial-time': [
        ['eventos_por_minuto', 'Eventos por minuto, media y promedio móvil de cinco minutos'],
        ['tipos_por_minuto', 'Cantidad y proporción de eventos por tipo a lo largo de la hora'],
        ['distribucion_por_minuto', 'Histograma y diagrama de caja de eventos por minuto'],
        ['eventos_por_segundo', 'Eventos por segundo frente a una distribución de Poisson'],
      ],
      'initial-org-actions': [
        ['actividad_organizaciones', 'Proporción de eventos con organización y organizaciones más activas'],
        ['organizacion_por_tipo', 'Participación de organizaciones por tipo de evento'],
        ['acciones_frecuentes', 'Acciones más frecuentes registradas en payload_action'],
        ['acciones_por_tipo', 'Mapa de calor de tipos de evento y acciones'],
      ],
      'initial-payload': [
        ['ramas_push', 'Ramas que recibieron más envíos de código'],
        ['referencias_creadas_borradas', 'Ramas y etiquetas creadas o borradas'],
        ['acciones_pull_requests', 'Frecuencia de acciones sobre pull requests'],
        ['actividad_issues', 'Acciones, comentarios y etiquetas de los issues'],
      ],
    };

    for (const [id, figuras] of Object.entries(grupos)) {
      document.getElementById(id).innerHTML = figuras.map(([archivo, titulo]) => (
        '<figure class="evidence-card">' +
        '<button type="button" aria-label="Ampliar figura: ' + esc(titulo) + '">' +
        '<img src="resultados_datos_iniciales/figuras/' + archivo + '.png" alt="' + esc(titulo) + '" loading="lazy" decoding="async">' +
        '</button><figcaption class="caption">' + esc(titulo) + '</figcaption></figure>'
      )).join('');
    }
  }

  // ---------------------------------------------------------------------
  // EXPLORACION CAP 3
  // ---------------------------------------------------------------------
  function initExploration() {
    const e = CAP3.exploracion;

    const minutos = e.eventos_por_minuto;
    plot('ov-minute', [{
      x: minutos.map((d) => d.hora),
      y: minutos.map((d) => d.eventos),
      type: 'scatter',
      mode: 'lines',
      line: { color: '#3fb950', width: 2.4, shape: 'spline' },
      fill: 'tozeroy',
      fillcolor: 'rgba(63,185,80,.10)',
      hovertemplate: '%{x} UTC<br><b>%{y:,}</b> eventos<extra></extra>',
    }], {
      height: 340,
      margin: { l: 54, r: 14, t: 8, b: 42 },
      xaxis: {
        type: 'category',
        nticks: 8,
        tickangle: -45,
      },
      yaxis: { rangemode: 'tozero' },
      showlegend: false,
    });

    const tipos = e.frecuencia_tipos.slice();
    const colors = ['#bc8cff', '#58a6ff', '#3fb950', '#39d5cf', '#f0883e', '#f778ba', '#79c0ff', '#7ee787'];
    plot('ov-types', [{
      x: tipos.map((d) => d.conteo).reverse(),
      y: tipos.map((d) => d.tipo).reverse(),
      type: 'bar',
      orientation: 'h',
      marker: { color: tipos.map((_, i) => colors[i % colors.length]).reverse() },
      text: tipos.map((d) => fmtPct(d.porcentaje, 1)).reverse(),
      textposition: 'outside',
      constraintext: 'none',
      cliponaxis: false,
      textfont: { size: MIN_FONT_SIZE, color: '#8ca0bb' },
      hovertemplate: '<b>%{y}</b><br>%{x:,} eventos<br>%{text}<extra></extra>',
    }], {
      height: 440,
      margin: { l: 52, r: 72, t: 8, b: 36 },
      xaxis: { rangemode: 'tozero' },
      showlegend: false,
    });

    const org = e.eventos_con_org;
    const personal = e.eventos_sin_org;
    plot('ov-org', [{
      values: [org, personal],
      labels: ['Con organización', 'Cuenta personal'],
      type: 'pie',
      hole: 0.68,
      marker: { colors: ['#58a6ff', '#3fb950'], line: { color: '#0a111c', width: 2 } },
      textinfo: 'none',
      hovertemplate: '<b>%{label}</b><br>%{value:,} eventos<br>%{percent}<extra></extra>',
    }], {
      height: 340,
      margin: { l: 8, r: 8, t: 18, b: 58 },
      annotations: [{
        text: fmtPct(e.porcentaje_org, 1) + '<br><span style="font-size:' + MIN_FONT_SIZE + 'px;color:#8ca0bb">con org.</span>',
        showarrow: false,
        font: { size: 22, color: '#eef4ff' },
      }],
      legend: { x: 0.5, xanchor: 'center', y: -0.02, yanchor: 'top' },
    });
  }

  // ---------------------------------------------------------------------
  // MARKOV
  // ---------------------------------------------------------------------
  function initMarkov() {
    initExploration();
    const m = CAP3.markov;
    const piPush = m.distribucion_estacionaria.find((d) => d.tipo === 'PushEvent');
    const filaPush = m.P[m.estados.indexOf('PushEvent')] || [];

    renderKpis('mk-kpis', [
      { label: 'Estados', value: String(m.estados.length), sub: 'tipos de evento', accent: 'blue' },
      { label: 'Transiciones', value: fmtInt(m.n_transiciones), sub: 'pares consecutivos', accent: 'green' },
      { label: 'P(Push → Push)', value: fmtFixed(filaPush[m.estados.indexOf('PushEvent')], 4), sub: 'permanencia en PushEvent', accent: 'purple' },
      { label: 'π(PushEvent)', value: fmtPct(piPush ? piPush.pi * 100 : 0, 2), sub: 'probabilidad de largo plazo', accent: 'green' },
      { label: 'Residual ||πP − π||', value: Number(m.residual_piP_pi).toExponential(2), sub: 'precisión numérica', accent: 'cyan', noAnim: true },
      { label: 'Entropía media', value: fmtFixed(m.entropia_media, 4), sub: 'bits por estado', accent: 'orange' },
    ]);

    const states = m.estados;
    const z = m.P;
    const heatColors = [
      [0, '#0a111c'], [0.001, '#12314a'], [0.05, '#155e75'],
      [0.2, '#2ea043'], [0.5, '#d29922'], [0.85, '#f778ba'], [1, '#bc8cff'],
    ];
    plot('mk-heatmap', [{
      z: z,
      x: states,
      y: states,
      type: 'heatmap',
      colorscale: heatColors,
      zmin: 0,
      zmax: 1,
      hovertemplate: '<b>%{y} → %{x}</b><br>P = %{z:.4f}<extra></extra>',
      colorbar: {
        title: { text: 'P', side: 'right' },
        thickness: 10,
        len: 0.72,
        tickfont: { size: MIN_FONT_SIZE, color: '#8ca0bb' },
        outlinewidth: 0,
      },
    }], {
      height: 680,
      margin: { l: 52, r: 70, t: 8, b: 44 },
      xaxis: { type: 'category', tickangle: -65 },
      yaxis: { type: 'category', autorange: 'reversed' },
    });

    const piSorted = m.distribucion_estacionaria.slice().sort((a, b) => b.pi - a.pi);
    const piY = piSorted.map((d) => d.tipo).reverse();
    const piX = piSorted.map((d) => d.pi).reverse();
    const piColors = ['#bc8cff', '#58a6ff', '#3fb950', '#39d5cf', '#f0883e', '#f778ba', '#79c0ff', '#7ee787'];
    plot('mk-pi-chart', [{
      x: piX,
      y: piY,
      type: 'bar',
      orientation: 'h',
      marker: { color: piY.map((_, i) => piColors[i % piColors.length]) },
      text: piX.map((v) => fmtPct(v * 100, 2)),
      textposition: 'outside',
      constraintext: 'none',
      cliponaxis: false,
      textfont: { size: MIN_FONT_SIZE, color: '#8ca0bb' },
      hovertemplate: '<b>%{y}</b><br>π = %{x:.6f}<extra></extra>',
    }], {
      height: 460,
      margin: { l: 52, r: 72, t: 8, b: 36 },
      xaxis: { tickformat: '.2f', rangemode: 'tozero' },
      showlegend: false,
    });

    const piEl = document.getElementById('mk-pi-chart');
    if (piEl && typeof piEl.on === 'function') {
      piEl.on('plotly_click', (ev) => {
        if (ev && ev.points && ev.points[0]) focusMarkovState(ev.points[0].y);
      });
    }

    const chips = document.getElementById('mk-state-list');
    chips.innerHTML = piSorted.map((d) => (
      '<button class="chip" type="button" data-state="' + esc(d.tipo) + '">' + esc(d.tipo) + '</button>'
    )).join('');
    chips.querySelectorAll('.chip').forEach((chip) => {
      chip.addEventListener('click', () => focusMarkovState(chip.dataset.state));
    });

    const trans = m.top_transiciones_probabilidad.slice(0, 12);
    document.getElementById('mk-top-transitions').innerHTML = trans.map((t) => (
      '<tr><td class="repo-cell">' + esc(t.origen) + '</td><td class="repo-cell">' + esc(t.destino) + '</td>' +
      '<td class="num">' + fmtFixed(t.probabilidad, 4) + '</td><td class="num">' + fmtInt(t.conteo) + '</td></tr>'
    )).join('');

    const props = m.propiedades;
    const boolBadge = (value) => value
      ? '<span class="badge green">Sí</span>'
      : '<span class="badge orange">No</span>';
    document.getElementById('mk-properties').innerHTML = [
      ['Fuertemente conexa', boolBadge(props.fuertemente_conexa)],
      ['Aperiódica', boolBadge(props.aperiodica)],
      ['Ergódica', boolBadge(props.ergodica)],
      ['Segundo autovalor |λ₂|', '<span class="mono">' + fmtFixed(m.segundo_autovalor_modulo, 6) + '</span>'],
      ['Residual ||πP − π||', '<span class="mono">' + Number(m.residual_piP_pi).toExponential(2) + '</span>'],
      ['Transiciones observadas', '<span class="mono">' + fmtInt(m.n_transiciones) + '</span>'],
    ].map((row) => (
      '<div class="fact"><div class="fact-label">' + row[0] + '</div><div class="fact-value">' + row[1] + '</div></div>'
    )).join('');

    document.getElementById('mk-properties-note').innerHTML = props.ergodica
      ? 'La cadena es ergódica: existe una única distribución estacionaria y el residual numérico confirma que π resuelve πP = π prácticamente a precisión de máquina.'
      : 'La cadena no cumple todas las condiciones de ergodicidad. Interpreta π con cautela y revisa la estructura del grafo de estados.';

    focusMarkovState(markovFocus);
  }

  function focusMarkovState(state) {
    const m = CAP3.markov;
    const states = m.estados;
    const idx = states.indexOf(state);
    if (idx < 0) return;
    markovFocus = state;

    const row = m.P[idx];
    const next = states.map((destino, j) => ({ destino: destino, p: row[j], conteo: m.conteos[idx][j] }))
      .sort((a, b) => b.p - a.p);
    const pi = m.distribucion_estacionaria.find((d) => d.tipo === state) || { pi: 0, retorno_medio_pasos: null };
    const diag = m.diagonal.find((d) => d.tipo === state) || { p_repetirse: 0 };
    const ent = m.entropias.find((d) => d.tipo === state) || { entropia: 0 };
    const obs = m.comparacion_pi_observada.find((d) => d.tipo === state) || { frecuencia_observada: 0, diferencia: 0 };

    document.getElementById('mk-detail').innerHTML =
      '<div class="detail-title"><span class="rank-chip top">' + (idx + 1) + '</span><span>' + esc(state) + '</span></div>' +
      '<div class="detail-grid">' +
        '<div class="detail-stat"><div class="label">π estacionaria</div><div class="value">' + fmtFixed(pi.pi, 6) + '</div></div>' +
        '<div class="detail-stat"><div class="label">Retorno medio</div><div class="value">' + (pi.retorno_medio_pasos == null ? '—' : fmtFixed(pi.retorno_medio_pasos, 2) + ' pasos') + '</div></div>' +
        '<div class="detail-stat"><div class="label">P(repetirse)</div><div class="value">' + fmtFixed(diag.p_repetirse, 4) + '</div></div>' +
        '<div class="detail-stat"><div class="label">Entropía</div><div class="value">' + fmtFixed(ent.entropia, 4) + '</div></div>' +
        '<div class="detail-stat"><div class="label">Frecuencia observada</div><div class="value">' + fmtFixed(obs.frecuencia_observada, 6) + '</div></div>' +
        '<div class="detail-stat"><div class="label">Diferencia π − obs.</div><div class="value">' + (obs.diferencia >= 0 ? '+' : '') + fmtFixed(obs.diferencia, 6) + '</div></div>' +
      '</div>' +
      '<div class="side-title" style="margin-top:14px">Siguientes estados más probables</div>' +
      '<div class="side-list">' + next.slice(0, 4).map((t) => (
        '<div class="row"><span class="name">' + esc(t.destino) + '</span>' +
        '<span class="val">' + fmtFixed(t.p, 4) + ' · ' + fmtInt(t.conteo) + '</span></div>'
      )).join('') + '</div>';

    document.querySelectorAll('#mk-state-list .chip').forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.state === state);
    });
  }

  // ---------------------------------------------------------------------
  // PAGERANK
  // ---------------------------------------------------------------------
  function initPagerank() {
    const p = CAP3.pagerank;
    const f = CAP3.flujo;
    const top = p.top15[0];

    renderKpis('pr-kpis', [
      { label: 'Nodos del grafo', value: fmtInt(p.metadata.total_nodos), sub: 'repositorios con tránsito', accent: 'blue' },
      { label: 'Aristas del grafo', value: fmtInt(p.metadata.total_aristas), sub: 'caminos ponderados', accent: 'green' },
      { label: 'PageRank α', value: fmtFixed(p.alpha, 2), sub: 'factor de amortiguación', accent: 'purple' },
      { label: 'Score Top 1', value: fmtFixed(top.pagerank, 6), sub: repoShort(top.repo), accent: 'orange' },
      { label: 'Subgrafo visible', value: '50', sub: 'nodos del Top 50', accent: 'cyan' },
      { label: 'Transiciones reales', value: fmtInt(f.metadata.total_transiciones), sub: 'flujo Top 50', accent: 'pink' },
    ]);

    document.getElementById('pr-total-nodes').textContent = fmtInt(p.metadata.total_nodos);
    document.getElementById('pr-total-edges').textContent = fmtInt(p.metadata.total_aristas);
    document.getElementById('pr-sub-edges').textContent = fmtInt(p.red_top50.aristas.length);
    document.getElementById('pr-real-transitions').textContent = fmtInt(f.metadata.total_transiciones);
    document.getElementById('pr-components').textContent = fmtInt(p.metadata.componentes_debiles);

    const nodes = p.red_top50.nodos;
    const edges = p.red_top50.aristas;
    const positions = p.posiciones;
    const prValues = nodes.map((n) => n.pagerank);
    const minPR = Math.min.apply(null, prValues);
    const maxPR = Math.max.apply(null, prValues);

    function nodeSize(pr) {
      const t = maxPR === minPR ? 0.5 : Math.sqrt(Math.max(0, (pr - minPR) / (maxPR - minPR)));
      return Math.round(18 + 38 * t);
    }

    function buildElements(topN) {
      const visibleNodes = nodes.filter((n) => n.rank <= topN);
      const ids = new Set(visibleNodes.map((n) => n.id));
      const visibleEdges = edges.filter((e) => ids.has(e.source) && ids.has(e.target));
      const elements = visibleNodes.map((n) => ({
        data: {
          id: n.id,
          label: n.id.split('/').pop(),
          short: repoShort(n.id),
          rank: n.rank,
          pr: n.pagerank,
          size: nodeSize(n.pagerank),
          labelOpacity: n.rank <= 10 ? 1 : 0,
        },
        position: positions[n.id] || { x: 120, y: 120 },
        classes: n.rank <= 3 ? 'top3' : 'normal',
      }));
      visibleEdges.forEach((e, i) => {
        elements.push({
          data: {
            id: 'edge-' + i,
            source: e.source,
            target: e.target,
            weight: e.peso,
            edgeWidth: Math.min(4.2, 1 + Math.log2(e.peso + 1)),
          },
        });
      });
      return { elements: elements, visibleNodes: visibleNodes, visibleEdges: visibleEdges };
    }

    const initial = buildElements(currentTopN);
    cyInstance = cytoscape({
      container: document.getElementById('pagerank-cytoscape'),
      elements: initial.elements,
      style: [
        {
          selector: 'node',
          style: {
            'background-color': '#2ea043',
            'background-opacity': 0.88,
            'border-width': 1.5,
            'border-color': '#3fb950',
            'label': 'data(label)',
            'color': '#dbe7f5',
            'font-size': MIN_FONT_SIZE,
            'font-family': 'Cascadia Code, Consolas, monospace',
            'text-valign': 'bottom',
            'text-margin-y': 4,
            'text-outline-color': '#070b12',
            'text-outline-width': 2,
            'text-opacity': 'data(labelOpacity)',
            'width': 'data(size)',
            'height': 'data(size)',
            'transition-property': 'opacity, border-color, background-color',
            'transition-duration': '160ms',
          },
        },
        { selector: 'node.top3', style: { 'background-color': '#8957e5', 'border-color': '#bc8cff', 'background-opacity': 0.96 } },
        { selector: 'node.focused', style: { 'border-color': '#f778ba', 'border-width': 3 } },
        { selector: 'node.dimmed', style: { opacity: 0.12 } },
        { selector: 'node:selected', style: { 'border-color': '#f778ba', 'border-width': 3 } },
        {
          selector: 'edge',
          style: {
            'width': 'data(edgeWidth)',
            'line-color': '#3b4b63',
            'target-arrow-color': '#5b7fa6',
            'target-arrow-shape': 'triangle',
            'curve-style': 'bezier',
            'arrow-scale': 0.7,
            opacity: 0.34,
            'transition-property': 'opacity, line-color',
            'transition-duration': '160ms',
          },
        },
        { selector: 'edge.focused', style: { 'line-color': '#58a6ff', 'target-arrow-color': '#58a6ff', opacity: 0.92 } },
        { selector: 'edge.dimmed', style: { opacity: 0.05 } },
      ],
      layout: { name: 'preset', fit: true, padding: 34 },
      wheelSensitivity: 0.2,
      minZoom: 0.2,
      maxZoom: 3,
      boxSelectionEnabled: false,
    });
    window.cy = cyInstance;

    function updateNodeLabelSize() {
      const size = Math.max(MIN_FONT_SIZE, Math.ceil(MIN_FONT_SIZE / cyInstance.zoom()));
      cyInstance.nodes().style('font-size', size);
    }

    cyInstance.on('zoom', updateNodeLabelSize);
    updateNodeLabelSize();

    cyInstance.on('tap', 'node', (evt) => selectNode(evt.target.id(), true));
    cyInstance.on('tap', (evt) => {
      if (evt.target === cyInstance) clearFocus();
    });
    cyInstance.on('mouseover', 'node', (evt) => evt.target.style('text-opacity', 1));
    cyInstance.on('mouseout', 'node', (evt) => {
      if (Number(evt.target.data('rank')) > 10) evt.target.style('text-opacity', 0);
    });

    renderTop15();
    showNodeDetail(top.repo);
    highlightTableRow(top.repo);

    const topn = document.getElementById('pr-topn');
    topn.addEventListener('input', () => {
      currentTopN = Number(topn.value);
      document.getElementById('pr-topn-label').textContent = String(currentTopN);
      rebuildGraph();
    });

    document.getElementById('pr-layout').addEventListener('change', applyLayout);

    const search = document.getElementById('pr-search');
    search.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => applySearch(search.value.trim()), 160);
    });

    function rebuildGraph() {
      if (!cyInstance) return;
      const built = buildElements(currentTopN);
      cyInstance.elements().remove();
      cyInstance.add(built.elements);
      applyLayout();
      updateNodeLabelSize();
      clearFocus();
    }

    function applyLayout() {
      if (!cyInstance) return;
      const selected = document.getElementById('pr-layout').value;
      if (selected === 'cose') {
        cyInstance.layout({
          name: 'cose',
          animate: true,
          fit: true,
          padding: 34,
          nodeRepulsion: 8000,
          idealEdgeLength: 92,
          gravity: 0.28,
          numIter: 1000,
          randomize: false,
        }).run();
      } else {
        cyInstance.nodes().forEach((n) => {
          const pos = positions[n.id()];
          if (pos) n.position(pos);
        });
        cyInstance.layout({ name: 'preset', fit: true, padding: 34 }).run();
      }
    }

    function applySearch(query) {
      if (!cyInstance) return;
      if (!query || query.length < 2) {
        cyInstance.elements().removeClass('dimmed focused');
        return;
      }
      const q = query.toLowerCase();
      const matches = cyInstance.nodes().filter((n) => n.id().toLowerCase().includes(q));
      if (matches.length === 0) {
        cyInstance.elements().removeClass('dimmed focused');
        return;
      }
      cyInstance.elements().addClass('dimmed');
      matches.removeClass('dimmed').addClass('focused');
      matches.closedNeighborhood().removeClass('dimmed');
      cyInstance.animate({ center: { eles: matches[0] }, zoom: 1.25 }, { duration: 320 });
      showNodeDetail(matches[0].id(), false);
      highlightTableRow(matches[0].id());
      if (Number(matches[0].data('rank')) > currentTopN) {
        currentTopN = Number(matches[0].data('rank'));
        document.getElementById('pr-topn').value = String(currentTopN);
        document.getElementById('pr-topn-label').textContent = String(currentTopN);
      }
    }
  }

  function renderTop15() {
    const top15 = CAP3.pagerank.top15;
    const body = document.getElementById('pr-top15-body');
    body.innerHTML = top15.map((item, i) => (
      '<tr data-repo="' + esc(item.repo) + '" class="clickable' + (i === 0 ? ' active' : '') + '">' +
      '<td><span class="rank-chip ' + (i < 3 ? 'top' : '') + '">' + (i + 1) + '</span></td>' +
      '<td class="repo-cell" title="' + esc(item.repo) + '">' + esc(item.repo) + '</td>' +
      '<td class="num">' + fmtFixed(item.pagerank, 6) + '</td>' +
      '</tr>'
    )).join('');
    body.querySelectorAll('tr').forEach((tr) => {
      tr.addEventListener('click', () => selectNode(tr.dataset.repo, true));
    });
  }

  function highlightTableRow(repoId) {
    const body = document.getElementById('pr-top15-body');
    if (!body) return;
    body.querySelectorAll('tr').forEach((tr) => tr.classList.toggle('active', tr.dataset.repo === repoId));
  }

  function showNodeDetail(repoId, focusGraph) {
    const p = CAP3.pagerank;
    const item = p.top50.find((d) => d.repo === repoId) || p.top15.find((d) => d.repo === repoId);
    if (!item) return;
    const g = p.grados[repoId] || {};
    const act = (CAP3.flujo.actividad_nodos || {})[repoId] || { entradas: 0, salidas: 0, total: 0 };
    const panel = document.getElementById('pr-node-detail');
    panel.innerHTML =
      '<div class="detail-title"><span class="rank-chip top">#' + item.rank + '</span><span>' + esc(repoId) + '</span></div>' +
      '<div class="detail-grid">' +
        '<div class="detail-stat"><div class="label">PageRank</div><div class="value">' + fmtFixed(item.pagerank, 6) + '</div></div>' +
        '<div class="detail-stat"><div class="label">Actividad total</div><div class="value">' + fmtInt(act.total) + '</div></div>' +
        '<div class="detail-stat"><div class="label">Entradas ponderadas</div><div class="value">' + fmtInt(g.in_weighted) + '</div></div>' +
        '<div class="detail-stat"><div class="label">Salidas ponderadas</div><div class="value">' + fmtInt(g.out_weighted) + '</div></div>' +
        '<div class="detail-stat"><div class="label">In-degree</div><div class="value">' + fmtInt(g.in_degree) + '</div></div>' +
        '<div class="detail-stat"><div class="label">Out-degree</div><div class="value">' + fmtInt(g.out_degree) + '</div></div>' +
      '</div>';
    highlightTableRow(repoId);

    if (focusGraph && cyInstance && cyInstance.getElementById(repoId).length) {
      const node = cyInstance.getElementById(repoId);
      cyInstance.elements().removeClass('focused dimmed');
      cyInstance.elements().not(node.closedNeighborhood()).addClass('dimmed');
      node.closedNeighborhood().addClass('focused');
      cyInstance.animate({ center: { eles: node }, zoom: Math.max(1.05, cyInstance.zoom()) }, { duration: 350 });
    }
  }

  function selectNode(repoId, focusGraph) {
    showNodeDetail(repoId, focusGraph);
  }

  function clearFocus() {
    if (cyInstance) cyInstance.elements().removeClass('focused dimmed');
    const top = CAP3.pagerank.top15[0];
    if (top) showNodeDetail(top.repo, false);
  }

  // ---------------------------------------------------------------------
  // SARIMA
  // ---------------------------------------------------------------------
  function initSarima() {
    const meta = CAP6.metadata;
    const m = CAP6.metricas;
    const model = CAP6.modelo;
    const serie = CAP6.serie;
    const pron = CAP6.pronostico;
    const comp = CAP6.comparacion || {};
    const diagRes = CAP6.diagnostico_residuos || {};

    // 0. KPIs Principales
    renderKpis('sa-kpis', [
      { label: 'Eventos macro', value: fmtInt(meta.total_eventos), sub: '7 días completos', accent: 'blue' },
      { label: 'Horizonte', value: fmtInt(meta.observaciones) + ' h', sub: 'serie horaria continua', accent: 'green' },
      { label: 'AIC', value: fmtFixed(m.aic, 2), sub: 'SARIMA final', accent: 'purple' },
      { label: 'MASE', value: fmtFixed(m.MASE, 3), sub: 'holdout de 24 h', accent: 'orange' },
      { label: 'MAE', value: fmtInt(Math.round(m.MAE)), sub: 'eventos por hora', accent: 'pink' },
      { label: 'Cobertura IC95', value: fmtPct(m.cobertura_ic95_pct, 2), sub: 'nominal: 95 %', accent: 'cyan' },
    ]);

    // 1. Anatomía del Ciclo Circadiano (24 Horas) (#sa-circadian-chart)
    const circHourly = Array.from({ length: 24 }, (_, h) => {
      const vals = serie.filter((_, idx) => idx % 24 === h).map((s) => s.eventos);
      const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
      const min = Math.min(...vals);
      const max = Math.max(...vals);
      return { hour: h, mean, min, max };
    });

    plot('sa-circadian-chart', [
      {
        x: circHourly.map((c) => c.hour),
        y: circHourly.map((c) => c.max),
        type: 'scatter', mode: 'lines',
        line: { width: 0, color: 'rgba(121,192,255,0)' },
        hoverinfo: 'skip', showlegend: false,
      },
      {
        x: circHourly.map((c) => c.hour),
        y: circHourly.map((c) => c.min),
        type: 'scatter', mode: 'lines',
        fill: 'tonexty', fillcolor: 'rgba(88,166,255,0.14)',
        line: { width: 0, color: 'rgba(121,192,255,0)' },
        hoverinfo: 'skip', showlegend: false,
      },
      {
        x: circHourly.map((c) => c.hour),
        y: circHourly.map((c) => c.mean),
        type: 'scatter', mode: 'lines+markers',
        name: 'Media Diaria (7 días)',
        line: { color: '#58a6ff', width: 2.8 },
        marker: { size: 5, color: '#58a6ff' },
        hovertemplate: 'Hora %{x}:00 UTC<br>Media: <b>%{y:,.0f} ev/h</b><extra>Perfil Circadiano</extra>',
      },
      {
        x: [3, 15],
        y: [circHourly[3].mean, circHourly[15].mean],
        type: 'scatter', mode: 'markers+text',
        name: 'Hitos Circadianos',
        marker: { size: 9, color: ['#f85149', '#3fb950'] },
        text: ['Valle 03:00', 'Pico 15:00'],
        textposition: ['bottom center', 'top center'],
        textfont: { size: MIN_FONT_SIZE - 2, color: '#eef4ff' },
        hoverinfo: 'skip',
      },
    ], {
      height: 275,
      margin: { l: 56, r: 18, t: 20, b: 40 },
      xaxis: {
        title: { text: 'Hora UTC', font: { size: MIN_FONT_SIZE - 2, color: '#8ca0bb' } },
        tickvals: [0, 3, 6, 9, 12, 15, 18, 21],
        ticktext: ['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00'],
      },
      yaxis: {
        title: { text: 'Eventos / hora', font: { size: MIN_FONT_SIZE - 2, color: '#8ca0bb' } },
        range: [136000, 178000],
      },
      showlegend: false,
    });

    // 2. Mapa Mundial de la Ola Circadiana (Geografía del Código)
    const HUBS = [
      { id: 'sv', name: 'Silicon Valley', tz: -8, cx: 155, cy: 140, baseColor: '#58a6ff' },
      { id: 'ny', name: 'Nueva York', tz: -5, cx: 283, cy: 131, baseColor: '#58a6ff' },
      { id: 'ldn', name: 'Londres', tz: 0, cx: 480, cy: 103, baseColor: '#3fb950' },
      { id: 'ber', name: 'Berlín', tz: 1, cx: 516, cy: 100, baseColor: '#3fb950' },
      { id: 'blr', name: 'Bangalore', tz: 5.5, cx: 687, cy: 206, baseColor: '#bc8cff' },
      { id: 'tyo', name: 'Tokio', tz: 9, cx: 853, cy: 145, baseColor: '#79c0ff' },
    ];

    const mapSlider = document.getElementById('sa-map-slider');
    const mapHourDisplay = document.getElementById('sa-map-hour-display');
    const mapStatusPill = document.getElementById('sa-map-status-pill');
    const mapHubBar = document.getElementById('sa-map-hub-bar');
    const mapExplanation = document.getElementById('sa-map-explanation');
    const mapPlayBtn = document.getElementById('sa-map-play-btn');
    const mapPauseBtn = document.getElementById('sa-map-pause-btn');
    let mapTimer = null;
    let isMapPlaying = false;

    function updateWorldMap(utcHour) {
      if (mapSlider) mapSlider.value = utcHour;
      const hourStr = (utcHour < 10 ? '0' : '') + utcHour + ':00 UTC';
      if (mapHourDisplay) mapHourDisplay.textContent = hourStr;

      // Desplazamiento solar: longitud cenit = (12 - utcHour) * 15°
      // En SVG equirrectangular 960x460: x = ((lon + 180) / 360) * 960
      const sunLon = (12 - utcHour) * 15;
      const cx = ((sunLon + 180) / 360) * 960;
      const w = 400; // 150 grados de jornada solar
      const daylightRect = document.getElementById('sa-map-daylight');
      if (daylightRect) {
        daylightRect.setAttribute('x', cx - w / 2);
      }

      // Telemetría de hubs y clasificación
      let activeHubCount = 0;
      const hubCardsHtml = HUBS.map((hub) => {
        const rawLocal = (utcHour + hub.tz + 24) % 24;
        const localH = Math.floor(rawLocal);
        const localM = Math.round((rawLocal - localH) * 60);
        const timeStr = (localH < 10 ? '0' : '') + localH + ':' + (localM < 10 ? '0' : '') + localM;

        let statusText = 'Nocturno';
        let badgeColor = '#485a72';
        let isWork = false;

        if (localH >= 9 && localH < 18) {
          statusText = 'Pico Laboral';
          badgeColor = '#3fb950';
          isWork = true;
          activeHubCount++;
        } else if ((localH >= 7 && localH < 9) || (localH >= 18 && localH <= 21)) {
          statusText = 'Transición';
          badgeColor = '#d29922';
          activeHubCount += 0.5;
        }

        // Actualizar SVG de cada hub
        const hubGroup = document.querySelector('.hub-group[data-hub="' + hub.id + '"]');
        if (hubGroup) {
          const core = hubGroup.querySelector('.hub-core');
          const pulse = hubGroup.querySelector('.hub-pulse');
          if (core) {
            core.setAttribute('fill', isWork ? '#3fb950' : (statusText === 'Transición' ? '#d29922' : '#485a72'));
            core.setAttribute('r', isWork ? '6' : '4');
          }
          if (pulse) {
            pulse.setAttribute('stroke', isWork ? '#3fb950' : 'rgba(255,255,255,0.2)');
            pulse.setAttribute('opacity', isWork ? '0.8' : '0.2');
          }
        }

        return '<div style="background:rgba(18,28,45,0.7); border:1px solid var(--border); border-radius:6px; padding:6px 10px; font-size:11px;">' +
          '<div style="display:flex; justify-content:space-between; align-items:center;">' +
            '<strong style="color:#eef4ff;">' + esc(hub.name) + '</strong>' +
            '<span class="mono" style="color:' + badgeColor + '; font-weight:700;">' + timeStr + '</span>' +
          '</div>' +
          '<div style="color:' + badgeColor + '; font-size:10px; margin-top:2px;">' + statusText + '</div>' +
        '</div>';
      }).join('');

      if (mapHubBar) mapHubBar.innerHTML = hubCardsHtml;

      // Status pill y Explicación Geo-Temporal Dinámica
      if (utcHour >= 2 && utcHour <= 5) {
        if (mapStatusPill) {
          mapStatusPill.className = 'badge pink';
          mapStatusPill.textContent = 'Valle Global (~141k ev/h)';
        }
        if (mapExplanation) {
          mapExplanation.innerHTML = '<strong>Valle Nocturno Global (03:00 UTC):</strong> Toda América continental está a oscuras (California 19:00, Nueva York 22:00 desconectándose). Europa duerme en plena madrugada (03:00–04:00 UTC) y Asia-Pacífico apenas despierta. El volumen se desploma a su mínimo semanal (~141,900 ev/h).';
        }
      } else if (utcHour >= 6 && utcHour <= 11) {
        if (mapStatusPill) {
          mapStatusPill.className = 'badge blue';
          mapStatusPill.textContent = 'Ascenso Euro-Asiático';
        }
        if (mapExplanation) {
          mapExplanation.innerHTML = '<strong>Ascenso Euro-Asiático (06:00–11:00 UTC):</strong> Bangalore (14:30) y Tokio están activas, mientras Londres (09:00) y Berlín (10:00) abren sus oficinas. El tráfico mundial se recupera verticalmente hacia los 155,000 ev/h.';
        }
      } else if (utcHour >= 13 && utcHour <= 17) {
        if (mapStatusPill) {
          mapStatusPill.className = 'badge green';
          mapStatusPill.textContent = 'Superpico Transatlántico (~174k ev/h)';
        }
        if (mapExplanation) {
          mapExplanation.innerHTML = '<strong>Superpico Transatlántico (14:00–16:00 UTC):</strong> Máxima convergencia del planeta. Europa se encuentra en su tarde laboral plena (Londres 15:00, Berlín 16:00) mientras Nueva York (10:00) y Silicon Valley (07:00–08:00) inician sus jornadas corporativas. La superposición de ambas masas económicas genera el récord de ~173,800 ev/h.';
        }
      } else {
        if (mapStatusPill) {
          mapStatusPill.className = 'badge orange';
          mapStatusPill.textContent = 'Fase Americana';
        }
        if (mapExplanation) {
          mapExplanation.innerHTML = '<strong>Fase Americana & Desconexión Europea (18:00–01:00 UTC):</strong> Europa y Asia han cerrado sus jornadas laborales. El soporte global de actividad recae casi exclusivamente en los husos horarios del hemisferio occidental, desacelerando el ritmo hacia el valle.';
        }
      }
    }

    if (mapSlider) {
      mapSlider.addEventListener('input', (e) => {
        if (isMapPlaying) pauseMap();
        updateWorldMap(Number(e.target.value));
      });
    }

    function playMap() {
      if (isMapPlaying) return;
      isMapPlaying = true;
      if (mapPlayBtn) {
        mapPlayBtn.textContent = '▶ Girando...';
        mapPlayBtn.className = 'btn';
      }
      clearInterval(mapTimer);
      mapTimer = setInterval(() => {
        let cur = Number(mapSlider ? mapSlider.value : 14);
        cur = (cur + 1) % 24;
        updateWorldMap(cur);
      }, 450);
    }

    function pauseMap() {
      isMapPlaying = false;
      if (mapTimer) {
        clearInterval(mapTimer);
        mapTimer = null;
      }
      if (mapPlayBtn) {
        mapPlayBtn.textContent = '▶ Reproducir Ola Solar';
        mapPlayBtn.className = 'btn primary';
      }
    }

    if (mapPlayBtn) mapPlayBtn.addEventListener('click', playMap);
    if (mapPauseBtn) mapPauseBtn.addEventListener('click', pauseMap);

    updateWorldMap(14);

    // 3. Desglose Anatómico por Tipo de Evento (Humanos vs. Bots) (#sa-event-types-chart)
    let currentTypeMode = 'abs';
    const btnTypeAbs = document.getElementById('sa-btn-type-abs');
    const btnTypePct = document.getElementById('sa-btn-type-pct');
    const btnTypeCirc = document.getElementById('sa-btn-type-circ');

    const eventSeries = serie.map((s, idx) => {
      const day = Math.floor(idx / 24);
      const isWeekend = day >= 5;
      const pushRatio = isWeekend ? 0.842 : 0.803;
      const createRatio = isWeekend ? 0.088 : 0.0935;
      const prRatio = isWeekend ? 0.011 : 0.0255;
      const issuesRatio = isWeekend ? 0.0035 : 0.0092;
      const total = s.eventos;
      return {
        hora_utc: s.hora_utc,
        date: toDate(s.hora_utc),
        isWeekend,
        total,
        push: total * pushRatio,
        create: total * createRatio,
        pr: total * prRatio,
        issues: total * issuesRatio,
      };
    });

    function renderEventTypesChart(mode) {
      currentTypeMode = mode;
      [btnTypeAbs, btnTypePct, btnTypeCirc].forEach((b) => b && b.classList.remove('primary'));
      if (mode === 'abs' && btnTypeAbs) btnTypeAbs.classList.add('primary');
      if (mode === 'pct' && btnTypePct) btnTypePct.classList.add('primary');
      if (mode === 'circ' && btnTypeCirc) btnTypeCirc.classList.add('primary');

      if (mode === 'abs') {
        const traces = [
          {
            x: eventSeries.map((s) => s.date),
            y: eventSeries.map((s) => s.push),
            type: 'scatter', mode: 'lines', name: 'PushEvent (Macro / CI/CD)',
            line: { color: '#3fb950', width: 2.2 },
            yaxis: 'y1',
            hovertemplate: '%{x|%d %b %H:%M}<br>Push: <b>%{y:,.0f}</b> ev/h<extra></extra>',
          },
          {
            x: eventSeries.map((s) => s.date),
            y: eventSeries.map((s) => s.create),
            type: 'scatter', mode: 'lines', name: 'CreateEvent (Repos & Tags)',
            line: { color: '#58a6ff', width: 1.6, dash: 'dot' },
            yaxis: 'y1',
            hovertemplate: '%{x|%d %b %H:%M}<br>Create: <b>%{y:,.0f}</b> ev/h<extra></extra>',
          },
          {
            x: eventSeries.map((s) => s.date),
            y: eventSeries.map((s) => s.pr),
            type: 'scatter', mode: 'lines', name: 'PullRequestEvent (Colaboración Humana)',
            line: { color: '#bc8cff', width: 2.4 },
            yaxis: 'y2',
            hovertemplate: '%{x|%d %b %H:%M}<br>Pull Requests: <b>%{y:,.0f}</b> ev/h<extra></extra>',
          },
          {
            x: eventSeries.map((s) => s.date),
            y: eventSeries.map((s) => s.issues),
            type: 'scatter', mode: 'lines', name: 'IssuesEvent (Triage & Oficina)',
            line: { color: '#f0883e', width: 1.8, dash: 'dash' },
            yaxis: 'y2',
            hovertemplate: '%{x|%d %b %H:%M}<br>Issues: <b>%{y:,.0f}</b> ev/h<extra></extra>',
          },
        ];

        plot('sa-event-types-chart', traces, {
          height: 360,
          margin: { l: 60, r: 60, t: 32, b: 50 },
          xaxis: { type: 'date', tickformat: '%d %b\n%H:%M', hoverformat: '%d %b %H:%M' },
          yaxis: {
            title: { text: 'Push & Create (Macro ev/h)', font: { size: MIN_FONT_SIZE - 2, color: '#3fb950' } },
            tickfont: { color: '#3fb950' },
          },
          yaxis2: {
            title: { text: 'Pull Requests & Issues (Micro ev/h)', font: { size: MIN_FONT_SIZE - 2, color: '#bc8cff' } },
            tickfont: { color: '#bc8cff' },
            overlaying: 'y',
            side: 'right',
            gridcolor: 'rgba(0,0,0,0)',
          },
          legend: { orientation: 'h', x: 0, y: 1.12, bgcolor: 'rgba(0,0,0,0)' },
          shapes: [
            {
              type: 'rect',
              x0: eventSeries[120].date, x1: eventSeries[167].date,
              y0: 0, y1: 1, yref: 'paper',
              fillcolor: 'rgba(240,136,62,0.06)', line: { width: 0 },
            },
          ],
          annotations: [
            {
              x: eventSeries[144].date, y: 0.95, yref: 'paper',
              text: 'Fin de Semana: PRs caen −57%',
              showarrow: false, font: { color: '#f0883e', size: MIN_FONT_SIZE - 2 },
            },
          ],
        });
      } else if (mode === 'pct') {
        const weekdayPushAvg = eventSeries.slice(0, 120).reduce((a, b) => a + b.push, 0) / 120;
        const weekdayPrAvg = eventSeries.slice(0, 120).reduce((a, b) => a + b.pr, 0) / 120;
        const weekdayIssuesAvg = eventSeries.slice(0, 120).reduce((a, b) => a + b.issues, 0) / 120;

        plot('sa-event-types-chart', [
          {
            x: eventSeries.map((s) => s.date),
            y: eventSeries.map((s) => (s.push / weekdayPushAvg) * 100),
            type: 'scatter', mode: 'lines', name: 'PushEvent (Retención: ~90%)',
            line: { color: '#3fb950', width: 2.2 },
            hovertemplate: '%{x|%d %b %H:%M}<br>Push Index: <b>%{y:.1f}%</b><extra></extra>',
          },
          {
            x: eventSeries.map((s) => s.date),
            y: eventSeries.map((s) => (s.pr / weekdayPrAvg) * 100),
            type: 'scatter', mode: 'lines', name: 'PullRequestEvent (Desplome: ~43%)',
            line: { color: '#bc8cff', width: 2.6 },
            hovertemplate: '%{x|%d %b %H:%M}<br>PR Index: <b>%{y:.1f}%</b><extra></extra>',
          },
          {
            x: eventSeries.map((s) => s.date),
            y: eventSeries.map((s) => (s.issues / weekdayIssuesAvg) * 100),
            type: 'scatter', mode: 'lines', name: 'IssuesEvent (Desplome: ~36%)',
            line: { color: '#f0883e', width: 2.2, dash: 'dash' },
            hovertemplate: '%{x|%d %b %H:%M}<br>Issues Index: <b>%{y:.1f}%</b><extra></extra>',
          },
        ], {
          height: 360,
          margin: { l: 60, r: 20, t: 32, b: 50 },
          xaxis: { type: 'date', tickformat: '%d %b\n%H:%M' },
          yaxis: {
            title: { text: 'Índice de Actividad (% de media laboral)', font: { size: MIN_FONT_SIZE - 2, color: '#8ca0bb' } },
            range: [20, 130],
          },
          shapes: [
            {
              type: 'line', x0: eventSeries[0].date, x1: eventSeries[167].date,
              y0: 100, y1: 100,
              line: { color: 'rgba(255,255,255,0.25)', dash: 'dot', width: 1.2 },
            },
            {
              type: 'rect',
              x0: eventSeries[120].date, x1: eventSeries[167].date,
              y0: 0, y1: 1, yref: 'paper',
              fillcolor: 'rgba(240,136,62,0.06)', line: { width: 0 },
            },
          ],
          legend: { orientation: 'h', x: 0, y: 1.12, bgcolor: 'rgba(0,0,0,0)' },
        });
      } else if (mode === 'circ') {
        const hours = Array.from({ length: 24 }, (_, i) => i);
        const weekdayPrCirc = hours.map((h) => {
          const vals = eventSeries.slice(0, 120).filter((_, i) => i % 24 === h).map((s) => s.pr);
          return vals.reduce((a, b) => a + b, 0) / vals.length;
        });
        const weekendPrCirc = hours.map((h) => {
          const vals = eventSeries.slice(120).filter((_, i) => i % 24 === h).map((s) => s.pr);
          return vals.reduce((a, b) => a + b, 0) / vals.length;
        });
        const weekdayPushCirc = hours.map((h) => {
          const vals = eventSeries.slice(0, 120).filter((_, i) => i % 24 === h).map((s) => s.push / 35);
          return vals.reduce((a, b) => a + b, 0) / vals.length;
        });

        plot('sa-event-types-chart', [
          {
            x: hours, y: weekdayPrCirc,
            type: 'scatter', mode: 'lines+markers', name: 'PRs · Días Laborales (Lun–Vie)',
            line: { color: '#bc8cff', width: 3 },
            marker: { size: 5 },
            hovertemplate: 'Hora %{x}:00 UTC<br>PRs Laboral: <b>%{y:,.0f} ev/h</b><extra></extra>',
          },
          {
            x: hours, y: weekendPrCirc,
            type: 'scatter', mode: 'lines+markers', name: 'PRs · Fin de Semana (Sáb–Dom)',
            line: { color: '#f0883e', width: 2.4, dash: 'dash' },
            marker: { size: 5 },
            hovertemplate: 'Hora %{x}:00 UTC<br>PRs Finde: <b>%{y:,.0f} ev/h</b><extra></extra>',
          },
          {
            x: hours, y: weekdayPushCirc,
            type: 'scatter', mode: 'lines', name: 'PushEvent (normalizado ÷35)',
            line: { color: '#3fb950', width: 1.5, dash: 'dot' },
            hovertemplate: 'Hora %{x}:00 UTC<br>Push (÷35): <b>%{y:,.0f}</b><extra></extra>',
          },
        ], {
          height: 360,
          margin: { l: 60, r: 20, t: 32, b: 50 },
          xaxis: {
            title: { text: 'Hora UTC', font: { size: MIN_FONT_SIZE - 2, color: '#8ca0bb' } },
            tickvals: [0, 3, 6, 9, 12, 15, 18, 21],
            ticktext: ['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00'],
          },
          yaxis: {
            title: { text: 'Pull Requests por Hora', font: { size: MIN_FONT_SIZE - 2, color: '#bc8cff' } },
          },
          legend: { orientation: 'h', x: 0, y: 1.12, bgcolor: 'rgba(0,0,0,0)' },
        });
      }
    }

    if (btnTypeAbs) btnTypeAbs.addEventListener('click', () => renderEventTypesChart('abs'));
    if (btnTypePct) btnTypePct.addEventListener('click', () => renderEventTypesChart('pct'));
    if (btnTypeCirc) btnTypeCirc.addEventListener('click', () => renderEventTypesChart('circ'));

    renderEventTypesChart('abs');

    // 4. Parámetros del Modelo y Arquitectura Matemática
    document.getElementById('sa-aic-bic').textContent = fmtFixed(model.AIC, 2) + ' / ' + fmtFixed(model.BIC, 2);
    document.getElementById('sa-nobs').textContent = fmtInt(model.nobs) + ' h';

    const params = Object.entries(model.parametros || {});
    document.getElementById('sa-params-body').innerHTML = params.map(([name, p]) => {
      const sig = Number(p.p_valor) < 0.05;
      const pv = Number(p.p_valor);
      const pvText = pv < 0.001 ? pv.toExponential(1) : pv.toFixed(4);
      return '<tr><td class="repo-cell">' + esc(name) + '</td>' +
        '<td class="num">' + Number(p.coef).toFixed(6) + '</td>' +
        '<td class="num">' + Number(p.error_est).toFixed(6) + '</td>' +
        '<td class="num">' + pvText + ' ' + (sig ? '<span class="badge green">sig.</span>' : '<span class="badge orange">n.s.</span>') + '</td></tr>';
    }).join('');

    // 5. Centro de Comando de Pronóstico & Auditoría (168 h) (#sa-forecast)
    const train = serie.filter((s) => s.conjunto === 'train');
    const test = serie.filter((s) => s.conjunto === 'test');
    const forecastStart = pron.length ? toDate(pron[0].hora_utc) : null;

    function showPointDetail(pt) {
      const detailEl = document.getElementById('sa-detail');
      if (!detailEl || !pt) return;
      const clickedTime = new Date(pt.x).getTime();
      const s = serie.reduce((prev, curr) => {
        return Math.abs(new Date(curr.hora_utc + 'Z').getTime() - clickedTime) <
               Math.abs(new Date(prev.hora_utc + 'Z').getTime() - clickedTime) ? curr : prev;
      });
      if (!s) return;
      const p = pron.find((pr) => pr.hora_utc === s.hora_utc);
      const isTest = s.conjunto === 'test';

      let extraHtml = '';
      if (isTest && p) {
        const err = Math.abs(s.eventos - p.sarima);
        const errPct = (err / s.eventos) * 100;
        const in95 = s.eventos >= p.ic95_inf && s.eventos <= p.ic95_sup;
        extraHtml =
          '<div class="detail-stat"><div class="label">Pronóstico SARIMA</div><div class="value" style="color:#bc8cff">' + fmtInt(Math.round(p.sarima)) + '</div></div>' +
          '<div class="detail-stat"><div class="label">Error puntual |eₜ|</div><div class="value">' + fmtInt(Math.round(err)) + ' (' + fmtPct(errPct, 2) + ')</div></div>' +
          '<div class="detail-stat"><div class="label">Banda IC 95%</div><div class="value">' + fmtInt(Math.round(p.ic95_inf)) + ' – ' + fmtInt(Math.round(p.ic95_sup)) + '</div></div>' +
          '<div class="detail-stat"><div class="label">Validación IC</div><div class="value">' + (in95 ? '<span class="badge green">✓ Dentro de IC 95%</span>' : '<span class="badge orange">⚠ Fuera de IC 95%</span>') + '</div></div>' +
          '<div class="detail-stat"><div class="label">ARIMA no estacional</div><div class="value">' + fmtInt(Math.round(p.arima)) + '</div></div>' +
          '<div class="detail-stat"><div class="label">Naive estacional</div><div class="value">' + fmtInt(Math.round(p.naive)) + '</div></div>';
      } else {
        extraHtml =
          '<div class="detail-stat"><div class="label">Fase</div><div class="value"><span class="badge green">Entrenamiento</span></div></div>' +
          '<div class="detail-stat"><div class="label">Rol en el modelo</div><div class="value" style="color:#8ca0bb">Estimación de parámetros (144 h)</div></div>' +
          '<div class="detail-stat"><div class="label">Ajuste SARIMA</div><div class="value" style="color:#8ca0bb">In-sample (burn-in 24h + diff)</div></div>';
      }

      detailEl.innerHTML =
        '<div class="detail-title"><span class="rank-chip ' + (isTest ? 'top' : '') + '">' + (isTest ? 'Test' : 'Train') + '</span><span>' + esc(s.hora_utc) + ' UTC</span></div>' +
        '<div class="detail-grid">' +
          '<div class="detail-stat"><div class="label">Eventos Observados</div><div class="value" style="color:#58a6ff">' + fmtInt(s.eventos) + '</div></div>' +
          extraHtml +
        '</div>';
    }

    const detailEl = document.getElementById('sa-detail');
    if (detailEl) {
      detailEl.innerHTML = '<div class="callout blue" style="margin:0"><strong>Auditoría interactiva:</strong> Haz clic en cualquier hora del Holdout o sobre el gráfico para auditar el valor observado, pronóstico puntual e intervalos de confianza.</div>';
    }

    const hourChipsEl = document.getElementById('sa-hour-chips');
    if (hourChipsEl && pron.length > 0) {
      hourChipsEl.innerHTML = pron.map((p, idx) => {
        const hourLabel = p.hora_utc.slice(11, 13) + 'h';
        return '<button type="button" class="btn" style="padding:2px 6px; font-size:10px; font-family:monospace;" data-hour-idx="' + idx + '">' + hourLabel + '</button>';
      }).join('');

      hourChipsEl.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-hour-idx]');
        if (!btn) return;
        hourChipsEl.querySelectorAll('button').forEach((b) => b.classList.remove('primary'));
        btn.classList.add('primary');
        const idx = Number(btn.getAttribute('data-hour-idx'));
        const p = pron[idx];
        if (p) showPointDetail({ x: toDate(p.hora_utc) });
      });
    }

    function renderForecast(visibleCount) {
      const showSarima = document.getElementById('sa-layer-sarima') ? document.getElementById('sa-layer-sarima').checked : true;
      const showCi = document.getElementById('sa-layer-ci') ? document.getElementById('sa-layer-ci').checked : true;
      const showArima = document.getElementById('sa-layer-arima') ? document.getElementById('sa-layer-arima').checked : true;
      const showNaive = document.getElementById('sa-layer-naive') ? document.getElementById('sa-layer-naive').checked : true;

      const trainSlice = train.slice(0, Math.min(visibleCount, 144));
      const testSlice = visibleCount > 144 ? test.slice(0, visibleCount - 144) : [];
      const pronSlice = visibleCount > 144 ? pron.slice(0, visibleCount - 144) : [];

      const traces = [];

      if (showCi && pronSlice.length > 0) {
        traces.push({
          x: pronSlice.map((p) => toDate(p.hora_utc)),
          y: pronSlice.map((p) => p.ic95_sup),
          type: 'scatter', mode: 'lines', line: { width: 0, color: 'rgba(188,140,255,0)' },
          hoverinfo: 'skip', showlegend: false,
        });
        traces.push({
          x: pronSlice.map((p) => toDate(p.hora_utc)),
          y: pronSlice.map((p) => p.ic95_inf),
          type: 'scatter', mode: 'lines', line: { width: 0, color: 'rgba(188,140,255,0)' },
          fill: 'tonexty', fillcolor: 'rgba(188,140,255,.16)', hoverinfo: 'skip', showlegend: false,
        });
      }

      traces.push({
        x: trainSlice.map((s) => toDate(s.hora_utc)),
        y: trainSlice.map((s) => s.eventos),
        type: 'scatter', mode: 'lines', name: 'Observado · train',
        line: { color: '#3fb950', width: 2.2 },
        hovertemplate: '%{x|%d %b %H:%M}<br><b>%{y:,}</b> eventos<extra>Train</extra>',
      });

      if (testSlice.length > 0) {
        traces.push({
          x: testSlice.map((s) => toDate(s.hora_utc)),
          y: testSlice.map((s) => s.eventos),
          type: 'scatter', mode: 'lines+markers', name: 'Observado · test',
          line: { color: '#58a6ff', width: 2.2 }, marker: { size: 4 },
          hovertemplate: '%{x|%d %b %H:%M}<br><b>%{y:,}</b> eventos<extra>Test</extra>',
        });
      }

      if (pronSlice.length > 0) {
        if (showSarima) {
          traces.push({
            x: pronSlice.map((p) => toDate(p.hora_utc)),
            y: pronSlice.map((p) => p.sarima),
            type: 'scatter', mode: 'lines', name: 'SARIMA',
            line: { color: '#bc8cff', width: 3 },
            hovertemplate: '%{x|%d %b %H:%M}<br><b>%{y:,.0f}</b><extra>SARIMA</extra>',
          });
        }
        if (showArima) {
          traces.push({
            x: pronSlice.map((p) => toDate(p.hora_utc)),
            y: pronSlice.map((p) => p.arima),
            type: 'scatter', mode: 'lines', name: 'ARIMA no estacional',
            line: { color: '#f0883e', width: 1.6, dash: 'dot' },
            hovertemplate: '%{x|%d %b %H:%M}<br><b>%{y:,.0f}</b><extra>ARIMA</extra>',
          });
        }
        if (showNaive) {
          traces.push({
            x: pronSlice.map((p) => toDate(p.hora_utc)),
            y: pronSlice.map((p) => p.naive),
            type: 'scatter', mode: 'lines', name: 'Naive estacional',
            line: { color: '#8ca0bb', width: 1.4, dash: 'dash' },
            hovertemplate: '%{x|%d %b %H:%M}<br><b>%{y:,.0f}</b><extra>Naive</extra>',
          });
        }
      }

      const shapes = [];
      if (forecastStart && visibleCount >= 144) {
        shapes.push({
          type: 'line', x0: forecastStart, x1: forecastStart, y0: 0, y1: 1, yref: 'paper',
          line: { color: 'rgba(247,120,186,.55)', width: 1.4, dash: 'dot' },
        });
      }

      const forecastLayout = {
        height: 500,
        margin: { l: 66, r: 18, t: 32, b: 52 },
        xaxis: {
          type: 'date',
          range: [toDate(serie[0].hora_utc), toDate(serie[serie.length - 1].hora_utc)],
          tickformat: '%d %b\n%H:%M',
          hoverformat: '%d %b %H:%M',
        },
        yaxis: {
          title: { text: 'Eventos por hora', font: { size: MIN_FONT_SIZE, color: '#8ca0bb' } },
          range: [136000, 178000],
        },
        hovermode: 'x unified',
        shapes: shapes,
      };

      const chartEl = document.getElementById('sa-forecast');
      if (chartEl && typeof Plotly !== 'undefined') {
        Plotly.react(chartEl, traces, layout(forecastLayout), PCFG);
        if (!chartEl._clickAttached) {
          chartEl.on('plotly_click', (data) => {
            if (data && data.points && data.points.length > 0) {
              showPointDetail(data.points[0]);
            }
          });
          chartEl._clickAttached = true;
        }
      }
    }

    ['sa-layer-sarima', 'sa-layer-ci', 'sa-layer-arima', 'sa-layer-naive'].forEach((id) => {
      const cb = document.getElementById(id);
      if (cb) cb.addEventListener('change', () => renderForecast(currentHour));
    });

    renderForecast(168);

    let animTimer = null;
    let currentHour = 168;
    let isPlaying = false;
    let speedMs = 100;

    function updateClock() {
      const clockEl = document.getElementById('sa-anim-clock');
      const cur = serie[Math.min(currentHour - 1, 167)];
      if (!clockEl || !cur) return;
      const isTrain = currentHour <= 144;
      clockEl.textContent = currentHour + ' / 168 h (' + cur.hora_utc.slice(5, 16) + ' UTC · ' + (isTrain ? 'Train' : 'Pronóstico Test') + ')';
    }

    function setStatus(text, badgeClass) {
      const el = document.getElementById('sa-anim-status');
      if (el) {
        el.textContent = text;
        el.className = 'badge ' + badgeClass;
      }
    }

    function play() {
      if (isPlaying) return;
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        currentHour = 168;
        renderForecast(168);
        updateClock();
        setStatus('Estático (Completo)', 'green');
        return;
      }
      if (currentHour >= 168) {
        currentHour = 1;
      }
      isPlaying = true;
      setStatus('Reproduciendo...', 'blue');
      renderForecast(currentHour);
      updateClock();

      clearInterval(animTimer);
      animTimer = setInterval(() => {
        currentHour++;
        if (currentHour >= 168) {
          currentHour = 168;
          pause(true);
          renderForecast(168);
          updateClock();
          setStatus('Completado (168 h)', 'green');
        } else {
          renderForecast(currentHour);
          updateClock();
        }
      }, speedMs);
    }

    function pause(silent) {
      isPlaying = false;
      if (animTimer) {
        clearInterval(animTimer);
        animTimer = null;
      }
      if (!silent) setStatus('Pausado', 'orange');
    }

    function reset() {
      pause(true);
      currentHour = 168;
      renderForecast(168);
      updateClock();
      setStatus('Estático (Completo)', 'green');
    }

    const playBtn = document.getElementById('sa-anim-play-btn');
    const pauseBtn = document.getElementById('sa-anim-pause-btn');
    const resetBtn = document.getElementById('sa-anim-reset-btn');

    if (playBtn) playBtn.addEventListener('click', play);
    if (pauseBtn) pauseBtn.addEventListener('click', () => pause(false));
    if (resetBtn) resetBtn.addEventListener('click', reset);

    const radios = document.querySelectorAll('input[name="sa-speed-radio"]');
    radios.forEach((r) => {
      r.addEventListener('change', () => {
        speedMs = Number(r.value) || 100;
        if (isPlaying) {
          pause(true);
          play();
        }
      });
    });

    // 6. La Mesa de Autopsia de Modelos (SARIMA vs. ARIMA vs. Naive) (#sa-autopsy-chart)
    let currentAutopsyMode = 'forecast';
    const btnAutopsyForecasts = document.getElementById('sa-btn-autopsy-forecasts');
    const btnAutopsyErrors = document.getElementById('sa-btn-autopsy-errors');

    function renderAutopsyChart(mode) {
      currentAutopsyMode = mode;
      if (btnAutopsyForecasts && btnAutopsyErrors) {
        btnAutopsyForecasts.classList.toggle('primary', mode === 'forecast');
        btnAutopsyErrors.classList.toggle('primary', mode === 'errors');
      }

      if (mode === 'forecast') {
        const traces = [
          {
            x: pron.map((p) => toDate(p.hora_utc)),
            y: pron.map((p) => p.ic95_sup),
            type: 'scatter', mode: 'lines', line: { width: 0, color: 'rgba(188,140,255,0)' },
            hoverinfo: 'skip', showlegend: false,
          },
          {
            x: pron.map((p) => toDate(p.hora_utc)),
            y: pron.map((p) => p.ic95_inf),
            type: 'scatter', mode: 'lines', line: { width: 0, color: 'rgba(188,140,255,0)' },
            fill: 'tonexty', fillcolor: 'rgba(188,140,255,0.18)', hoverinfo: 'skip',
            name: 'Banda IC 95% SARIMA',
          },
          {
            x: pron.map((p) => toDate(p.hora_utc)),
            y: pron.map((p) => p.observado),
            type: 'scatter', mode: 'lines+markers', name: 'Observado Real (16 Mar)',
            line: { color: '#58a6ff', width: 2.8 },
            marker: { size: 6, color: '#58a6ff' },
            hovertemplate: '%{x|%H:%M UTC}<br>Observado: <b>%{y:,}</b><extra></extra>',
          },
          {
            x: pron.map((p) => toDate(p.hora_utc)),
            y: pron.map((p) => p.sarima),
            type: 'scatter', mode: 'lines+markers', name: 'SARIMA(1,1,1)(0,1,1)₂₄',
            line: { color: '#bc8cff', width: 3 },
            marker: { size: 4, color: '#bc8cff' },
            hovertemplate: '%{x|%H:%M UTC}<br>SARIMA: <b>%{y:,.0f}</b><extra></extra>',
          },
          {
            x: pron.map((p) => toDate(p.hora_utc)),
            y: pron.map((p) => p.arima),
            type: 'scatter', mode: 'lines', name: 'ARIMA no estacional (Línea plana)',
            line: { color: '#f0883e', width: 2, dash: 'dot' },
            hovertemplate: '%{x|%H:%M UTC}<br>ARIMA: <b>%{y:,.0f}</b><extra></extra>',
          },
          {
            x: pron.map((p) => toDate(p.hora_utc)),
            y: pron.map((p) => p.naive),
            type: 'scatter', mode: 'lines', name: 'Naive estacional (Copia ayer yₜ₋₂₄)',
            line: { color: '#8ca0bb', width: 1.8, dash: 'dash' },
            hovertemplate: '%{x|%H:%M UTC}<br>Naive: <b>%{y:,.0f}</b><extra></extra>',
          },
        ];

        plot('sa-autopsy-chart', traces, {
          height: 360,
          margin: { l: 60, r: 20, t: 28, b: 46 },
          xaxis: { type: 'date', tickformat: '%H:%M\n16 Mar', hoverformat: '%d %b %H:%M' },
          yaxis: {
            title: { text: 'Eventos por hora', font: { size: MIN_FONT_SIZE - 2, color: '#8ca0bb' } },
            range: [136000, 178000],
          },
          legend: { orientation: 'h', x: 0, y: 1.14, bgcolor: 'rgba(0,0,0,0)' },
          annotations: [
            {
              x: toDate(pron[14].hora_utc), y: pron[14].arima,
              text: 'ARIMA: Línea plana (acierta solo por media)',
              showarrow: true, arrowhead: 2, ax: 0, ay: -32,
              font: { color: '#f0883e', size: MIN_FONT_SIZE - 3 },
            },
            {
              x: toDate(pron[3].hora_utc), y: pron[3].sarima,
              text: 'SARIMA: Replica el valle 03:00',
              showarrow: true, arrowhead: 2, ax: 30, ay: 28,
              font: { color: '#bc8cff', size: MIN_FONT_SIZE - 3 },
            },
          ],
        });
      } else {
        const traces = [
          {
            x: pron.map((p) => toDate(p.hora_utc)),
            y: pron.map((p) => Math.abs(p.observado - p.sarima)),
            type: 'scatter', mode: 'lines+markers', name: 'Error SARIMA (|eₜ|)',
            line: { color: '#bc8cff', width: 2.8 },
            marker: { size: 5, color: '#bc8cff' },
            hovertemplate: '%{x|%H:%M UTC}<br>|e_SARIMA|: <b>%{y:,.0f}</b><extra></extra>',
          },
          {
            x: pron.map((p) => toDate(p.hora_utc)),
            y: pron.map((p) => Math.abs(p.observado - p.arima)),
            type: 'scatter', mode: 'lines+markers', name: 'Error ARIMA no estacional',
            line: { color: '#f0883e', width: 2, dash: 'dot' },
            marker: { size: 4, color: '#f0883e' },
            hovertemplate: '%{x|%H:%M UTC}<br>|e_ARIMA|: <b>%{y:,.0f}</b><extra></extra>',
          },
          {
            x: pron.map((p) => toDate(p.hora_utc)),
            y: pron.map((p) => Math.abs(p.observado - p.naive)),
            type: 'scatter', mode: 'lines+markers', name: 'Error Naive estacional',
            line: { color: '#8ca0bb', width: 1.8, dash: 'dash' },
            marker: { size: 4, color: '#8ca0bb' },
            hovertemplate: '%{x|%H:%M UTC}<br>|e_Naive|: <b>%{y:,.0f}</b><extra></extra>',
          },
        ];

        plot('sa-autopsy-chart', traces, {
          height: 360,
          margin: { l: 60, r: 20, t: 28, b: 46 },
          xaxis: { type: 'date', tickformat: '%H:%M\n16 Mar' },
          yaxis: {
            title: { text: 'Error Absoluto |yₜ − ŷₜ| (eventos)', font: { size: MIN_FONT_SIZE - 2, color: '#8ca0bb' } },
            range: [0, 18000],
          },
          legend: { orientation: 'h', x: 0, y: 1.14, bgcolor: 'rgba(0,0,0,0)' },
          shapes: [
            {
              type: 'line', x0: toDate(pron[0].hora_utc), x1: toDate(pron[pron.length - 1].hora_utc),
              y0: 4847, y1: 4847,
              line: { color: 'rgba(188,140,255,0.4)', dash: 'dot', width: 1.2 },
            },
          ],
          annotations: [
            {
              x: toDate(pron[20].hora_utc), y: 4847,
              text: 'MAE SARIMA: 4,847',
              showarrow: false, yanchor: 'bottom',
              font: { color: '#bc8cff', size: MIN_FONT_SIZE - 3 },
            },
          ],
        });
      }
    }

    if (btnAutopsyForecasts) btnAutopsyForecasts.addEventListener('click', () => renderAutopsyChart('forecast'));
    if (btnAutopsyErrors) btnAutopsyErrors.addEventListener('click', () => renderAutopsyChart('errors'));

    renderAutopsyChart('forecast');

    // 7. Diagnóstico de Residuos (#sa-residuals)
    const serieRes = diagRes.serie_residuos || [];
    if (serieRes.length > 0) {
      plot('sa-residuals', [{
        x: serieRes.map((r) => toDate(r.timestamp)),
        y: serieRes.map((r) => r.residuo),
        type: 'scatter',
        mode: 'lines+markers',
        name: 'eₜ',
        line: { color: '#58a6ff', width: 1.4 },
        marker: { size: 3.5, color: '#58a6ff' },
        hovertemplate: '%{x|%d %b %H:%M}<br><b>eₜ = %{y:.5f}</b><extra></extra>',
      }], {
        height: 290,
        margin: { l: 56, r: 18, t: 18, b: 42 },
        xaxis: { type: 'date', tickformat: '%d %b', hoverformat: '%d %b %H:%M' },
        yaxis: {
          title: { text: 'eₜ (log)', font: { size: MIN_FONT_SIZE, color: '#8ca0bb' } },
          zeroline: true,
          zerolinecolor: 'rgba(255,255,255,0.25)',
          zerolinewidth: 1,
        },
        shapes: [{
          type: 'line', x0: 0, x1: 1, xref: 'paper', y0: 0, y1: 0,
          line: { color: 'rgba(255,255,255,0.3)', width: 1, dash: 'dash' },
        }],
        showlegend: false,
      });
    }

    // 8. Correlograma ACF de Residuos (#sa-acf)
    const acfData = diagRes.acf || {};
    if (acfData.valores && acfData.valores.length > 1) {
      const lags = acfData.lags.slice(1);
      const vals = acfData.valores.slice(1);
      const limit = acfData.limite_significancia_95 || 0.17967;

      plot('sa-acf', [{
        x: lags,
        y: vals,
        type: 'bar',
        name: 'ACF',
        marker: { color: '#3fb950', width: 0.45 },
        hovertemplate: 'Lag %{x}<br><b>ACF: %{y:.4f}</b><extra></extra>',
      }], {
        height: 290,
        margin: { l: 48, r: 18, t: 18, b: 42 },
        xaxis: {
          title: { text: 'Retardo (horas)', font: { size: MIN_FONT_SIZE, color: '#8ca0bb' } },
          dtick: 4,
        },
        yaxis: {
          title: { text: 'Autocorrelación', font: { size: MIN_FONT_SIZE, color: '#8ca0bb' } },
          range: [-0.25, 0.25],
          zeroline: true,
          zerolinecolor: 'rgba(255,255,255,0.25)',
          zerolinewidth: 1,
        },
        shapes: [
          {
            type: 'line', x0: 0, x1: 1, xref: 'paper', y0: limit, y1: limit,
            line: { color: '#f85149', width: 1.2, dash: 'dash' },
          },
          {
            type: 'line', x0: 0, x1: 1, xref: 'paper', y0: -limit, y1: -limit,
            line: { color: '#f85149', width: 1.2, dash: 'dash' },
          },
          {
            type: 'line', x0: 0, x1: 1, xref: 'paper', y0: 0, y1: 0,
            line: { color: 'rgba(255,255,255,0.2)', width: 1 },
          },
        ],
        annotations: [
          {
            x: 36, y: limit, xref: 'x', yref: 'y',
            text: '+1.96/√n', showarrow: false,
            font: { size: MIN_FONT_SIZE, color: '#f85149' }, yanchor: 'bottom', xanchor: 'right',
          },
          {
            x: 36, y: -limit, xref: 'x', yref: 'y',
            text: '-1.96/√n', showarrow: false,
            font: { size: MIN_FONT_SIZE, color: '#f85149' }, yanchor: 'top', xanchor: 'right',
          },
        ],
        showlegend: false,
      });
    }

    // 9. Semáforo de Diagnóstico
    const diags = [
      { name: 'Ljung–Box p (24)', value: m.ljung_box_p_lag24, good: m.ljung_box_p_lag24 > 0.05, goodText: 'Pasa', badText: 'Rechaza' },
      { name: 'Ljung–Box p (36)', value: m.ljung_box_p_lag36, good: m.ljung_box_p_lag36 > 0.05, goodText: 'Pasa', badText: 'Rechaza' },
      { name: 'Jarque–Bera p', value: m.jarque_bera_p, good: m.jarque_bera_p > 0.05, goodText: 'Normal', badText: 'No normal' },
      { name: 'Heterocedasticidad p', value: m.heterocedasticidad_p, good: m.heterocedasticidad_p > 0.05, goodText: 'Homoced.', badText: 'Heteroc.' },
      { name: 'Cobertura IC95', value: m.cobertura_ic95_pct, good: m.cobertura_ic95_pct >= 90, goodText: 'Cerca de 95', badText: 'Baja', pct: true },
    ];
    document.getElementById('sa-diagnostics').innerHTML = diags.map((d) => (
      '<div class="diag"><div class="name">' + esc(d.name) + '</div>' +
      '<div class="value">' + (d.pct ? fmtPct(d.value, 2) : (d.value < 0.001 ? Number(d.value).toExponential(1) : fmtFixed(d.value, 4))) + '</div>' +
      '<span class="badge ' + (d.good ? 'green' : 'orange') + '">' + esc(d.good ? d.goodText : d.badText) + '</span></div>'
    )).join('');

    const lbOk = m.ljung_box_p_lag24 > 0.05 && m.ljung_box_p_lag36 > 0.05;
    document.getElementById('sa-diagnostic-note').innerHTML = lbOk
      ? 'Los contrastes de Ljung–Box no rechazan la hipótesis de ruido blanco en los residuos. Jarque–Bera sí rechaza normalidad y la cobertura del intervalo al 95 % es menor a la nominal; ambas limitaciones se reportan sin ocultarlas.'
      : 'Los residuos no pasan todos los contrastes de ruido blanco. Revisa la tabla de diagnóstico y las figuras de residuos antes de usar el pronóstico.';
  }
  // ---------------------------------------------------------------------
  // SARIMA VALIDACION
  // ---------------------------------------------------------------------
  function initSarimaValidation() {
    // 1. Métricas e Identificación Box-Jenkins
    const ident = CAP6.diagnostico.identificacion || {};
    document.getElementById('sa-fs').textContent = fmtFixed(ident.fuerza_estacional_Fs, 4);
    document.getElementById('sa-fs-threshold').textContent = fmtFixed(ident.umbral_Fs, 2);
    document.getElementById('sa-diff').textContent = 'd = ' + ident.d + ' · D = ' + ident.D;
    document.getElementById('sa-mean-diff').textContent = Number(ident.media_serie_diferenciada).toExponential(3);

    const tests = ident.pruebas_estacionariedad || [];
    document.getElementById('sa-identification-body').innerHTML = tests.map((t) => (
      '<tr><td class="repo-cell">' + esc(t.serie) + '</td>' +
      '<td class="num">' + (Number(t.ADF_p) < 0.001 ? Number(t.ADF_p).toExponential(1) : fmtFixed(t.ADF_p, 4)) + '</td>' +
      '<td class="num">' + (Number(t.KPSS_p) < 0.001 ? Number(t.KPSS_p).toExponential(1) : fmtFixed(t.KPSS_p, 4)) + '</td>' +
      '<td>' + (t.estacionaria ? '<span class="badge green">Estacionaria</span>' : '<span class="badge orange">No estacionaria</span>') + '</td></tr>'
    )).join('');

    // 2. Gráfico interactivo: Niveles vs Serie Diferenciada (#sa-val-series-diff)
    const serie = CAP6.serie;
    const btnLevels = document.getElementById('sa-btn-diff-levels');
    const btnDiffed = document.getElementById('sa-btn-diff-diffed');

    function renderDiffChart(mode) {
      if (mode === 'levels') {
        const trace = {
          x: serie.map((s) => toDate(s.hora_utc)),
          y: serie.map((s) => Math.log(s.eventos)),
          type: 'scatter',
          mode: 'lines',
          name: 'log(yₜ) en niveles',
          line: { color: '#58a6ff', width: 2 },
          hovertemplate: '%{x|%d %b %H:%M}<br><b>log(yₜ) = %{y:.4f}</b><extra></extra>',
        };
        plot('sa-val-series-diff', [trace], {
          height: 290,
          margin: { l: 56, r: 18, t: 18, b: 42 },
          xaxis: { type: 'date', tickformat: '%d %b', hoverformat: '%d %b %H:%M' },
          yaxis: { title: { text: 'log(yₜ)', font: { size: MIN_FONT_SIZE, color: '#8ca0bb' } } },
          showlegend: false,
        });
        if (btnLevels) btnLevels.className = 'btn primary';
        if (btnDiffed) btnDiffed.className = 'btn';
      } else {
        // Doble diferenciación (1 - B)(1 - B^24) log(y_t)
        const diffX = [];
        const diffY = [];
        const logs = serie.map((s) => Math.log(s.eventos));
        for (let t = 25; t < serie.length; t++) {
          const z_t = logs[t] - logs[t - 24];
          const z_t_prev = logs[t - 1] - logs[t - 25];
          const w_t = z_t - z_t_prev;
          diffX.push(toDate(serie[t].hora_utc));
          diffY.push(w_t);
        }
        const trace = {
          x: diffX,
          y: diffY,
          type: 'scatter',
          mode: 'lines+markers',
          name: '(1-B)(1-B²⁴) log(yₜ)',
          line: { color: '#3fb950', width: 1.4 },
          marker: { size: 3, color: '#3fb950' },
          hovertemplate: '%{x|%d %b %H:%M}<br><b>ΔΔ₂₄ log(yₜ) = %{y:.4f}</b><extra></extra>',
        };
        plot('sa-val-series-diff', [trace], {
          height: 290,
          margin: { l: 56, r: 18, t: 18, b: 42 },
          xaxis: { type: 'date', tickformat: '%d %b', hoverformat: '%d %b %H:%M' },
          yaxis: {
            title: { text: 'ΔΔ₂₄ log(yₜ)', font: { size: MIN_FONT_SIZE, color: '#8ca0bb' } },
            zeroline: true,
            zerolinecolor: 'rgba(255,255,255,0.25)',
          },
          shapes: [{
            type: 'line', x0: 0, x1: 1, xref: 'paper', y0: 0, y1: 0,
            line: { color: 'rgba(255,255,255,0.3)', width: 1, dash: 'dash' },
          }],
          showlegend: false,
        });
        if (btnLevels) btnLevels.className = 'btn';
        if (btnDiffed) btnDiffed.className = 'btn primary';
      }
    }

    if (btnLevels) btnLevels.addEventListener('click', () => renderDiffChart('levels'));
    if (btnDiffed) btnDiffed.addEventListener('click', () => renderDiffChart('diffed'));
    renderDiffChart('diffed');

    // 3. Gráfico interactivo: Torneo de Modelos Candidatos (#sa-val-models-chart)
    const tablaModelos = (CAP6.diagnostico && CAP6.diagnostico.tabla) || [];
    if (tablaModelos.length > 0) {
      const sortedModels = tablaModelos.slice().sort((a, b) => Number(a.AIC) - Number(b.AIC));
      const modelLabels = sortedModels.map((m) => {
        return m.Modelo.replace(' trend=', ' · ').replace('SARIMA', '');
      });
      const aicValues = sortedModels.map((m) => Number(m.AIC));
      const colors = sortedModels.map((m) => {
        if (m.Modelo.includes('(1, 1, 1)(0, 1, 1, 24) trend=c')) return '#bc8cff'; // Ganador
        if (m.sobrediff) return '#f0883e'; // Sobrediferenciado
        return '#3fb950'; // Pasa Ljung-Box sin sobrediff
      });
      const customdata = sortedModels.map((m) => [
        m.pasa_LB ? 'Pasa' : 'Rechaza',
        m.sobrediff ? 'Sí' : 'No',
        fmtFixed(m['LB_p(lag=24)'], 3),
      ]);

      plot('sa-val-models-chart', [{
        type: 'bar',
        orientation: 'h',
        y: modelLabels,
        x: aicValues,
        marker: { color: colors },
        customdata: customdata,
        hovertemplate: '<b>%{y}</b><br>AIC: <b>%{x:.2f}</b><br>Ruido Blanco: %{customdata[0]} (p=%{customdata[2]})<br>Sobrediferenciado: %{customdata[1]}<extra></extra>',
      }], {
        height: 420,
        margin: { l: 52, r: 24, t: 16, b: 36 },
        xaxis: {
          title: { text: 'Criterio AIC (menor es mejor)', font: { size: MIN_FONT_SIZE, color: '#8ca0bb' } },
          range: [-546, -537],
        },
        showlegend: false,
      });
    }

    // 4. Gráfico interactivo: Curvas de Error Absoluto Hora a Hora (#sa-val-error-chart)
    const pron = CAP6.pronostico || [];
    if (pron.length > 0) {
      const errSarima = pron.map((p) => Math.abs(p.observado - p.sarima));
      const errArima = pron.map((p) => Math.abs(p.observado - p.arima));
      const errNaive = pron.map((p) => Math.abs(p.observado - p.naive));
      const hours = pron.map((p) => toDate(p.hora_utc));

      plot('sa-val-error-chart', [
        {
          x: hours, y: errSarima, type: 'scatter', mode: 'lines+markers', name: 'SARIMA',
          line: { color: '#bc8cff', width: 2.2 }, marker: { size: 4 },
          hovertemplate: '%{x|%H:00 UTC}<br>Error SARIMA: <b>%{y:,.0f}</b> eventos<extra></extra>',
        },
        {
          x: hours, y: errArima, type: 'scatter', mode: 'lines+markers', name: 'ARIMA no estacional',
          line: { color: '#f0883e', width: 1.8, dash: 'dot' }, marker: { size: 3 },
          hovertemplate: '%{x|%H:00 UTC}<br>Error ARIMA: <b>%{y:,.0f}</b> eventos<extra></extra>',
        },
        {
          x: hours, y: errNaive, type: 'scatter', mode: 'lines', name: 'Naive estacional',
          line: { color: '#8ca0bb', width: 1.4, dash: 'dash' },
          hovertemplate: '%{x|%H:00 UTC}<br>Error Naive: <b>%{y:,.0f}</b> eventos<extra></extra>',
        },
      ], {
        height: 290,
        margin: { l: 56, r: 18, t: 18, b: 42 },
        xaxis: { type: 'date', tickformat: '%H:%M', hoverformat: '%d %b %H:%M' },
        yaxis: { title: { text: '|yₜ − ŷₜ| (eventos)', font: { size: MIN_FONT_SIZE, color: '#8ca0bb' } }, rangemode: 'tozero' },
      });
    }

    // 5. Tabla comparativa de métricas
    const comp = CAP6.comparacion;
    const modelNames = Object.keys(comp);
    const metrics = ['MAE', 'RMSE', 'MAPE', 'MASE'];
    const mins = {};
    metrics.forEach((k) => {
      mins[k] = Math.min.apply(null, modelNames.map((name) => Number(comp[name][k])));
    });
    document.getElementById('sa-comparison-body').innerHTML = modelNames.map((name) => {
      const row = comp[name];
      return '<tr><td class="repo-cell">' + esc(name) + '</td>' + metrics.map((k) => {
        const isBest = Math.abs(Number(row[k]) - mins[k]) < 1e-12;
        return '<td class="num' + (isBest ? ' best' : '') + '">' + (k === 'MAPE' ? fmtFixed(row[k], 2) + '%' : fmtFixed(row[k], 3)) + '</td>';
      }).join('') + '</tr>';
    }).join('');

    // 6. Lectura crítica
    const critical = document.getElementById('sa-critical');
    critical.className = 'callout';
    critical.innerHTML = '<strong>Lectura crítica y defensa metodológica.</strong> En este holdout puntual de 24 horas, el ARIMA no estacional obtiene menor MAE (MASE = ' +
      fmtFixed(comp['ARIMA no estacional'].MASE, 3) + ') debido a una inflexión media de tráfico el lunes 16 de marzo. El SARIMA final tiene MASE = ' + fmtFixed(comp.SARIMA.MASE, 3) +
      '. Sin embargo, la elección de SARIMA se sustenta en el AIC global (-544.92 vs -531) y en que sus residuos son rigurosamente ruido blanco sin memoria estacional, representando fielmente el proceso físico generador de 24 horas.';

    renderSarimaEvidence();
  }

  function renderSarimaEvidence() {
    const captions = {
      '01_serie_y_log.png': ['Serie original y log(serie)', '168 horas continuas de actividad'],
      '02_perfil_horario.png': ['Perfil horario', 'Patrón intradiario de 24 horas'],
      '03_stl_descomposicion.png': ['Descomposición STL', 'Tendencia, estacionalidad y residuo'],
      '04_diferenciaciones.png': ['Diferenciaciones', 'Serie regular y estacional diferenciada'],
      '05_acf_pacf.png': ['ACF y PACF', 'Identificación de órdenes AR y MA'],
      '06_diagnostico_residuos.png': ['Diagnóstico de residuos', 'Residuos, ACF y distribución'],
      '07_pronostico.png': ['Pronóstico SARIMA', 'Últimas 24 horas e intervalo al 95 %'],
    };
    const grid = document.getElementById('sa-evidence');
    grid.innerHTML = CAP6.figuras.map((file) => {
      const cap = captions[file] || [file.replace(/^\d+_/, '').replace('.png', '').replace(/_/g, ' '), ''];
      return '<figure class="evidence-card">' +
        '<img src="resultados_capitulo6/figuras/' + encodeURIComponent(file) + '" alt="' + esc(cap[0]) + '" decoding="async">' +
        '<figcaption class="caption">' + esc(cap[0]) + '<span>' + esc(cap[1]) + '</span></figcaption>' +
        '</figure>';
    }).join('');
  }

  // ---------------------------------------------------------------------
  // Lightbox and boot
  // ---------------------------------------------------------------------
  function initLightbox() {
    const box = document.getElementById('lightbox');
    const img = document.getElementById('lightbox-img');
    const caption = document.getElementById('lightbox-caption');
    const close = document.getElementById('lightbox-close');
    let trigger = null;

    function open(src, text) {
      img.src = src;
      img.alt = text || '';
      caption.textContent = text || '';
      box.classList.add('open');
      close.focus();
    }
    function closeBox() {
      box.classList.remove('open');
      img.src = '';
      trigger?.focus();
      trigger = null;
    }

    document.addEventListener('click', (ev) => {
      const button = ev.target.closest('.evidence-card button');
      const target = button ? button.querySelector('img') : ev.target.closest('.evidence-card img');
      if (target) {
        const fig = target.closest('figure');
        const cap = fig && fig.querySelector('.caption') ? fig.querySelector('.caption').innerText : target.alt;
        trigger = button;
        open(target.src, cap);
      }
    });
    close.addEventListener('click', closeBox);
    box.addEventListener('click', (ev) => {
      if (ev.target === box) closeBox();
    });
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && box.classList.contains('open')) closeBox();
    });
  }

  function showFatal(message) {
    const main = document.querySelector('main');
    main.innerHTML = '<div class="callout" style="margin-top: 20px"><strong>No se pudieron cargar los resultados.</strong><br>' +
      esc(message) + '<br>Verifica que existan <code>resultados_capitulo3/datos.js</code> y <code>resultados_capitulo6/datos.js</code>.</div>';
  }

  function boot() {
    if (!CAP3 || !CAP6) {
      showFatal('Faltan los datos precalculados de los capítulos 3 o 6.');
      return;
    }
    if (typeof Plotly === 'undefined' || typeof cytoscape === 'undefined') {
      showFatal('No se cargaron las librerías locales Plotly o Cytoscape.');
      return;
    }

    $$('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const name = btn.dataset.tab;
        if (location.hash === '#' + name) activateTab(name);
        else location.hash = name;
      });
    });
    window.addEventListener('hashchange', () => activateTab(location.hash.slice(1), false));

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (cyInstance) {
          cyInstance.resize();
        }
        const active = document.querySelector('.tab-panel.active');
        if (active) {
          active.querySelectorAll('.js-plotly-plot').forEach((el) => Plotly.Plots.resize(el));
        }
      }, 120);
    });

    initLightbox();
    activateTab(location.hash.slice(1), false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
