(function () {
  'use strict';

  var STORAGE_KEY = 'menteclara:sessions:v1';
  var VOID_DURATION_KEY = 'menteclara:vacuidad_duration:v1';
  var REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CIRCUMFERENCE = 2 * Math.PI * 90;

  var MODULES = {
    A: {
      label: 'Observar el pensamiento',
      instruction: 'No detengas los pensamientos. Solo obsérvalos llegar e irse, como quien mira pasar autos.',
      duration: 300
    },
    B: {
      label: 'El pre-pensamiento',
      instruction: 'Ahora afina más. Intenta percibir el pensamiento antes de que se forme del todo, el instante en que empieza a asomar.',
      duration: 300
    },
    C: {
      label: 'Vacuidad mental',
      instruction: 'Ni observar ni pensar. Solo quietud. Si aparece un pensamiento, no pelees: vuelve al silencio.',
      duration: null
    },
    D: {
      label: 'Concentración en un sentido',
      instruction: 'Sostén esa sola impresión sensorial. Cada vez que la mente se vaya, vuelve a ella.',
      duration: 180
    }
  };

  var SENSES = [
    { id: 'vista', label: 'Vista' },
    { id: 'oido', label: 'Oído' },
    { id: 'tacto', label: 'Tacto' },
    { id: 'olfato', label: 'Olfato' },
    { id: 'gusto', label: 'Gusto' }
  ];

  var senseLabels = {};
  SENSES.forEach(function (s) { senseLabels[s.id] = s.label; });

  /* ---------- storage ---------- */

  function loadSessions() {
    try {
      var raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(raw) ? raw : [];
    } catch (e) {
      return [];
    }
  }

  function persistSession(moduleId, duration, meta) {
    var sessions = loadSessions();
    sessions.push({
      date: new Date().toISOString(),
      module: moduleId,
      duration: duration,
      meta: meta
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  }

  function getVoidDuration() {
    var v = parseInt(localStorage.getItem(VOID_DURATION_KEY), 10);
    return Number.isFinite(v) && v > 0 ? v : 60;
  }

  function setVoidDuration(v) {
    localStorage.setItem(VOID_DURATION_KEY, String(v));
  }

  /* ---------- helpers ---------- */

  function formatTime(seconds) {
    var m = Math.floor(seconds / 60);
    var s = seconds % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function formatDuration(seconds) {
    if (seconds % 60 === 0) return (seconds / 60) + ' min';
    var m = Math.floor(seconds / 60);
    var s = seconds % 60;
    return m > 0 ? (m + 'm ' + s + 's') : (s + 's');
  }

  function formatDate(iso) {
    try {
      return new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' }).format(new Date(iso));
    } catch (e) {
      return iso.slice(0, 10);
    }
  }

  function refreshModuleCDuration() {
    var el = document.getElementById('module-c-duration');
    if (el) el.textContent = formatDuration(getVoidDuration());
  }

  /* ---------- audio (soft bell) ---------- */

  var audioCtx = null;

  function unlockAudio() {
    try {
      if (!audioCtx) {
        var Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) audioCtx = new Ctx();
      }
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    } catch (e) { /* ignore */ }
  }

  function playBell() {
    if (!audioCtx) return;
    try {
      var now = audioCtx.currentTime;
      [528, 792, 1056].forEach(function (freq, i) {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(i === 0 ? 0.16 : 0.06, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 3.3);
      });
    } catch (e) { /* ignore */ }
  }

  /* ---------- smooth scroll (Lenis) ---------- */

  function initLenis() {
    if (REDUCED_MOTION || typeof Lenis === 'undefined') return null;
    var lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);
    return lenis;
  }

  var lenis = initLenis();

  /* ---------- scroll reveal for module cards ---------- */

  function initScrollReveal() {
    var items = document.querySelectorAll('.module-card');
    if (REDUCED_MOTION || typeof gsap === 'undefined') {
      items.forEach(function (el) {
        el.style.opacity = 1;
        el.style.transform = 'none';
      });
      return;
    }
    var list = Array.prototype.slice.call(items);
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          gsap.to(entry.target, {
            opacity: 1,
            y: 0,
            duration: 0.9,
            ease: 'power2.out',
            delay: list.indexOf(entry.target) * 0.05
          });
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.2 });
    list.forEach(function (el) { observer.observe(el); });
  }

  /* ---------- session state ---------- */

  var overlay = document.getElementById('session-overlay');
  var closeBtn = document.getElementById('session-close');
  var moduleLabelEl = document.getElementById('session-module-label');
  var instructionEl = document.getElementById('session-instruction');
  var durationLabelEl = document.getElementById('session-duration-label');
  var startBtn = document.getElementById('session-start-btn');
  var activeLabelEl = document.getElementById('session-active-label');
  var ringProgress = document.getElementById('ring-progress');
  var breathCore = document.getElementById('breath-core');
  var timeEl = document.getElementById('session-time');
  var hintEl = document.getElementById('session-hint');
  var interruptBtn = document.getElementById('interrupt-btn');
  var interruptCounter = document.getElementById('interrupt-counter');
  var endContent = document.getElementById('session-end-content');
  var senseGrid = document.getElementById('sense-grid');
  var senseObjectInput = document.getElementById('sense-object');
  var setupContinueBtn = document.getElementById('setup-continue-btn');

  var session = {
    moduleId: null,
    duration: 0,
    remaining: 0,
    sense: null,
    object: '',
    interruptions: 0
  };

  var tickInterval = null;
  var breathTween = null;
  var ringTween = null;
  var reminderTimeouts = [];
  var reminderInterval = null;

  ringProgress.style.strokeDasharray = String(CIRCUMFERENCE);
  ringProgress.style.strokeDashoffset = '0';

  function showStage(name) {
    var stages = overlay.querySelectorAll('.session-stage');
    for (var i = 0; i < stages.length; i++) {
      stages[i].classList.toggle('is-active', stages[i].getAttribute('data-stage') === name);
    }
  }

  function openOverlay(moduleId) {
    session.moduleId = moduleId;
    session.interruptions = 0;
    session.sense = null;
    session.object = '';

    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (lenis) lenis.stop();

    if (moduleId === 'D') {
      resetSenseSetup();
      showStage('setup');
    } else {
      enterReadyStage(moduleId);
    }
  }

  function resetSenseSetup() {
    var buttons = senseGrid.querySelectorAll('.sense-btn');
    buttons.forEach(function (b) { b.classList.remove('is-selected'); });
    senseObjectInput.value = '';
    setupContinueBtn.disabled = true;
  }

  function enterReadyStage(moduleId) {
    var mod = MODULES[moduleId];
    moduleLabelEl.textContent = mod.label;
    instructionEl.textContent = mod.instruction;

    if (moduleId === 'C') {
      session.duration = getVoidDuration();
      durationLabelEl.textContent = formatDuration(session.duration);
    } else if (moduleId === 'D') {
      session.duration = mod.duration;
      durationLabelEl.textContent = formatDuration(session.duration) + ' · ' + senseLabels[session.sense] +
        (session.object ? ' — ' + session.object : '');
    } else {
      session.duration = mod.duration;
      durationLabelEl.textContent = formatDuration(session.duration);
    }

    showStage('ready');
  }

  function closeOverlay() {
    stopAllTimers();
    overlay.classList.remove('is-open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lenis) lenis.start();
    refreshModuleCDuration();
    renderHistorial(currentHistorialTab);
  }

  function stopAllTimers() {
    if (tickInterval) { clearInterval(tickInterval); tickInterval = null; }
    if (breathTween) { breathTween.kill(); breathTween = null; }
    if (ringTween) { ringTween.kill(); ringTween = null; }
    reminderTimeouts.forEach(function (t) { clearTimeout(t); });
    reminderTimeouts = [];
    if (reminderInterval) { clearInterval(reminderInterval); reminderInterval = null; }
    if (typeof gsap !== 'undefined') gsap.killTweensOf(hintEl);
    hintEl.style.opacity = 0;
    hintEl.textContent = '';
    interruptBtn.hidden = true;
    interruptCounter.hidden = true;
  }

  function fadeHint(text, holdMs) {
    hintEl.textContent = text;
    if (REDUCED_MOTION || typeof gsap === 'undefined') {
      hintEl.style.opacity = 1;
      var t = setTimeout(function () { hintEl.style.opacity = 0; }, holdMs || 4000);
      reminderTimeouts.push(t);
      return;
    }
    gsap.killTweensOf(hintEl);
    gsap.fromTo(hintEl, { opacity: 0 }, { opacity: 1, duration: 1.2, ease: 'sine.inOut' });
    var t2 = setTimeout(function () {
      gsap.to(hintEl, { opacity: 0, duration: 1.4, ease: 'sine.inOut' });
    }, holdMs || 4200);
    reminderTimeouts.push(t2);
  }

  function startActiveSession() {
    unlockAudio();
    var moduleId = session.moduleId;
    var duration = session.duration;
    session.remaining = duration;

    activeLabelEl.textContent = moduleId === 'D'
      ? (senseLabels[session.sense] + (session.object ? ' — ' + session.object : ''))
      : MODULES[moduleId].label;

    interruptBtn.hidden = moduleId !== 'A';
    interruptCounter.hidden = moduleId !== 'A';
    if (moduleId === 'A') {
      interruptCounter.textContent = 'Interrupciones: 0';
    }

    hintEl.textContent = '';
    hintEl.style.opacity = 0;
    timeEl.textContent = formatTime(duration);
    ringProgress.style.strokeDashoffset = '0';

    showStage('active');

    var startTs = Date.now();
    var endTs = startTs + duration * 1000;

    if (!REDUCED_MOTION && typeof gsap !== 'undefined') {
      ringTween = gsap.to(ringProgress, {
        strokeDashoffset: CIRCUMFERENCE,
        duration: duration,
        ease: 'none'
      });
      breathTween = gsap.to(breathCore, {
        scale: 1.12,
        duration: 4.4,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true
      });
    }

    tickInterval = setInterval(function () {
      var remaining = Math.round((endTs - Date.now()) / 1000);
      if (remaining < 0) remaining = 0;
      session.remaining = remaining;
      timeEl.textContent = formatTime(remaining);

      if (REDUCED_MOTION || typeof gsap === 'undefined') {
        var offset = CIRCUMFERENCE * (1 - remaining / duration);
        ringProgress.style.strokeDashoffset = String(offset);
      }

      if (remaining <= 0) {
        clearInterval(tickInterval);
        tickInterval = null;
        finishActiveSession();
      }
    }, 250);

    if (moduleId === 'B') {
      var half = setTimeout(function () {
        fadeHint('¿Puedes notar el instante justo antes de que un pensamiento se termine de formar?', 5000);
      }, Math.max(1000, (duration / 2) * 1000));
      reminderTimeouts.push(half);
    }

    if (moduleId === 'D') {
      reminderInterval = setInterval(function () {
        fadeHint('Vuelve a la impresión.', 3600);
      }, 45000);
    }
  }

  function finishActiveSession() {
    if (breathTween) { breathTween.kill(); breathTween = null; }
    if (ringTween) { ringTween.kill(); ringTween = null; }
    reminderTimeouts.forEach(function (t) { clearTimeout(t); });
    reminderTimeouts = [];
    if (reminderInterval) { clearInterval(reminderInterval); reminderInterval = null; }
    if (typeof gsap !== 'undefined') gsap.killTweensOf(hintEl);
    hintEl.style.opacity = 0;

    playBell();
    showEndStage();
  }

  function showEndStage() {
    var moduleId = session.moduleId;
    showStage('end');

    if (moduleId === 'A') {
      persistSession('A', session.duration, { interrupciones: session.interruptions });
      endContent.innerHTML =
        '<p class="session-end-body">Interrupciones: ' + session.interruptions + '.</p>' +
        '<p class="session-end-sub">Solo es un dato. Mañana compara.</p>' +
        '<div class="session-end-actions"><button class="btn btn-primary" id="end-back-btn" type="button">Volver</button></div>';
      bindBack();

    } else if (moduleId === 'C') {
      var achieved = session.duration;
      persistSession('C', achieved, { duracion: achieved });
      setVoidDuration(achieved + 30);
      endContent.innerHTML =
        '<p class="session-end-body">Sostuviste ' + formatDuration(achieved) + ' de silencio.</p>' +
        '<p class="session-end-sub">La próxima vez, un poco más lejos.</p>' +
        '<div class="session-end-actions"><button class="btn btn-primary" id="end-back-btn" type="button">Volver</button></div>';
      bindBack();

    } else if (moduleId === 'B') {
      endContent.innerHTML =
        '<p class="session-end-body">¿Notaste algún pre-pensamiento?</p>' +
        '<p class="session-end-sub">Ese umbral es donde vive la intuición.</p>' +
        '<div class="choice-row">' +
        '<button class="btn btn-outline" data-choice="si" type="button">Sí</button>' +
        '<button class="btn btn-outline" data-choice="no-seguro" type="button">No estoy seguro/a</button>' +
        '<button class="btn btn-outline" data-choice="no" type="button">No</button>' +
        '</div>';
      var choiceBtns = endContent.querySelectorAll('[data-choice]');
      choiceBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          persistSession('B', session.duration, { noto: btn.getAttribute('data-choice') });
          endContent.innerHTML =
            '<p class="session-end-body">Registrado.</p>' +
            '<p class="session-end-sub">Con el tiempo, ese umbral se vuelve más nítido.</p>' +
            '<div class="session-end-actions"><button class="btn btn-primary" id="end-back-btn" type="button">Volver</button></div>';
          bindBack();
        });
      });

    } else if (moduleId === 'D') {
      var recap = senseLabels[session.sense] + (session.object ? ' — ' + session.object : '');
      endContent.innerHTML =
        '<p class="session-end-body">' + recap + '</p>' +
        '<p class="session-end-sub">¿Qué tan vívida fue la impresión?</p>' +
        '<div class="rating-row">' +
        [1, 2, 3, 4, 5].map(function (n) {
          return '<button class="rating-btn" data-rating="' + n + '" type="button">' + n + '</button>';
        }).join('') +
        '</div>';
      var ratingBtns = endContent.querySelectorAll('[data-rating]');
      ratingBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var vividez = parseInt(btn.getAttribute('data-rating'), 10);
          persistSession('D', session.duration, { sentido: session.sense, objeto: session.object, vividez: vividez });
          endContent.innerHTML =
            '<p class="session-end-body">Guardado.</p>' +
            '<p class="session-end-sub">La vividez se acumula con la repetición, no con el esfuerzo.</p>' +
            '<div class="session-end-actions"><button class="btn btn-primary" id="end-back-btn" type="button">Volver</button></div>';
          bindBack();
        });
      });
    }
  }

  function bindBack() {
    var btn = document.getElementById('end-back-btn');
    if (btn) btn.addEventListener('click', closeOverlay);
  }

  /* ---------- wiring: modules grid ---------- */

  document.querySelectorAll('.module-start').forEach(function (btn) {
    btn.addEventListener('click', function () {
      openOverlay(btn.getAttribute('data-module'));
    });
  });

  closeBtn.addEventListener('click', closeOverlay);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && overlay.classList.contains('is-open')) closeOverlay();
  });

  /* sense setup (module D) */

  senseGrid.querySelectorAll('.sense-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      senseGrid.querySelectorAll('.sense-btn').forEach(function (b) { b.classList.remove('is-selected'); });
      btn.classList.add('is-selected');
      session.sense = btn.getAttribute('data-sense');
      setupContinueBtn.disabled = false;
    });
  });

  setupContinueBtn.addEventListener('click', function () {
    session.object = senseObjectInput.value.trim();
    enterReadyStage('D');
  });

  startBtn.addEventListener('click', function () {
    unlockAudio();
    startActiveSession();
  });

  interruptBtn.addEventListener('click', function () {
    session.interruptions += 1;
    interruptCounter.textContent = 'Interrupciones: ' + session.interruptions;
  });

  /* ---------- historial ---------- */

  var currentHistorialTab = 'A';
  var currentSenseSubTab = 'vista';

  function renderHistorial(tab) {
    currentHistorialTab = tab;
    var panel = document.getElementById('historial-panel');
    var sessions = loadSessions().filter(function (s) { return s.module === tab; });

    if (!sessions.length) {
      panel.innerHTML = '<p class="historial-empty">Todavía no hay sesiones registradas en este módulo.</p>';
      return;
    }

    var sorted = sessions.slice().sort(function (a, b) { return new Date(a.date) - new Date(b.date); });

    if (tab === 'A') renderBarHistorial(panel, sorted.slice(-12).reverse(), function (r) { return r.meta.interrupciones; });
    else if (tab === 'C') renderDurationHistorial(panel, sorted.slice(-12).reverse());
    else if (tab === 'B') renderChoiceHistorial(panel, sorted.slice(-12).reverse());
    else if (tab === 'D') renderSenseHistorial(panel, sorted);
  }

  function rowsHtml(rows, valueHtmlFn) {
    return '<div class="historial-list">' + rows.map(function (r) {
      return '<div class="historial-row"><span class="historial-row-date">' + formatDate(r.date) + '</span>' + valueHtmlFn(r) + '</div>';
    }).join('') + '</div>';
  }

  function renderBarHistorial(panel, rows, getValue) {
    var max = Math.max(1, Math.max.apply(null, rows.map(getValue)));
    panel.innerHTML = rowsHtml(rows, function (r) {
      var v = getValue(r);
      return '<span class="historial-bar-track"><span class="historial-bar-fill" style="width:' + Math.round(v / max * 100) + '%"></span></span>' +
        '<span class="historial-value">' + v + '</span>';
    });
  }

  function renderDurationHistorial(panel, rows) {
    var max = Math.max(1, Math.max.apply(null, rows.map(function (r) { return r.meta.duracion; })));
    var note = '<p class="historial-progress-note">Próxima sesión: ' + formatDuration(getVoidDuration()) + '</p>';
    panel.innerHTML = note + rowsHtml(rows, function (r) {
      return '<span class="historial-bar-track"><span class="historial-bar-fill" style="width:' + Math.round(r.meta.duracion / max * 100) + '%"></span></span>' +
        '<span class="historial-value">' + formatDuration(r.meta.duracion) + '</span>';
    });
  }

  function choiceLabel(v) {
    if (v === 'si') return 'Notó un pre-pensamiento';
    if (v === 'no') return 'No notó';
    return 'No está seguro/a';
  }

  function renderChoiceHistorial(panel, rows) {
    panel.innerHTML = rowsHtml(rows, function (r) {
      return '<span class="historial-row-note">' + choiceLabel(r.meta.noto) + '</span>';
    });
  }

  function renderSenseHistorial(panel, allSorted) {
    var bySense = {};
    allSorted.forEach(function (s) {
      var sense = s.meta.sentido;
      if (!bySense[sense]) bySense[sense] = [];
      bySense[sense].push(s);
    });
    var available = SENSES.filter(function (s) { return bySense[s.id] && bySense[s.id].length; });
    if (!available.length) {
      panel.innerHTML = '<p class="historial-empty">Todavía no hay sesiones registradas en este módulo.</p>';
      return;
    }
    if (!bySense[currentSenseSubTab]) currentSenseSubTab = available[0].id;

    var tabsHtml = '<div class="sense-subtabs">' + available.map(function (s) {
      return '<button class="sense-subtab' + (s.id === currentSenseSubTab ? ' is-active' : '') + '" data-sense-tab="' + s.id + '" type="button">' + s.label + '</button>';
    }).join('') + '</div>';

    var rows = bySense[currentSenseSubTab].slice().sort(function (a, b) { return new Date(b.date) - new Date(a.date); }).slice(0, 12);
    var listHtml = rowsHtml(rows, function (r) {
      return '<span class="historial-bar-track"><span class="historial-bar-fill" style="width:' + (r.meta.vividez / 5 * 100) + '%"></span></span>' +
        '<span class="historial-value">' + r.meta.vividez + '/5</span>';
    });

    panel.innerHTML = tabsHtml + listHtml;
    panel.querySelectorAll('[data-sense-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        currentSenseSubTab = btn.getAttribute('data-sense-tab');
        renderHistorial('D');
      });
    });
  }

  document.querySelectorAll('.tab-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.tab-btn').forEach(function (b) {
        b.classList.remove('is-active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('is-active');
      btn.setAttribute('aria-selected', 'true');
      renderHistorial(btn.getAttribute('data-tab'));
    });
  });

  /* ---------- init ---------- */

  refreshModuleCDuration();
  renderHistorial('A');
  initScrollReveal();
})();
