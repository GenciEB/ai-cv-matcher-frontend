let coverLetterText = '';

function switchTab(name) {
  const names = ['overview', 'keywords', 'suggestions', 'cover'];
  document.querySelectorAll('.tab').forEach((t, i) => {
    t.classList.toggle('active', names[i] === name);
  });
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.getElementById('tab-' + name).classList.add('active');
}

function setLoading(on) {
  document.getElementById('analyze-btn').disabled = on;
  document.getElementById('spinner').style.display = on ? 'block' : 'none';
  document.getElementById('btn-text').textContent = on ? 'Analysing...' : 'Analyse Match';
  document.getElementById('loading-state').style.display = on ? 'block' : 'none';
  document.getElementById('results').style.display = 'none';
}

function showError(msg) {
  const el = document.getElementById('error-box');
  el.textContent = msg;
  el.style.display = 'block';
}

function hideError() {
  document.getElementById('error-box').style.display = 'none';
}

function reset() {
  document.getElementById('cv-input').value = '';
  document.getElementById('jd-input').value = '';
  document.getElementById('results').style.display = 'none';
  hideError();
}

function renderScore(score) {
  const circle = document.getElementById('score-circle');
  document.getElementById('score-num').textContent = score;

  let color, border, label, desc;
  if (score >= 80) {
    color = '#3b6d11'; border = '#639922';
    label = 'Strong match'; desc = 'Your profile aligns well with this role.';
  } else if (score >= 60) {
    color = '#854f0b'; border = '#ef9f27';
    label = 'Decent match'; desc = 'Some gaps, but worth applying with targeted tweaks.';
  } else {
    color = '#a32d2d'; border = '#e24b4a';
    label = 'Low match'; desc = 'Significant gaps — consider tailoring your CV heavily.';
  }

  circle.style.color = color;
  circle.style.borderColor = border;
  document.getElementById('score-title').textContent = label;
  document.getElementById('score-desc').textContent = desc;
}

async function analyze() {
  const cv = document.getElementById('cv-input').value.trim();
  const jd = document.getElementById('jd-input').value.trim();
  hideError();

  if (!cv || !jd) {
    showError('Please paste both your CV and a job description before analysing.');
    return;
  }

  setLoading(true);

  try {
    const resp = await fetch('/api/analyse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cv, jd }),
    });

    const result = await resp.json();
    if (!resp.ok) throw new Error(result.error || 'Server error');

    renderScore(result.score);
    document.getElementById('summary-text').textContent = result.summary;

    const matchedEl = document.getElementById('matched-tags');
    matchedEl.innerHTML = '';
    (result.matched_keywords || []).forEach(k => {
      const t = document.createElement('span');
      t.className = 'tag tag-match';
      t.textContent = k;
      matchedEl.appendChild(t);
    });

    const missingEl = document.getElementById('missing-tags');
    missingEl.innerHTML = '';
    (result.missing_keywords || []).forEach(k => {
      const t = document.createElement('span');
      t.className = 'tag tag-missing';
      t.textContent = k;
      missingEl.appendChild(t);
    });

    const sugList = document.getElementById('suggestions-list');
    sugList.innerHTML = '';
    (result.suggestions || []).forEach(s => {
      const li = document.createElement('li');
      li.className = 'suggestion-item';
      li.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 18 18" fill="none">
          <circle cx="9" cy="9" r="7.5" stroke="#1a56db" stroke-width="1.3"/>
          <path d="M6 9l2 2 4-4" stroke="#1a56db" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span>${s}</span>`;
      sugList.appendChild(li);
    });

    coverLetterText = result.cover_letter || '';
    document.getElementById('cover-text').textContent = coverLetterText;

    setLoading(false);
    document.getElementById('results').style.display = 'block';
    switchTab('overview');

  } catch (e) {
    setLoading(false);
    showError('Something went wrong: ' + e.message);
  }
}

function copyCover() {
  if (!coverLetterText) return;
  navigator.clipboard.writeText(coverLetterText).then(() => {
    const btn = document.querySelector('.copy-btn');
    btn.textContent = 'Copied!';
    setTimeout(() => btn.textContent = 'Copy', 2000);
  });
}
