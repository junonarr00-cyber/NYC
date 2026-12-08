// --- DEFAULT AVATAR SVG ---
const DEFAULT_AVATAR = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
  '<rect width="100" height="100" fill="#2b1e66"/>' +
  '<circle cx="50" cy="38" r="18" fill="#c084fc"/>' +
  '<path d="M20 88 C20 65, 80 65, 80 88" fill="#c084fc"/>' +
  '</svg>'
);

// --- SAFE STORAGE ---
let memoryAppData = null;

function getDefaultAppData() {
  return {
    thoughts: [],
    islands: [],
    achievements: [],
    weightFeature: {
      removedPermanently: false,
      age: '',
      heightCm: '',
      entries: []
    },
    profile: {
      name: 'Explorer',
      pronouns: '',
      bio: '',
      avatar: '',
      banner: ''
    }
  };
}

function ensureAppSchema(data) {
  const d = data || {};
  const def = getDefaultAppData();
  const wf = d.weightFeature || {};
  return {
    thoughts: Array.isArray(d.thoughts) ? d.thoughts : [],
    islands: Array.isArray(d.islands) ? d.islands : [],
    achievements: Array.isArray(d.achievements) ? d.achievements : [],
    weightFeature: {
      removedPermanently: Boolean(wf.removedPermanently),
      age: (wf.age !== undefined && wf.age !== null) ? String(wf.age) : '',
      heightCm: (wf.heightCm !== undefined && wf.heightCm !== null) ? String(wf.heightCm) : '',
      entries: Array.isArray(wf.entries) ? wf.entries : []
    },
    profile: {
      name: (d.profile && d.profile.name) ? String(d.profile.name) : def.profile.name,
      pronouns: (d.profile && d.profile.pronouns) ? String(d.profile.pronouns) : '',
      bio: (d.profile && d.profile.bio) ? String(d.profile.bio) : '',
      avatar: (d.profile && d.profile.avatar) ? String(d.profile.avatar) : '',
      banner: (d.profile && d.profile.banner) ? String(d.profile.banner) : ''
    }
  };
}

function loadAppData() {
  try {
    const raw = localStorage.getItem('cosmic_mind_data_v1');
    const parsed = raw ? JSON.parse(raw) : (memoryAppData || getDefaultAppData());
    return ensureAppSchema(parsed);
  } catch (err) {
    return ensureAppSchema(memoryAppData || getDefaultAppData());
  }
}

function saveAppData() {
  appData = ensureAppSchema(appData);
  memoryAppData = appData;
  try {
    localStorage.setItem('cosmic_mind_data_v1', JSON.stringify(appData));
  } catch (err) {}
}

// --- BACKUP EXPORT / IMPORT ---
function exportBackup() {
  const msgEl = document.getElementById('backup-msg');
  try {
    const jsonText = JSON.stringify(ensureAppSchema(appData), null, 2);
    const blob = new Blob([jsonText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cosmic-mind-backup-' + formatDateKey(new Date()) + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    if (msgEl) {
      msgEl.className = 'feedback-msg success';
      msgEl.textContent = '✓ Backup downloaded.';
    }
  } catch (err) {
    if (msgEl) {
      msgEl.className = 'feedback-msg error';
      msgEl.textContent = 'Could not export backup.';
    }
  }
}

function importBackup(event) {
  const file = event.target.files && event.target.files[0];
  const msgEl = document.getElementById('backup-msg');
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const parsed = JSON.parse(String(e.target.result || ''));
      appData = ensureAppSchema(parsed);
      saveAppData();
      updateTopBar();
      renderProfile();
      if (msgEl) {
        msgEl.className = 'feedback-msg success';
        msgEl.textContent = '✓ Backup restored!';
      }
    } catch (err) {
      if (msgEl) {
        msgEl.className = 'feedback-msg error';
        msgEl.textContent = 'Invalid JSON file.';
      }
    }
    event.target.value = '';
  };
  reader.readAsText(file);
}

// --- DATE FORMATTING (CLEARLY SEPARATED) ---
function formatDateKey(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + d;
}

function formatDateTimeLocalValue(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  const hh = String(dateObj.getHours()).padStart(2, '0');
  const mm = String(dateObj.getMinutes()).padStart(2, '0');
  return y + '-' + m + '-' + d + 'T' + hh + ':' + mm;
}

function parseDateKeyToObj(dateKey) {
  const parts = String(dateKey || '').split('-');
  if (parts.length === 3) {
    const y = Number(parts[0]);
    const m = Number(parts[1]) - 1;
    const d = Number(parts[2]);
    const dt = new Date(y, m, d);
    if (!isNaN(dt.getTime())) return dt;
  }
  return new Date();
}

