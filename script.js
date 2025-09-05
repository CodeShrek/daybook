// Daybook: Calendar-linked journal, tasks, and habits

const DB_KEY = 'daybook-data-v1';

function startOfDay(ts) { const d = new Date(ts); d.setHours(0,0,0,0); return d.getTime(); }
function fmtMonth(d) { return d.toLocaleString(undefined, { month: 'long', year: 'numeric' }); }
function fmtDate(d) { return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }); }
function ymd(d) { const y = d.getFullYear(); const m = String(d.getMonth()+1).padStart(2,'0'); const dd = String(d.getDate()).padStart(2,'0'); return `${y}-${m}-${dd}`; }

const defaultHabits = ['Exercise', 'Read', 'Meditate'];

const state = {
  month: new Date(),
  selected: ymd(new Date()),
  habits: JSON.parse(localStorage.getItem('daybook-habits') || 'null') || defaultHabits,
  data: JSON.parse(localStorage.getItem(DB_KEY) || '{}'),
};

function save() { localStorage.setItem(DB_KEY, JSON.stringify(state.data)); }
function saveHabits() { localStorage.setItem('daybook-habits', JSON.stringify(state.habits)); }

function ensureDay(key) {
  if (!state.data[key]) {
    state.data[key] = { journal: '', tasks: [], habits: [0,0,0] };
  }
  return state.data[key];
}

function renderMonth() {
  const ref = new Date(state.month.getFullYear(), state.month.getMonth(), 1);
  document.getElementById('month-label').textContent = fmtMonth(ref);
  const daysEl = document.getElementById('cal-days'); daysEl.innerHTML = '';
  const firstDow = (ref.getDay() + 6) % 7; // Monday-first
  const numDays = new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate();
  for (let i = 0; i < firstDow; i++) {
    const spacer = document.createElement('div'); spacer.style.visibility = 'hidden'; daysEl.appendChild(spacer);
  }
  for (let d = 1; d <= numDays; d++) {
    const date = new Date(ref.getFullYear(), ref.getMonth(), d);
    const key = ymd(date);
    const day = ensureDay(key);
    const el = document.createElement('button');
    el.className = 'day'; el.setAttribute('role','gridcell'); el.setAttribute('aria-label', `${fmtDate(date)}`);
    if (key === state.selected) el.classList.add('selected');
    if (ymd(new Date()) === key) el.classList.add('today');
    el.innerHTML = `<span class="date">${d}</span><div class="chips">${
      (day.habits?.[0] > 0 ? '<span class="chip h1"></span>' : '') +
      (day.habits?.[1] > 0 ? '<span class="chip h2"></span>' : '') +
      (day.habits?.[2] > 0 ? '<span class="chip h3"></span>' : '') +
      (day.journal?.trim() ? '<span class="chip j"></span>' : '')
    }</div>`;
    el.addEventListener('click', () => { state.selected = key; renderMonth(); renderDay(); });
    daysEl.appendChild(el);
  }
}

function renderDay() {
  const key = state.selected;
  const date = new Date(key);
  const day = ensureDay(key);
  document.getElementById('day-title').textContent = fmtDate(date);
  // Journal
  const journal = document.getElementById('journal'); journal.value = day.journal || '';
  journal.oninput = () => { day.journal = journal.value; save(); renderMonth(); };
  // Tasks
  const list = document.getElementById('task-list'); list.innerHTML = '';
  day.tasks.forEach((t, i) => list.appendChild(makeTaskEl(day, i)));
  document.getElementById('add-task').onclick = () => {
    const title = prompt('Task title'); if (!title) return;
    day.tasks.push({ id: Date.now().toString(36)+Math.random().toString(36).slice(2,6), title, done: false }); save(); renderDay(); renderMonth();
  };
  document.getElementById('clear-day').onclick = () => { if (!confirm('Clear journal, tasks, and habits for this day?')) return; state.data[key] = { journal: '', tasks: [], habits: [0,0,0] }; save(); renderDay(); renderMonth(); };
  // Habits
  const habitsEl = document.getElementById('habits'); habitsEl.innerHTML='';
  state.habits.forEach((name, idx) => {
    const wrap = document.createElement('div'); wrap.className = 'habit';
    wrap.innerHTML = `<span class="name">${name}</span><input type="range" min="0" max="3" step="1" value="${day.habits?.[idx]||0}"><span class="value">${day.habits?.[idx]||0}</span>`;
    const range = wrap.querySelector('input'); const value = wrap.querySelector('.value');
    range.addEventListener('input', () => { day.habits[idx] = Number(range.value); value.textContent = range.value; save(); renderMonth(); renderStats(); });
    habitsEl.appendChild(wrap);
  });
  document.getElementById('edit-habits').onclick = openSettings;
  renderStats();
}

