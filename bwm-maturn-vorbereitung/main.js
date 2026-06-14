/* ========================================
   HTL Donaustadt BWM Maturavorbereitung
   Global JavaScript
   ======================================== */

// =======================================
// 1. TAB SYSTEM
// =======================================
function initTabs() {
  document.querySelectorAll('.tab-nav').forEach(nav => {
    const btns = nav.querySelectorAll('.tab-btn');
    btns.forEach(btn => {
      btn.addEventListener('click', function(e) {
        const target = this.dataset.tab;
        const parent = nav.closest('.page-header')?.nextElementSibling ||
                       nav.parentElement;
        const contents = parent.querySelectorAll('.tab-content');

        btns.forEach(b => b.classList.remove('active'));
        this.classList.add('active');

        contents.forEach(c => {
          c.classList.remove('active');
          if (c.id === target) c.classList.add('active');
        });

        // Save last active tab
        const pageId = document.querySelector('[data-page-id]')?.dataset.pageId;
        if (pageId) {
          try { localStorage.setItem(`htl_bwm_tab_${pageId}`, target); } catch(e) {}
        }
      });
    });

    // Restore last active tab
    const pageId = document.querySelector('[data-page-id]')?.dataset.pageId;
    if (pageId) {
      try {
        const savedTab = localStorage.getItem(`htl_bwm_tab_${pageId}`);
        if (savedTab) {
          const btn = nav.querySelector(`[data-tab="${savedTab}"]`);
          if (btn) { btn.click(); return; }
        }
      } catch(e) {}
    }
    // Default: first tab
    const firstBtn = nav.querySelector('.tab-btn');
    if (firstBtn) firstBtn.click();
  });
}

// =======================================
// 2. QUIZ ENGINE
// =======================================
function initQuiz(quizData) {
  if (!quizData || !quizData.length) return;

  const container = document.getElementById('quiz-container');
  if (!container) return;

  let userAnswers = {};
  let answered = false;
  const pageId = document.querySelector('[data-page-id]')?.dataset.pageId;

  // Load saved results
  const savedResult = loadQuizResult(pageId);
  if (savedResult && savedResult.score !== undefined) {
    renderQuizResult(savedResult.score, savedResult.max, quizData.length);
    return;
  }

  function renderQuestions() {
    container.innerHTML = '';
    quizData.forEach((q, idx) => {
      const isMulti = q.type === 'multiple' || q.type === 'multi';
      const isTrueFalse = q.type === 'truefalse';
      const isFill = q.type === 'fill';

      const qDiv = document.createElement('div');
      qDiv.className = 'quiz-question';
      qDiv.dataset.qidx = idx;

      let typeLabel = isMulti ? 'Multiple Choice' : isTrueFalse ? 'Wahr/Falsch' : isFill ? 'Lückentext' : 'Single Choice';
      let questionHtml = `<div class="q-header"><span class="q-text">${idx+1}. ${q.question}</span><span class="q-type">${typeLabel}</span></div>`;

      if (isFill) {
        questionHtml += `<div class="quiz-options">`;
        q.options.forEach((opt, oi) => {
          questionHtml += `<label class="quiz-option"><input type="text" class="fill-input" data-opt="${oi}" placeholder="Antwort eingeben..."> <span></span></label>`;
        });
        questionHtml += `</div>`;
      } else {
        questionHtml += `<div class="quiz-options">`;
        q.options.forEach((opt, oi) => {
          const inputType = isMulti ? 'checkbox' : 'radio';
          const name = `q_${idx}`;
          questionHtml += `<label class="quiz-option"><input type="${inputType}" name="${name}" value="${oi}"> <span>${opt}</span></label>`;
        });
        questionHtml += `</div>`;
      }

      questionHtml += `<div class="quiz-feedback" id="feedback_${idx}"></div>`;
      qDiv.innerHTML = questionHtml;
      container.appendChild(qDiv);
    });

    // Submit button
    const submitBtn = document.createElement('button');
    submitBtn.className = 'quiz-retry-btn';
    submitBtn.textContent = '✅ Antworten überprüfen';
    submitBtn.addEventListener('click', () => checkAllAnswers(quizData));
    container.appendChild(submitBtn);
  }

  function checkAllAnswers(quizData) {
    if (answered) return;
    let correct = 0;
    const total = quizData.length;

    quizData.forEach((q, idx) => {
      const qDiv = container.querySelector(`[data-qidx="${idx}"]`);
      const feedback = qDiv.querySelector('.quiz-feedback');
      const options = qDiv.querySelectorAll('.quiz-option');
      let isCorrect = false;

      if (q.type === 'fill') {
        const inputs = qDiv.querySelectorAll('.fill-input');
        const userVals = Array.from(inputs).map(inp => inp.value.trim().toLowerCase());
        // Normalize expected answers
        const expected = Array.isArray(q.answer) ? q.answer.map(a => String(a).toLowerCase().trim()) : [String(q.answer).toLowerCase().trim()];
        isCorrect = userVals.every((v, vi) => expected[vi] && (v === expected[vi] || v.includes(expected[vi]) || expected[vi].includes(v)));

        options.forEach((opt, oi) => {
          opt.classList.add('disabled');
          if (isCorrect && userVals[oi]) opt.classList.add('correct');
          else if (!isCorrect && userVals[oi]) opt.classList.add('wrong');
        });
      } else {
        const isMulti = q.type === 'multiple' || q.type === 'multi';
        let userSelected = [];

        options.forEach((opt, oi) => {
          const input = opt.querySelector('input');
          if (input.type === 'checkbox' && input.checked) userSelected.push(oi);
          else if (input.type === 'radio' && input.checked) userSelected = [oi];
        });

        const correctAnswers = Array.isArray(q.answer) ? q.answer : [q.answer];

        if (isMulti) {
          isCorrect = userSelected.length === correctAnswers.length &&
                     userSelected.every(v => correctAnswers.includes(v));
        } else {
          isCorrect = userSelected.length === 1 && correctAnswers.includes(userSelected[0]);
        }

        options.forEach((opt, oi) => {
          const input = opt.querySelector('input');
          const isSelected = input.checked;
          const isCorrectOpt = correctAnswers.includes(oi);

          if (isSelected && isCorrectOpt) opt.classList.add('correct');
          else if (isSelected && !isCorrectOpt) opt.classList.add('wrong');
          else if (!isSelected && isCorrectOpt) opt.classList.add('correct');

          opt.classList.add('disabled');
          input.disabled = true;
        });
      }

      if (isCorrect) correct++;

      feedback.className = `quiz-feedback ${isCorrect ? 'correct' : 'wrong'}`;
      feedback.innerHTML = isCorrect
        ? `<strong>✅ Richtig!</strong> ${q.explanation || ''}`
        : `<strong>❌ Leider falsch.</strong> ${q.explanation || ''}`;
      feedback.style.display = 'block';
      qDiv.classList.add('answered');
    });

    answered = true;
    saveQuizResult(pageId, correct, total);
    renderQuizResult(correct, total, total);
  }

  function renderQuizResult(score, max, total) {
    container.innerHTML = `
      <div class="quiz-score">
        <div class="score-number">${score}/${max}</div>
        <div class="score-label">Punkte</div>
        <div class="score-bar" style="margin-top: 0.5rem;">
          <div class="progress-bar" style="width: 100%; max-width: 300px; margin: 0 auto;">
            <div class="progress-fill" style="width: ${(score/max)*100}%;"></div>
          </div>
        </div>
      </div>
      <button class="quiz-retry-btn" onclick="resetQuiz()">🔄 Quiz wiederholen</button>
    `;
  }

  window.resetQuiz = function() {
    if (pageId) {
      try { localStorage.removeItem(`htl_bwm_quiz_${pageId}`); } catch(e) {}
    }
    answered = false;
    userAnswers = {};
    renderQuestions();
  };

  renderQuestions();
}

function checkAnswer(questionId, selectedAnswer) {
  // Individual answer checking (legacy support)
  return;
}

function saveQuizResult(moduleId, pageId, score, maxScore) {
  if (!pageId) {
    // Fallback: generate from document title
    pageId = document.title.toLowerCase().replace(/[^a-z0-9]/g, '_');
  }
  const key = pageId.startsWith('htl_bwm_quiz_') ? pageId : `htl_bwm_quiz_${pageId}`;
  const data = { score, max: maxScore || score, date: new Date().toISOString(), completed: true };
  try {
    localStorage.setItem(key, JSON.stringify(data));
    // Update sidebar progress
    updateSidebarProgress();
    updateGlobalProgressDisplay();
  } catch(e) {}
}