function parseDateTimeLocalToObj(val) {
  if (!val || String(val).indexOf('T') === -1) return new Date();
  const split = String(val).split('T');
  const dParts = split[0].split('-');
  const tParts = split[1].split(':');
  if (dParts.length === 3 && tParts.length >= 2) {
    const dt = new Date(
      Number(dParts[0]),
      Number(dParts[1]) - 1,
      Number(dParts[2]),
      Number(tParts[0]),
      Number(tParts[1]),
      0
    );
    if (!isNaN(dt.getTime())) return dt;
  }
  return new Date();
}

function formatPrettyDate(dateObj) {
  return dateObj.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

function formatPrettyDateTime(dateObj) {
  const datePart = formatPrettyDate(dateObj);
  const timePart = dateObj.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit'
  });
  return { datePart, timePart };
}

function renderMetaStamp(datePart, timePart) {
  const safeDate = escapeHtml(datePart || '');
  const safeTime = escapeHtml(timePart || '');
  if (safeDate && safeTime) {
    return '<div class="meta-stamp"><span>📅 ' + safeDate + '</span><span>•</span><span>🕒 ' + safeTime + '</span></div>';
  }
  return '<div class="meta-stamp"><span>📅 ' + (safeDate || safeTime) + '</span></div>';
}

// --- GENERATE STARS ---
function initStars() {
  const starsContainer = document.getElementById('stars-bg');
  if (!starsContainer) return;
  starsContainer.innerHTML = '';

  const starCount = window.innerWidth < 640 ? 75 : 115;
  for (let i = 0; i < starCount; i++) {
    const star = document.createElement('div');
    star.className = 'star';
    const size = Math.random() * 2.4 + 1;
    star.style.width = size + 'px';
    star.style.height = size + 'px';
    star.style.top = (Math.random() * 100) + '%';
    star.style.left = (Math.random() * 100) + '%';
    star.style.animationDuration = (Math.random() * 3 + 1.5) + 's';
    starsContainer.appendChild(star);
  }
}

// --- STATE ---
let appData = loadAppData();
let calDate = new Date();
let selectedCalDateStr = null;
let activeIslandId = null;
let activeGoalId = null;
let weightDateMode = 'quick';
let selectedWeightDateKey = formatDateKey(new Date());
let selectedWeightDateTimeVal = formatDateTimeLocalValue(new Date());
let animationFrameId = null;
let bubblesPhysics = [];

function stopBubbleAnimation() {
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
}

// --- TOP BAR & HUB ---
function updateTopBar() {
  const name = appData.profile.name || 'Explorer';
  const welcomeEl = document.getElementById('welcome-user');
  const miniAv = document.getElementById('hub-mini-avatar');
  const weightCloud = document.getElementById('weight-cloud');

  if (welcomeEl) welcomeEl.textContent = name;
  if (miniAv) miniAv.src = appData.profile.avatar || DEFAULT_AVATAR;
  if (weightCloud) {
    weightCloud.style.display = appData.weightFeature.removedPermanently ? 'none' : 'flex';
  }
}

// --- NAVIGATION ---
function showScreen(id) {
  const screens = document.querySelectorAll('.screen');
  for (let i = 0; i < screens.length; i++) {
    screens[i].classList.remove('active');
  }
  const target = document.getElementById(id);
  if (target) {
    target.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function goHome() {
  stopBubbleAnimation();
  appData = loadAppData();
  updateTopBar();
  showScreen('hub-screen');
}

function openSection(section) {
  stopBubbleAnimation();
  appData = loadAppData();

  if (section === 'profile') {
    renderProfile();
    showScreen('profile-screen');
  } else if (section === 'weight') {
    if (appData.weightFeature.removedPermanently) {
      goHome();
      return;
    }
    renderWeightSection();
    showScreen('weight-screen');
  } else if (section === 'calendar') {
    calDate = new Date();
    renderCalendar();
    showScreen('calendar-screen');
  } else if (section === 'thoughts') {
    renderThoughts();
    showScreen('thoughts-screen');
  } else if (section === 'goals') {
    const searchInput = document.getElementById('global-goal-search');
    const searchRes = document.getElementById('search-results');
    if (searchInput) searchInput.value = '';
    if (searchRes) searchRes.innerHTML = '';
    renderIslands();
    showScreen('goals-screen');
  } else if (section === 'achievements') {
    renderAchievements();
    showScreen('achievements-screen');
  }
}

// --- PROFILE ---
function handleImageUpload(event, type) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    const dataUrl = e.target.result;
    if (type === 'avatar') {
      appData.profile.avatar = dataUrl;
    } else if (type === 'banner') {
      appData.profile.banner = dataUrl;
    }
    saveAppData();
    renderProfile();
    updateTopBar();
  };
  reader.readAsDataURL(file);
}

