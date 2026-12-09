const display = document.getElementById('display');

function append(value) {
  display.value += value;
}

function clearDisplay() {
  display.value = '';
}

function deleteLast() {
  display.value = display.value.slice(0, -1);
}

function calculate() {
  try {
    const result = Function('"use strict"; return (' + display.value + ')')();
    if (!isFinite(result)) {
      display.value = 'Error';
      return;
    }
    display.value = result;
  } catch (e) {
    display.value = 'Error';
  }
}

/* ---------- Accounting Notepad ---------- */

let entries = JSON.parse(localStorage.getItem('entries')) || [];

function toggleNotepad() {
  document.getElementById('notepad').classList.toggle('hidden');
}

function saveEntry() {
  const amount = parseFloat(display.value);
  const note = document.getElementById('note').value.trim();
  const type = document.getElementById('type').value.trim();

  if (isNaN(amount)) {
    alert('Calculate a number first, then save it.');
    return;
  }

  entries.push({
    id: Date.now(),
    note: note || 'No note',
    type: type || 'Other',
    amount: amount,
    date: new Date().toLocaleDateString()
  });

  localStorage.setItem('entries', JSON.stringify(entries));
  document.getElementById('note').value = '';
  document.getElementById('type').value = '';
  renderEntries();
}

function deleteEntry(id) {
  entries = entries.filter(e => e.id !== id);
  localStorage.setItem('entries', JSON.stringify(entries));
  renderEntries();
}

function renderEntries() {
  const list = document.getElementById('entries');
  list.innerHTML = '';
  let income = 0;
  let expense = 0;

  entries.forEach(e => {
    const t = e.type.toLowerCase();
    let cls = 'other';
    if (t === 'income') { income += e.amount; cls = 'income'; }
    else if (t === 'expense') { expense += e.amount; cls = 'expense'; }

    const li = document.createElement('li');

    const text = document.createElement('span');
    text.className = cls;
    text.textContent = e.date + ' · ' + e.type + ' · ' + e.note + ' · ₹' + e.amount;

    const del = document.createElement('button');
    del.className = 'del';
    del.textContent = '✕';
    del.onclick = () => deleteEntry(e.id);

    li.appendChild(text);
    li.appendChild(del);
    list.appendChild(li);
  });

  document.getElementById('totalIncome').textContent = income;
  document.getElementById('totalExpense').textContent = expense;
  document.getElementById('balance').textContent = income - expense;
}

renderEntries();