function loadQuizResult(moduleId, pageId) {
  if (!pageId) {
    pageId = document.title.toLowerCase().replace(/[^a-z0-9]/g, '_');
  }
  const key = pageId.startsWith('htl_bwm_quiz_') ? pageId : `htl_bwm_quiz_${pageId}`;
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : null;
  } catch(e) { return null; }
}

// =======================================
// 3. FLASHCARDS
// =======================================
function initFlashcards(cardData) {
  if (!cardData || !cardData.length) return;

  const container = document.getElementById('flashcard-container');
  const counter = document.getElementById('flashcard-counter');
  if (!container) return;

  let currentIndex = 0;
  let shuffled = [...cardData];

  function renderCard(idx) {
    if (idx < 0 || idx >= shuffled.length) return;
    const card = shuffled[idx];
    container.innerHTML = `
      <div class="flashcard" onclick="this.classList.toggle('flipped')">
        <div class="flashcard-front">
          <h3>${card.term}</h3>
          <div class="hint">🖱️ Klicken zum Umdrehen</div>
        </div>
        <div class="flashcard-back">
          <p>${card.definition}</p>
          ${card.example ? `<p class="example">📌 ${card.example}</p>` : ''}
        </div>
      </div>
    `;
    if (counter) {
      counter.textContent = `${idx + 1} / ${shuffled.length}`;
    }
  }

  window.prevCard = function() {
    if (currentIndex > 0) {
      currentIndex--;
      renderCard(currentIndex);
    }
  };

  window.nextCard = function() {
    if (currentIndex < shuffled.length - 1) {
      currentIndex++;
      renderCard(currentIndex);
    }
  };

  window.shuffleCards = function() {
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    currentIndex = 0;
    renderCard(0);
  };

  renderCard(0);
}

// =======================================
// 4. PROGRESS TRACKING
// =======================================
function updateProgress(pageId) {
  if (!pageId) return;
  const key = `htl_bwm_progress_${pageId}`;
  try {
    localStorage.setItem(key, JSON.stringify({
      visited: true,
      lastVisit: new Date().toISOString()
    }));
    updateSidebarProgress();
    updateGlobalProgressDisplay();
  } catch(e) {}
}

function getProgress(moduleId) {
  const prefix = `htl_bwm_quiz_${moduleId}`;
  let completed = 0;
  let total = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(prefix)) {
        total++;
        const data = JSON.parse(localStorage.getItem(key));
        if (data && data.completed) completed++;
      }
    }
  } catch(e) {}
  return { completed, total };
}

function loadAllProgress() {
  const modules = [
    { id: 'm1', pages: ['bilanz_guv', 'rechnungen_belege', 'buchungen', 'forderungsbewertung', 'abschreibungen', 'rueckstellungen', 'bilanzanalyse', 'kennzahlen'] },
    { id: 'm2', pages: ['kostenrechnung', 'break_even', 'make_or_buy', 'direct_costing', 'engpaesse'] },
    { id: 'm3', pages: ['marketing_mix', 'marktforschung', 'produktpolitik', 'preispolitik', 'distributionspolitik', 'kommunikationspolitik', 'beschaffungspolitik', 'lagerhaltung', 'abc_analyse'] },
    { id: 'm4', pages: ['aufbauorganisation', 'ablauforganisation', 'projektorganisation', 'gesellschaftsformen', 'produktionsfaktoren'] },
    { id: 'm5', pages: ['managementprozess', 'planung', 'bcg_matrix', 'unternehmensziele', 'fuehrungsstile', 'risikomanagement', 'krisenmanagement', 'finanzierung', 'investitionsrechnung', 'unternehmenszusammen_schluesse', 'businessplan'] },
    { id: 'm6', pages: ['recht_staat', 'sachenrecht', 'schadenersatz', 'kaufvertrag', 'gesellschaftsformen_recht', 'wirtschaftsrecht'] }
  ];

  return modules.map(mod => {
    let total = mod.pages.length;
    let completed = 0;
    mod.pages.forEach(page => {
      const key = `htl_bwm_quiz_${mod.id}_${page}`;
      try {
        const data = localStorage.getItem(key);
        if (data) {
          const parsed = JSON.parse(data);
          if (parsed.completed) completed++;
        }
      } catch(e) {}
    });
    return { ...mod, completed, total, percent: total > 0 ? Math.round((completed/total)*100) : 0 };
  });
}

function calculateGlobalProgress() {
  const progress = loadAllProgress();
  let totalPages = 0;
  let completedPages = 0;
  progress.forEach(mod => {
    totalPages += mod.total;
    completedPages += mod.completed;
  });
  return totalPages > 0 ? Math.round((completedPages/totalPages)*100) : 0;
}

function updateGlobalProgressDisplay() {
  const percent = calculateGlobalProgress();
  document.querySelectorAll('.global-progress-fill').forEach(el => {
    el.style.width = `${percent}%`;
  });
  document.querySelectorAll('.global-progress-text').forEach(el => {
    el.textContent = `${percent}%`;
  });
}

function updateSidebarProgress() {
  // Called after quiz completion to update sidebar indicators
  const progress = loadAllProgress();
  progress.forEach(mod => {
    const groupEl = document.querySelector(`.module-group[data-module="${mod.id}"]`);
    if (groupEl) {
      const statusEl = groupEl.querySelector('.module-status');
      if (statusEl) {
        if (mod.completed === 0) statusEl.textContent = '○';
        else if (mod.completed >= mod.total) statusEl.textContent = '✓';
        else statusEl.textContent = `◷ ${mod.percent}%`;
      }
    }
  });
}

// =======================================
// 5. SIDEBAR NAVIGATION
// =======================================
function initSidebar() {
  // Module toggle (handles both .module-toggle and .module-group-toggle)
  document.querySelectorAll('.module-toggle, .module-group-toggle').forEach(toggle => {
    toggle.addEventListener('click', function(e) {
      const group = this.closest('.module-group');
      if (!group) return;
      group.classList.toggle('open');
      this.classList.toggle('open');

      // Save state
      const modId = group.dataset.module;
      if (modId) {
        try {
          localStorage.setItem(`htl_bwm_sidebar_${modId}`, group.classList.contains('open'));
        } catch(e) {}
      }
    });
  });

  // Restore sidebar open states
  document.querySelectorAll('.module-group').forEach(group => {
    const modId = group.dataset.module;
    if (modId) {
      try {
        const saved = localStorage.getItem(`htl_bwm_sidebar_${modId}`);
        if (saved === 'true') {
          group.classList.add('open');
          group.querySelector('.module-toggle, .module-group-toggle')?.classList.add('open');
        }
      } catch(e) {}
    }
  });

  // Mobile sidebar toggle (handles all hamburger button IDs)
  const sidebar = document.querySelector('.sidebar');
  if (!sidebar) return;

  const toggleBtn = document.getElementById('sidebarToggle') ||
                    document.getElementById('hamburger') ||
                    document.getElementById('mobileMenuBtn');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      sidebar.classList.toggle('open');
    });
  }

  // Close sidebar on overlay click
  const overlay = document.querySelector('.sidebar-overlay');
  if (overlay) {
    overlay.addEventListener('click', () => {
      sidebar.classList.remove('open');
    });
  }
}

function highlightCurrentPage() {
  const currentPath = window.location.pathname;
  const relativePath = currentPath.split('/bwm-maturn-vorbereitung/').pop() || 'index.html';

  document.querySelectorAll('.module-topics a, .module-links a').forEach(a => {
    const href = a.getAttribute('href');
    if (href && (relativePath === href || relativePath.endsWith(href))) {
      a.classList.add('active');
      // Open parent module
      const group = a.closest('.module-group');
      if (group) {
        group.classList.add('open');
        group.querySelector('.module-toggle, .module-group-toggle')?.classList.add('open');
      }
    }
  });
}

// =======================================
// 6. DARK MODE
// =======================================
function toggleDarkMode() {
  const html = document.documentElement;
  const current = html.getAttribute('data-theme');
  const newTheme = current === 'dark' ? 'light' : 'dark';
  html.setAttribute('data-theme', newTheme);
  try {
    localStorage.setItem('htl_bwm_dark_mode', newTheme);
  } catch(e) {}

  // Update toggle button text
  document.querySelectorAll('.dark-toggle').forEach(btn => {
    btn.innerHTML = newTheme === 'dark' ? '☀️ Helles Design' : '🌙 Dunkles Design';
  });
}