function makeTaskEl(day, i) {
  const t = day.tasks[i];
  const el = document.createElement('li'); el.className = 'task';
  el.innerHTML = `<input type="checkbox" ${t.done?'checked':''}><input class="title" value="${t.title.replace(/"/g,'&quot;')}"><button class="remove">✕</button>`;
  const cb = el.querySelector('input[type="checkbox"]'); const title = el.querySelector('.title'); const rm = el.querySelector('.remove');
  cb.addEventListener('change', () => { t.done = cb.checked; save(); renderStats(); });
  title.addEventListener('input', () => { t.title = title.value; save(); });
  rm.addEventListener('click', () => { day.tasks.splice(i,1); save(); renderDay(); renderMonth(); });
  return el;
}

function computeStats() {
  // streaks for habits and tasks completion rate for selected day
  const key = state.selected; const day = ensureDay(key);
  const completedTasks = day.tasks.filter(t => t.done).length;
  const taskRate = day.tasks.length ? Math.round((completedTasks / day.tasks.length) * 100) : 0;
  // Habit streaks across month for habit 1
  const ref = new Date(state.month.getFullYear(), state.month.getMonth(), 1);
  const numDays = new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate();
  let streak = 0, best = 0; for (let d = 1; d <= numDays; d++) { const k = ymd(new Date(ref.getFullYear(), ref.getMonth(), d)); const x = ensureDay(k).habits?.[0] || 0; if (x > 0) { streak++; best = Math.max(best, streak); } else { streak = 0; } }
  return { taskRate, habit1Streak: streak, habit1Best: best };
}

function renderStats() {
  const s = computeStats();
  const el = document.getElementById('stats');
  el.innerHTML = '';
  const a = document.createElement('div'); a.className = 'stat'; a.innerHTML = `<span class="label">Tasks Completed</span><span class="value">${s.taskRate}%</span>`; el.appendChild(a);
  const b = document.createElement('div'); b.className = 'stat'; b.innerHTML = `<span class="label">Habit 1 Streak</span><span class="value">${s.habit1Streak}</span>`; el.appendChild(b);
  const c = document.createElement('div'); c.className = 'stat'; c.innerHTML = `<span class="label">Best Streak</span><span class="value">${s.habit1Best}</span>`; el.appendChild(c);
}

// Month navigation
document.getElementById('prev-month').addEventListener('click', () => { state.month = new Date(state.month.getFullYear(), state.month.getMonth() - 1, 1); renderMonth(); renderStats(); });
document.getElementById('next-month').addEventListener('click', () => { state.month = new Date(state.month.getFullYear(), state.month.getMonth() + 1, 1); renderMonth(); renderStats(); });

// Settings dialog
const dialog = document.getElementById('settings');
function openSettings() {
  document.getElementById('h1-name').value = state.habits[0] || '';
  document.getElementById('h2-name').value = state.habits[1] || '';
  document.getElementById('h3-name').value = state.habits[2] || '';
  dialog.showModal();
}
document.getElementById('settings-btn').addEventListener('click', openSettings);
document.getElementById('save-settings').addEventListener('click', () => {
  state.habits = [
    document.getElementById('h1-name').value || defaultHabits[0],
    document.getElementById('h2-name').value || defaultHabits[1],
    document.getElementById('h3-name').value || defaultHabits[2],
  ];
  saveHabits();
});

// Import/Export
document.getElementById('export-btn').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify({ habits: state.habits, data: state.data }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'daybook-data.json'; a.click(); URL.revokeObjectURL(a.href);
});
document.getElementById('import-input').addEventListener('change', (e) => {
  const file = e.target.files?.[0]; if (!file) return;
  const reader = new FileReader(); reader.onload = () => {
    try { const obj = JSON.parse(reader.result); if (obj.habits) state.habits = obj.habits; if (obj.data) state.data = obj.data; save(); saveHabits(); renderMonth(); renderDay(); }
    catch {}
  }; reader.readAsText(file);
});

// Initial render
renderMonth();
renderDay();


