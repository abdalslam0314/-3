
(function() {
  const { meta, content, quizzes } = window.APP_DATA;
  const navEl = document.getElementById('sidebarNav');
  const mainEl = document.getElementById('mainContent');
  const searchInput = document.getElementById('searchInput');
  const sidebar = document.getElementById('sidebar');
  const menuToggle = document.getElementById('menuToggle');
  const themeToggle = document.getElementById('themeToggle');

  // Quiz state
  const quizModal = document.getElementById('quizModal');
  const quizTitleEl = document.getElementById('quizTitle');
  const quizCountText = document.getElementById('quizCountText');
  const quizPercentText = document.getElementById('quizPercentText');
  const quizProgressFill = document.getElementById('quizProgressFill');
  const quizScorePill = document.getElementById('quizScorePill');
  const quizBody = document.getElementById('quizBody');
  const closeQuizBtn = document.getElementById('closeQuizBtn');

  let currentId = meta[0].id;
  let activeQuiz = [];
  let qIndex = 0;
  let score = 0;
  let answered = false;

  // Render Sidebar
  function renderNav(filter = '') {
    const f = filter.trim().toLowerCase();
    const groups = {};
    meta.forEach(item => {
      if (f && !item.title.toLowerCase().includes(f) && !item.subtitle.toLowerCase().includes(f)) return;
      if (!groups[item.group]) groups[item.group] = [];
      groups[item.group].push(item);
    });
    let out = '';
    Object.keys(groups).forEach(g => {
      out += `<div class="nav-group-title">${g}</div>`;
      groups[g].forEach(item => {
        const active = item.id === currentId ? ' active' : '';
        out += `<button class="nav-item${active}" data-id="${item.id}">
          <i class="fa-solid ${item.icon}"></i>
          <span>${item.title}</span>
          <span class="nav-badge">${item.quizCount} س</span>
        </button>`;
      });
    });
    navEl.innerHTML = out || '<p style="padding:12px;color:var(--text-muted);font-size:0.9rem;">لا توجد نتائج مطابقة.</p>';
    navEl.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
        selectSection(btn.dataset.id);
        sidebar.classList.remove('open');
      });
    });
  }

  function selectSection(id) {
    currentId = id;
    const item = meta.find(m => m.id === id);
    if (!item) return;
    renderNav(searchInput.value);
    mainEl.innerHTML = `
      <article class="section-card">
        <header class="section-header">
          <div>
            <span class="section-tag">${item.group}</span>
            <h2>${item.title}: ${item.subtitle}</h2>
          </div>
          <button class="btn-exam" id="topStartExamBtn">
            <i class="fa-solid fa-expand"></i>
            <span>وضع الامتحان (${item.quizCount} سؤالاً)</span>
          </button>
        </header>
        ${content[id]}
        <div class="exam-cta">
          <h4>جاهز تختبر نفسك في «${item.title}»؟</h4>
          <p>يفتح الاختبار في وضع ملء الشاشة مع عداد للدرجات وإظهار الإجابة الصحيحة والتعليل العلمي فوراً بعد كل سؤال.</p>
          <button class="btn-exam" id="bottomStartExamBtn">
            <i class="fa-solid fa-expand"></i>
            <span>اضغط للامتحان (وضع ملء الشاشة)</span>
          </button>
        </div>
      </article>
    `;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.getElementById('topStartExamBtn').addEventListener('click', () => openQuiz(id));
    document.getElementById('bottomStartExamBtn').addEventListener('click', () => openQuiz(id));
  }

  function openQuiz(id) {
    const item = meta.find(m => m.id === id);
    activeQuiz = quizzes[id] || [];
    if (!activeQuiz.length) return;
    qIndex = 0; score = 0; answered = false;
    quizTitleEl.textContent = `اختبار: ${item.title}`;
    quizModal.classList.add('open');
    document.body.style.overflow = 'hidden';
    renderQuestion();
  }

  function closeQuiz() {
    quizModal.classList.remove('open');
    document.body.style.overflow = '';
  }

  function renderQuestion() {
    answered = false;
    const total = activeQuiz.length;
    const q = activeQuiz[qIndex];
    const pct = Math.round((qIndex / total) * 100);
    quizCountText.textContent = `السؤال ${qIndex + 1} من ${total}`;
    quizPercentText.textContent = `${pct}%`;
    quizProgressFill.style.width = `${pct}%`;
    quizScorePill.textContent = `الدرجة: ${score} / ${total}`;

    const optsHtml = q.options.map((opt, idx) =>
      `<button class="quiz-opt-btn" data-idx="${idx}">${opt}</button>`
    ).join('');

    quizBody.innerHTML = `
      <div class="quiz-question-card">
        <div class="quiz-q-text">${qIndex + 1}. ${q.q}</div>
        <div class="quiz-options">${optsHtml}</div>
        <div class="quiz-feedback" id="quizFeedback">
          <h5 id="fbTitle"></h5>
          <p id="fbRationale"></p>
        </div>
        <div class="quiz-nav">
          <button class="btn-next" id="nextQBtn" style="display:none;">${qIndex + 1 < total ? 'السؤال التالي ←' : 'عرض النتيجة النهائية'}</button>
        </div>
      </div>
    `;

    quizBody.querySelectorAll('.quiz-opt-btn').forEach(btn => {
      btn.addEventListener('click', () => handleAnswer(parseInt(btn.dataset.idx, 10)));
    });
    document.getElementById('nextQBtn').addEventListener('click', () => {
      if (qIndex + 1 < total) { qIndex++; renderQuestion(); }
      else { renderResult(); }
    });
  }

  function handleAnswer(selectedIdx) {
    if (answered) return;
    answered = true;
    const q = activeQuiz[qIndex];
    const isCorrect = selectedIdx === q.a;
    if (isCorrect) score++;

    quizBody.querySelectorAll('.quiz-opt-btn').forEach((btn, idx) => {
      btn.disabled = true;
      if (idx === q.a) btn.classList.add('correct');
      else if (idx === selectedIdx && !isCorrect) btn.classList.add('wrong');
    });

    const fb = document.getElementById('quizFeedback');
    fb.className = `quiz-feedback show ${isCorrect ? 'ok' : 'bad'}`;
    document.getElementById('fbTitle').textContent = isCorrect
      ? '✓ إجابة صحيحة! أحسنت.'
      : `✗ إجابة غير صحيحة. الإجابة الصحيحة هي: «${q.options[q.a]}»`;
    document.getElementById('fbRationale').textContent = `التعليل: ${q.r}`;

    quizScorePill.textContent = `الدرجة: ${score} / ${activeQuiz.length}`;
    const pct = Math.round(((qIndex + 1) / activeQuiz.length) * 100);
    quizPercentText.textContent = `${pct}%`;
    quizProgressFill.style.width = `${pct}%`;
    document.getElementById('nextQBtn').style.display = 'inline-block';
  }

  function renderResult() {
    const total = activeQuiz.length;
    const pct = Math.round((score / total) * 100);
    const msg = pct >= 90 ? 'ممتاز جداً! أداء رائع.' : pct >= 75 ? 'جيد جداً! استمر في المراجعة.' : pct >= 50 ? 'جيد، يمكنك التحسن أكثر بإعادة المحاولة.' : 'تحتاج لمراجعة الفصل مرة أخرى والمحاولة مجدداً.';
    quizBody.innerHTML = `
      <div class="quiz-result">
        <h2>انتهى الاختبار 🎉</h2>
        <div class="big-score">${score} / ${total}</div>
        <p style="font-size:1.15rem;font-weight:700;margin-bottom:8px;">النسبة المئوية: ${pct}%</p>
        <p style="color:var(--text-muted);margin-bottom:24px;">${msg}</p>
        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
          <button class="btn-exam" id="retryQuizBtn"><i class="fa-solid fa-rotate-right"></i> إعادة الاختبار</button>
          <button class="btn-next" id="doneQuizBtn">العودة للدرس</button>
        </div>
      </div>
    `;
    document.getElementById('retryQuizBtn').addEventListener('click', () => { qIndex = 0; score = 0; renderQuestion(); });
    document.getElementById('doneQuizBtn').addEventListener('click', closeQuiz);
  }

  searchInput.addEventListener('input', () => renderNav(searchInput.value));
  menuToggle.addEventListener('click', () => sidebar.classList.toggle('open'));
  closeQuizBtn.addEventListener('click', closeQuiz);

  // Theme toggle
  if (localStorage.getItem('theme') === 'dark') {
    document.body.classList.add('dark');
    themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
  }
  themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark');
    const isDark = document.body.classList.contains('dark');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    themeToggle.innerHTML = isDark ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
  });

  // Init
  selectSection(currentId);
})();
