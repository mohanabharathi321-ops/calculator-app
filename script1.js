const $ = id => document.getElementById(id);

/* =========================================================
   CALCULATOR
   ========================================================= */
let expr = '';
let fresh = false;

function showable(s) {
  return s.replace(/\*/g, '×').replace(/\//g, '÷');
}

function render() {
  $('display').value = expr ? showable(expr) : '0';
}

function press(ch) {
  if (expr === 'Error') expr = '';
  const isOp = '+-*/'.includes(ch);

  if (fresh) {
    if (!isOp) expr = '';
    fresh = false;
  }

  if (isOp) {
    if (expr === '') {
      if (ch === '-') expr = '-';
      return render();
    }
    if ('+-*/'.includes(expr.slice(-1))) expr = expr.slice(0, -1);
  }

  if (ch === '.') {
    const currentNumber = expr.split(/[+\-*/]/).pop();
    if (currentNumber.includes('.')) return;
  }

  expr += ch;
  render();
}

function backspace() {
  if (expr === 'Error' || fresh) { expr = ''; fresh = false; }
  else expr = expr.slice(0, -1);
  render();
}

function clearAll() {
  expr = '';
  fresh = false;
  $('history').textContent = '';
  render();
}

function calculate() {
  if (!expr || expr === 'Error') return;
  const clean = expr.replace(/[+\-*/.]+$/, '');
  try {
    if (!/^[0-9+\-*/.]+$/.test(clean)) throw new Error('bad');
    let result = Function('"use strict"; return (' + clean + ')')();
    if (!isFinite(result)) throw new Error('bad');
    result = Math.round(result * 1e10) / 1e10;
    $('history').textContent = showable(clean) + ' =';
    expr = String(result);
  } catch (e) {
    expr = 'Error';
    $('history').textContent = '';
  }
  fresh = true;
  render();
}

/* Keyboard support */
document.addEventListener('keydown', e => {
  const tag = e.target.tagName;
  if (tag === 'INPUT' && e.target.id !== 'display') return;
  if (tag === 'TEXTAREA') return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;

  const k = e.key;
  if (/^[0-9]$/.test(k) || '+-*/.'.includes(k)) { e.preventDefault(); press(k); }
  else if (k === 'Enter' || k === '=') { e.preventDefault(); calculate(); }
  else if (k === 'Backspace') { e.preventDefault(); backspace(); }
  else if (k === 'Escape' || k.toLowerCase() === 'c') { e.preventDefault(); clearAll(); }
});

/* Open and close the tracker */
function toggleTracker() {
  const panel = $('tracker');
  panel.classList.toggle('hidden');
  const open = !panel.classList.contains('hidden');
  $('trackerBtn').firstChild.textContent = open ? 'Close Money Tracker ' : 'Open Money Tracker ';
  $('arrow').textContent = open ? '▴' : '▾';
  if (open) renderTracker();
}

/* =========================================================
   MONEY TRACKER
   ========================================================= */
function load(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v === null ? fallback : v;
  } catch (e) { return fallback; }
}
function store(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
}

let entries = load('cp_entries', []);
let settings = load('cp_settings', { limit: 0, max: 0, goal: 0 });
let selectedType = null;

function dateKey(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
const today = () => dateKey(new Date());
const money = n => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const sum = list => list.reduce((t, e) => t + e.amount, 0);

function pickType(type) {
  selectedType = type;
  document.querySelectorAll('.chip').forEach(c =>
    c.classList.toggle('active', c.dataset.type === type));
}

function useResult() {
  const v = parseFloat(expr);
  if (isNaN(v)) return formMessage('Calculate a number first.', false);
  $('amount').value = v;
  $('amount').focus();
}

function formMessage(text, ok) {
  const m = $('formMsg');
  m.textContent = text;
  m.className = 'form-msg' + (ok ? ' ok' : '');
}

function addEntry() {
  const amount = parseFloat($('amount').value);
  const note = $('note').value.trim();

  if (!(amount > 0)) return formMessage('Enter an amount greater than 0.', false);
  if (!selectedType) return formMessage('Choose Expense, Savings or Income.', false);

  entries.push({
    id: Date.now(),
    date: today(),
    type: selectedType,
    amount: amount,
    note: note || 'No note'
  });
  store('cp_entries', entries);

  $('amount').value = '';
  $('note').value = '';
  formMessage('Entry added.', true);
  renderTracker();
  $('amount').focus();
}

function deleteEntry(id) {
  entries = entries.filter(e => e.id !== id);
  store('cp_entries', entries);
  renderTracker();
}

function saveSettings() {
  settings = {
    limit: Math.max(0, parseFloat($('setLimit').value) || 0),
    max: Math.max(0, parseInt($('setMax').value) || 0),
    goal: Math.max(0, parseFloat($('setGoal').value) || 0)
  };
  store('cp_settings', settings);
  renderTracker();
}

function resetData() {
  if (!confirm('Delete all entries and settings?')) return;
  entries = [];
  settings = { limit: 0, max: 0, goal: 0 };
  store('cp_entries', entries);
  store('cp_settings', settings);
  $('setLimit').value = $('setMax').value = $('setGoal').value = '';
  renderTracker();
}

function makeList(listEl, items, emptyText) {
  listEl.innerHTML = '';
  if (!items.length) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = emptyText;
    listEl.appendChild(li);
    return;
  }
  items.forEach(e => {
    const li = document.createElement('li');
    const span = document.createElement('span');
    span.className = e.type;
    const label = e.type === 'saving' ? 'Savings' : e.type[0].toUpperCase() + e.type.slice(1);
    span.textContent = e.date.slice(5) + ' · ' + label + ' · ' + e.note + ' · ' + money(e.amount);
    const del = document.createElement('button');
    del.className = 'del';
    del.textContent = '✕';
    del.setAttribute('aria-label', 'Delete entry');
    del.onclick = () => deleteEntry(e.id);
    li.appendChild(span);
    li.appendChild(del);
    listEl.appendChild(li);
  });
}