function saveProfileDetails() {
  const nameVal = document.getElementById('profile-name-input').value.trim();
  appData.profile.name = nameVal || 'Explorer';
  appData.profile.pronouns = document.getElementById('profile-pronouns-input').value.trim();
  appData.profile.bio = document.getElementById('profile-bio-input').value.trim();

  saveAppData();
  updateTopBar();
  renderProfile();

  const msg = document.getElementById('profile-save-msg');
  msg.textContent = '✨ Profile saved!';
  setTimeout(function() {
    msg.textContent = '';
  }, 2400);
}

function renderProfile() {
  const prof = appData.profile;
  document.getElementById('profile-display-name').textContent = prof.name || 'Explorer';
  document.getElementById('profile-pronouns-badge').textContent = prof.pronouns || 'no pronouns set';
  document.getElementById('profile-avatar-preview').src = prof.avatar || DEFAULT_AVATAR;

  const bannerEl = document.getElementById('profile-banner-preview');
  if (prof.banner) {
    bannerEl.style.backgroundImage = 'url("' + prof.banner + '")';
  } else {
    bannerEl.style.backgroundImage = 'linear-gradient(135deg, #3a0ca3, #7209b7, #4361ee)';
  }

  document.getElementById('profile-name-input').value = prof.name || 'Explorer';
  document.getElementById('profile-pronouns-input').value = prof.pronouns || '';
  document.getElementById('profile-bio-input').value = prof.bio || '';

  let activeGoalsCount = 0;
  appData.islands.forEach(function(isl) {
    activeGoalsCount += isl.goals.length;
  });

  document.getElementById('prof-goals-count').textContent = activeGoalsCount;
  document.getElementById('prof-ach-count').textContent = appData.achievements.length;
  document.getElementById('prof-thoughts-count').textContent = appData.thoughts.length;

  const restoreBox = document.getElementById('restore-weight-box');
  if (restoreBox) {
    restoreBox.style.display = appData.weightFeature.removedPermanently ? 'block' : 'none';
  }
}

// --- WEIGHT & BMI WITH AGE + QUICK DATE & EXACT DATE+TIME + CHART ---
function setQuickWeightDate(dayOffset) {
  weightDateMode = 'quick';
  const dt = new Date();
  dt.setDate(dt.getDate() + dayOffset);
  selectedWeightDateKey = formatDateKey(dt);
  const dateInput = document.getElementById('weight-date-input');
  if (dateInput) dateInput.value = selectedWeightDateKey;
}

function handleWeightDateChange() {
  weightDateMode = 'quick';
  const dateInput = document.getElementById('weight-date-input');
  if (dateInput && dateInput.value) {
    selectedWeightDateKey = dateInput.value;
  } else {
    selectedWeightDateKey = formatDateKey(new Date());
  }
}

function handleWeightDateTimeChange() {
  weightDateMode = 'exact';
  const dtInput = document.getElementById('weight-datetime-input');
  if (dtInput && dtInput.value) {
    selectedWeightDateTimeVal = dtInput.value;
  }
}

function focusExactDateTime() {
  weightDateMode = 'exact';
  const dtInput = document.getElementById('weight-datetime-input');
  if (dtInput) {
    if (!dtInput.value) {
      dtInput.value = formatDateTimeLocalValue(new Date());
    }
    selectedWeightDateTimeVal = dtInput.value;
    dtInput.focus();
  }
}

function getSortedWeightEntries() {
  return appData.weightFeature.entries.slice().sort(function(a, b) {
    const ta = a.timestamp || parseDateKeyToObj(a.dateKey).getTime();
    const tb = b.timestamp || parseDateKeyToObj(b.dateKey).getTime();
    return tb - ta;
  });
}

function saveBodyMetrics() {
  const ageVal = document.getElementById('weight-age-input').value.trim();
  const heightVal = document.getElementById('weight-height-input').value.trim();
  appData.weightFeature.age = ageVal;
  appData.weightFeature.heightCm = heightVal;
  saveAppData();
  updateBmiDisplay();
}

function addWeightEntry() {
  const input = document.getElementById('daily-weight-input');
  const dateInput = document.getElementById('weight-date-input');
  const dtInput = document.getElementById('weight-datetime-input');
  const kg = parseFloat(input.value);
  if (isNaN(kg) || kg <= 0) return;

  let entryDateObj;
  let showTime = false;

  if (weightDateMode === 'exact' && dtInput && dtInput.value) {
    entryDateObj = parseDateTimeLocalToObj(dtInput.value);
    showTime = true;
  } else {
    const chosenKey = (dateInput && dateInput.value) ? dateInput.value : (selectedWeightDateKey || formatDateKey(new Date()));
    entryDateObj = parseDateKeyToObj(chosenKey);
    showTime = false;
  }

  const formatted = formatPrettyDateTime(entryDateObj);
  const entryKey = formatDateKey(entryDateObj);

  appData.weightFeature.entries.push({
    id: Date.now() + Math.floor(Math.random() * 100),
    kg: Number(kg.toFixed(1)),
    timestamp: entryDateObj.getTime(),
    dateKey: entryKey,
    datePart: formatted.datePart,
    timePart: showTime ? formatted.timePart : ''
  });

  input.value = '';
  saveAppData();
  renderWeightHistory();
  renderWeightChart();
  updateBmiDisplay();
}

