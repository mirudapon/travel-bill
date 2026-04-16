// ===== Data Layer =====
const STORAGE_KEY = 'travel_billing_data';

function loadData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : { trips: [] };
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// ===== State =====
let data = loadData();
let currentTripId = null;
let editingTripId = null;
let editingExpenseId = null;

// ===== DOM References =====
const pageTrips = document.getElementById('page-trips');
const pageDetail = document.getElementById('page-detail');

const tripList = document.getElementById('trip-list');
const totalTripsEl = document.getElementById('total-trips');
const totalSpentEl = document.getElementById('total-spent');

const modalTrip = document.getElementById('modal-trip');
const modalTripTitle = document.getElementById('modal-trip-title');
const formTrip = document.getElementById('form-trip');
const tripNameInput = document.getElementById('trip-name');
const tripStartInput = document.getElementById('trip-start');
const tripEndInput = document.getElementById('trip-end');
const tripBudgetInput = document.getElementById('trip-budget');
const tripCurrencyInput = document.getElementById('trip-currency');

const detailTripName = document.getElementById('detail-trip-name');
const detailTripDates = document.getElementById('detail-trip-dates');
const detailBudget = document.getElementById('detail-budget');
const detailSpent = document.getElementById('detail-spent');
const detailRemaining = document.getElementById('detail-remaining');
const budgetProgressWrap = document.getElementById('budget-progress-wrap');
const budgetProgress = document.getElementById('budget-progress');
const budgetPercent = document.getElementById('budget-percent');
const categoryBars = document.getElementById('category-bars');
const expenseList = document.getElementById('expense-list');
const filterCategory = document.getElementById('filter-category');

const modalExpense = document.getElementById('modal-expense');
const modalExpenseTitle = document.getElementById('modal-expense-title');
const formExpense = document.getElementById('form-expense');
const expenseAmountInput = document.getElementById('expense-amount');
const expenseCategoryInput = document.getElementById('expense-category');
const expenseDescInput = document.getElementById('expense-desc');
const expenseDateInput = document.getElementById('expense-date');

// ===== Category Colors =====
const CATEGORY_COLORS = [
  '#6366f1', '#f59e0b', '#22c55e', '#ef4444',
  '#ec4899', '#14b8a6', '#8b5cf6', '#f97316', '#64748b'
];

const ALL_CATEGORIES = [
  '🍽️ 餐飲', '🏨 住宿', '🚗 交通', '🎡 景點門票',
  '🛍️ 購物', '🎭 娛樂', '📱 通訊', '💊 醫療', '📦 其他'
];

function getCategoryColor(category) {
  const idx = ALL_CATEGORIES.indexOf(category);
  return CATEGORY_COLORS[idx >= 0 ? idx : CATEGORY_COLORS.length - 1];
}

// ===== Currency Formatting =====
function formatCurrency(amount, currency) {
  const symbols = {
    TWD: 'NT$', JPY: '¥', USD: '$', EUR: '€',
    KRW: '₩', THB: '฿', GBP: '£', CNY: '¥'
  };
  const decimals = ['JPY', 'KRW', 'TWD'].includes(currency) ? 0 : 2;
  const symbol = symbols[currency] || currency;
  return `${symbol}${Number(amount).toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })}`;
}

// ===== Navigation =====
function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(pageId).classList.add('active');
}

// ===== Trip List Rendering =====
function getTripTotal(trip) {
  return (trip.expenses || []).reduce((sum, e) => sum + Number(e.amount), 0);
}