function loadDarkModePreference() {
  try {
    const saved = localStorage.getItem('htl_bwm_dark_mode');
    if (saved === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
      document.querySelectorAll('.dark-toggle').forEach(btn => {
        btn.innerHTML = '☀️ Helles Design';
      });
    }
  } catch(e) {}
}

// =======================================
// 7. INTERACTIVE CALCULATORS
// =======================================

// 7a. AfA-Rechner (Abschreibungsrechner)
function initAfARechner() {
  const container = document.getElementById('afa-rechner');
  if (!container) return;

  container.innerHTML = `
    <div class="interactive-calc">
      <h3>📊 AfA-Rechner</h3>
      <div class="calc-input-grid">
        <div class="calc-input-group">
          <label>Anschaffungskosten (€)</label>
          <input type="number" id="afa-ak" value="45000" step="1000">
        </div>
        <div class="calc-input-group">
          <label>Nutzungsdauer (Jahre)</label>
          <input type="number" id="afa-nd" value="5" min="1" max="50">
        </div>
        <div class="calc-input-group">
          <label>Methode</label>
          <select id="afa-methode">
            <option value="linear">Linear</option>
            <option value="degressiv">Degressiv</option>
            <option value="leistung">Leistungsbezogen</option>
          </select>
        </div>
        <div class="calc-input-group" id="afa-extra-group">
          <label>AfA-Satz (%) / Gesamtleistung</label>
          <input type="number" id="afa-extra" value="30" step="0.5">
        </div>
      </div>
      <button class="quiz-retry-btn" id="afa-berechnen" style="margin:0;display:inline-block;">Berechnen</button>
      <div id="afa-ergebnis" class="calc-result"></div>
    </div>
  `;

  document.getElementById('afa-methode')?.addEventListener('change', function() {
    const label = document.querySelector('#afa-extra-group label');
    if (label) {
      label.textContent = this.value === 'leistung' ? 'Gesamtleistung (km/Stunden)' : 'AfA-Satz (%)';
    }
    document.getElementById('afa-extra').value = this.value === 'leistung' ? '500000' : '30';
  });

  document.getElementById('afa-berechnen')?.addEventListener('click', function() {
    const ak = parseFloat(document.getElementById('afa-ak').value) || 0;
    const nd = parseInt(document.getElementById('afa-nd').value) || 1;
    const methode = document.getElementById('afa-methode').value;
    const extra = parseFloat(document.getElementById('afa-extra').value) || 0;

    let result = calculateAfA(ak, nd, methode, extra);
    document.getElementById('afa-ergebnis').innerHTML = result;
  });
}

function calculateAfA(anschaffungskosten, nutzungsdauer, methode, prozentsatz) {
  let table = `<table class="calc-output-table"><thead><tr><th>Jahr</th><th>Abschreibung (€)</th><th>Kumulierte AfA (€)</th><th>Buchwert (€)</th></tr></thead><tbody>`;
  let buchwert = anschaffungskosten;
  let kumuliert = 0;

  for (let j = 1; j <= nutzungsdauer; j++) {
    let afa = 0;
    if (methode === 'linear') {
      afa = anschaffungskosten / nutzungsdauer;
    } else if (methode === 'degressiv') {
      afa = buchwert * (prozentsatz / 100);
      // Degressive AfA darf nicht unter linearem Satz liegen (vereinfacht)
      const linearAfA = buchwert / (nutzungsdauer - j + 1);
      if (afa < linearAfA) afa = linearAfA;
    } else if (methode === 'leistung') {
      // Simulierte Leistung für Tabelle: verteilt über Nutzungsdauer
      afa = anschaffungskosten / nutzungsdauer;
    }

    if (j === nutzungsdauer && methode !== 'leistung') {
      // Rest vollständig abschreiben
      afa = buchwert;
    }

    kumuliert += afa;
    buchwert = Math.max(0, buchwert - afa);
    table += `<tr><td>${j}</td><td>${afa.toFixed(2)}</td><td>${kumuliert.toFixed(2)}</td><td>${buchwert.toFixed(2)}</td></tr>`;
  }

  table += `</tbody></table>`;

  if (methode === 'linear') {
    table = `<p><strong>Jährliche Abschreibung:</strong> ${(anschaffungskosten/nutzungsdauer).toFixed(2)} €</p>` + table;
  } else if (methode === 'degressiv') {
    table = `<div class="warning-box"><strong>Hinweis:</strong> Degressive Abschreibung ist in Österreich steuerrechtlich <strong>nicht zulässig</strong> (nur unternehmensrechtlich). Die Tabelle zeigt den degressiven Verlauf mit Wechsel zur linearen Methode.</div>` + table;
  }

  return table;
}

// 7b. BEP-Rechner (Break-Even-Point)
function initBEPRechner() {
  const container = document.getElementById('bep-rechner');
  if (!container) return;

  container.innerHTML = `
    <div class="interactive-calc">
      <h3>📊 Break-Even-Point Rechner</h3>
      <div class="calc-input-grid">
        <div class="calc-input-group">
          <label>Fixkosten (€)</label>
          <input type="number" id="bep-fix" value="50000" step="1000">
        </div>
        <div class="calc-input-group">
          <label>Verkaufspreis pro Stück (€)</label>
          <input type="number" id="bep-preis" value="50" step="0.5">
        </div>
        <div class="calc-input-group">
          <label>Variable Kosten pro Stück (€)</label>
          <input type="number" id="bep-var" value="30" step="0.5">
        </div>
      </div>
      <button class="quiz-retry-btn" id="bep-berechnen" style="margin:0;display:inline-block;">Berechnen</button>
      <div id="bep-ergebnis" class="calc-result"></div>
      <div id="bep-diagramm" class="svg-diagram"></div>
    </div>
  `;

  document.getElementById('bep-berechnen')?.addEventListener('click', function() {
    const fix = parseFloat(document.getElementById('bep-fix').value) || 0;
    const preis = parseFloat(document.getElementById('bep-preis').value) || 1;
    const variabel = parseFloat(document.getElementById('bep-var').value) || 0;

    const result = calculateBEP(fix, preis, variabel);
    document.getElementById('bep-ergebnis').innerHTML = result.html;
    document.getElementById('bep-diagramm').innerHTML = result.svg;
  });
}