function deleteWeightEntry(id) {
  appData.weightFeature.entries = appData.weightFeature.entries.filter(function(e) { return e.id !== id; });
  saveAppData();
  renderWeightHistory();
  renderWeightChart();
  updateBmiDisplay();
}

function deleteWeightPermanently() {
  appData.weightFeature = {
    removedPermanently: true,
    age: '',
    heightCm: '',
    entries: []
  };
  saveAppData();
  updateTopBar();
  goHome();
}

function restoreWeightSection() {
  appData.weightFeature.removedPermanently = false;
  saveAppData();
  updateTopBar();
  renderProfile();
}

function getBmiEvaluation(bmi, ageNum) {
  const isYouth = !isNaN(ageNum) && ageNum >= 4 && ageNum < 18;
  let shift = 0;
  if (isYouth) {
    if (ageNum < 10) shift = -2.2;
    else if (ageNum < 13) shift = -1.5;
    else if (ageNum < 16) shift = -0.8;
    else shift = -0.3;
  }

  const lowCut = 18.5 + shift;
  const highCut = 25.0 + shift;
  const obeseCut = 30.0 + shift;

  let label = 'Normal weight';
  let badgeBg = 'rgba(34, 197, 94, 0.22)';
  let badgeColor = '#86efac';
  let posPercent = 37;

  if (bmi < lowCut) {
    label = 'Underweight';
    badgeBg = 'rgba(56, 189, 248, 0.24)';
    badgeColor = '#7dd3fc';
    const ratio = Math.max(0, Math.min(1, (bmi - 12) / Math.max(2, lowCut - 12)));
    posPercent = ratio * 24;
  } else if (bmi < highCut) {
    label = 'Normal weight';
    badgeBg = 'rgba(34, 197, 94, 0.24)';
    badgeColor = '#86efac';
    const ratio = (bmi - lowCut) / Math.max(2, highCut - lowCut);
    posPercent = 25 + ratio * 29;
  } else if (bmi < obeseCut) {
    label = 'Overweight';
    badgeBg = 'rgba(245, 158, 11, 0.24)';
    badgeColor = '#fcd34d';
    const ratio = (bmi - highCut) / Math.max(2, obeseCut - highCut);
    posPercent = 55 + ratio * 22;
  } else {
    label = 'Obese';
    badgeBg = 'rgba(239, 68, 68, 0.25)';
    badgeColor = '#fca5a5';
    const ratio = Math.max(0, Math.min(1, (bmi - obeseCut) / 10));
    posPercent = 78 + ratio * 20;
  }

  const note = isYouth
    ? 'Age ' + ageNum + ': age-adjusted BMI estimate for youth. Discuss results with a doctor for guidance.'
    : (!isNaN(ageNum) && ageNum >= 18
        ? 'Age ' + ageNum + ' (adult): standard BMI ranges apply.'
        : 'Enter your age to adjust BMI interpretation by age.');

  return { label, badgeBg, badgeColor, posPercent, note };
}

function updateBmiDisplay() {
  const valEl = document.getElementById('bmi-value-display');
  const badgeEl = document.getElementById('bmi-status-badge');
  const indEl = document.getElementById('bmi-indicator');
  const noteEl = document.getElementById('bmi-age-note');
  if (!valEl || !badgeEl || !indEl || !noteEl) return;

  const sorted = getSortedWeightEntries();
  const latest = sorted[0];
  const heightCm = parseFloat(appData.weightFeature.heightCm);
  const ageNum = parseInt(appData.weightFeature.age, 10);

  if (!latest || isNaN(heightCm) || heightCm <= 50) {
    valEl.textContent = '—';
    badgeEl.textContent = 'Put your weight and height';
    badgeEl.style.background = 'rgba(167, 139, 250, 0.22)';
    badgeEl.style.color = '#e9d5ff';
    indEl.style.left = '0%';
    noteEl.textContent = 'Type age, height and weight, to count your bmi.';
    return;
  }

  const heightM = heightCm / 100;
  const bmi = latest.kg / (heightM * heightM);
  const evalRes = getBmiEvaluation(bmi, ageNum);

  valEl.textContent = bmi.toFixed(1);
  badgeEl.textContent = evalRes.label;
  badgeEl.style.background = evalRes.badgeBg;
  badgeEl.style.color = evalRes.badgeColor;
  indEl.style.left = Math.max(2, Math.min(98, evalRes.posPercent)) + '%';
  noteEl.textContent = evalRes.note;
}