function renderTripList() {
  const trips = data.trips;
  totalTripsEl.textContent = trips.length;

  // Calculate total spent across all trips (in their own currencies — show main currency or count)
  let grandTotal = 0;
  trips.forEach(t => { grandTotal += getTripTotal(t); });

  // Show mixed currencies indicator or total
  const currencies = [...new Set(trips.map(t => t.currency))];
  if (currencies.length === 1 && trips.length > 0) {
    totalSpentEl.textContent = formatCurrency(grandTotal, currencies[0]);
  } else if (trips.length > 0) {
    // Show per-currency totals
    const parts = currencies.map(c => {
      const sum = trips.filter(t => t.currency === c).reduce((s, t) => s + getTripTotal(t), 0);
      return formatCurrency(sum, c);
    });
    totalSpentEl.textContent = parts.join(' / ');
    totalSpentEl.style.fontSize = '0.9rem';
  } else {
    totalSpentEl.textContent = '$0';
    totalSpentEl.style.fontSize = '';
  }

  if (trips.length === 0) {
    tripList.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">✈️</div>
        <p>還沒有旅程<br>點擊右下角「＋」開始記帳吧！</p>
      </div>`;
    return;
  }

  // Sort trips by start date descending
  const sorted = [...trips].sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''));

  tripList.innerHTML = sorted.map(trip => {
    const total = getTripTotal(trip);
    const count = (trip.expenses || []).length;
    return `
      <div class="trip-card" data-id="${trip.id}">
        <div class="trip-card-name">${escapeHtml(trip.name)}</div>
        <div class="trip-card-dates">${trip.startDate} ～ ${trip.endDate}</div>
        <div class="trip-card-footer">
          <span class="trip-card-amount">${formatCurrency(total, trip.currency)}</span>
          <span class="trip-card-count">${count} 筆</span>
        </div>
      </div>`;
  }).join('');

  // Click handlers
  tripList.querySelectorAll('.trip-card').forEach(card => {
    card.addEventListener('click', () => {
      currentTripId = card.dataset.id;
      renderDetail();
      showPage('page-detail');
    });
  });
}

// ===== Detail Rendering =====
function getCurrentTrip() {
  return data.trips.find(t => t.id === currentTripId);
}

function renderDetail() {
  const trip = getCurrentTrip();
  if (!trip) return;

  detailTripName.textContent = trip.name;
  detailTripDates.textContent = `${trip.startDate} ～ ${trip.endDate}　|　${trip.currency}`;

  const total = getTripTotal(trip);
  const budget = Number(trip.budget) || 0;

  detailBudget.textContent = budget > 0 ? formatCurrency(budget, trip.currency) : '-';
  detailSpent.textContent = formatCurrency(total, trip.currency);

  if (budget > 0) {
    const remaining = budget - total;
    detailRemaining.textContent = formatCurrency(remaining, trip.currency);
    detailRemaining.style.color = remaining < 0 ? '#ef4444' : '#22c55e';

    budgetProgressWrap.classList.remove('hidden');
    const pct = Math.min((total / budget) * 100, 100);
    budgetProgress.style.width = pct + '%';
    budgetProgress.classList.toggle('over', total > budget);
    budgetPercent.textContent = Math.round((total / budget) * 100) + '%';
  } else {
    detailRemaining.textContent = '-';
    detailRemaining.style.color = '';
    budgetProgressWrap.classList.add('hidden');
  }

  renderCategoryStats(trip);
  renderExpenseList(trip);
  populateFilterCategories(trip);
}

function renderCategoryStats(trip) {
  const expenses = trip.expenses || [];
  const totals = {};

  expenses.forEach(e => {
    totals[e.category] = (totals[e.category] || 0) + Number(e.amount);
  });

  const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  const max = entries.length > 0 ? entries[0][1] : 0;

  if (entries.length === 0) {
    categoryBars.innerHTML = '<p style="color: var(--text-secondary); font-size: 0.85rem;">尚無開銷資料</p>';
    return;
  }

  categoryBars.innerHTML = entries.map(([cat, amount]) => {
    const pct = max > 0 ? (amount / max) * 100 : 0;
    const color = getCategoryColor(cat);
    return `
      <div class="cat-row">
        <span class="cat-name">${escapeHtml(cat)}</span>
        <div class="cat-bar-wrap">
          <div class="cat-bar" style="width:${pct}%; background:${color};"></div>
        </div>
        <span class="cat-amount">${formatCurrency(amount, trip.currency)}</span>
      </div>`;
  }).join('');
}

function populateFilterCategories(trip) {
  const expenses = trip.expenses || [];
  const cats = [...new Set(expenses.map(e => e.category))];

  const current = filterCategory.value;
  filterCategory.innerHTML = '<option value="all">全部分類</option>' +
    cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');

  // Restore selection if still valid
  if (cats.includes(current) || current === 'all') {
    filterCategory.value = current;
  }
}

function renderExpenseList(trip) {
  const expenses = trip.expenses || [];
  const filter = filterCategory.value;
  const filtered = filter === 'all' ? expenses : expenses.filter(e => e.category === filter);

  // Sort by date descending, then by creation order
  const sorted = [...filtered].sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  if (sorted.length === 0) {
    expenseList.innerHTML = `
      <div class="empty-state" style="padding: 30px;">
        <p>尚無開銷紀錄</p>
      </div>`;
    return;
  }

  // Group by date
  const groups = {};
  sorted.forEach(e => {
    const key = e.date || '未知日期';
    if (!groups[key]) groups[key] = [];
    groups[key].push(e);
  });

  let html = '';
  for (const [date, items] of Object.entries(groups)) {
    const dayTotal = items.reduce((s, e) => s + Number(e.amount), 0);
    html += `<div style="font-size:0.8rem; color:var(--text-secondary); margin: 12px 0 6px; display:flex; justify-content:space-between;">
      <span>${date}</span>
      <span>${formatCurrency(dayTotal, trip.currency)}</span>
    </div>`;

    items.forEach(e => {
      html += `
        <div class="expense-card" data-id="${e.id}">
          <div class="expense-info">
            <div class="expense-desc">${escapeHtml(e.description)}</div>
            <div class="expense-meta">${escapeHtml(e.category)}</div>
          </div>
          <div class="expense-right">
            <span class="expense-amount">${formatCurrency(e.amount, trip.currency)}</span>
            <button class="expense-delete" data-id="${e.id}" title="刪除">✕</button>
          </div>
        </div>`;
    });
  }

  expenseList.innerHTML = html;

  // Click to edit
  expenseList.querySelectorAll('.expense-card').forEach(card => {
    card.addEventListener('click', (ev) => {
      if (ev.target.classList.contains('expense-delete')) return;
      openEditExpense(card.dataset.id);
    });
  });

  // Delete buttons
  expenseList.querySelectorAll('.expense-delete').forEach(btn => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      deleteExpense(btn.dataset.id);
    });
  });
}

// ===== Trip CRUD =====
function openAddTrip() {
  editingTripId = null;
  modalTripTitle.textContent = '新增旅程';
  formTrip.reset();
  // Default dates
  const today = new Date().toISOString().split('T')[0];
  tripStartInput.value = today;
  tripEndInput.value = today;
  modalTrip.classList.remove('hidden');
}

function openEditTrip() {
  const trip = getCurrentTrip();
  if (!trip) return;
  editingTripId = trip.id;
  modalTripTitle.textContent = '編輯旅程';
  tripNameInput.value = trip.name;
  tripStartInput.value = trip.startDate;
  tripEndInput.value = trip.endDate;
  tripBudgetInput.value = trip.budget || '';
  tripCurrencyInput.value = trip.currency;
  modalTrip.classList.remove('hidden');
}

function saveTrip(ev) {
  ev.preventDefault();
  const tripData = {
    name: tripNameInput.value.trim(),
    startDate: tripStartInput.value,
    endDate: tripEndInput.value,
    budget: tripBudgetInput.value ? Number(tripBudgetInput.value) : 0,
    currency: tripCurrencyInput.value,
  };

  if (editingTripId) {
    const trip = data.trips.find(t => t.id === editingTripId);
    if (trip) Object.assign(trip, tripData);
  } else {
    data.trips.push({
      id: generateId(),
      ...tripData,
      expenses: []
    });
  }

  saveData(data);
  modalTrip.classList.add('hidden');
  renderTripList();

  if (editingTripId && currentTripId === editingTripId) {
    renderDetail();
  }
}

function deleteTrip() {
  if (!confirm('確定要刪除這個旅程嗎？所有開銷紀錄也會一併刪除。')) return;
  data.trips = data.trips.filter(t => t.id !== currentTripId);
  saveData(data);
  currentTripId = null;
  showPage('page-trips');
  renderTripList();
}

// ===== Expense CRUD =====
function openAddExpense() {
  const trip = getCurrentTrip();
  if (!trip) return;
  editingExpenseId = null;
  modalExpenseTitle.textContent = '新增開銷';
  formExpense.reset();
  // Default date to trip start or today
  const today = new Date().toISOString().split('T')[0];
  expenseDateInput.value = today >= trip.startDate && today <= trip.endDate ? today : trip.startDate;
  modalExpense.classList.remove('hidden');
}

function openEditExpense(expenseId) {
  const trip = getCurrentTrip();
  if (!trip) return;
  const expense = trip.expenses.find(e => e.id === expenseId);
  if (!expense) return;

  editingExpenseId = expenseId;
  modalExpenseTitle.textContent = '編輯開銷';
  expenseAmountInput.value = expense.amount;
  expenseCategoryInput.value = expense.category;
  expenseDescInput.value = expense.description;
  expenseDateInput.value = expense.date;
  modalExpense.classList.remove('hidden');
}

function saveExpense(ev) {
  ev.preventDefault();
  const trip = getCurrentTrip();
  if (!trip) return;

  const expenseData = {
    amount: Number(expenseAmountInput.value),
    category: expenseCategoryInput.value,
    description: expenseDescInput.value.trim(),
    date: expenseDateInput.value,
  };

  if (editingExpenseId) {
    const expense = trip.expenses.find(e => e.id === editingExpenseId);
    if (expense) Object.assign(expense, expenseData);
  } else {
    if (!trip.expenses) trip.expenses = [];
    trip.expenses.push({
      id: generateId(),
      ...expenseData
    });
  }

  saveData(data);
  modalExpense.classList.add('hidden');
  renderDetail();
}

function deleteExpense(expenseId) {
  if (!confirm('確定要刪除這筆開銷嗎？')) return;
  const trip = getCurrentTrip();
  if (!trip) return;
  trip.expenses = trip.expenses.filter(e => e.id !== expenseId);
  saveData(data);
  renderDetail();
}

// ===== Utility =====
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ===== Event Listeners =====
document.getElementById('btn-add-trip').addEventListener('click', openAddTrip);
document.getElementById('btn-cancel-trip').addEventListener('click', () => modalTrip.classList.add('hidden'));
formTrip.addEventListener('submit', saveTrip);

document.getElementById('btn-back').addEventListener('click', () => {
  showPage('page-trips');
  renderTripList();
});
document.getElementById('btn-edit-trip').addEventListener('click', openEditTrip);
document.getElementById('btn-delete-trip').addEventListener('click', deleteTrip);

document.getElementById('btn-add-expense').addEventListener('click', openAddExpense);
document.getElementById('btn-cancel-expense').addEventListener('click', () => modalExpense.classList.add('hidden'));
formExpense.addEventListener('submit', saveExpense);

filterCategory.addEventListener('change', () => {
  const trip = getCurrentTrip();
  if (trip) renderExpenseList(trip);
});

// Close modals on backdrop click
[modalTrip, modalExpense].forEach(modal => {
  modal.addEventListener('click', (ev) => {
    if (ev.target === modal) modal.classList.add('hidden');
  });
});

// ===== Init =====
renderTripList();