function calculateBEP(fixkosten, preis, varKosten) {
  const db = preis - varKosten;
  if (db <= 0) {
    return { html: '<div class="error-box">Der Deckungsbeitrag ist ≤ 0. Es kann kein Break-Even-Point erreicht werden (Verkaufspreis muss höher sein als variable Kosten).</div>', svg: '' };
  }

  const bepMenge = fixkosten / db;
  const bepUmsatz = bepMenge * preis;
  const dbSatz = (db / preis) * 100;

  const html = `
    <p><strong>Deckungsbeitrag pro Stück:</strong> ${db.toFixed(2)} €</p>
    <p><strong>Deckungsbeitragssatz:</strong> ${dbSatz.toFixed(1)}%</p>
    <p><strong>Break-Even-Menge:</strong> <span class="result-value">${Math.ceil(bepMenge)} Stück</span></p>
    <p><strong>Break-Even-Umsatz:</strong> <span class="result-value">${bepUmsatz.toFixed(2)} €</span></p>
    <p><strong>Sicherheitskoeffizient:</strong> (bei Annahme 150% des BEP) ${((1.5*bepMenge - bepMenge)/(1.5*bepMenge)*100).toFixed(1)}%</p>
  `;

  // SVG diagram
  const maxMenge = Math.ceil(bepMenge * 2.5);
  const maxEuro = Math.max(fixkosten + maxMenge * varKosten, maxMenge * preis);
  const width = 600, height = 350;
  const pad = { top: 30, right: 30, bottom: 50, left: 60 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  function xMap(m) { return pad.left + (m / maxMenge) * plotW; }
  function yMap(e) { return pad.top + plotH - (e / maxEuro) * plotH; }

  const fixY = yMap(fixkosten);
  const bepX = xMap(bepMenge);

  let svg = `<svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" style="max-width:100%;font-family:Arial,sans-serif;">`;

  // Grid lines
  const gridLines = 5;
  for (let i = 0; i <= gridLines; i++) {
    const y = pad.top + (i / gridLines) * plotH;
    const val = maxEuro * (1 - i / gridLines);
    svg += `<line x1="${pad.left}" y1="${y}" x2="${pad.left+plotW}" y2="${y}" stroke="#ddd" stroke-width="0.5" />`;
    svg += `<text x="${pad.left-5}" y="${y+4}" text-anchor="end" font-size="10" fill="#666">${val.toFixed(0)}</text>`;
  }
  for (let i = 0; i <= 5; i++) {
    const x = pad.left + (i / 5) * plotW;
    const val = (i / 5) * maxMenge;
    svg += `<line x1="${x}" y1="${pad.top}" x2="${x}" y2="${pad.top+plotH}" stroke="#ddd" stroke-width="0.5" />`;
    svg += `<text x="${x}" y="${pad.top+plotH+18}" text-anchor="middle" font-size="10" fill="#666">${Math.round(val)}</text>`;
  }

  // Fixkosten line (horizontal)
  svg += `<line x1="${pad.left}" y1="${fixY}" x2="${pad.left+plotW}" y2="${fixY}" stroke="#D85A30" stroke-width="2" stroke-dasharray="5,3" />`;
  svg += `<text x="${pad.left+plotW+2}" y="${fixY+4}" font-size="10" fill="#D85A30">Fixkosten</text>`;

  // Gesamtkosten line
  const k1 = { x: xMap(0), y: yMap(fixkosten) };
  const k2 = { x: xMap(maxMenge), y: yMap(fixkosten + maxMenge * varKosten) };
  svg += `<line x1="${k1.x}" y1="${k1.y}" x2="${k2.x}" y2="${k2.y}" stroke="#003E7E" stroke-width="2.5" />`;
  svg += `<text x="${k2.x+2}" y="${k2.y+4}" font-size="10" fill="#003E7E">Gesamtkosten</text>`;

  // Erlös line
  const e2 = { x: xMap(maxMenge), y: yMap(maxMenge * preis) };
  svg += `<line x1="${pad.left}" y1="${pad.top+plotH}" x2="${e2.x}" y2="${e2.y}" stroke="#1D9E75" stroke-width="2.5" />`;
  svg += `<text x="${e2.x+2}" y="${e2.y-2}" font-size="10" fill="#1D9E75">Erlöse</text>`;

  // BEP point
  svg += `<circle cx="${bepX}" cy="${yMap(bepMenge * preis)}" r="6" fill="#D4A017" stroke="#fff" stroke-width="2" />`;
  svg += `<text x="${bepX+10}" y="${yMap(bepMenge * preis)-5}" font-size="11" font-weight="bold" fill="#D4A017">BEP</text>`;

  // Shading
  svg += `<rect x="${pad.left}" y="${yMap(bepMenge * preis)}" width="${bepX - pad.left}" height="${pad.top+plotH - yMap(bepMenge * preis)}" fill="#D85A30" opacity="0.08" />`;
  svg += `<rect x="${bepX}" y="${pad.top}" width="${pad.left+plotW - bepX}" height="${yMap(bepMenge * preis) - pad.top}" fill="#1D9E75" opacity="0.08" />`;

  // Labels
  svg += `<text x="${pad.left + (bepX - pad.left)/2}" y="${pad.top+plotH-5}" font-size="10" fill="#D85A30" text-anchor="middle">Verlustzone</text>`;
  svg += `<text x="${bepX + (pad.left+plotW - bepX)/2}" y="${pad.top+10}" font-size="10" fill="#1D9E75" text-anchor="middle">Gewinnzone</text>`;

  // Axes
  svg += `<line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${pad.top+plotH}" stroke="#666" stroke-width="1.5" />`;
  svg += `<line x1="${pad.left}" y1="${pad.top+plotH}" x2="${pad.left+plotW}" y2="${pad.top+plotH}" stroke="#666" stroke-width="1.5" />`;
  svg += `<text x="${pad.left+plotW/2}" y="${pad.top+plotH+40}" text-anchor="middle" font-size="12" font-weight="bold">Menge (Stück)</text>`;
  svg += `<text x="-${pad.top+plotH/2}" y="14" text-anchor="middle" font-size="12" font-weight="bold" transform="rotate(-90)">€</text>`;

  svg += `</svg>`;
  svg += `<div class="svg-caption">Abbildung: Break-Even-Diagramm — Der Schnittpunkt von Erlös- und Gesamtkostengerade zeigt den Break-Even-Point.</div>`;

  return { html, svg };
}

// 7c. Kennzahlenrechner
function calculateKennzahlen(bilanzData) {
  if (!bilanzData) return {};

  const {
    anlagevermoegen, umlaufvermoegen,
    eigenkapital, rueckstellungen, verbindlichkeiten,
    kfrVerbindlichkeiten, flMuessigeMittel, forderungen,
    jahresueberschuss, fremdkapitalzinsen, umsatz
  } = bilanzData;

  const gesamtkapital = eigenkapital + rueckstellungen + verbindlichkeiten;
  const fk = rueckstellungen + verbindlichkeiten;
  const av = anlagevermoegen;
  const uv = umlaufvermoegen;

  return {
    ekQuote: gesamtkapital > 0 ? (eigenkapital / gesamtkapital) * 100 : 0,
    fkQuote: gesamtkapital > 0 ? (fk / gesamtkapital) * 100 : 0,
    verschuldungsgrad: eigenkapital > 0 ? (fk / eigenkapital) * 100 : 0,
    anlagendeckung1: av > 0 ? (eigenkapital / av) * 100 : 0,
    anlagendeckung2: av > 0 ? ((eigenkapital + (rueckstellungen + verbindlichkeiten - kfrVerbindlichkeiten)) / av) * 100 : 0,
    ekRentabilitaet: eigenkapital > 0 ? (jahresueberschuss / eigenkapital) * 100 : 0,
    gkRentabilitaet: gesamtkapital > 0 ? ((jahresueberschuss + fremdkapitalzinsen) / gesamtkapital) * 100 : 0,
    umsatzRentabilitaet: umsatz > 0 ? (jahresueberschuss / umsatz) * 100 : 0,
    liquiditaet1: kfrVerbindlichkeiten > 0 ? (flMuessigeMittel / kfrVerbindlichkeiten) * 100 : 0,
    liquiditaet2: kfrVerbindlichkeiten > 0 ? ((flMuessigeMittel + forderungen) / kfrVerbindlichkeiten) * 100 : 0,
    liquiditaet3: kfrVerbindlichkeiten > 0 ? (uv / kfrVerbindlichkeiten) * 100 : 0,
  };
}

function initKennzahlenRechner() {
  const container = document.getElementById('kennzahlen-rechner');
  if (!container) return;

  container.innerHTML = `
    <div class="interactive-calc">
      <h3>📊 Kennzahlen-Rechner</h3>
      <p style="font-size:0.85rem;color:var(--text-secondary);">Gib die Bilanzpositionen ein, um alle wichtigen Kennzahlen automatisch zu berechnen.</p>
      <div class="calc-input-grid" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr));">
        <div class="calc-input-group"><label>Anlagevermögen (€)</label><input type="number" id="kz-av" value="1800000"></div>
        <div class="calc-input-group"><label>Umlaufvermögen (€)</label><input type="number" id="kz-uv" value="1700000"></div>
        <div class="calc-input-group"><label>Eigenkapital (€)</label><input type="number" id="kz-ek" value="1470000"></div>
        <div class="calc-input-group"><label>Rückstellungen (€)</label><input type="number" id="kz-rs" value="300000"></div>
        <div class="calc-input-group"><label>Verbindlichkeiten (€)</label><input type="number" id="kz-vb" value="1730000"></div>
        <div class="calc-input-group"><label>Kfr. Verbindlichkeiten (€)</label><input type="number" id="kz-kfr" value="800000"></div>
        <div class="calc-input-group"><label>Flüssige Mittel (€)</label><input type="number" id="kz-geld" value="200000"></div>
        <div class="calc-input-group"><label>Forderungen (€)</label><input type="number" id="kz-ford" value="600000"></div>
        <div class="calc-input-group"><label>Jahresüberschuss (€)</label><input type="number" id="kz-jue" value="320000"></div>
        <div class="calc-input-group"><label>Fremdkapitalzinsen (€)</label><input type="number" id="kz-zins" value="40000"></div>
        <div class="calc-input-group"><label>Umsatz (€)</label><input type="number" id="kz-umsatz" value="8000000"></div>
      </div>
      <button class="quiz-retry-btn" id="kz-berechnen" style="margin:0;display:inline-block;">Berechnen</button>
      <div id="kz-ergebnis" class="calc-result"></div>
    </div>
  `;

  document.getElementById('kz-berechnen')?.addEventListener('click', function() {
    const data = {
      anlagevermoegen: parseFloat(document.getElementById('kz-av').value) || 0,
      umlaufvermoegen: parseFloat(document.getElementById('kz-uv').value) || 0,
      eigenkapital: parseFloat(document.getElementById('kz-ek').value) || 0,
      rueckstellungen: parseFloat(document.getElementById('kz-rs').value) || 0,
      verbindlichkeiten: parseFloat(document.getElementById('kz-vb').value) || 0,
      kfrVerbindlichkeiten: parseFloat(document.getElementById('kz-kfr').value) || 0,
      flMuessigeMittel: parseFloat(document.getElementById('kz-geld').value) || 0,
      forderungen: parseFloat(document.getElementById('kz-ford').value) || 0,
      jahresueberschuss: parseFloat(document.getElementById('kz-jue').value) || 0,
      fremdkapitalzinsen: parseFloat(document.getElementById('kz-zins').value) || 0,
      umsatz: parseFloat(document.getElementById('kz-umsatz').value) || 0,
    };

    const kz = calculateKennzahlen(data);

    function ampel(wert, gut, mittel) {
      if (wert >= gut) return '<span style="color:var(--success);">🟢</span>';
      if (wert >= mittel) return '<span style="color:var(--warning);">🟡</span>';
      return '<span style="color:var(--error);">🔴</span>';
    }

    document.getElementById('kz-ergebnis').innerHTML = `
      <table class="calc-output-table">
        <thead><tr><th>Kennzahl</th><th>Wert</th><th>Norm</th><th>Bewertung</th></tr></thead>
        <tbody>
          <tr><td><strong>Kapitalstruktur</strong></td><td colspan="3"></td></tr>
          <tr><td>Eigenkapitalquote</td><td><strong>${kz.ekQuote.toFixed(1)}%</strong></td><td>≥ 30%</td><td>${ampel(kz.ekQuote, 30, 20)}</td></tr>
          <tr><td>Fremdkapitalquote</td><td><strong>${kz.fkQuote.toFixed(1)}%</strong></td><td>≤ 70%</td><td>${ampel(100-kz.fkQuote, 30, 20)}</td></tr>
          <tr><td>Verschuldungsgrad</td><td><strong>${kz.verschuldungsgrad.toFixed(1)}%</strong></td><td>≤ 200%</td><td>${ampel(200-kz.verschuldungsgrad, 0, -100)}</td></tr>
          <tr><td>Anlagendeckung 1</td><td><strong>${kz.anlagendeckung1.toFixed(1)}%</strong></td><td>≥ 100%</td><td>${ampel(kz.anlagendeckung1, 100, 70)}</td></tr>
          <tr><td>Anlagendeckung 2</td><td><strong>${kz.anlagendeckung2.toFixed(1)}%</strong></td><td>&gt; 100%</td><td>${ampel(kz.anlagendeckung2, 100, 80)}</td></tr>
          <tr><td><strong>Rentabilität</strong></td><td colspan="3"></td></tr>
          <tr><td>Eigenkapitalrentabilität</td><td><strong>${kz.ekRentabilitaet.toFixed(1)}%</strong></td><td>&gt;&nbsp;8%</td><td>${ampel(kz.ekRentabilitaet, 8, 4)}</td></tr>
          <tr><td>Gesamtkapitalrentabilität</td><td><strong>${kz.gkRentabilitaet.toFixed(1)}%</strong></td><td>&gt;&nbsp;5%</td><td>${ampel(kz.gkRentabilitaet, 5, 2)}</td></tr>
          <tr><td>Umsatzrentabilität</td><td><strong>${kz.umsatzRentabilitaet.toFixed(1)}%</strong></td><td>&gt;&nbsp;3%</td><td>${ampel(kz.umsatzRentabilitaet, 3, 1)}</td></tr>
          <tr><td><strong>Liquidität</strong></td><td colspan="3"></td></tr>
          <tr><td>Liquidität 1. Grades</td><td><strong>${kz.liquiditaet1.toFixed(1)}%</strong></td><td>10-30%</td><td>${kz.liquiditaet1 >= 10 && kz.liquiditaet1 <= 30 ? '<span style="color:var(--success);">🟢</span>' : kz.liquiditaet1 >= 5 ? '<span style="color:var(--warning);">🟡</span>' : '<span style="color:var(--error);">🔴</span>'}</td></tr>
          <tr><td>Liquidität 2. Grades</td><td><strong>${kz.liquiditaet2.toFixed(1)}%</strong></td><td>~100%</td><td>${ampel(kz.liquiditaet2, 80, 50)}</td></tr>
          <tr><td>Liquidität 3. Grades</td><td><strong>${kz.liquiditaet3.toFixed(1)}%</strong></td><td>150-200%</td><td>${kz.liquiditaet3 >= 150 && kz.liquiditaet3 <= 200 ? '<span style="color:var(--success);">🟢</span>' : kz.liquiditaet3 >= 100 ? '<span style="color:var(--warning);">🟡</span>' : '<span style="color:var(--error);">🔴</span>'}</td></tr>
        </tbody>
      </table>
    `;
  });
}

// 7d. Optimale Bestellmenge
function calculateBestellmenge(bedarf, bestellkosten, lagerkostensatz) {
  if (bedarf <= 0 || bestellkosten <= 0 || lagerkostensatz <= 0) return 0;
  return Math.sqrt((2 * bedarf * bestellkosten) / lagerkostensatz);
}

function initBestellmengenRechner() {
  const container = document.getElementById('bestellmengen-rechner');
  if (!container) return;

  container.innerHTML = `
    <div class="interactive-calc">
      <h3>📦 Optimale Bestellmenge (Andler-Formel)</h3>
      <div class="calc-input-grid">
        <div class="calc-input-group"><label>Jahresbedarf (Stück)</label><input type="number" id="bm-bedarf" value="12000"></div>
        <div class="calc-input-group"><label>Bestellkosten pro Bestellung (€)</label><input type="number" id="bm-kosten" value="50"></div>
        <div class="calc-input-group"><label>Lagerkostensatz pro Stück/Jahr (€)</label><input type="number" id="bm-lager" value="0.60" step="0.05"></div>
      </div>
      <button class="quiz-retry-btn" id="bm-berechnen" style="margin:0;display:inline-block;">Berechnen</button>
      <div id="bm-ergebnis" class="calc-result"></div>
    </div>
  `;

  document.getElementById('bm-berechnen')?.addEventListener('click', function() {
    const bedarf = parseFloat(document.getElementById('bm-bedarf').value) || 0;
    const bestellkosten = parseFloat(document.getElementById('bm-kosten').value) || 0;
    const lagerkosten = parseFloat(document.getElementById('bm-lager').value) || 0;

    const xOpt = calculateBestellmenge(bedarf, bestellkosten, lagerkosten);
    const bestellHaeufigkeit = xOpt > 0 ? bedarf / xOpt : 0;

    document.getElementById('bm-ergebnis').innerHTML = `
      <p><strong>Optimale Bestellmenge (x<sub>opt</sub>):</strong> <span class="result-value">${Math.round(xOpt)} Stück</span></p>
      <p><strong>Optimale Bestellhäufigkeit:</strong> ${bestellHaeufigkeit.toFixed(1)} × pro Jahr ≈ alle ${(365/bestellHaeufigkeit).toFixed(0)} Tage</p>
      <p><strong>Durchschnittlicher Lagerbestand:</strong> ${Math.round(xOpt/2)} Stück</p>
      <p><strong>Minimale Gesamtkosten:</strong> ${(Math.sqrt(2 * bedarf * bestellkosten * lagerkosten)).toFixed(2)} €</p>
      <div class="formel-box">
        x<sub>opt</sub> = √(2 × ${bedarf.toLocaleString('de-AT')} × ${bestellkosten} / ${lagerkosten}) = ${Math.round(xOpt)} Stück
      </div>
    `;
  });
}

// 7e. ABC-Analyse
function calculateABC(artikel) {
  if (!artikel || !artikel.length) return [];

  // Calculate consumption values
  const items = artikel.map((a, i) => ({
    ...a,
    value: (a.menge || 0) * (a.preis || 0),
    index: i,
    klasse: ''
  }));

  // Sort by value descending
  items.sort((a, b) => b.value - a.value);

  const totalValue = items.reduce((sum, i) => sum + i.value, 0);
  let cumulative = 0;

  items.forEach(item => {
    cumulative += item.value;
    item.percent = totalValue > 0 ? (item.value / totalValue) * 100 : 0;
    item.cumPercent = (cumulative / totalValue) * 100;

    if (item.cumPercent <= 80) item.klasse = 'A';
    else if (item.cumPercent <= 95) item.klasse = 'B';
    else item.klasse = 'C';
  });

  return items;
}

function initABCRechner() {
  const container = document.getElementById('abc-rechner');
  if (!container) return;

  container.innerHTML = `
    <div class="interactive-calc">
      <h3>📊 ABC-Analyse Rechner</h3>
      <p style="font-size:0.85rem;color:var(--text-secondary);">Gib 5-10 Artikel mit Menge und Preis ein.</p>
      <div id="abc-rows">
        <div class="calc-input-grid" style="grid-template-columns:1fr 1fr 1fr auto;">
          <div class="calc-input-group"><label>Artikelname</label><input type="text" class="abc-name" value="Artikel A" style="font-size:0.8rem;"></div>
          <div class="calc-input-group"><label>Menge</label><input type="number" class="abc-menge" value="100"></div>
          <div class="calc-input-group"><label>Preis/Stück (€)</label><input type="number" class="abc-preis" value="80" step="0.5"></div>
        </div>
      </div>
      <button class="quiz-retry-btn" id="abc-add" style="margin:0.5rem 0;display:inline-block;font-size:0.8rem;padding:0.4rem 0.8rem;">+ Zeile hinzufügen</button>
      <button class="quiz-retry-btn" id="abc-berechnen" style="margin:0;display:inline-block;">Analysieren</button>
      <div id="abc-ergebnis" class="calc-result"></div>
    </div>
  `;

  document.getElementById('abc-add')?.addEventListener('click', function() {
    const rows = document.getElementById('abc-rows');
    const idx = rows.children.length + 1;
    const div = document.createElement('div');
    div.className = 'calc-input-grid';
    div.style.gridTemplateColumns = '1fr 1fr 1fr auto';
    div.innerHTML = `
      <div class="calc-input-group"><label>Artikelname</label><input type="text" class="abc-name" value="Artikel ${String.fromCharCode(64+idx)}" style="font-size:0.8rem;"></div>
      <div class="calc-input-group"><label>Menge</label><input type="number" class="abc-menge" value="${Math.floor(Math.random()*200+20)}"></div>
      <div class="calc-input-group"><label>Preis/Stück (€)</label><input type="number" class="abc-preis" value="${(Math.random()*100+10).toFixed(0)}" step="0.5"></div>
    `;
    rows.appendChild(div);
  });

  document.getElementById('abc-berechnen')?.addEventListener('click', function() {
    const names = document.querySelectorAll('.abc-name');
    const menges = document.querySelectorAll('.abc-menge');
    const preises = document.querySelectorAll('.abc-preis');

    const artikel = [];
    names.forEach((n, i) => {
      const menge = parseFloat(menges[i]?.value) || 0;
      const preis = parseFloat(preises[i]?.value) || 0;
      if (menge > 0 && preis > 0) {
        artikel.push({ name: n.value || `Artikel ${i+1}`, menge, preis });
      }
    });

    const result = calculateABC(artikel);

    let html = `<table class="calc-output-table"><thead><tr><th>Artikel</th><th>Menge</th><th>Preis/Stk</th><th>Verbrauchswert</th><th>%</th><th>Kum. %</th><th>Klasse</th></tr></thead><tbody>`;
    const classColors = { A: 'var(--error)', B: 'var(--warning)', C: 'var(--success)' };
    result.forEach(item => {
      html += `<tr>
        <td>${item.name}</td>
        <td>${item.menge.toLocaleString('de-AT')}</td>
        <td>${item.preis.toFixed(2)} €</td>
        <td><strong>${item.value.toFixed(2)} €</strong></td>
        <td>${item.percent.toFixed(1)}%</td>
        <td>${item.cumPercent.toFixed(1)}%</td>
        <td style="font-weight:bold;color:${classColors[item.klasse]};">${item.klasse}</td>
      </tr>`;
    });
    html += `</tbody></table>`;

    html += `<p style="margin-top:1rem;">
      <strong>Ergebnis:</strong>
      <span style="color:var(--error);font-weight:bold;">A-Artikel</span> (80% Wert, ~20% Menge) → höchste Kontrolle |
      <span style="color:var(--warning);font-weight:bold;">B-Artikel</span> (15% Wert, ~30% Menge) |
      <span style="color:var(--success);font-weight:bold;">C-Artikel</span> (5% Wert, ~50% Menge) → vereinfachte Verwaltung
    </p>`;

    document.getElementById('abc-ergebnis').innerHTML = html;
  });
}

// 7f. Investitionsrechner
function calculateInvestition(method, data) {
  // Implementierung erfolgt in Investitionsrechnung-Seite
  return {};
}

function initInvestitionsRechner() {
  const container = document.getElementById('investitions-rechner');
  if (!container) return;

  container.innerHTML = `
    <div class="interactive-calc">
      <h3>📊 Investitionsrechner</h3>
      <div class="calc-input-grid">
        <div class="calc-input-group">
          <label>Methode</label>
          <select id="inv-methode">
            <option value="kostenvergleich">Kostenvergleichsrechnung</option>
            <option value="rentabilitaet">Rentabilitätsvergleich</option>
            <option value="amortisation">Amortisationsrechnung</option>
            <option value="kapitalwert">Kapitalwertmethode</option>
          </select>
        </div>
      </div>
      <div id="inv-inputs">
        <div class="calc-input-grid">
          <div class="calc-input-group"><label>Anschaffungskosten (€)</label><input type="number" id="inv-ak" value="100000"></div>
          <div class="calc-input-group"><label>Nutzungsdauer (Jahre)</label><input type="number" id="inv-nd" value="5"></div>
          <div class="calc-input-group"><label>Kalkulationszins (%)</label><input type="number" id="inv-zins" value="8" step="0.5"></div>
          <div class="calc-input-group"><label>Jährlicher Rückfluss (€)</label><input type="number" id="inv-rueck" value="28000"></div>
        </div>
      </div>
      <button class="quiz-retry-btn" id="inv-berechnen" style="margin:0;display:inline-block;">Berechnen</button>
      <div id="inv-ergebnis" class="calc-result"></div>
    </div>
  `;

  document.getElementById('inv-berechnen')?.addEventListener('click', function() {
    const methode = document.getElementById('inv-methode').value;
    const ak = parseFloat(document.getElementById('inv-ak').value) || 0;
    const nd = parseInt(document.getElementById('inv-nd').value) || 1;
    const zins = parseFloat(document.getElementById('inv-zins').value) || 0;
    const rueck = parseFloat(document.getElementById('inv-rueck').value) || 0;

    let html = '';
    const afa = ak / nd;
    const avgKap = ak / 2; // Durchschnittliche Kapitalbindung
    const zinsKosten = avgKap * (zins / 100);

    if (methode === 'kostenvergleich') {
      const gesamtKosten = afa + zinsKosten;
      html = `
        <p><strong>Jährliche Abschreibung:</strong> ${afa.toFixed(2)} €</p>
        <p><strong>Durchschnittliche Kapitalbindung:</strong> ${avgKap.toFixed(2)} €</p>
        <p><strong>Kalkulatorische Zinsen (${zins}%):</strong> ${zinsKosten.toFixed(2)} €</p>
        <p><strong>Jährliche Gesamtkosten:</strong> <span class="result-value">${gesamtKosten.toFixed(2)} €</span></p>
        <p><em>Hinweis: Betriebskosten kommen je nach Investition dazu.</em></p>
      `;
    } else if (methode === 'rentabilitaet') {
      const gewinn = rueck - afa;
      const rent = ak > 0 ? ((gewinn + zinsKosten) / ak) * 100 : 0;
      html = `
        <p><strong>Durchschnittlicher Gewinn pro Jahr:</strong> ${gewinn.toFixed(2)} €</p>
        <p><strong>Kapitalbindung:</strong> ${avgKap.toFixed(2)} €</p>
        <p><strong>Rentabilität:</strong> <span class="result-value">${rent.toFixed(2)}%</span></p>
        <p><strong>Vergleich mit Kalkulationszins (${zins}%):</strong> ${rent >= zins ? '<span style="color:var(--success);">✅ Investition rentabel</span>' : '<span style="color:var(--error);">❌ Investition nicht rentabel</span>'}</p>
      `;
    } else if (methode === 'amortisation') {
      const zeit = rueck > 0 ? ak / rueck : 0;
      html = `
        <p><strong>Amortisationszeit:</strong> <span class="result-value">${zeit.toFixed(2)} Jahre</span></p>
        <p><strong>(= ${Math.floor(zeit)} Jahre und ${Math.round((zeit%1)*12)} Monate)</strong></p>
        <p><strong>Faustregel:</strong> Je kürzer die Amortisationszeit, desto geringer das Risiko.</p>
        <p>Bei Nutzungsdauer von ${nd} Jahren: ${zeit <= nd ? '<span style="color:var(--success);">✅ Investition amortisiert sich innerhalb der Nutzungsdauer</span>' : '<span style="color:var(--error);">❌ Investition amortisiert sich NICHT innerhalb der Nutzungsdauer</span>'}</p>
      `;
    } else if (methode === 'kapitalwert') {
      let kw = -ak;
      let table = `<table class="calc-output-table"><thead><tr><th>Jahr</th><th>Rückfluss (€)</th><th>Abzinsungsfaktor</th><th>Barwert (€)</th></tr></thead><tbody>`;
      for (let t = 1; t <= nd; t++) {
        const abf = 1 / Math.pow(1 + zins/100, t);
        const bw = rueck * abf;
        kw += bw;
        table += `<tr><td>${t}</td><td>${rueck.toFixed(2)}</td><td>${abf.toFixed(4)}</td><td>${bw.toFixed(2)}</td></tr>`;
      }
      table += `</tbody></table>`;

      html = table + `
        <p><strong>Kapitalwert:</strong> <span class="result-value">${kw.toFixed(2)} €</span></p>
        <p>${kw > 0 ? '<span style="color:var(--success);">✅ KW &gt; 0 → Investition ist vorteilhaft (rentabel)</span>' :
                 kw < 0 ? '<span style="color:var(--error);">❌ KW &lt; 0 → Investition ist nicht vorteilhaft</span>' :
                 '<span style="color:var(--warning);">⚠️ KW = 0 → Investition ist genau zum Kalkulationszins rentabel</span>'}</p>
      `;
    }

    document.getElementById('inv-ergebnis').innerHTML = html;
  });
}

// =======================================
// 8. SEARCH FUNCTION
// =======================================
function globalSearch(query) {
  // Search is handled on the dashboard
  const resultsContainer = document.getElementById('searchResults');
  if (!resultsContainer) return;

  if (!query || query.length < 2) {
    resultsContainer.classList.remove('active');
    return;
  }

  const q = query.toLowerCase();
  const index = buildSearchIndex();

  const results = index.filter(item =>
    item.title.toLowerCase().includes(q) ||
    item.keywords.some(k => k.toLowerCase().includes(q))
  ).slice(0, 10);

  if (results.length) {
    resultsContainer.innerHTML = results.map(r =>
      `<a href="${r.url}" class="search-result-item">
        <div class="sr-title">${r.title}</div>
        <div class="sr-path">${r.module} → ${r.topic}</div>
      </a>`
    ).join('');
    resultsContainer.classList.add('active');
  } else {
    resultsContainer.innerHTML = `<div class="search-result-item">Keine Ergebnisse für „${query}"</div>`;
    resultsContainer.classList.add('active');
  }
}

function buildSearchIndex() {
  // Global search index with all topics
  return [
    // Modul 1
    { title: 'Bilanz und Gewinn- und Verlustrechnung', url: 'modul1/bilanz-guv.html', module: 'Modul 1', topic: 'Externe Unternehmensrechnung', keywords: ['bilanz', 'guv', 'aktiv', 'passiv', 'jahresüberschuss', 'gewinn', 'verlust'] },
    { title: 'Rechnungen und Belege', url: 'modul1/rechnungen-belege.html', module: 'Modul 1', topic: 'Externe Unternehmensrechnung', keywords: ['rechnung', 'beleg', 'buchhaltung', 'rechnungslegung'] },
    { title: 'Buchungen', url: 'modul1/buchungen.html', module: 'Modul 1', topic: 'Externe Unternehmensrechnung', keywords: ['buchung', 'buchungssatz', 'konto', 'soll', 'haben'] },
    { title: 'Forderungsbewertung', url: 'modul1/forderungsbewertung.html', module: 'Modul 1', topic: 'Externe Unternehmensrechnung', keywords: ['forderung', 'ewb', 'pwb', 'wertberichtigung', 'ausfall'] },
    { title: 'Abschreibungen', url: 'modul1/abschreibungen.html', module: 'Modul 1', topic: 'Externe Unternehmensrechnung', keywords: ['afa', 'abschreibung', 'linear', 'degressiv', 'leistungsbezogen', 'teilwert'] },
    { title: 'Rückstellungen', url: 'modul1/rueckstellungen.html', module: 'Modul 1', topic: 'Externe Unternehmensrechnung', keywords: ['rückstellung', 'pension', 'steuer', 'garantie', 'prozess'] },
    { title: 'Bilanzanalyse', url: 'modul1/bilanzanalyse.html', module: 'Modul 1', topic: 'Externe Unternehmensrechnung', keywords: ['bilanzanalyse', 'horizontal', 'vertikal', 'benchmarking', 'struktur'] },
    { title: 'Kennzahlen', url: 'modul1/kennzahlen.html', module: 'Modul 1', topic: 'Externe Unternehmensrechnung', keywords: ['kennzahl', 'ek', 'fk', 'liquidität', 'rentabilität', 'kapitalstruktur'] },
    // Modul 2
    { title: 'Kostenrechnung', url: 'modul2/kostenrechnung.html', module: 'Modul 2', topic: 'Interne Unternehmensrechnung', keywords: ['kosten', 'kostenrechnung', 'bab', 'betriebsabrechnungsbogen', 'einzelkosten', 'gemeinkosten'] },
    { title: 'Break-Even-Analyse', url: 'modul2/break-even.html', module: 'Modul 2', topic: 'Interne Unternehmensrechnung', keywords: ['break even', 'bep', 'gewinnschwelle', 'deckungsbeitrag', 'fixkosten'] },
    { title: 'Make or Buy', url: 'modul2/make-or-buy.html', module: 'Modul 2', topic: 'Interne Unternehmensrechnung', keywords: ['make or buy', 'eigenfertigung', 'fremdbezug', 'outsourcing'] },
    { title: 'Direct Costing', url: 'modul2/direct-costing.html', module: 'Modul 2', topic: 'Interne Unternehmensrechnung', keywords: ['direct costing', 'teilkosten', 'deckungsbeitrag', 'db', 'fixkosten'] },
    { title: 'Engpässe', url: 'modul2/engpaesse.html', module: 'Modul 2', topic: 'Interne Unternehmensrechnung', keywords: ['engpass', 'produktionsprogramm', 'db pro engpasseinheit', 'kapazität'] },
    // Modul 3
    { title: 'Marketing-Mix', url: 'modul3/marketing-mix.html', module: 'Modul 3', topic: 'Betriebliche Funktionen', keywords: ['marketing', '4p', 'product', 'price', 'place', 'promotion', 'marketing mix'] },
    { title: 'Marktforschung', url: 'modul3/marktforschung.html', module: 'Modul 3', topic: 'Betriebliche Funktionen', keywords: ['marktforschung', 'umfrage', 'marktanalyse', 'primär', 'sekundär'] },
    { title: 'Produktpolitik', url: 'modul3/produktpolitik.html', module: 'Modul 3', topic: 'Betriebliche Funktionen', keywords: ['produkt', 'produktpolitik', 'lebenszyklus', 'marke', 'qualität'] },
    { title: 'Preispolitik', url: 'modul3/preispolitik.html', module: 'Modul 3', topic: 'Betriebliche Funktionen', keywords: ['preis', 'preispolitik', 'skimming', 'penetration', 'elastizität'] },
    { title: 'Distributionspolitik', url: 'modul3/distributionspolitik.html', module: 'Modul 3', topic: 'Betriebliche Funktionen', keywords: ['distribution', 'vertrieb', 'direkt', 'indirekt', 'e commerce'] },
    { title: 'Kommunikationspolitik', url: 'modul3/kommunikationspolitik.html', module: 'Modul 3', topic: 'Betriebliche Funktionen', keywords: ['kommunikation', 'werbung', 'pr', 'social media', 'influencer'] },
    { title: 'Beschaffungspolitik', url: 'modul3/beschaffungspolitik.html', module: 'Modul 3', topic: 'Betriebliche Funktionen', keywords: ['beschaffung', 'einkauf', 'lieferant', 'bestellmenge', 'andler'] },
    { title: 'Lagerhaltung', url: 'modul3/lagerhaltung.html', module: 'Modul 3', topic: 'Betriebliche Funktionen', keywords: ['lager', 'lagerhaltung', 'bestellpunkt', 'meldebestand', 'sicherheitsbestand'] },
    { title: 'ABC-Analyse', url: 'modul3/abc-analyse.html', module: 'Modul 3', topic: 'Betriebliche Funktionen', keywords: ['abc', 'analyse', 'klassifikation', 'xyz', 'artikel'] },
    // Modul 4
    { title: 'Aufbauorganisation', url: 'modul4/aufbauorganisation.html', module: 'Modul 4', topic: 'Organisation', keywords: ['aufbauorganisation', 'linie', 'stab', 'matrix', 'sparte', 'organisation'] },
    { title: 'Ablauforganisation', url: 'modul4/ablauforganisation.html', module: 'Modul 4', topic: 'Organisation', keywords: ['ablauforganisation', 'prozess', 'flussdiagramm', 'arbeitsschritt'] },
    { title: 'Projektorganisation', url: 'modul4/projektorganisation.html', module: 'Modul 4', topic: 'Organisation', keywords: ['projekt', 'gantt', 'netzplan', 'psp', 'projektmanagement'] },
    { title: 'Gesellschaftsformen', url: 'modul4/gesellschaftsformen.html', module: 'Modul 4', topic: 'Organisation', keywords: ['gesellschaft', 'og', 'kg', 'gmbh', 'ag', 'genossenschaft'] },
    { title: 'Produktionsfaktoren', url: 'modul4/produktionsfaktoren.html', module: 'Modul 4', topic: 'Organisation', keywords: ['produktionsfaktor', 'boden', 'kapital', 'arbeit', 'betriebsmittel'] },
    // Modul 5
    { title: 'Managementprozess', url: 'modul5/managementprozess.html', module: 'Modul 5', topic: 'Management', keywords: ['management', 'planung', 'organisation', 'führung', 'kontrolle'] },
    { title: 'Planung', url: 'modul5/planung.html', module: 'Modul 5', topic: 'Management', keywords: ['planung', 'strategie', 'operativ', 'taktisch'] },
    { title: 'BCG-Matrix', url: 'modul5/bcg-matrix.html', module: 'Modul 5', topic: 'Management', keywords: ['bcg', 'matrix', 'star', 'cash cow', 'question mark', 'dog', 'portfolio'] },
    { title: 'Unternehmensziele', url: 'modul5/unternehmensziele.html', module: 'Modul 5', topic: 'Management', keywords: ['ziel', 'unternehmensziel', 'vision', 'mission', 'strategisch'] },
    { title: 'Führungsstile', url: 'modul5/fuehrungsstile.html', module: 'Modul 5', topic: 'Management', keywords: ['führung', 'führungsstil', 'maslow', 'herzberg', 'mcgregor', 'hersey', 'blanchard'] },
    { title: 'Risikomanagement', url: 'modul5/risikomanagement.html', module: 'Modul 5', topic: 'Management', keywords: ['risiko', 'risikomanagement', 'fmea', 'matrix', 'identifikation'] },
    { title: 'Krisenmanagement', url: 'modul5/krisenmanagement.html', module: 'Modul 5', topic: 'Management', keywords: ['krise', 'krisenmanagement', 'krisenplan', 'eskalation'] },
    { title: 'Finanzierung', url: 'modul5/finanzierung.html', module: 'Modul 5', topic: 'Management', keywords: ['finanzierung', 'kredit', 'leasing', 'factoring', 'crowdfunding', 'ek', 'fk'] },
    { title: 'Investitionsrechnung', url: 'modul5/investitionsrechnung.html', module: 'Modul 5', topic: 'Management', keywords: ['investition', 'kapitalwert', 'amortisation', 'rentabilität', 'kostenvergleich'] },
    { title: 'Unternehmenszusammenschlüsse', url: 'modul5/unternehmenszusammen-schluesse.html', module: 'Modul 5', topic: 'Management', keywords: ['zusammenschluss', 'fusion', 'merger', 'akquisition', 'kartell', 'joint venture'] },
    { title: 'Businessplan', url: 'modul5/businessplan.html', module: 'Modul 5', topic: 'Management', keywords: ['businessplan', 'geschäftsplan', 'executive summary', 'finanzplanung'] },
    // Modul 6
    { title: 'Recht und Staat', url: 'modul6/recht-staat.html', module: 'Modul 6', topic: 'Rechtsgrundlagen', keywords: ['recht', 'staat', 'verfassung', 'gesetz', 'verordnung', 'gewalten'] },
    { title: 'Sachenrecht', url: 'modul6/sachenrecht.html', module: 'Modul 6', topic: 'Rechtsgrundlagen', keywords: ['sachenrecht', 'eigentum', 'besitz', 'grundbuch', 'dienstbarkeit'] },
    { title: 'Schadenersatz', url: 'modul6/schadenersatz.html', module: 'Modul 6', topic: 'Rechtsgrundlagen', keywords: ['schadenersatz', 'haftung', 'phg', 'verschulden', 'kausalität'] },
    { title: 'Kaufvertrag', url: 'modul6/kaufvertrag.html', module: 'Modul 6', topic: 'Rechtsgrundlagen', keywords: ['kaufvertrag', 'kauf', 'gewährleistung', 'garantie', 'verzug', 'mangel'] },
    { title: 'Gesellschaftsformen (Recht)', url: 'modul6/gesellschaftsformen-recht.html', module: 'Modul 6', topic: 'Rechtsgrundlagen', keywords: ['personenrecht', 'geschäftsfähigkeit', 'firmenbuch', 'rechtsform'] },
    { title: 'Wirtschaftsrecht', url: 'modul6/wirtschaftsrecht.html', module: 'Modul 6', topic: 'Rechtsgrundlagen', keywords: ['wirtschaftsrecht', 'agb', 'kschg', 'wettbewerb', 'uwg', 'konsumentenschutz'] },
  ];
}

// =======================================
// 9. PRINT
// =======================================
function printSummary() {
  window.print();
}

// =======================================
// 10. ACTIVITY TRACKING
// =======================================
function trackActivity(pageId, pageName) {
  if (!pageId) return;
  try {
    const activities = JSON.parse(localStorage.getItem('htl_bwm_activity') || '[]');
    activities.unshift({
      id: pageId,
      name: pageName || document.title,
      time: new Date().toISOString(),
      url: window.location.href
    });
    // Keep only last 20
    if (activities.length > 20) activities.length = 20;
    localStorage.setItem('htl_bwm_activity', JSON.stringify(activities));
  } catch(e) {}
}

function getLastActivity() {
  try {
    return JSON.parse(localStorage.getItem('htl_bwm_activity') || '[]');
  } catch(e) { return []; }
}

// =======================================
// 11. INIT ON PAGE LOAD
// =======================================
document.addEventListener('DOMContentLoaded', function() {
  // Load dark mode preference
  loadDarkModePreference();

  // Initialize tabs
  initTabs();

  // Initialize sidebar
  initSidebar();
  highlightCurrentPage();

  // Update global progress
  updateGlobalProgressDisplay();

  // Track page visit
  const pageId = document.querySelector('[data-page-id]')?.dataset.pageId;
  if (pageId) {
    updateProgress(pageId);
    trackActivity(pageId);
  }

  // Initialize calculators if present
  if (document.getElementById('afa-rechner')) initAfARechner();
  if (document.getElementById('bep-rechner')) initBEPRechner();
  if (document.getElementById('kennzahlen-rechner')) initKennzahlenRechner();
  if (document.getElementById('bestellmengen-rechner')) initBestellmengenRechner();
  if (document.getElementById('abc-rechner')) initABCRechner();
  if (document.getElementById('investitions-rechner')) initInvestitionsRechner();

  // Initialize quiz if data present
  if (typeof quizData !== 'undefined' && document.getElementById('quiz-container')) {
    initQuiz(quizData);
  }

  // Initialize flashcards if data present
  if (typeof flashcards !== 'undefined' && document.getElementById('flashcard-container')) {
    initFlashcards(flashcards);
  }

  // Dashboard search
  const searchInput = document.getElementById('globalSearch');
  if (searchInput) {
    searchInput.addEventListener('input', function() {
      globalSearch(this.value);
    });
    document.addEventListener('click', function(e) {
      if (!e.target.closest('.search-container')) {
        const results = document.getElementById('searchResults');
        if (results) results.classList.remove('active');
      }
    });
  }

  // Update page-specific progress display
  const pageProgressFill = document.getElementById('pageProgressFill');
  const pageProgressText = document.getElementById('pageProgressText');
  if (pageId && pageProgressFill && pageProgressText) {
    const result = loadQuizResult(pageId);
    if (result && result.max > 0) {
      const pct = Math.round((result.score / result.max) * 100);
      pageProgressFill.style.width = pct + '%';
      pageProgressText.textContent = `Quiz: ${result.score}/${result.max} (${pct}%)`;
    } else {
      pageProgressFill.style.width = '0%';
      pageProgressText.textContent = 'Noch nicht bearbeitet';
    }
  }
});