function renderWeightChart() {
  const container = document.getElementById('weight-chart-container');
  const rangeEl = document.getElementById('weight-chart-range');
  if (!container || !rangeEl) return;

  const chrono = getSortedWeightEntries().slice().reverse();
  if (!chrono.length) {
    rangeEl.textContent = 'No data yet';
    container.innerHTML = '<p class="subtitle" style="margin-bottom:0;font-size:0.9rem;">Add weight entries to see your progress chart.</p>';
    return;
  }

  const minKg = Math.min.apply(null, chrono.map(function(item) { return item.kg; }));
  const maxKg = Math.max.apply(null, chrono.map(function(item) { return item.kg; }));
  rangeEl.textContent = 'Min: ' + minKg.toFixed(1) + ' kg • Max: ' + maxKg.toFixed(1) + ' kg';

  const width = 560;
  const height = 180;
  const padLeft = 42;
  const padRight = 20;
  const padTop = 22;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const spread = Math.max(1, maxKg - minKg);
  const lowBound = minKg - spread * 0.15;
  const highBound = maxKg + spread * 0.15;
  const span = Math.max(0.5, highBound - lowBound);

  const coords = chrono.map(function(item, idx) {
    const x = chrono.length === 1
      ? padLeft + plotW / 2
      : padLeft + (idx / (chrono.length - 1)) * plotW;
    const ratio = (item.kg - lowBound) / span;
    const y = padTop + (1 - ratio) * plotH;
    const shortDate = (item.dateKey || '').slice(5) || ('#' + (idx + 1));
    return { x: x, y: y, kg: item.kg, label: shortDate };
  });

  const linePoints = coords.map(function(p) {
    return p.x.toFixed(1) + ',' + p.y.toFixed(1);
  }).join(' ');

  const firstCoord = coords[0];
  const lastCoord = coords[coords.length - 1];
  const areaPath =
    'M ' + firstCoord.x.toFixed(1) + ',' + (padTop + plotH).toFixed(1) +
    ' L ' + coords.map(function(p) { return p.x.toFixed(1) + ',' + p.y.toFixed(1); }).join(' L ') +
    ' L ' + lastCoord.x.toFixed(1) + ',' + (padTop + plotH).toFixed(1) + ' Z';

  const gridLines = [0, 0.5, 1].map(function(t) {
    const y = padTop + t * plotH;
    const val = (highBound - t * span).toFixed(1);
    return (
      '<line x1="' + padLeft + '" y1="' + y.toFixed(1) + '" x2="' + (width - padRight) + '" y2="' + y.toFixed(1) + '" stroke="rgba(167,139,250,0.18)" stroke-dasharray="4 4" />' +
      '<text x="' + (padLeft - 8) + '" y="' + (y + 4).toFixed(1) + '" fill="#b4b0dc" font-size="10" text-anchor="end">' + val + '</text>'
    );
  }).join('');

  const stepLabel = Math.max(1, Math.ceil(coords.length / 5));
  const dotsAndLabels = coords.map(function(p, idx) {
    const showXLabel = (idx === 0 || idx === coords.length - 1 || idx % stepLabel === 0);
    return (
      '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="4.5" fill="#f472b6" stroke="#ffffff" stroke-width="1.5" />' +
      '<text x="' + p.x.toFixed(1) + '" y="' + Math.max(12, p.y - 8).toFixed(1) + '" fill="#f5f3ff" font-size="10" font-weight="700" text-anchor="middle">' + p.kg.toFixed(1) + '</text>' +
      (showXLabel
        ? '<text x="' + p.x.toFixed(1) + '" y="' + (height - 8) + '" fill="#b4b0dc" font-size="10" text-anchor="middle">' + escapeHtml(p.label) + '</text>'
        : '')
    );
  }).join('');

  container.innerHTML =
    '<svg class="weight-chart-svg" viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="Weight progress chart">' +
    '<defs><linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0%" stop-color="#c084fc" stop-opacity="0.45" />' +
    '<stop offset="100%" stop-color="#c084fc" stop-opacity="0.02" />' +
    '</linearGradient></defs>' +
    gridLines +
    '<path d="' + areaPath + '" fill="url(#weightAreaGrad)" />' +
    (coords.length > 1
      ? '<polyline fill="none" stroke="#c084fc" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="' + linePoints + '" />'
      : '') +
    dotsAndLabels +
    '</svg>';
}

function renderWeightHistory() {
  const list = document.getElementById('weight-history-list');
  if (!list) return;

  const entries = getSortedWeightEntries();
  if (!entries.length) {
    list.innerHTML = '<p class="subtitle">No weight entries yet.</p>';
    return;
  }

  list.innerHTML = '';
  entries.forEach(function(e) {
    const labelDate = e.datePart || formatPrettyDate(parseDateKeyToObj(e.dateKey));
    const div = document.createElement('div');
    div.className = 'thought-item';
    div.innerHTML =
      '<div class="thought-body">' +
      '<p class="thought-text">⚖️ ' + escapeHtml(e.kg) + ' kg</p>' +
      renderMetaStamp(labelDate, e.timePart || '') +
      '</div>' +
      '<button type="button" class="delete-x" title="Delete" onclick="deleteWeightEntry(' + e.id + ')">✕</button>';
    list.appendChild(div);
  });
}

