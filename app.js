/* ============================================
   Simulador del Volado — Motor de Simulación
   v5: Corrida paso a paso con diálogo intermedio
   ============================================ */

(function () {
  'use strict';

  // ─── CONSTANTES ───────────────────────────────────
  const CAPITAL_INICIAL = 30;
  const APUESTA_BASE = 10;
  const META_GANANCIA = 60;
  const TOTAL_CORRIDAS = 100;

  // ─── NOMBRES ──────────────────────────────────────
  const STRATEGY_NAMES = {
    1: '🎯 Apuesta Fija',
    2: '🔥 Martingala',
    3: '⚖️ Mixta'
  };

  // ─── GENERADOR CONGRUENCIAL LINEAL (LCG) ─────────
  // Usamos Date.now() como semilla combinándolo para mayor variabilidad
  let semilla = Date.now() % 2147483647;

  function generarNumeroLCG() {
    const m = 2147483647; // 2^31 - 1
    const a = 1103515245; // multiplicador
    const c = 12345;      // incremento
    
    semilla = (a * semilla + c) % m;
    return semilla / m;
  }

  // ─── ESTADO ───────────────────────────────────────
  let state = {
    estrategia: null,
    corridaNum: 0,
    corridasGanadas: 0,
    corridasPerdidas: 0,
    resultadosCorridas: [],
    simulacionActiva: false,

    // Estado dentro de la corrida actual
    corridaEnCurso: false,
    capital: CAPITAL_INICIAL,
    apuestaActual: APUESTA_BASE,
    lanzamiento: 0,
    historialCapitalCorrida: [CAPITAL_INICIAL],
    detalleLanzamientosCorrida: []
  };

  // ─── DOM REFERENCES ───────────────────────────────
  const $ = id => document.getElementById(id);

  const $menuSection = $('menu-section');
  const $simSection = $('sim-section');
  const $resultsSection = $('results-section');

  const $strategyBtns = document.querySelectorAll('.strategy-btn');
  const $startBtn = $('start-btn');
  const $strategyBadge = $('current-strategy-badge');

  // Global stats
  const $displayCorrida = $('display-corrida');
  const $displayGanadas = $('display-ganadas');
  const $displayPerdidas = $('display-perdidas');
  const $displayPromedio = $('display-promedio');

  // Inner corrida stats
  const $corridaInner = $('corrida-inner');
  const $displayLanzamiento = $('display-lanzamiento');
  const $displayCapital = $('display-capital');
  const $displayApuesta = $('display-apuesta');

  const $coin = $('coin');
  const $coinResult = $('coin-result');
  const $messageBar = $('message-bar');

  const $actionButtons = $('action-buttons');
  const $btnLanzar = $('btn-lanzar');
  const $btnAuto = $('btn-auto');
  const $btnAbandon = $('btn-abandon');
  const $btnRestart = $('btn-restart');
  const $btnExport = $('btn-export');

  // Dialog
  const $corridaEndDialog = $('corrida-end-dialog');
  const $corridaEndMessage = $('corrida-end-message');
  const $corridaEndInfo = $('corrida-end-info');
  const $btnContinue = $('btn-continue');
  const $btnAutoRemaining = $('btn-auto-remaining');
  const $btnStop = $('btn-stop');

  const $historyLog = $('history-log');
  const $chartCanvas = $('chart-canvas');
  const $chartCanvasFinal = $('chart-canvas-final');

  // Results
  const $resRounds = $('res-rounds');
  const $resWins = $('res-wins');
  const $resLosses = $('res-losses');
  const $resCapital = $('res-capital');
  const $resProbWin = $('res-prob-win');
  const $resProbLoss = $('res-prob-loss');
  const $resultVerdict = $('result-verdict');

  const $statGanadas = $('stat-ganadas');
  const $statPerdidas = $('stat-perdidas');

  // ─── EVENT LISTENERS ──────────────────────────────
  $strategyBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      $strategyBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.estrategia = parseInt(btn.dataset.strategy);
      $startBtn.disabled = false;
    });
  });

  $startBtn.addEventListener('click', iniciarSimulacion);
  
  $btnLanzar.addEventListener('click', () => ejecutarLanzamiento(true));
  $btnAuto.addEventListener('click', ejecutarAutomatic);
  $btnAbandon.addEventListener('click', finalizarSimulacion);

  $btnContinue.addEventListener('click', iniciarSiguienteCorrida);
  $btnAutoRemaining.addEventListener('click', ejecutarAutomatic);
  $btnStop.addEventListener('click', finalizarSimulacion);

  $btnRestart.addEventListener('click', reiniciar);
  $btnExport.addEventListener('click', exportarExcel);

  // ─── INICIAR SIMULACIÓN ───────────────────────────
  function iniciarSimulacion() {
    if (!state.estrategia) return;

    state.corridaNum = 0;
    state.corridasGanadas = 0;
    state.corridasPerdidas = 0;
    state.resultadosCorridas = [];
    state.simulacionActiva = true;

    $strategyBadge.textContent = STRATEGY_NAMES[state.estrategia];
    $historyLog.innerHTML = '';
    $messageBar.className = 'message-bar';
    $messageBar.textContent = '';
    $coin.className = 'coin';

    $menuSection.classList.add('section-hidden');
    $resultsSection.classList.remove('visible');
    $resultsSection.style.display = 'none';
    $simSection.classList.add('visible');

    iniciarSiguienteCorrida();
  }

  // ─── INICIAR SIGUIENTE CORRIDA ─────────────────────
  function iniciarSiguienteCorrida() {
    if (state.corridaNum >= TOTAL_CORRIDAS) {
      finalizarSimulacion();
      return;
    }

    state.corridaNum++;
    state.corridaEnCurso = true;
    
    // Reset estado de la corrida
    state.capital = CAPITAL_INICIAL;
    state.apuestaActual = APUESTA_BASE;
    state.lanzamiento = 0;
    state.historialCapitalCorrida = [CAPITAL_INICIAL];
    state.detalleLanzamientosCorrida = [];

    actualizarStatsGlobales();
    resetCorridaInner();
    ocultarDialogoFin();

    $coinResult.className = 'coin-result visible';
    $coinResult.textContent = `▶ Corrida #${state.corridaNum} | Lanza la moneda`;
    $corridaInner.classList.add('visible');
    
    habilitarBotonesLanzamiento(true);
    drawChart($chartCanvas, state.historialCapitalCorrida);
  }

  // ─── EJECUTAR UN LANZAMIENTO (PASO A PASO) ─────────
  async function ejecutarLanzamiento(animate = true) {
    if (!state.corridaEnCurso) return;

    habilitarBotonesLanzamiento(false);
    state.lanzamiento++;
    const capitalAntes = state.capital;

    // Calcular apuesta
    const apuesta = calcularApuesta();
    const apuestaReal = Math.min(apuesta, state.capital);
    state.apuestaActual = apuestaReal;

    // Lanzar moneda usando Método Congruencial Lineal
    const numAleatorio = generarNumeroLCG();
    const resultado = numAleatorio < 0.5 ? 'cara' : 'sello';
    const gano = resultado === 'cara';

    // Actualizar capital
    if (gano) {
      state.capital += apuestaReal;
    } else {
      state.capital -= apuestaReal;
    }

    state.historialCapitalCorrida.push(state.capital);
    state.detalleLanzamientosCorrida.push({
      num: state.lanzamiento,
      numAleatorio: numAleatorio,
      resultado: resultado,
      apuesta: apuestaReal,
      gano: gano,
      capitalAntes: capitalAntes,
      capitalDespues: state.capital
    });

    if (animate) {
      $coinResult.textContent = gano ? '¡Ganaste el lanzamiento!' : 'Perdiste el lanzamiento';
      $coinResult.className = 'coin-result visible ' + (gano ? 'win' : 'lose');
      actualizarCorridaInner();
      animarMonedaRapido(resultado);
      drawChart($chartCanvas, state.historialCapitalCorrida);
      await sleep(250); // Dar tiempo a ver el resultado del lanzamiento
    }

    // Comprobar fin de corrida
    if (state.capital <= 0 || state.capital >= META_GANANCIA) {
      await procesarFinCorrida(animate);
    } else {
      if (animate) {
        $coinResult.className = 'coin-result visible';
        $coinResult.textContent = `Siguiente apuesta: $${Math.min(calcularApuesta(), state.capital)}`;
        habilitarBotonesLanzamiento(true);
      }
    }
  }

  // ─── PROCESAR FIN DE CORRIDA ───────────────────────
  async function procesarFinCorrida(animate = true) {
    state.corridaEnCurso = false;
    const corridaGanada = state.capital >= META_GANANCIA;
    
    if (corridaGanada) {
      state.corridasGanadas++;
    } else {
      state.corridasPerdidas++;
    }

    // Save final corrida result
    state.resultadosCorridas.push({
      corridaNum: state.corridaNum,
      lanzamientos: state.lanzamiento,
      capitalFinal: state.capital,
      gano: corridaGanada,
      detalleLanzamientos: [...state.detalleLanzamientosCorrida],
      historialCapital: [...state.historialCapitalCorrida]
    });

    actualizarStatsGlobales();
    agregarCorridaHistorial(state.corridaNum, state.lanzamiento, state.capital, corridaGanada);
    drawChart($chartCanvas, state.historialCapitalCorrida);

    if (animate) {
      $coinResult.className = 'coin-result visible ' + (corridaGanada ? 'win' : 'lose');
      $coinResult.textContent = corridaGanada
        ? `🏆 Corrida #${state.corridaNum}: ¡GANÓ! Capital $${state.capital} en ${state.lanzamiento} lanzamientos`
        : `💀 Corrida #${state.corridaNum}: PERDIÓ en ${state.lanzamiento} lanzamientos`;

      if (corridaGanada) {
        $statGanadas.classList.add('pulse-green');
        setTimeout(() => $statGanadas.classList.remove('pulse-green'), 700);
      } else {
        $statPerdidas.classList.add('pulse-red');
        setTimeout(() => $statPerdidas.classList.remove('pulse-red'), 700);
      }
      
      await sleep(1000);
      mostrarDialogoFin(corridaGanada);
    }
  }

  // ─── CALCULAR APUESTA ─────────────────────────────
  function calcularApuesta() {
    if (!state.corridaEnCurso) return APUESTA_BASE;
    if (state.detalleLanzamientosCorrida.length === 0) return APUESTA_BASE;

    const lastFlip = state.detalleLanzamientosCorrida[state.detalleLanzamientosCorrida.length - 1];

    switch (state.estrategia) {
      case 1: // Apuesta Fija
        return APUESTA_BASE;

      case 2: // Martingala
        if (!lastFlip.gano) {
          return lastFlip.apuesta * 2;
        }
        return lastFlip.apuesta;

      case 3: // Mixta
        if (!lastFlip.gano) {
          return lastFlip.apuesta * 2;
        }
        return APUESTA_BASE;

      default:
        return APUESTA_BASE;
    }
  }

  // ─── UI: DIÁLOGO DE FIN DE CORRIDA ────────────────
  function mostrarDialogoFin(gano) {
    if (state.corridaNum >= TOTAL_CORRIDAS) {
      // Era la última corrida
      finalizarSimulacion();
      return;
    }

    $actionButtons.style.display = 'none';
    
    $corridaEndMessage.textContent = gano 
      ? `¡Corrida ${state.corridaNum} completada con ÉXITO!`
      : `Corrida ${state.corridaNum} terminada SIN CAPITAL.`;
    
    $corridaEndMessage.style.color = gano ? 'var(--green)' : 'var(--red)';
    $corridaEndInfo.textContent = `Corridas realizadas: ${state.corridaNum} / ${TOTAL_CORRIDAS}`;
    
    $corridaEndDialog.classList.add('visible');
  }

  function ocultarDialogoFin() {
    $corridaEndDialog.classList.remove('visible');
    $actionButtons.style.display = 'flex';
  }

  // ─── ANIMAR MONEDA RÁPIDO ─────────────────────────
  function animarMonedaRapido(resultado) {
    $coin.classList.remove('flipping', 'flipping-sello', 'show-sello');
    void $coin.offsetWidth;

    if (resultado === 'sello') {
      $coin.classList.add('quick-flip-sello');
      setTimeout(() => {
        $coin.classList.remove('quick-flip-sello');
        $coin.classList.add('show-sello');
      }, 120);
    } else {
      $coin.classList.add('quick-flip');
      setTimeout(() => {
        $coin.classList.remove('quick-flip');
        $coin.classList.remove('show-sello');
      }, 120);
    }
  }

  // ─── EJECUTAR AUTOMÁTICO ──────────────────────────
  async function ejecutarAutomatic() {
    if (!state.simulacionActiva) return;
    ocultarDialogoFin();
    habilitarBotonesLanzamiento(false);
    $btnAuto.disabled = true;

    $coinResult.className = 'coin-result visible';
    $coinResult.textContent = '⚡ Ejecutando corridas restantes automáticamente...';

    await sleep(200);

    // Correr hasta llegar al final de total corridas
    while (state.corridaNum <= TOTAL_CORRIDAS && state.simulacionActiva) {
      if (!state.corridaEnCurso) {
        if (state.corridaNum >= TOTAL_CORRIDAS) break;
        
        // Iniciar una nueva silenciada
        state.corridaNum++;
        state.corridaEnCurso = true;
        state.capital = CAPITAL_INICIAL;
        state.apuestaActual = APUESTA_BASE;
        state.lanzamiento = 0;
        state.historialCapitalCorrida = [CAPITAL_INICIAL];
        state.detalleLanzamientosCorrida = [];
      }

      // Procesar rápido todos los lanzamientos de la corrida actual
      while (state.corridaEnCurso && state.simulacionActiva) {
        await ejecutarLanzamiento(false);
      }

      // Actualizar stats visuales cada 5 corridas para dar sensación de progreso
      if (state.corridaNum % 5 === 0) {
        actualizarStatsGlobales();
        $coinResult.textContent = `⚡ Ejecutando... Corrida ${state.corridaNum} / ${TOTAL_CORRIDAS}`;
        await sleep(20);
      }
    }

    if (state.corridaNum >= TOTAL_CORRIDAS) {
      finalizarSimulacion();
    }
  }

  // ─── FINALIZAR SIMULACIÓN ─────────────────────────
  function finalizarSimulacion() {
    state.simulacionActiva = false;
    state.corridaEnCurso = false;

    // Si abandanó, contabilizamos las corridas que haya hecho, que puede ser < TOTAL_CORRIDAS
    const totalCorridasRealizadas = state.resultadosCorridas.length;
    
    const capitalPromedio = totalCorridasRealizadas > 0
      ? (state.resultadosCorridas.reduce((sum, c) => sum + c.capitalFinal, 0) / totalCorridasRealizadas).toFixed(1)
      : '0';

    $resRounds.textContent = totalCorridasRealizadas;
    $resWins.textContent = state.corridasGanadas;
    $resLosses.textContent = state.corridasPerdidas;
    $resCapital.textContent = `$${capitalPromedio}`;

    const probWin = totalCorridasRealizadas > 0 ? ((state.corridasGanadas / totalCorridasRealizadas) * 100).toFixed(1) : '0.0';
    const probLoss = totalCorridasRealizadas > 0 ? ((state.corridasPerdidas / totalCorridasRealizadas) * 100).toFixed(1) : '0.0';
    $resProbWin.textContent = `${probWin}%`;
    $resProbLoss.textContent = `${probLoss}%`;

    // Veredicto
    if (totalCorridasRealizadas === 0) {
      $resultVerdict.className = 'result-verdict result-verdict--neutral';
      $resultVerdict.textContent = `Simulación abandonada sin completar ninguna corrida.`;
    } else if (state.corridasGanadas > state.corridasPerdidas) {
      $resultVerdict.className = 'result-verdict result-verdict--won';
      $resultVerdict.textContent = `🏆 Estrategia FAVORABLE — ${state.corridasGanadas} ganadas, ${state.corridasPerdidas} perdidas`;
    } else if (state.corridasPerdidas > state.corridasGanadas) {
      $resultVerdict.className = 'result-verdict result-verdict--lost';
      $resultVerdict.textContent = `💀 Estrategia DESFAVORABLE — ${state.corridasPerdidas} perdidas, ${state.corridasGanadas} ganadas`;
    } else {
      $resultVerdict.className = 'result-verdict result-verdict--neutral';
      $resultVerdict.textContent = `📊 Resultado NEUTRAL — ${state.corridasGanadas} ganadas, ${state.corridasPerdidas} perdidas`;
    }

    $simSection.classList.remove('visible');
    $resultsSection.style.display = 'block';
    $resultsSection.classList.add('visible');

    if (totalCorridasRealizadas > 0) {
      setTimeout(() => {
        drawChartFinal($chartCanvasFinal, state.resultadosCorridas);
      }, 100);
    }
  }

  // ─── REINICIAR ────────────────────────────────────
  function reiniciar() {
    $resultsSection.classList.remove('visible');
    $resultsSection.style.display = 'none';
    $menuSection.classList.remove('section-hidden');

    $strategyBtns.forEach(b => b.classList.remove('active'));
    $startBtn.disabled = true;
    state.estrategia = null;
    state.simulacionActiva = false;
  }

  // ─── ACTUALIZAR STATS GLOBALES ────────────────────
  function actualizarStatsGlobales() {
    $displayCorrida.textContent = `${state.corridaNum} / ${TOTAL_CORRIDAS}`;
    $displayGanadas.textContent = state.corridasGanadas;
    $displayPerdidas.textContent = state.corridasPerdidas;

    if (state.resultadosCorridas.length > 0) {
      const avg = (state.resultadosCorridas.reduce((s, c) => s + c.capitalFinal, 0) / state.resultadosCorridas.length).toFixed(0);
      $displayPromedio.textContent = `$${avg}`;
    } else {
      $displayPromedio.textContent = '--';
    }
  }

  // ─── ACTUALIZAR INNER CORRIDA ─────────────────────
  function actualizarCorridaInner() {
    $displayLanzamiento.textContent = state.lanzamiento;
    $displayCapital.textContent = `$${state.capital}`;
    $displayApuesta.textContent = `$${state.apuestaActual}`;
  }

  function resetCorridaInner() {
    $displayLanzamiento.textContent = '0';
    $displayCapital.textContent = `$${CAPITAL_INICIAL}`;
    $displayApuesta.textContent = `$${APUESTA_BASE}`;
  }

  // ─── AGREGAR CORRIDA AL HISTORIAL ─────────────────
  function agregarCorridaHistorial(corridaNum, lanzamientos, capitalFinal, gano) {
    const entry = document.createElement('div');
    entry.className = 'history-entry';

    entry.innerHTML = `
      <span class="history-entry__round">#${corridaNum}</span>
      <span class="history-entry__flips">${lanzamientos} lanz.</span>
      <span class="history-entry__outcome ${gano ? 'win' : 'lose'}">
        ${gano ? '✓ Ganó' : '✗ Perdió'}
      </span>
      <span class="history-entry__capital ${gano ? 'up' : 'down'}">$${capitalFinal}</span>
    `;

    $historyLog.insertBefore(entry, $historyLog.firstChild);
  }

  // ─── HABILITAR/DESHABILITAR BOTONES ───────────────
  function habilitarBotonesLanzamiento(enabled) {
    $btnLanzar.disabled = !enabled;
    $btnAuto.disabled = !enabled;
    $btnAbandon.disabled = !enabled;
  }

  // ─── DRAW CHART (evolución del capital en una corrida) ───
  function drawChart(canvas, data) {
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentElement.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;

    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, w, h);

    const padding = { top: 20, right: 20, bottom: 30, left: 45 };
    const chartW = w - padding.left - padding.right;
    const chartH = h - padding.top - padding.bottom;

    const maxVal = Math.max(META_GANANCIA + 10, ...data);
    const minVal = 0;
    const range = maxVal - minVal;

    function xPos(i) {
      return padding.left + (i / Math.max(data.length - 1, 1)) * chartW;
    }
    function yPos(val) {
      return padding.top + chartH - ((val - minVal) / range) * chartH;
    }

    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].forEach(v => {
      if (v > maxVal) return;
      const y = yPos(v);
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(w - padding.right, y);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.font = '10px Inter, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(v, padding.left - 8, y + 3);
    });

    // Meta line (60)
    ctx.strokeStyle = 'rgba(0, 214, 143, 0.3)';
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding.left, yPos(META_GANANCIA));
    ctx.lineTo(w - padding.right, yPos(META_GANANCIA));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(0, 214, 143, 0.5)';
    ctx.font = '9px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Meta ≥60', w - padding.right - 50, yPos(META_GANANCIA) - 5);

    // Start line (30)
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.2)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(padding.left, yPos(CAPITAL_INICIAL));
    ctx.lineTo(w - padding.right, yPos(CAPITAL_INICIAL));
    ctx.stroke();
    ctx.setLineDash([]);

    // Zero line
    ctx.strokeStyle = 'rgba(255, 77, 106, 0.2)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(padding.left, yPos(0));
    ctx.lineTo(w - padding.right, yPos(0));
    ctx.stroke();
    ctx.setLineDash([]);

    if (data.length < 2) return;

    // Gradient fill
    const gradient = ctx.createLinearGradient(0, yPos(maxVal), 0, yPos(0));
    gradient.addColorStop(0, 'rgba(212, 175, 55, 0.15)');
    gradient.addColorStop(1, 'rgba(212, 175, 55, 0.0)');

    ctx.beginPath();
    ctx.moveTo(xPos(0), yPos(data[0]));
    for (let i = 1; i < data.length; i++) ctx.lineTo(xPos(i), yPos(data[i]));
    ctx.lineTo(xPos(data.length - 1), yPos(0));
    ctx.lineTo(xPos(0), yPos(0));
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    // Line
    ctx.beginPath();
    ctx.moveTo(xPos(0), yPos(data[0]));
    for (let i = 1; i < data.length; i++) ctx.lineTo(xPos(i), yPos(data[i]));
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();

    // End dot
    const lastI = data.length - 1;
    const lastVal = data[lastI];
    const dotColor = lastVal >= META_GANANCIA ? '#00d68f' : lastVal <= 0 ? '#ff4d6a' : '#d4af37';
    ctx.beginPath();
    ctx.arc(xPos(lastI), yPos(lastVal), 5, 0, Math.PI * 2);
    ctx.fillStyle = dotColor;
    ctx.fill();
    ctx.fillStyle = dotColor;
    ctx.font = 'bold 11px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`$${lastVal}`, xPos(lastI), yPos(lastVal) - 12);

    // X labels
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.font = '9px Inter, sans-serif';
    ctx.textAlign = 'center';
    const xLabels = Math.min(10, data.length);
    for (let i = 0; i < xLabels; i++) {
      const idx = Math.round((i / (xLabels - 1)) * (data.length - 1));
      ctx.fillText(idx, xPos(idx), h - 8);
    }
  }

  // ─── DRAW CHART FINAL (capital final por corrida) ──
  function drawChartFinal(canvas, corridas) {
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentElement.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;

    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const padding = { top: 25, right: 20, bottom: 35, left: 45 };
    const chartW = w - padding.left - padding.right;
    const chartH = h - padding.top - padding.bottom;

    const maxVal = Math.max(META_GANANCIA + 10, ...corridas.map(c => c.capitalFinal));
    const range = maxVal;

    function xPos(i) {
      return padding.left + ((i + 0.5) / Math.max(corridas.length, 1)) * chartW;
    }
    function yPos(val) {
      return padding.top + chartH - (val / range) * chartH;
    }

    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    [0, 10, 20, 30, 40, 50, 60, 70].forEach(v => {
      if (v > maxVal) return;
      const y = yPos(v);
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(w - padding.right, y);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.font = '10px Inter, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(v, padding.left - 8, y + 3);
    });

    // Meta line
    ctx.strokeStyle = 'rgba(0, 214, 143, 0.3)';
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(padding.left, yPos(META_GANANCIA));
    ctx.lineTo(w - padding.right, yPos(META_GANANCIA));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(0, 214, 143, 0.5)';
    ctx.font = '9px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Meta ≥60', w - padding.right - 50, yPos(META_GANANCIA) - 5);

    // Zero line
    ctx.strokeStyle = 'rgba(255, 77, 106, 0.2)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(padding.left, yPos(0));
    ctx.lineTo(w - padding.right, yPos(0));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255, 77, 106, 0.4)';
    ctx.font = '9px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Capital = 0', w - padding.right - 55, yPos(0) + 12);

    // Draw bars for each corrida
    const barWidth = Math.max(2, (chartW / Math.max(corridas.length, 1)) * 0.6);

    corridas.forEach((c, i) => {
      const x = xPos(i) - barWidth / 2;
      const barH = (c.capitalFinal / range) * chartH;
      const y = padding.top + chartH - barH;

      // Bar color
      if (c.gano) {
        ctx.fillStyle = 'rgba(0, 214, 143, 0.6)';
      } else {
        ctx.fillStyle = 'rgba(255, 77, 106, 0.6)';
      }

      ctx.beginPath();
      ctx.roundRect(x, y, barWidth, barH, [2, 2, 0, 0]);
      ctx.fill();

      // Dot on top
      ctx.beginPath();
      ctx.arc(xPos(i), y, Math.min(3, barWidth / 2), 0, Math.PI * 2);
      ctx.fillStyle = c.gano ? '#00d68f' : '#ff4d6a';
      ctx.fill();
    });

    // X axis labels
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.font = '9px Inter, sans-serif';
    ctx.textAlign = 'center';
    const labelStep = Math.max(1, Math.floor(corridas.length / 10));
    for (let i = 0; i < corridas.length; i += labelStep) {
      ctx.fillText(i + 1, xPos(i), h - 8);
    }
  }

  // ─── EXPORTAR A EXCEL ─────────────────────────────
  function exportarExcel() {
    if (typeof XLSX === 'undefined') {
      alert('Error: No se pudo cargar la librería de Excel.');
      return;
    }

    const wb = XLSX.utils.book_new();
    const estrategiaNombre = { 1: 'Apuesta Fija', 2: 'Martingala', 3: 'Mixta' };

    // === Hoja 1: Resumen por Corrida ===
    const resumenCorridasData = [
      ['Corrida', 'Lanzamientos', 'Capital Final', 'Resultado']
    ];
    state.resultadosCorridas.forEach(c => {
      resumenCorridasData.push([
        c.corridaNum,
        c.lanzamientos,
        c.capitalFinal,
        c.gano ? 'Ganó (Meta alcanzada)' : 'Perdió (Capital agotado)'
      ]);
    });
    const wsResumenCorridas = XLSX.utils.aoa_to_sheet(resumenCorridasData);
    wsResumenCorridas['!cols'] = [{ wch: 10 }, { wch: 14 }, { wch: 14 }, { wch: 28 }];
    XLSX.utils.book_append_sheet(wb, wsResumenCorridas, 'Resumen Corridas');

    // === Hoja 2: Detalle Lanzamientos ===
    const detalleData = [
      ['Corrida', 'Lanzamiento', 'Número Aleatorio', '< 0.5 = Cara', 'Resultado', 'Apuesta', 'Ganó/Perdió', 'Capital Antes', 'Capital Después']
    ];
    state.resultadosCorridas.forEach(c => {
      c.detalleLanzamientos.forEach(l => {
        detalleData.push([
          c.corridaNum,
          l.num,
          l.numAleatorio,
          l.numAleatorio < 0.5 ? 'Sí (Cara)' : 'No (Sello)',
          l.resultado.charAt(0).toUpperCase() + l.resultado.slice(1),
          l.apuesta,
          l.gano ? 'Ganó' : 'Perdió',
          l.capitalAntes,
          l.capitalDespues
        ]);
      });
    });
    const wsDetalle = XLSX.utils.aoa_to_sheet(detalleData);
    wsDetalle['!cols'] = [
      { wch: 10 }, { wch: 12 }, { wch: 20 }, { wch: 16 },
      { wch: 12 }, { wch: 10 }, { wch: 12 }, { wch: 15 }, { wch: 16 }
    ];
    XLSX.utils.book_append_sheet(wb, wsDetalle, 'Detalle Lanzamientos');

    // === Hoja 3: Resumen General ===
    const totalCorridasRealizadas = state.resultadosCorridas.length;
    const capitalPromedio = totalCorridasRealizadas > 0
      ? (state.resultadosCorridas.reduce((s, c) => s + c.capitalFinal, 0) / totalCorridasRealizadas).toFixed(2)
      : '0';
    const probWin = totalCorridasRealizadas > 0 ? ((state.corridasGanadas / totalCorridasRealizadas) * 100).toFixed(2) : '0.00';
    const probLoss = totalCorridasRealizadas > 0 ? ((state.corridasPerdidas / totalCorridasRealizadas) * 100).toFixed(2) : '0.00';
    const totalLanzamientos = state.resultadosCorridas.reduce((s, c) => s + c.lanzamientos, 0);

    const resumenData = [
      ['PARÁMETRO', 'VALOR'],
      ['Estrategia', estrategiaNombre[state.estrategia]],
      ['Capital Inicial por Corrida', CAPITAL_INICIAL],
      ['Apuesta Base', APUESTA_BASE],
      ['Meta de Ganancia', META_GANANCIA],
      ['Total de Corridas Solicitadas', TOTAL_CORRIDAS],
      ['', ''],
      ['RESULTADO', 'VALOR'],
      ['Corridas Ejecutadas', totalCorridasRealizadas],
      ['Corridas Ganadas', state.corridasGanadas],
      ['Corridas Perdidas', state.corridasPerdidas],
      ['Capital Promedio Final', capitalPromedio],
      ['Total de Lanzamientos', totalLanzamientos],
      ['Prob. Experimental Éxito', probWin + '%'],
      ['Prob. Experimental Fracaso', probLoss + '%'],
      ['', ''],
      ['Veredicto', state.corridasGanadas > state.corridasPerdidas ? 'ESTRATEGIA FAVORABLE' : state.corridasPerdidas > state.corridasGanadas ? 'ESTRATEGIA DESFAVORABLE' : 'RESULTADO NEUTRAL']
    ];
    const wsResumen = XLSX.utils.aoa_to_sheet(resumenData);
    wsResumen['!cols'] = [{ wch: 28 }, { wch: 25 }];
    XLSX.utils.book_append_sheet(wb, wsResumen, 'Resumen General');

    // Descargar
    const nombreArchivo = `simulacion_volado_${estrategiaNombre[state.estrategia].replace(/\s/g, '_')}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    XLSX.writeFile(wb, nombreArchivo);
  }

  // ─── UTILIDADES ───────────────────────────────────
  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Responsive chart redraw
  window.addEventListener('resize', () => {
    if ($simSection.classList.contains('visible') && state.historialCapitalCorrida.length > 1) {
      drawChart($chartCanvas, state.historialCapitalCorrida);
    }
    if ($resultsSection.classList.contains('visible') && state.resultadosCorridas.length > 0) {
      drawChartFinal($chartCanvasFinal, state.resultadosCorridas);
    }
  });

})();