function renderTracker() {
  const t = today();
  $('todayLabel').textContent = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

  const todays = entries.filter(e => e.date === t);
  const todayExpenses = todays.filter(e => e.type === 'expense');
  const spent = sum(todayExpenses);
  const count = todayExpenses.length;

  $('spentToday').textContent = money(spent);
  $('limitShow').textContent = settings.limit > 0 ? money(settings.limit) : 'Not set';
  $('countShow').textContent = settings.max > 0 ? count + ' / ' + settings.max : String(count);

  if (document.activeElement !== $('setLimit')) $('setLimit').value = settings.limit || '';
  if (document.activeElement !== $('setMax')) $('setMax').value = settings.max || '';
  if (document.activeElement !== $('setGoal')) $('setGoal').value = settings.goal || '';

  /* Spending bar + warnings */
  const bar = $('spendBar');
  const alerts = $('alerts');
  alerts.innerHTML = '';
  const addAlert = (cls, text) => {
    const d = document.createElement('div');
    d.className = 'alert ' + cls;
    d.textContent = text;
    alerts.appendChild(d);
  };

  let pct = 0;
  bar.className = 'fill';
  if (settings.limit > 0) {
    pct = (spent / settings.limit) * 100;
    if (pct > 100) {
      bar.classList.add('danger');
      addAlert('danger', 'Over budget: you have spent ' + money(spent) + ', which is ' + money(spent - settings.limit) + ' above your daily limit.');
    } else if (pct >= 80) {
      bar.classList.add('warn');
      addAlert('warn', 'Careful: you have used ' + Math.round(pct) + '% of today\'s limit. Only ' + money(settings.limit - spent) + ' left.');
    }
  }
  if (settings.max > 0 && count > settings.max) {
    addAlert('danger', 'Too many purchases today: ' + count + ' bought, your limit is ' + settings.max + '.');
  } else if (settings.max > 0 && count === settings.max) {
    addAlert('warn', 'You have reached your limit of ' + settings.max + ' purchases for today.');
  }
  if (!alerts.children.length && settings.limit > 0 && spent > 0) {
    addAlert('good', 'You are within your daily limit. ' + money(settings.limit - spent) + ' left today.');
  }
  bar.style.width = Math.min(100, pct) + '%';

  /* Savings */
  const savingsEntries = entries.filter(e => e.type === 'saving');
  const saved = sum(savingsEntries);
  $('savedTotal').textContent = money(saved);
  const gp = settings.goal > 0 ? Math.min(100, (saved / settings.goal) * 100) : 0;
  $('saveBar').style.width = gp + '%';
  $('goalText').textContent = settings.goal > 0
    ? Math.round(gp) + '% of ' + money(settings.goal) + (saved >= settings.goal ? ' - goal reached!' : ' - ' + money(settings.goal - saved) + ' to go')
    : 'Set a savings goal in Settings.';
     const totIncome = sum(entries.filter(e => e.type === 'income'));
  const totExpense = sum(entries.filter(e => e.type === 'expense'));
  const totSaving = sum(entries.filter(e => e.type === 'saving'));
  const balance = totIncome - totExpense;

  $('totIncome').textContent = money(totIncome);
  $('totExpense').textContent = money(totExpense);
  $('balance').textContent = balance < 0 ? '-' + money(-balance) : money(balance);
  $('balance').style.color = balance < 0 ? '#dc2626' : '#059669';
  makeList($('savingsList'), savingsEntries.slice().reverse().slice(0, 5), 'No savings yet.');
  makeList($('todayList'), todays.slice().reverse(), 'Nothing added today.');

  /* Last 7 days */
  const week = $('week');
  week.innerHTML = '';
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = dateKey(d);
    days.push({
      label: d.toLocaleDateString('en-IN', { weekday: 'short' }),
      total: sum(entries.filter(e => e.date === key && e.type === 'expense'))
    });
  }
  const maxVal = Math.max(settings.limit, ...days.map(d => d.total), 1);
  days.forEach(d => {
    const wrap = document.createElement('div');
    wrap.className = 'day';
    const amt = document.createElement('div');
    amt.className = 'amt';
    amt.textContent = d.total ? Math.round(d.total) : '';
    const col = document.createElement('div');
    col.className = 'col' + (settings.limit > 0 && d.total > settings.limit ? ' over' : '');
    col.style.height = Math.round((d.total / maxVal) * 80) + 'px';
    const lab = document.createElement('div');
    lab.textContent = d.label;
    wrap.appendChild(amt);
    wrap.appendChild(col);
    wrap.appendChild(lab);
    week.appendChild(wrap);
  });
}

/* Press Enter inside the tracker fields to add */
['amount', 'note'].forEach(id =>
  $(id).addEventListener('keydown', e => { if (e.key === 'Enter') addEntry(); }));

render();