function renderWeightSection() {
  document.getElementById('weight-age-input').value = appData.weightFeature.age || '';
  document.getElementById('weight-height-input').value = appData.weightFeature.heightCm || '';

  const now = new Date();
  weightDateMode = 'quick';
  selectedWeightDateKey = formatDateKey(now);
  selectedWeightDateTimeVal = formatDateTimeLocalValue(now);

  const dateInput = document.getElementById('weight-date-input');
  const dtInput = document.getElementById('weight-datetime-input');
  if (dateInput) dateInput.value = selectedWeightDateKey;
  if (dtInput) dtInput.value = selectedWeightDateTimeVal;

  renderWeightHistory();
  renderWeightChart();
  updateBmiDisplay();
}

// --- THOUGHTS ---
function addThought() {
  const input = document.getElementById('thought-input');
  const text = input.value.trim();
  if (!text) return;

  const now = new Date();
  const formatted = formatPrettyDateTime(now);

  appData.thoughts.unshift({
    id: Date.now(),
    text: text,
    dateKey: formatDateKey(now),
    datePart: formatted.datePart,
    timePart: formatted.timePart
  });

  input.value = '';
  saveAppData();
  renderThoughts();
}

function deleteThought(id) {
  appData.thoughts = appData.thoughts.filter(function(t) { return t.id !== id; });
  saveAppData();
  renderThoughts();
  if (selectedCalDateStr) showThoughtsForDay(selectedCalDateStr);
}

function renderThoughts() {
  const list = document.getElementById('thoughts-list');
  if (!appData.thoughts.length) {
    list.innerHTML = '<p class="subtitle">No thoughts recorded yet...</p>';
    return;
  }

  list.innerHTML = '';
  appData.thoughts.forEach(function(t) {
    const div = document.createElement('div');
    div.className = 'thought-item';
    div.innerHTML =
      '<div class="thought-body">' +
      '<p class="thought-text">' + escapeHtml(t.text) + '</p>' +
      renderMetaStamp(t.datePart, t.timePart) +
      '</div>' +
      '<button type="button" class="delete-x" title="Delete" onclick="deleteThought(' + t.id + ')">✕</button>';
    list.appendChild(div);
  });
}

// --- CALENDAR ---
function changeMonth(delta) {
  calDate.setMonth(calDate.getMonth() + delta);
  renderCalendar();
}

function renderCalendar() {
  const year = calDate.getFullYear();
  const month = calDate.getMonth();
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  document.getElementById('calendar-month-year').textContent = monthNames[month] + ' ' + year;

  const grid = document.getElementById('calendar-grid');
  grid.innerHTML = '';

  const firstDay = new Date(year, month, 1).getDay();
  const startOffset = firstDay === 0 ? 6 : firstDay - 1;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayKey = formatDateKey(new Date());

  for (let i = 0; i < startOffset; i++) {
    grid.appendChild(document.createElement('div'));
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dateKey = year + '-' + String(month + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
    const cell = document.createElement('div');
    cell.className = 'cal-day';
    cell.textContent = d;

    if (dateKey === todayKey) cell.classList.add('today');
    if (dateKey === selectedCalDateStr) cell.classList.add('selected');
    if (appData.thoughts.some(function(t) { return t.dateKey === dateKey; })) {
      cell.classList.add('has-thought');
    }

    cell.onclick = function() {
      selectedCalDateStr = dateKey;
      renderCalendar();
      showThoughtsForDay(dateKey);
    };
    grid.appendChild(cell);
  }
}

function showThoughtsForDay(dateKey) {
  const prettySelected = formatPrettyDate(parseDateKeyToObj(dateKey));
  document.getElementById('selected-date-title').textContent = 'Thoughts on ' + prettySelected;
  const container = document.getElementById('day-thoughts-list');
  const matching = appData.thoughts.filter(function(t) { return t.dateKey === dateKey; });

  if (!matching.length) {
    container.innerHTML = '<p class="subtitle" style="margin-bottom:0;">No thoughts on this day.</p>';
    return;
  }

  container.innerHTML = matching.map(function(t) {
    return (
      '<div class="thought-item">' +
      '<div class="thought-body">' +
      '<p class="thought-text">' + escapeHtml(t.text) + '</p>' +
      renderMetaStamp(t.datePart, t.timePart) +
      '</div>' +
      '<button type="button" class="delete-x" title="Delete" onclick="deleteThought(' + t.id + ')">✕</button>' +
      '</div>'
    );
  }).join('');
}

// --- GOALS & ISLANDS ---
function createIsland() {
  const input = document.getElementById('island-name-input');
  const name = input.value.trim();
  if (!name) return;

  appData.islands.push({
    id: Date.now(),
    name: name,
    goals: []
  });

  input.value = '';
  saveAppData();
  renderIslands();
}

function renderIslands() {
  const grid = document.getElementById('islands-grid');
  if (!grid) return;

  if (!appData.islands.length) {
    grid.innerHTML = '<p class="subtitle">Create your first goal island above!</p>';
    return;
  }

  grid.innerHTML = '';
  appData.islands.forEach(function(isl) {
    const card = document.createElement('div');
    card.className = 'island-card';
    card.innerHTML =
      '🏝️ <strong>' + escapeHtml(isl.name) + '</strong>' +
      '<small>' + isl.goals.length + ' bubbles</small>';
    card.onclick = function() { enterIsland(isl.id); };
    grid.appendChild(card);
  });
}

function searchAllGoals() {
  const query = document.getElementById('global-goal-search').value.trim().toLowerCase();
  const resultsBox = document.getElementById('search-results');
  if (!query) {
    resultsBox.innerHTML = '';
    return;
  }

  const matches = [];
  appData.islands.forEach(function(isl) {
    isl.goals.forEach(function(g) {
      if (g.name.toLowerCase().indexOf(query) !== -1) {
        matches.push({ island: isl, goal: g });
      }
    });
  });

  if (!matches.length) {
    resultsBox.innerHTML = '<div class="search-result-item">No matching goals found</div>';
    return;
  }

  resultsBox.innerHTML = matches.map(function(m) {
    return (
      '<div class="search-result-item" onclick="openGoalFromSearch(' + m.island.id + ', ' + m.goal.id + ')">' +
      '<span>🫧 ' + escapeHtml(m.goal.name) + '</span>' +
      '<small style="color:#a5b4fc;">' + escapeHtml(m.island.name) + '</small>' +
      '</div>'
    );
  }).join('');
}

function openGoalFromSearch(islandId, goalId) {
  enterIsland(islandId);
  openBubbleModal(goalId);
}

// --- ISLAND ARENA & BOUNCING BUBBLES ---
function enterIsland(islandId) {
  activeIslandId = islandId;
  const island = appData.islands.find(function(i) { return i.id === islandId; });
  if (!island) return;
  document.getElementById('current-island-title').textContent = '🏝️ ' + island.name;
  showScreen('island-detail-screen');
  setTimeout(function() {
    initBouncingBubbles(island);
  }, 50);
}

function addGoalBubble() {
  const input = document.getElementById('bubble-goal-input');
  const name = input.value.trim();
  if (!name) return;

  const island = appData.islands.find(function(i) { return i.id === activeIslandId; });
  if (!island) return;

  island.goals.push({
    id: Date.now(),
    name: name,
    createdAt: Date.now()
  });

  input.value = '';
  saveAppData();
  initBouncingBubbles(island);
}

function initBouncingBubbles(island) {
  stopBubbleAnimation();
  const arena = document.getElementById('island-arena');
  arena.innerHTML = '';
  bubblesPhysics = [];

  const arenaW = arena.clientWidth || window.innerWidth;
  const arenaH = arena.clientHeight || (window.innerHeight - 140);
  const size = window.innerWidth < 640 ? 104 : 116;

  island.goals.forEach(function(goal) {
    const el = document.createElement('div');
    el.className = 'goal-bubble';
    el.textContent = goal.name;
    el.onclick = function() { openBubbleModal(goal.id); };
    arena.appendChild(el);

    bubblesPhysics.push({
      el: el,
      x: Math.random() * Math.max(10, arenaW - size),
      y: Math.random() * Math.max(10, arenaH - size),
      vx: (Math.random() > 0.5 ? 1 : -1) * (Math.random() * 1.1 + 0.7),
      vy: (Math.random() > 0.5 ? 1 : -1) * (Math.random() * 1.1 + 0.7),
      size: size
    });
  });

  function animate() {
    const w = arena.clientWidth || window.innerWidth;
    const h = arena.clientHeight || (window.innerHeight - 140);

    for (let i = 0; i < bubblesPhysics.length; i++) {
      const b = bubblesPhysics[i];
      b.x += b.vx;
      b.y += b.vy;

      if (b.x <= 0) { b.x = 0; b.vx *= -1; }
      if (b.x + b.size >= w) { b.x = Math.max(0, w - b.size); b.vx *= -1; }
      if (b.y <= 0) { b.y = 0; b.vy *= -1; }
      if (b.y + b.size >= h) { b.y = Math.max(0, h - b.size); b.vy *= -1; }

      b.el.style.transform = 'translate(' + b.x + 'px, ' + b.y + 'px)';
    }
    animationFrameId = requestAnimationFrame(animate);
  }

  if (bubblesPhysics.length > 0) animate();
}

// --- BUBBLE MODAL & AGE CALCULATION ---
function calculateGoalAge(createdAt) {
  let diff = Math.max(0, Date.now() - createdAt);
  const minuteMs = 60 * 1000;
  const hourMs = 60 * minuteMs;
  const dayMs = 24 * hourMs;
  const monthMs = 30.4375 * dayMs;
  const yearMs = 365.25 * dayMs;

  const years = Math.floor(diff / yearMs); diff %= yearMs;
  const months = Math.floor(diff / monthMs); diff %= monthMs;
  const days = Math.floor(diff / dayMs); diff %= dayMs;
  const hours = Math.floor(diff / hourMs); diff %= hourMs;
  const minutes = Math.floor(diff / minuteMs);

  return years + 'y ' + months + 'm ' + days + 'd ' + hours + 'h ' + minutes + 'm';
}

function openBubbleModal(goalId) {
  activeGoalId = goalId;
  const island = appData.islands.find(function(i) { return i.id === activeIslandId; });
  if (!island) return;
  const goal = island.goals.find(function(g) { return g.id === goalId; });
  if (!goal) return;

  const created = new Date(goal.createdAt);
  const formatted = formatPrettyDateTime(created);

  document.getElementById('modal-goal-title').textContent = goal.name;
  document.getElementById('modal-goal-date').textContent = formatted.datePart + ' • ' + formatted.timePart;
  document.getElementById('modal-goal-age').textContent = calculateGoalAge(goal.createdAt);
  document.getElementById('bubble-modal').classList.add('active');
}

function closeBubbleModal() {
  document.getElementById('bubble-modal').classList.remove('active');
  activeGoalId = null;
}

function completeCurrentGoal() {
  const island = appData.islands.find(function(i) { return i.id === activeIslandId; });
  if (!island) return;
  const goalIndex = island.goals.findIndex(function(g) { return g.id === activeGoalId; });
  if (goalIndex === -1) return;

  const completedGoal = island.goals.splice(goalIndex, 1)[0];
  const now = new Date();
  const formatted = formatPrettyDateTime(now);

  appData.achievements.unshift({
    id: Date.now(),
    goalName: completedGoal.name,
    datePart: formatted.datePart,
    timePart: formatted.timePart
  });

  saveAppData();
  closeBubbleModal();
  initBouncingBubbles(island);
}

function deleteCurrentGoal() {
  const island = appData.islands.find(function(i) { return i.id === activeIslandId; });
  if (!island) return;
  island.goals = island.goals.filter(function(g) { return g.id !== activeGoalId; });
  saveAppData();
  closeBubbleModal();
  initBouncingBubbles(island);
}

// --- ACHIEVEMENTS ---
function renderAchievements() {
  const list = document.getElementById('achievements-list');
  if (!list) return;

  if (!appData.achievements.length) {
    list.innerHTML = '<p class="subtitle">No fulfilled goals yet. Pop a bubble when you achieve it!</p>';
    return;
  }

  list.innerHTML = appData.achievements.map(function(a) {
    return (
      '<div class="achievement-card">' +
      '<span class="achievement-icon">🌟</span>' +
      '<div class="achievement-body">' +
      '<strong>Goal fulfilled: ' + escapeHtml(a.goalName) + '</strong>' +
      renderMetaStamp(a.datePart, a.timePart) +
      '</div>' +
      '</div>'
    );
  }).join('');
}

// --- SAFE HTML ESCAPE ---
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = String(str);
  return div.innerHTML;
}

// --- EXPOSE HANDLERS ---
window.openSection = openSection;
window.goHome = goHome;
window.handleImageUpload = handleImageUpload;
window.saveProfileDetails = saveProfileDetails;
window.exportBackup = exportBackup;
window.importBackup = importBackup;
window.setQuickWeightDate = setQuickWeightDate;
window.handleWeightDateChange = handleWeightDateChange;
window.handleWeightDateTimeChange = handleWeightDateTimeChange;
window.focusExactDateTime = focusExactDateTime;
window.saveBodyMetrics = saveBodyMetrics;
window.addWeightEntry = addWeightEntry;
window.deleteWeightEntry = deleteWeightEntry;
window.deleteWeightPermanently = deleteWeightPermanently;
window.restoreWeightSection = restoreWeightSection;
window.addThought = addThought;
window.deleteThought = deleteThought;
window.changeMonth = changeMonth;
window.createIsland = createIsland;
window.searchAllGoals = searchAllGoals;
window.openGoalFromSearch = openGoalFromSearch;
window.addGoalBubble = addGoalBubble;
window.openBubbleModal = openBubbleModal;
window.closeBubbleModal = closeBubbleModal;
window.completeCurrentGoal = completeCurrentGoal;
window.deleteCurrentGoal = deleteCurrentGoal;

// --- INITIALIZE ---
initStars();
updateTopBar();