/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Global Application State
let records = [];
let editingId = null;
let currentDeletingId = null;
let isSupabaseTableMissing = false;
let isFormExpanded = false;

// Toggle Collapsible Form (expand / collapse)
function toggleFormCollapse(forceState) {
  if (typeof forceState === 'boolean') {
    isFormExpanded = forceState;
  } else {
    isFormExpanded = !isFormExpanded;
  }

  const collapseBody = document.getElementById('form-collapse-body');
  const toggleIcon = document.getElementById('form-toggle-icon');
  const toggleText = document.getElementById('form-toggle-text');
  const toggleBtn = document.getElementById('btn-toggle-form');
  const formHint = document.getElementById('form-section-hint');

  if (collapseBody) {
    if (isFormExpanded) {
      collapseBody.classList.remove('hidden');
    } else {
      collapseBody.classList.add('hidden');
    }
  }

  if (toggleIcon) {
    if (isFormExpanded) {
      toggleIcon.classList.add('rotate-180');
    } else {
      toggleIcon.classList.remove('rotate-180');
    }
  }

  if (toggleText) {
    toggleText.textContent = isFormExpanded ? (STRINGS.toggleCloseForm || "ပိတ်မည်") : (STRINGS.toggleOpenForm || "ဖွင့်မည်");
  }

  if (toggleBtn) {
    if (isFormExpanded) {
      toggleBtn.className = "px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-50 border border-blue-200 text-blue-700 shadow-xs flex items-center gap-1.5 transition";
    } else {
      toggleBtn.className = "px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 shadow-xs flex items-center gap-1.5 transition";
    }
  }

  if (formHint) {
    formHint.textContent = isFormExpanded ? "ဖောင်ကို ပြန်လည် ပိတ်ထားရန် ဤနေရာကို နှိပ်ပါ" : (STRINGS.formClickToOpen || "စာရင်းအသစ် ထည့်သွင်းရန် ဖွင့်ပါ");
  }
}

const LOCAL_STORAGE_KEY = 'income_records_local_cache';
const FAN_META_STORAGE_KEY = 'income_records_fan_meta';
const FAN_FIELD_DEFS = [
  { id: 'field-fan-8', key: 'fan_8_qty', multiplier: 8, textId: 'calc-fan-8-text' },
  { id: 'field-fan-9', key: 'fan_9_qty', multiplier: 9, textId: 'calc-fan-9-text' },
  { id: 'field-fan-10', key: 'fan_10_qty', multiplier: 10, textId: 'calc-fan-10-text' },
  { id: 'field-fan-11', key: 'fan_11_qty', multiplier: 11, textId: 'calc-fan-11-text' },
  { id: 'field-fan-12', key: 'fan_12_qty', multiplier: 12, textId: 'calc-fan-12-text' },
  { id: 'field-fan-13', key: 'fan_13_qty', multiplier: 13, textId: 'calc-fan-13-text' },
];

function computeTotalFanSum(sourceObj) {
  if (!sourceObj) return 0;
  return FAN_FIELD_DEFS.reduce((acc, { key, multiplier }) => {
    const val = parseFloat(sourceObj[key]);
    return acc + ((Number.isNaN(val) ? 0 : val) * multiplier);
  }, 0);
}

const MAX_RESTORE_FILE_BYTES = 10 * 1024 * 1024;

// Escape dynamic text before inserting into HTML template strings
function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getFanMetaMap() {
  try {
    const raw = localStorage.getItem(FAN_META_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
  } catch (e) {
    return {};
  }
}

function saveFanMetaForRecord(recordNo, metaObj) {
  const num = parseInt(recordNo, 10);
  if (!Number.isFinite(num) || num < 0) return;
  try {
    const map = getFanMetaMap();
    map[String(num)] = metaObj;
    localStorage.setItem(FAN_META_STORAGE_KEY, JSON.stringify(map));
  } catch (e) {
    console.warn("Fan meta storage write failed:", e);
  }
}

function mergeFanMetaList(list) {
  const map = getFanMetaMap();
  return (list || []).map((item) => {
    const numKey = parseInt(item.record_no, 10);
    const metaKey = Number.isFinite(numKey) && numKey >= 0 ? String(numKey) : '';
    const fallback = (metaKey && Object.prototype.hasOwnProperty.call(map, metaKey)) ? map[metaKey] : {};
    const merged = { ...item };
    FAN_FIELD_DEFS.forEach(({ key }) => {
      const remoteVal = item[key];
      const fallbackVal = fallback[key];
      const val = (remoteVal !== undefined && remoteVal !== null && remoteVal !== '')
        ? parseFloat(remoteVal)
        : (fallbackVal !== undefined && fallbackVal !== null && fallbackVal !== '' ? parseFloat(fallbackVal) : 0);
      merged[key] = Number.isNaN(val) ? 0 : val;
    });
    const remoteWorkerQty = item.worker_calc_qty;
    const fallbackWorkerQty = fallback.worker_calc_qty;
    const parsedWorkerQty = (remoteWorkerQty !== undefined && remoteWorkerQty !== null && remoteWorkerQty !== '')
      ? parseFloat(remoteWorkerQty)
      : (fallbackWorkerQty !== undefined && fallbackWorkerQty !== null && fallbackWorkerQty !== '' ? parseFloat(fallbackWorkerQty) : 0);
    merged.worker_calc_qty = Number.isNaN(parsedWorkerQty) ? 0 : parsedWorkerQty;
    return merged;
  });
}

function getFanInputs() {
  const result = {};
  let sum = 0;

  FAN_FIELD_DEFS.forEach(({ id, key }) => {
    const raw = document.getElementById(id)?.value;
    const parsed = (raw !== undefined && raw !== null && String(raw).trim() !== '') ? parseFloat(raw) : 0;
    const safeVal = Number.isNaN(parsed) ? 0 : parsed;
    result[key] = safeVal;
    sum += safeVal;
  });

  const totalFanSum = computeTotalFanSum(result);
  return { values: result, sum, totalFanSum };
}

function computeWorkerCalcTotal(values) {
  if (!values) return 0;
  const f8 = Number(values.fan_8_qty) || 0;
  const f9 = Number(values.fan_9_qty) || 0;
  const f10 = Number(values.fan_10_qty) || 0;
  const f11 = Number(values.fan_11_qty) || 0;
  const f12 = Number(values.fan_12_qty) || 0;
  const f13 = Number(values.fan_13_qty) || 0;
  const total = (f8 * 2) + (f9 * 2) + (f10 * 2) + (f11 * 3) + (f12 * 3) + (f13 * 3);
  return Math.round(total * 1000000) / 1000000;
}

function updateFanDisplays() {
  const { values, totalFanSum } = getFanInputs();

  FAN_FIELD_DEFS.forEach(({ key, multiplier, textId }) => {
    const textEl = document.getElementById(textId);
    if (textEl) {
      const product = (values[key] || 0) * multiplier;
      textEl.textContent = `(${formatNumber(product, 2)} ဖန်)`;
    }
  });

  const totalFanSumEl = document.getElementById('field-total-fan-sum');
  if (totalFanSumEl) {
    totalFanSumEl.textContent = `${formatNumber(totalFanSum, 2)} ဖန်`;
  }

  return totalFanSum;
}

function syncTotalLimeFromFans() {
  const { values, sum } = getFanInputs();
  const limeQtyInput = document.getElementById('field-lime-quantity');
  if (limeQtyInput) {
    limeQtyInput.value = sum;
  }

  const workerCalcQtyInput = document.getElementById('field-worker-calc-qty');
  if (workerCalcQtyInput) {
    workerCalcQtyInput.value = computeWorkerCalcTotal(values);
  }

  updateFanDisplays();
  calculateValues();
}

// Load initial local cache if available
function getLocalRecords() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function saveLocalRecords(list) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list));
  } catch (e) {
    console.warn("Local storage write failed:", e);
  }
}

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Helper: Format Date & Time to exact 20-Jan-2026 00:00 format
function formatDateTime(dateInput) {
  if (!dateInput) return "-";
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return dateInput;

  const day = String(date.getDate()).padStart(2, '0');
  const month = MONTH_NAMES[date.getMonth()];
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');

  return `${day}-${month}-${year} ${hours}:${minutes}`;
}

// Helper: Format Date only to exact 20-Jan-2026 format (avoiding timezone offset shift)
function formatDate(dateInput) {
  if (!dateInput) return "-";
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    const [y, m, d] = dateInput.split('-');
    const month = MONTH_NAMES[parseInt(m, 10) - 1];
    return `${d}-${month}-${y}`;
  }
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return dateInput;

  const day = String(date.getDate()).padStart(2, '0');
  const month = MONTH_NAMES[date.getMonth()];
  const year = date.getFullYear();

  return `${day}-${month}-${year}`;
}

// Helper: Format Number with commas and up to 2 decimal places in 000,000,000 format
function formatNumber(num, decimals = 2) {
  if (num === null || num === undefined || isNaN(num)) return "0";
  const n = parseFloat(num);
  return n.toLocaleString('en-US', {
    useGrouping: true,
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals
  });
}

// Toast Notification
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast-enter flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg text-white font-medium text-sm transition-all duration-300 pointer-events-auto ${
    type === 'success' ? 'bg-emerald-600' : type === 'error' ? 'bg-rose-600' : 'bg-blue-600'
  }`;
  
  const icon = document.createElement('i');
  icon.className = type === 'success' ? 'fa-solid fa-circle-check text-lg' : type === 'error' ? 'fa-solid fa-circle-exclamation text-lg' : 'fa-solid fa-circle-info text-lg';
  
  const text = document.createElement('span');
  text.textContent = message;

  toast.appendChild(icon);
  toast.appendChild(text);
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(1rem)';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// Render Main App UI Structure
function renderApp() {
  const app = document.getElementById('app');
  if (!app) return;

  app.innerHTML = `
    <!-- Header / Navbar (Non-sticky: scrolls naturally with page) -->
    <header class="bg-white border-b border-slate-200 shadow-xs">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
            <i class="fa-solid fa-calculator text-xl"></i>
          </div>
          <div>
            <h1 class="text-base sm:text-lg font-bold text-slate-900 leading-tight">${STRINGS.appTitle}</h1>
          </div>
        </div>
        <div class="flex items-center gap-2 sm:gap-3">
          <button id="btn-pwa-install" class="hidden px-3 py-2 text-xs sm:text-sm font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition flex items-center gap-2">
            <i class="fa-solid fa-download text-amber-600"></i>
            <span id="btn-pwa-install-text">${STRINGS.installApp}</span>
          </button>
          <button id="btn-backup-restore" class="px-3 py-2 text-xs sm:text-sm font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition flex items-center gap-2">
            <i class="fa-solid fa-file-arrow-down text-emerald-600"></i>
            <span class="hidden md:inline">${STRINGS.backupRestoreBtn}</span>
          </button>
          <button id="btn-sql-guide" class="px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition flex items-center gap-2">
            <i class="fa-solid fa-database text-blue-600"></i>
            <span class="hidden sm:inline">${STRINGS.sqlSetupGuide}</span>
          </button>
          <button id="btn-refresh" class="px-3 py-2 text-xs sm:text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-75 disabled:cursor-wait rounded-lg transition shadow-xs flex items-center gap-2">
            <i id="btn-refresh-icon" class="fa-solid fa-rotate"></i>
            <span id="btn-refresh-label" class="hidden sm:inline">${STRINGS.refresh}</span>
          </button>
        </div>
      </div>
    </header>

    <!-- Database Connection Status Bar under Header -->
    <div class="bg-slate-100 border-b border-slate-200 py-2 px-4 sm:px-6 lg:px-8">
      <div class="max-w-7xl mx-auto flex items-center justify-between text-xs">
        <div class="flex items-center gap-2">
          <span class="text-slate-600 font-medium">${STRINGS.dbStatusLabel}</span>
          <span id="connection-status-pill" class="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            ${STRINGS.supabaseConnected}
          </span>
        </div>
        <div class="flex items-center gap-2 text-slate-500 text-xs">
          <span class="hidden sm:inline text-slate-400">Supabase Cloud PostgreSQL</span>
        </div>
      </div>
    </div>

    <!-- Main Content -->
    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 w-full space-y-6">
      
      <!-- Supabase Setup Required Alert Banner (Shows if income_records table is missing in Supabase) -->
      <div id="banner-table-missing" class="hidden bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-300 rounded-2xl p-5 shadow-xs">
        <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div class="flex items-start gap-3.5">
            <div class="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
              <i class="fa-solid fa-triangle-exclamation text-lg"></i>
            </div>
            <div>
              <h3 class="font-bold text-amber-900 text-sm sm:text-base">${STRINGS.tableNotFoundTitle}</h3>
              <p class="text-xs text-amber-800/90 mt-1 leading-relaxed max-w-3xl">${STRINGS.tableNotFoundDesc}</p>
            </div>
          </div>
          <button onclick="openSqlModal()" class="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-xl text-xs sm:text-sm transition shadow-sm shrink-0 flex items-center gap-2">
            <i class="fa-solid fa-terminal"></i>
            ${STRINGS.openSqlGuideBtn}
          </button>
        </div>
      </div>

      <!-- Dashboard Summary Cards (Selected cards hidden from UI per user request) -->
      <section class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <!-- 1. Total Records -->
        <div class="bg-white rounded-xl p-5 border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase tracking-wider">${STRINGS.summaryTotalRecords}</p>
            <h3 id="stat-total-records" class="text-2xl font-bold text-slate-900 mt-1">0</h3>
          </div>
          <div class="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <i class="fa-solid fa-file-lines text-xl"></i>
          </div>
        </div>

        <!-- 2. Total Collect Amount -->
        <div class="bg-white rounded-xl p-5 border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase tracking-wider">${STRINGS.summaryTotalCollect}</p>
            <h3 id="stat-total-collect" class="text-xl sm:text-2xl font-bold text-slate-900 mt-1">0</h3>
          </div>
          <div class="w-12 h-12 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
            <i class="fa-solid fa-hand-holding-dollar text-xl"></i>
          </div>
        </div>
      </section>

      <!-- Add / Edit Record Form Card (Collapsible, default: collapsed) -->
      <section class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden transition-all duration-300">
        <div id="form-card-header" class="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between cursor-pointer hover:bg-slate-100/80 transition select-none">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center text-base shrink-0">
              <i class="fa-solid fa-pen-to-square"></i>
            </div>
            <div>
              <h2 id="form-section-title" class="font-bold text-slate-900 text-sm sm:text-base">${STRINGS.formTitleAdd}</h2>
              <p id="form-section-hint" class="text-xs text-slate-500 hidden sm:block">${STRINGS.formClickToOpen}</p>
            </div>
          </div>
          <button type="button" id="btn-toggle-form" class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 shadow-xs flex items-center gap-1.5 transition">
            <span id="form-toggle-text">${STRINGS.toggleOpenForm}</span>
            <i id="form-toggle-icon" class="fa-solid fa-chevron-down transition-transform duration-300"></i>
          </button>
        </div>

        <!-- Collapsible Form Body: Hidden by default -->
        <div id="form-collapse-body" class="hidden transition-all duration-300">
          <form id="income-form" class="p-6 space-y-6">
          <div class="max-w-2xl mx-auto space-y-2.5">
            
            <!-- 1. No -->
            <div class="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
              <label class="text-xs sm:text-sm font-semibold text-slate-700 text-left">${STRINGS.recordNo}</label>
              <div class="w-44 min-[420px]:w-52 sm:w-64 md:w-72 shrink-0">
                <input type="number" id="field-record-no" readonly class="block w-full h-[42px] px-3.5 py-2 bg-slate-100 border border-slate-300 rounded-xl text-slate-700 font-semibold text-sm cursor-not-allowed box-border text-right" />
              </div>
            </div>

            <!-- 2. စရက် -->
            <div class="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
              <label class="text-xs sm:text-sm font-semibold text-slate-700 text-left">${STRINGS.startDatetime} <span class="text-rose-500">*</span></label>
              <div class="w-44 min-[420px]:w-52 sm:w-64 md:w-72 shrink-0">
                <input type="datetime-local" id="field-start-datetime" required class="block w-full h-[42px] px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition box-border" />
              </div>
            </div>

            <!-- 3. ပိတ်ရက် -->
            <div class="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
              <label class="text-xs sm:text-sm font-semibold text-slate-700 text-left">${STRINGS.endDatetime} <span class="text-rose-500">*</span></label>
              <div class="w-44 min-[420px]:w-52 sm:w-64 md:w-72 shrink-0">
                <input type="datetime-local" id="field-end-datetime" required class="block w-full h-[42px] px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition box-border" />
              </div>
            </div>

            <!-- 4. ထုံးထုတ်ရက် မှ -->
            <div class="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
              <label class="text-xs sm:text-sm font-semibold text-slate-700 text-left">${STRINGS.limeStartDate}</label>
              <div class="w-44 min-[420px]:w-52 sm:w-64 md:w-72 shrink-0">
                <input type="date" id="field-lime-start-date" class="block w-full h-[42px] px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition box-border" />
              </div>
            </div>

            <!-- 5. ထိ -->
            <div class="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
              <label class="text-xs sm:text-sm font-semibold text-slate-700 text-left">${STRINGS.limeEndDate}</label>
              <div class="w-44 min-[420px]:w-52 sm:w-64 md:w-72 shrink-0">
                <input type="date" id="field-lime-end-date" class="block w-full h-[42px] px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition box-border" />
              </div>
            </div>

            <!-- 5a. (၈)ဖန် စီးရေ -->
            <div class="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
              <label class="text-xs sm:text-sm font-semibold text-slate-700 text-left">${STRINGS.fan8Qty}</label>
              <div class="flex items-center gap-2.5 w-44 min-[420px]:w-52 sm:w-64 md:w-72 shrink-0 justify-end">
                <span id="calc-fan-8-text" class="text-xs text-emerald-600 font-bold whitespace-nowrap overflow-hidden text-ellipsis">(0 ဖန်)</span>
                <input type="number" id="field-fan-8" inputmode="decimal" step="any" min="0" placeholder="0" class="block w-24 sm:w-28 h-[42px] px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition box-border text-right shrink-0" />
              </div>
            </div>

            <!-- 5b. (၉)ဖန် စီးရေ -->
            <div class="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
              <label class="text-xs sm:text-sm font-semibold text-slate-700 text-left">${STRINGS.fan9Qty}</label>
              <div class="flex items-center gap-2.5 w-44 min-[420px]:w-52 sm:w-64 md:w-72 shrink-0 justify-end">
                <span id="calc-fan-9-text" class="text-xs text-emerald-600 font-bold whitespace-nowrap overflow-hidden text-ellipsis">(0 ဖန်)</span>
                <input type="number" id="field-fan-9" inputmode="decimal" step="any" min="0" placeholder="0" class="block w-24 sm:w-28 h-[42px] px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition box-border text-right shrink-0" />
              </div>
            </div>

            <!-- 5c. (၁၀)ဖန် စီးရေ -->
            <div class="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
              <label class="text-xs sm:text-sm font-semibold text-slate-700 text-left">${STRINGS.fan10Qty}</label>
              <div class="flex items-center gap-2.5 w-44 min-[420px]:w-52 sm:w-64 md:w-72 shrink-0 justify-end">
                <span id="calc-fan-10-text" class="text-xs text-emerald-600 font-bold whitespace-nowrap overflow-hidden text-ellipsis">(0 ဖန်)</span>
                <input type="number" id="field-fan-10" inputmode="decimal" step="any" min="0" placeholder="0" class="block w-24 sm:w-28 h-[42px] px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition box-border text-right shrink-0" />
              </div>
            </div>

            <!-- 5d. (၁၁)ဖန် စီးရေ -->
            <div class="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
              <label class="text-xs sm:text-sm font-semibold text-slate-700 text-left">${STRINGS.fan11Qty}</label>
              <div class="flex items-center gap-2.5 w-44 min-[420px]:w-52 sm:w-64 md:w-72 shrink-0 justify-end">
                <span id="calc-fan-11-text" class="text-xs text-emerald-600 font-bold whitespace-nowrap overflow-hidden text-ellipsis">(0 ဖန်)</span>
                <input type="number" id="field-fan-11" inputmode="decimal" step="any" min="0" placeholder="0" class="block w-24 sm:w-28 h-[42px] px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition box-border text-right shrink-0" />
              </div>
            </div>

            <!-- 5e. (၁၂)ဖန် စီးရေ -->
            <div class="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
              <label class="text-xs sm:text-sm font-semibold text-slate-700 text-left">${STRINGS.fan12Qty}</label>
              <div class="flex items-center gap-2.5 w-44 min-[420px]:w-52 sm:w-64 md:w-72 shrink-0 justify-end">
                <span id="calc-fan-12-text" class="text-xs text-emerald-600 font-bold whitespace-nowrap overflow-hidden text-ellipsis">(0 ဖန်)</span>
                <input type="number" id="field-fan-12" inputmode="decimal" step="any" min="0" placeholder="0" class="block w-24 sm:w-28 h-[42px] px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition box-border text-right shrink-0" />
              </div>
            </div>

            <!-- 5f. (၁၃)ဖန် စီးရေ -->
            <div class="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
              <label class="text-xs sm:text-sm font-semibold text-slate-700 text-left">${STRINGS.fan13Qty}</label>
              <div class="flex items-center gap-2.5 w-44 min-[420px]:w-52 sm:w-64 md:w-72 shrink-0 justify-end">
                <span id="calc-fan-13-text" class="text-xs text-emerald-600 font-bold whitespace-nowrap overflow-hidden text-ellipsis">(0 ဖန်)</span>
                <input type="number" id="field-fan-13" inputmode="decimal" step="any" min="0" placeholder="0" class="block w-24 sm:w-28 h-[42px] px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition box-border text-right shrink-0" />
              </div>
            </div>

            <!-- 5g. စုစုပေါင်း ဖန် -->
            <div class="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
              <label class="text-xs sm:text-sm font-semibold text-blue-600 text-left">${STRINGS.totalFanQty}</label>
              <div class="w-44 min-[420px]:w-52 sm:w-64 md:w-72 shrink-0 text-right">
                <span id="field-total-fan-sum" class="text-sm font-bold text-blue-600">0 ဖန်</span>
              </div>
            </div>

            <!-- 6. စုစုပေါင်း ထုံးစီးရေ -->
            <div class="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
              <label class="text-xs sm:text-sm font-semibold text-slate-700 text-left">${STRINGS.limeQuantity} <span class="text-rose-500">*</span></label>
              <div class="w-44 min-[420px]:w-52 sm:w-64 md:w-72 shrink-0">
                <input type="number" id="field-lime-quantity" inputmode="decimal" step="any" min="0" required placeholder="0" class="block w-full h-[42px] px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition box-border text-right" />
              </div>
            </div>

            <!-- 7. လုပ်သားခ -->
            <div class="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
              <label class="text-xs sm:text-sm font-semibold text-slate-700 text-left">${STRINGS.workerRate} <span class="text-rose-500">*</span></label>
              <div class="w-44 min-[420px]:w-52 sm:w-64 md:w-72 shrink-0">
                <input type="number" id="field-worker-rate" inputmode="decimal" step="any" min="0" required value="150000" placeholder="0.00" class="block w-full h-[42px] px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition box-border text-right" />
              </div>
            </div>

            <!-- 7b. လုပ်သားခတွက်ရန်စီးရေ -->
            <div class="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
              <label class="text-xs sm:text-sm font-semibold text-slate-700 text-left">${STRINGS.workerCalcQty} <span class="text-rose-500">*</span></label>
              <div class="w-44 min-[420px]:w-52 sm:w-64 md:w-72 shrink-0">
                <input type="number" id="field-worker-calc-qty" inputmode="decimal" step="any" min="0" required placeholder="0.00" class="block w-full h-[42px] px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition box-border text-right" />
              </div>
            </div>

            <!-- 8. ကျောက်ဖိုး -->
            <div class="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
              <label class="text-xs sm:text-sm font-semibold text-slate-700 text-left">${STRINGS.stoneRate} <span class="text-rose-500">*</span></label>
              <div class="w-44 min-[420px]:w-52 sm:w-64 md:w-72 shrink-0">
                <input type="number" id="field-stone-rate" inputmode="decimal" step="any" min="0" required value="160000" placeholder="0.00" class="block w-full h-[42px] px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition box-border text-right" />
              </div>
            </div>

            <!-- 9. ကျောက်စီးရေ -->
            <div class="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
              <label class="text-xs sm:text-sm font-semibold text-slate-700 text-left">${STRINGS.stoneQuantity} <span class="text-rose-500">*</span></label>
              <div class="w-44 min-[420px]:w-52 sm:w-64 md:w-72 shrink-0">
                <input type="number" id="field-stone-quantity" inputmode="decimal" step="any" min="0" required placeholder="0" class="block w-full h-[42px] px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition box-border text-right" />
              </div>
            </div>

            <!-- 10. ထင်းဖိုး -->
            <div class="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
              <label class="text-xs sm:text-sm font-semibold text-slate-700 text-left">${STRINGS.woodRate} <span class="text-rose-500">*</span></label>
              <div class="w-44 min-[420px]:w-52 sm:w-64 md:w-72 shrink-0">
                <input type="number" id="field-wood-rate" inputmode="decimal" step="any" min="0" required value="300000" placeholder="0.00" class="block w-full h-[42px] px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition box-border text-right" />
              </div>
            </div>

            <!-- 11. ထင်းစီးရေ -->
            <div class="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
              <label class="text-xs sm:text-sm font-semibold text-slate-700 text-left">${STRINGS.woodQuantity} <span class="text-rose-500">*</span></label>
              <div class="w-44 min-[420px]:w-52 sm:w-64 md:w-72 shrink-0">
                <input type="number" id="field-wood-quantity" inputmode="decimal" step="any" min="0" required placeholder="0" class="block w-full h-[42px] px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition box-border text-right" />
              </div>
            </div>

            <!-- 12. အခြားကုန်ကျစရိတ် (ဖိုဆရာခအပါ) -->
            <div class="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
              <label class="text-xs sm:text-sm font-semibold text-slate-700 text-left">${STRINGS.furnaceFee} <span class="text-rose-500">*</span></label>
              <div class="w-44 min-[420px]:w-52 sm:w-64 md:w-72 shrink-0">
                <input type="number" id="field-furnace-fee" inputmode="decimal" step="any" min="0" required value="300000" placeholder="0.00" class="block w-full h-[42px] px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition box-border text-right" />
              </div>
            </div>

            <!-- 13. ထုံးဈေး(၁ ဖန်) -->
            <div class="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
              <label class="text-xs sm:text-sm font-semibold text-slate-700 text-left">${STRINGS.limePrice} <span class="text-rose-500">*</span></label>
              <div class="w-44 min-[420px]:w-52 sm:w-64 md:w-72 shrink-0">
                <input type="number" id="field-lime-price" inputmode="decimal" step="any" min="0" required value="2500" placeholder="0.00" class="block w-full h-[42px] px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition box-border text-right" />
              </div>
            </div>

            <!-- 14. ငွေလဲဈေး -->
            <div class="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
              <label class="text-xs sm:text-sm font-semibold text-slate-700 text-left">${STRINGS.exchangeRate} <span class="text-rose-500">*</span></label>
              <div class="w-44 min-[420px]:w-52 sm:w-64 md:w-72 shrink-0">
                <input type="number" id="field-exchange-rate" inputmode="decimal" step="any" min="0" required placeholder="0.00" class="block w-full h-[42px] px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition box-border text-right" />
              </div>
            </div>

            <!-- 15. ကျပ်ငွေ -->
            <div class="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
              <label class="text-xs sm:text-sm font-semibold text-slate-700 text-left">${STRINGS.kyatAmount}</label>
              <div class="w-44 min-[420px]:w-52 sm:w-64 md:w-72 shrink-0">
                <input type="number" id="field-kyat-amount" inputmode="decimal" step="any" placeholder="ချန်လှပ်နိုင်သည်" class="block w-full h-[42px] px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition box-border text-right" />
              </div>
            </div>

            <!-- 16. မှတ်ချက် -->
            <div class="flex items-start justify-between gap-4 py-2">
              <label class="text-xs sm:text-sm font-semibold text-slate-700 text-left pt-2 shrink-0">${STRINGS.note}</label>
              <div class="w-44 min-[420px]:w-52 sm:w-64 md:w-72 shrink-0">
                <textarea id="field-note" rows="2" placeholder="မှတ်ချက် ရေးရန်..." class="block w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition box-border"></textarea>
              </div>
            </div>

          </div>

          <!-- Live Calculation Preview Box -->
          <div class="max-w-2xl mx-auto bg-blue-50/70 border border-blue-200 rounded-xl p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-xs">
            <div>
              <span class="text-slate-500 block">${STRINGS.calculatedWorker}</span>
              <span id="calc-worker-out" class="font-bold text-slate-900 text-sm">0.00</span>
            </div>
            <div>
              <span class="text-slate-500 block">${STRINGS.calculatedStone}</span>
              <span id="calc-stone-out" class="font-bold text-slate-900 text-sm">0.00</span>
            </div>
            <div>
              <span class="text-slate-500 block">${STRINGS.calculatedWood}</span>
              <span id="calc-wood-out" class="font-bold text-slate-900 text-sm">0.00</span>
            </div>
            <div>
              <span class="text-slate-500 block">${STRINGS.calculatedTotalMmK}</span>
              <span id="calc-total-mmk-out" class="font-bold text-blue-700 text-sm">0.00</span>
            </div>
            <div>
              <span class="text-slate-500 block">${STRINGS.calculatedLimePriceTBH}</span>
              <span id="calc-lime-price-out" class="font-bold text-amber-700 text-sm">0.00</span>
            </div>
            <div>
              <span id="calc-collect-label" class="text-slate-500 block">${STRINGS.calculatedCollectAmount}</span>
              <span id="calc-collect-out" class="font-bold text-emerald-700 text-sm">0.00</span>
            </div>
          </div>

          <!-- Form Buttons -->
          <div class="max-w-2xl mx-auto flex items-center justify-end gap-3 pt-2">
            <button type="button" id="btn-clear" class="px-5 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition">
              ${STRINGS.clearButton}
            </button>
            <button type="button" id="btn-cancel" class="hidden px-5 py-2.5 text-sm font-medium text-slate-700 bg-slate-200 hover:bg-slate-300 rounded-xl transition">
              ${STRINGS.cancelButton}
            </button>
            <button type="submit" id="btn-submit" class="px-6 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition shadow-md shadow-blue-500/20 flex items-center gap-2">
              <i class="fa-solid fa-floppy-disk"></i>
              <span id="submit-btn-text">${STRINGS.saveButton}</span>
            </button>
          </div>
        </form>
        </div>
      </section>

      <!-- Records Section -->
      <section class="space-y-4">
        <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div class="flex items-center gap-2">
            <i class="fa-solid fa-list text-blue-600"></i>
            <h2 class="font-bold text-slate-900 text-lg">ဝင်ငွေ မှတ်တမ်းများ</h2>
            <span id="records-count-badge" class="ml-2 px-2.5 py-0.5 text-xs font-semibold bg-slate-200 text-slate-700 rounded-full">0</span>
          </div>
          <div class="flex items-center gap-3 w-full sm:w-auto">
            <button id="btn-open-form-top" class="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition shadow-xs flex items-center gap-1.5 shrink-0">
              <i class="fa-solid fa-plus"></i>
              <span>${STRINGS.addNewRecord}</span>
            </button>
            <div class="relative w-full sm:w-72">
              <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <i class="fa-solid fa-magnifying-glass text-sm"></i>
              </span>
              <input type="text" id="search-input" placeholder="${STRINGS.searchPlaceholder}" class="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition" />
            </div>
          </div>
        </div>

        <!-- Records Grid Container -->
        <div id="records-container" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <!-- Dynamically populated record cards -->
        </div>
      </section>

    </main>

    <!-- Footer -->
    <footer class="bg-white border-t border-slate-200 py-6 mt-12 text-center text-xs text-slate-500">
      <p>${STRINGS.appTitle} &copy; 2026. All rights reserved.</p>
    </footer>

    <!-- Toast Container -->
    <div id="toast-container" class="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none"></div>

    <!-- Modals -->
    <!-- 1. Detail Modal -->
    <div id="modal-detail" class="fixed inset-0 z-50 hidden items-center justify-center p-4 modal-backdrop">
      <div class="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
        <div class="flex items-center justify-between border-b border-slate-200 pb-3">
          <h3 class="font-bold text-slate-900 text-lg flex items-center gap-2">
            <i class="fa-solid fa-circle-info text-blue-600"></i>
            ${STRINGS.detailModalTitle}
          </h3>
          <button onclick="closeDetailModal()" class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div id="detail-modal-body" class="space-y-3 text-sm text-slate-700 max-h-[60vh] overflow-y-auto pr-1">
          <!-- Populated dynamically -->
        </div>
        <div class="flex justify-end pt-2 border-t border-slate-200">
          <button onclick="closeDetailModal()" class="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-xl transition text-sm">
            ${STRINGS.close}
          </button>
        </div>
      </div>
    </div>

    <!-- 2. Delete Confirm Modal -->
    <div id="modal-delete" class="fixed inset-0 z-50 hidden items-center justify-center p-4 modal-backdrop">
      <div class="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-center space-y-4">
        <div class="w-14 h-14 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto text-2xl shadow-sm">
          <i class="fa-solid fa-triangle-exclamation"></i>
        </div>
        <div>
          <h3 class="font-bold text-slate-900 text-lg">${STRINGS.deleteConfirmTitle}</h3>
          <p class="text-xs text-slate-500 mt-1">${STRINGS.deleteConfirmMsg}</p>
        </div>
        <div class="flex items-center justify-center gap-3 pt-2">
          <button onclick="closeDeleteModal()" class="flex-1 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-xl transition text-sm">
            ${STRINGS.cancelButton}
          </button>
          <button id="btn-confirm-delete" class="flex-1 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-xl transition text-sm shadow-md shadow-rose-500/20">
            ${STRINGS.confirmDelete}
          </button>
        </div>
      </div>
    </div>

    <!-- 3. SQL Setup Guide Modal -->
    <div id="modal-sql" class="fixed inset-0 z-50 hidden items-center justify-center p-4 modal-backdrop">
      <div class="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4">
        <div class="flex items-center justify-between border-b border-slate-200 pb-3">
          <h3 class="font-bold text-slate-900 text-lg flex items-center gap-2">
            <i class="fa-solid fa-database text-blue-600"></i>
            ${STRINGS.sqlModalTitle}
          </h3>
          <button onclick="closeSqlModal()" class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <p class="text-xs text-slate-600 leading-relaxed">${STRINGS.sqlModalDesc}</p>
        <div class="relative">
          <pre class="bg-slate-900 text-emerald-400 p-4 rounded-xl text-xs font-mono overflow-x-auto max-h-72 selection:bg-blue-600"><code>${escapeHtml(STRINGS.sqlScriptContent)}</code></pre>
        </div>
        <div class="flex items-center justify-between pt-2 border-t border-slate-200">
          <button id="btn-copy-sql" class="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 font-medium rounded-xl transition text-xs flex items-center gap-2">
            <i class="fa-regular fa-copy"></i>
            ${STRINGS.copySql}
          </button>
          <button onclick="closeSqlModal()" class="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-xl transition text-sm">
            ${STRINGS.close}
          </button>
        </div>
      </div>
    </div>

    <!-- 4. iOS Install Guide Modal -->
    <div id="modal-ios-install" class="fixed inset-0 z-50 hidden items-center justify-center p-4 modal-backdrop">
      <div class="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-center">
        <img src="/apple-touch-icon.png" alt="${STRINGS.appTitle}" loading="lazy" decoding="async" class="w-16 h-16 rounded-2xl mx-auto shadow-md border border-slate-100" />
        <h3 class="font-bold text-slate-900 text-lg">${STRINGS.iosInstallTitle}</h3>
        <div class="text-left text-xs sm:text-sm text-slate-600 space-y-2.5 bg-slate-50 p-4 rounded-xl border border-slate-200">
          <p class="flex items-start gap-2">
            <span class="font-bold text-blue-600">1.</span>
            <span>${STRINGS.iosInstallStep1} <i class="fa-solid fa-arrow-up-from-bracket text-blue-600 ml-1"></i></span>
          </p>
          <p class="flex items-start gap-2">
            <span class="font-bold text-blue-600">2.</span>
            <span>${STRINGS.iosInstallStep2} <i class="fa-regular fa-square-plus text-blue-600 ml-1"></i></span>
          </p>
        </div>
        <button onclick="closeIosInstallModal()" class="w-full px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition text-sm">
          ${STRINGS.close}
        </button>
      </div>
    </div>

    <!-- 5. JSON Backup & Restore Modal -->
    <div id="modal-backup" class="fixed inset-0 z-50 hidden items-center justify-center p-4 modal-backdrop">
      <div class="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-5 max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between border-b border-slate-200 pb-3">
          <h3 class="font-bold text-slate-900 text-lg flex items-center gap-2">
            <i class="fa-solid fa-box-archive text-emerald-600"></i>
            ${STRINGS.backupModalTitle}
          </h3>
          <button onclick="closeBackupModal()" class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>

        <!-- Backup Section -->
        <div class="bg-emerald-50/60 border border-emerald-200 rounded-xl p-4 space-y-3">
          <div>
            <h4 class="font-bold text-emerald-900 text-sm flex items-center gap-2">
              <i class="fa-solid fa-download text-emerald-600"></i>
              ${STRINGS.backupSectionTitle}
            </h4>
            <p class="text-xs text-emerald-800/85 mt-1 leading-relaxed">${STRINGS.backupSectionDesc}</p>
          </div>
          <div class="flex items-center justify-between text-xs bg-white/80 rounded-lg px-3 py-2 border border-emerald-100">
            <span class="text-slate-600">${STRINGS.backupCountLabel}</span>
            <strong id="backup-current-count" class="text-emerald-700 text-sm">0</strong>
          </div>
          <button type="button" id="btn-download-backup" class="w-full px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl transition text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm">
            <i class="fa-solid fa-file-export"></i>
            ${STRINGS.backupDownloadBtn}
          </button>
        </div>

        <!-- Restore Section -->
        <div class="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3.5">
          <div>
            <h4 class="font-bold text-slate-900 text-sm flex items-center gap-2">
              <i class="fa-solid fa-upload text-blue-600"></i>
              ${STRINGS.restoreSectionTitle}
            </h4>
            <p class="text-xs text-slate-600 mt-1 leading-relaxed">${STRINGS.restoreSectionDesc}</p>
          </div>

          <div class="space-y-2">
            <p class="text-xs font-semibold text-slate-700">${STRINGS.restoreModeLabel}</p>
            <label class="flex items-start gap-2.5 p-2.5 bg-white border border-slate-200 rounded-xl cursor-pointer hover:border-blue-300 transition">
              <input type="radio" name="restore-mode" value="merge" checked class="mt-0.5 accent-blue-600" />
              <div class="text-xs">
                <span class="font-semibold text-slate-800 block">${STRINGS.restoreModeMerge}</span>
                <span class="text-slate-500 leading-relaxed">${STRINGS.restoreModeMergeDesc}</span>
              </div>
            </label>
            <label class="flex items-start gap-2.5 p-2.5 bg-white border border-slate-200 rounded-xl cursor-pointer hover:border-rose-300 transition">
              <input type="radio" name="restore-mode" value="replace" class="mt-0.5 accent-rose-600" />
              <div class="text-xs">
                <span class="font-semibold text-rose-700 block">${STRINGS.restoreModeReplace}</span>
                <span class="text-slate-500 leading-relaxed">${STRINGS.restoreModeReplaceDesc}</span>
              </div>
            </label>
          </div>

          <div class="space-y-2">
            <label for="input-restore-file" class="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-white border border-dashed border-slate-300 hover:border-blue-400 hover:bg-blue-50/40 text-slate-700 rounded-xl cursor-pointer transition text-xs sm:text-sm font-medium">
              <i class="fa-solid fa-folder-open text-blue-600"></i>
              <span>${STRINGS.restoreSelectFile}</span>
            </label>
            <input type="file" id="input-restore-file" accept=".json,application/json" class="hidden" />
            <div id="restore-file-status" class="hidden rounded-lg px-3 py-2 text-xs leading-relaxed border"></div>
          </div>

          <button type="button" id="btn-run-restore" disabled class="w-full px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm">
            <i class="fa-solid fa-rotate-left"></i>
            <span id="btn-run-restore-text">${STRINGS.restoreRunBtn}</span>
          </button>
        </div>

        <div class="flex justify-end pt-2 border-t border-slate-200">
          <button onclick="closeBackupModal()" class="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-xl transition text-sm">
            ${STRINGS.close}
          </button>
        </div>
      </div>
    </div>

    <!-- Reload Progress Overlay -->
    <div id="reload-loading-overlay" class="fixed inset-0 z-50 hidden items-center justify-center p-4 modal-backdrop" role="status" aria-live="polite">
      <div class="bg-white rounded-2xl max-w-xs w-full p-6 shadow-2xl border border-slate-200 text-center space-y-4">
        <div class="relative w-16 h-16 mx-auto flex items-center justify-center">
          <div class="w-16 h-16 rounded-full border-4 border-slate-200 border-t-blue-600 animate-spin"></div>
          <span id="reload-percent-text" class="absolute text-sm font-bold text-blue-700 tabular-nums">0%</span>
        </div>
        <div class="space-y-1">
          <h4 id="reload-status-text" class="font-bold text-slate-900 text-sm">${STRINGS.reloadingTitle}</h4>
        </div>
        <div class="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
          <div id="reload-progress-bar" class="h-full bg-gradient-to-r from-blue-500 to-emerald-500 rounded-full transition-all duration-150 ease-out" style="width: 0%;"></div>
        </div>
      </div>
    </div>

    <!-- Offline Mode Indicator -->
    <div id="offline-indicator" class="hidden fixed bottom-4 left-4 z-50 items-center gap-2 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
      <span class="h-2 w-2 rounded-full bg-white animate-pulse"></span>
      <span>${STRINGS.offlineBanner}</span>
    </div>
  `;
}

// Calculate Collect Amount (TBH) based on exact conditions:
// 1. If ကျပ်ငွေ is empty or null:
//    Collect Amount (TBH) = ထုံးဖိုး - (စုစုပေါင်း / ငွေလဲဈေး)
// 2. If ကျပ်ငွေ is equal to စုစုပေါင်း:
//    Collect Amount (TBH) = ထုံးဖိုး
// 3. If ကျပ်ငွေ is less than စုစုပေါင်း:
//    Collect Amount (TBH) = ထုံးဖိုး - ((စုစုပေါင်း - ကျပ်ငွေ) / ငွေလဲဈေး)
function calculateCollectAmount(calcLimePriceTBH, calcTotalMmK, exchangeRate, rawKyat) {
  const isKyatEmpty = rawKyat === '' || rawKyat === null || rawKyat === undefined || (typeof rawKyat === 'string' && rawKyat.trim() === '');
  
  // Rate scaling: in Myanmar border trade, exchange rate is quoted per 1,000 TBH when >= 1000
  // (e.g. 4000 MMK per 1000 TBH = 4 MMK / TBH). If rate < 1000 (e.g. 4), it is used directly.
  const effectiveRate = exchangeRate >= 1000 ? (exchangeRate / 1000) : exchangeRate;

  // Prevent division by zero
  if (effectiveRate <= 0) {
    return calcLimePriceTBH;
  }

  // 1. If ကျပ်ငွေ is empty or null:
  // Collect Amount (TBH) = ထုံးဖိုး - (စုစုပေါင်း / ငွေလဲဈေး)
  if (isKyatEmpty) {
    return calcLimePriceTBH - (calcTotalMmK / effectiveRate);
  }

  const kyatAmount = parseFloat(rawKyat);
  if (isNaN(kyatAmount)) {
    return calcLimePriceTBH - (calcTotalMmK / effectiveRate);
  }

  // 2. If ကျပ်ငွေ is equal to စုစုပေါင်း:
  // Collect Amount (TBH) = ထုံးဖိုး
  if (kyatAmount === calcTotalMmK) {
    return calcLimePriceTBH;
  }

  // 3. If ကျပ်ငွေ is less than စုစုပေါင်း:
  // Collect Amount (TBH) = ထုံးဖိုး - ((စုစုပေါင်း - ကျပ်ငွေ) / ငွေလဲဈေး)
  if (kyatAmount < calcTotalMmK) {
    return calcLimePriceTBH - ((calcTotalMmK - kyatAmount) / effectiveRate);
  }

  // If ကျပ်ငွေ is greater than စုစုပေါင်း:
  return calcLimePriceTBH;
}

// Calculations Logic
function calculateValues() {
  const { totalFanSum } = getFanInputs();
  const workerRate = parseFloat(document.getElementById('field-worker-rate')?.value) || 0;
  const workerCalcQty = parseFloat(document.getElementById('field-worker-calc-qty')?.value) || 0;
  const stoneRate = parseFloat(document.getElementById('field-stone-rate')?.value) || 0;
  const stoneQty = parseFloat(document.getElementById('field-stone-quantity')?.value) || 0;
  const woodRate = parseFloat(document.getElementById('field-wood-rate')?.value) || 0;
  const woodQty = parseFloat(document.getElementById('field-wood-quantity')?.value) || 0;
  const furnaceFee = parseFloat(document.getElementById('field-furnace-fee')?.value) || 0;
  const limePrice = parseFloat(document.getElementById('field-lime-price')?.value) || 0;
  const exchangeRate = parseFloat(document.getElementById('field-exchange-rate')?.value) || 0;
  
  const kyatInputVal = document.getElementById('field-kyat-amount')?.value;

  // A. လုပ်သားခ = လုပ်သားခ × လုပ်သားခတွက်ရန်စီးရေ
  const calcWorker = workerRate * workerCalcQty;

  // B. ကျောက်ဖိုး = ကျောက်ဖိုး × ကျောက်စီးရေ
  const calcStone = stoneRate * stoneQty;

  // C. ထင်းဖိုး = ထင်းဖိုး × ထင်းစီးရေ
  const calcWood = woodRate * woodQty;

  // D. အခြားကုန်ကျစရိတ် (ဖိုဆရာခအပါ) = entered value directly
  const calcFurnace = furnaceFee;

  // E. စုစုပေါင်း (MMK) = လုပ်သားခ + ကျောက်ဖိုး + ထင်းဖိုး + အခြားကုန်ကျစရိတ် (ဖိုဆရာခအပါ)
  const calcTotalMmK = calcWorker + calcStone + calcWood + calcFurnace;

  // F. ထုံးဖိုး (TBH) = စုစုပေါင်းဖန် × ထုံးဈေး(၁ ဖန်)
  const calcLimePriceTBH = totalFanSum * limePrice;

  // G. Collect Amount (TBH)
  const calcCollectAmount = calculateCollectAmount(calcLimePriceTBH, calcTotalMmK, exchangeRate, kyatInputVal);

  // Update UI outputs
  const elWorker = document.getElementById('calc-worker-out');
  const elStone = document.getElementById('calc-stone-out');
  const elWood = document.getElementById('calc-wood-out');
  const elTotalMmK = document.getElementById('calc-total-mmk-out');
  const elLimePrice = document.getElementById('calc-lime-price-out');
  const elCollect = document.getElementById('calc-collect-out');
  const elCollectLabel = document.getElementById('calc-collect-label');

  if (elWorker) elWorker.textContent = formatNumber(calcWorker);
  if (elStone) elStone.textContent = formatNumber(calcStone);
  if (elWood) elWood.textContent = formatNumber(calcWood);
  if (elTotalMmK) elTotalMmK.textContent = formatNumber(calcTotalMmK);
  if (elLimePrice) elLimePrice.textContent = formatNumber(calcLimePriceTBH);
  if (elCollect) elCollect.textContent = formatNumber(calcCollectAmount);
  if (elCollectLabel) elCollectLabel.textContent = STRINGS.calculatedCollectAmount;
}

// Shared metric calculator for stored records
function computeRecordMetrics(r) {
  const limeQty = parseFloat(r.lime_quantity) || 0;
  const totalFanSum = computeTotalFanSum(r);
  const workerRate = parseFloat(r.worker_rate) || 0;
  const workerCalcQty = parseFloat(r.worker_calc_qty) || 0;
  const stoneRate = parseFloat(r.stone_rate) || 0;
  const stoneQty = parseFloat(r.stone_quantity) || 0;
  const woodRate = parseFloat(r.wood_rate) || 0;
  const woodQty = parseFloat(r.wood_quantity) || 0;
  const furnaceFee = parseFloat(r.furnace_fee) || 0;
  const limePrice = parseFloat(r.lime_price) || 0;
  const exchangeRate = parseFloat(r.exchange_rate) || 0;
  const hasKyat = r.kyat_amount !== null && r.kyat_amount !== undefined && r.kyat_amount !== '';
  const kyatAmount = hasKyat ? parseFloat(r.kyat_amount) || 0 : 0;

  const calcWorker = workerRate * workerCalcQty;
  const calcStone = stoneRate * stoneQty;
  const calcWood = woodRate * woodQty;
  const calcTotalMmK = calcWorker + calcStone + calcWood + furnaceFee;
  const calcLimePrice = totalFanSum * limePrice;
  const calcCollect = calculateCollectAmount(calcLimePrice, calcTotalMmK, exchangeRate, r.kyat_amount);

  return {
    limeQty,
    totalFanSum,
    workerRate,
    workerCalcQty,
    stoneRate,
    stoneQty,
    woodRate,
    woodQty,
    furnaceFee,
    limePrice,
    exchangeRate,
    hasKyat,
    kyatAmount,
    calcWorker,
    calcStone,
    calcWood,
    calcTotalMmK,
    calcLimePrice,
    calcCollect
  };
}

// Generate Next Record No (Safe and sequential)
function generateNextRecordNo() {
  if (!records || records.length === 0) return 1;
  const maxNo = records.reduce((max, r) => Math.max(max, parseInt(r.record_no, 10) || 0), 0);
  return maxNo + 1;
}

function setConnectionStatus(isConnected) {
  isSupabaseTableMissing = !isConnected;
  const statusPill = document.getElementById('connection-status-pill');
  const missingBanner = document.getElementById('banner-table-missing');
  if (missingBanner) missingBanner.classList.toggle('hidden', isConnected);
  if (statusPill) {
    statusPill.innerHTML = isConnected
      ? `<span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> ${STRINGS.supabaseConnected}`
      : `<span class="w-2 h-2 rounded-full bg-amber-500"></span> ${STRINGS.supabaseTableMissing}`;
    statusPill.className = isConnected
      ? "inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200"
      : "inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200";
  }
}

function syncRecordsToUI(list) {
  records = list;
  renderRecordsList(records);
  updateDashboardSummaries(records);
  if (!editingId) {
    const noField = document.getElementById('field-record-no');
    if (noField) noField.value = generateNextRecordNo();
  }
}

// Fetch Records from Supabase (with automatic graceful fallback)
async function fetchRecords() {
  if (!window.supabaseClient) {
    handleTableMissingFallback();
    return;
  }

  try {
    const { data, error } = await window.supabaseClient
      .from('income_records')
      .select('*')
      .order('record_no', { ascending: false });

    if (error) {
      if (error.code === 'PGRST205' || (error.message && error.message.includes('income_records'))) {
        console.warn("Supabase table 'income_records' does not exist yet. Operating in local fallback mode.");
        handleTableMissingFallback();
        return;
      }

      console.error("Supabase query error:", error);
      showToast(STRINGS.errorGeneric, 'error');
      syncRecordsToUI(mergeFanMetaList(getLocalRecords()));
      return;
    }

    setConnectionStatus(true);
    const merged = mergeFanMetaList(data || []);
    saveLocalRecords(merged);
    syncRecordsToUI(merged);
  } catch (err) {
    console.error("Fetch exception:", err);
    handleTableMissingFallback();
  }
}

function handleTableMissingFallback() {
  setConnectionStatus(false);
  syncRecordsToUI(mergeFanMetaList(getLocalRecords()));
}

// Reload with Percentage Progress Animation
let isReloading = false;

function updateReloadProgress(percent, statusText) {
  const safePercent = Math.max(0, Math.min(100, Math.round(percent)));
  const percentEl = document.getElementById('reload-percent-text');
  const barEl = document.getElementById('reload-progress-bar');
  const statusEl = document.getElementById('reload-status-text');
  const btnLabel = document.getElementById('btn-refresh-label');

  if (percentEl) percentEl.textContent = `${safePercent}%`;
  if (barEl) barEl.style.width = `${safePercent}%`;
  if (statusText && statusEl) statusEl.textContent = statusText;
  if (btnLabel) btnLabel.textContent = `${safePercent}%`;
}

async function handleReloadWithProgress() {
  if (isReloading) return;
  isReloading = true;

  const btnRefresh = document.getElementById('btn-refresh');
  const btnRefreshIcon = document.getElementById('btn-refresh-icon');
  const btnRefreshLabel = document.getElementById('btn-refresh-label');

  if (btnRefresh) btnRefresh.disabled = true;
  if (btnRefreshIcon) btnRefreshIcon.classList.add('fa-spin');

  let currentPercent = 8;
  updateReloadProgress(currentPercent, STRINGS.reloadingTitle);
  setModalVisibility('reload-loading-overlay', true);

  const progressTimer = setInterval(() => {
    if (currentPercent < 86) {
      const step = currentPercent < 50 ? 9 : currentPercent < 75 ? 5 : 2;
      currentPercent = Math.min(86, currentPercent + step);
      updateReloadProgress(currentPercent);
    }
  }, 90);

  try {
    await fetchRecords();
    clearInterval(progressTimer);
    currentPercent = 96;
    updateReloadProgress(currentPercent);
    await new Promise(resolve => setTimeout(resolve, 120));
    updateReloadProgress(100, STRINGS.reloadingDone);
    await new Promise(resolve => setTimeout(resolve, 260));
    showToast(STRINGS.refreshSuccess, 'info');
  } finally {
    clearInterval(progressTimer);
    setModalVisibility('reload-loading-overlay', false);
    if (btnRefresh) btnRefresh.disabled = false;
    if (btnRefreshIcon) btnRefreshIcon.classList.remove('fa-spin');
    if (btnRefreshLabel) btnRefreshLabel.textContent = STRINGS.refresh;
    isReloading = false;
  }
}

// Update Dashboard Summaries
function updateDashboardSummaries(dataList) {
  const totalRecords = dataList.length;
  let totalCollectTBH = 0;

  dataList.forEach(r => {
    totalCollectTBH += computeRecordMetrics(r).calcCollect;
  });

  const statRecords = document.getElementById('stat-total-records');
  const statCollect = document.getElementById('stat-total-collect');
  const countBadge = document.getElementById('records-count-badge');

  if (statRecords) statRecords.textContent = formatNumber(totalRecords, 0);
  if (statCollect) statCollect.textContent = formatNumber(totalCollectTBH) + " TBH";
  if (countBadge) countBadge.textContent = totalRecords;
}

// Render Records Card List
function renderRecordsList(dataList) {
  const container = document.getElementById('records-container');
  if (!container) return;

  if (dataList.length === 0) {
    container.innerHTML = `
      <div class="col-span-full bg-white rounded-2xl p-12 text-center border border-slate-200">
        <div class="w-16 h-16 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto text-2xl mb-3">
          <i class="fa-solid fa-folder-open"></i>
        </div>
        <h3 class="text-slate-800 font-bold text-base">${STRINGS.noRecords}</h3>
      </div>
    `;
    return;
  }

  container.innerHTML = dataList.map(r => {
    const {
      limeQty,
      furnaceFee,
      calcWorker,
      calcStone,
      calcWood,
      calcTotalMmK,
      calcLimePrice,
      calcCollect
    } = computeRecordMetrics(r);

    return `
      <div class="record-card bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between space-y-4">
        <!-- Top bar: No & Dates -->
        <div>
          <div class="flex items-center justify-between pb-3 border-b border-slate-100">
            <span class="px-3 py-1 bg-blue-50 text-blue-700 font-bold text-xs rounded-xl">No. ${escapeHtml(r.record_no)}</span>
            <span class="text-xs text-slate-500 font-medium">${escapeHtml(formatDate(r.created_at))}</span>
          </div>
          
          <div class="mt-3 space-y-1.5 text-xs text-slate-600">
            <div class="flex items-center gap-2">
              <i class="fa-regular fa-clock text-blue-500 w-4"></i>
              <span>စရက်: <strong class="text-slate-800">${escapeHtml(formatDateTime(r.start_datetime))}</strong></span>
            </div>
            <div class="flex items-center gap-2">
              <i class="fa-solid fa-clock-rotate-left text-rose-500 w-4"></i>
              <span>ပိတ်ရက်: <strong class="text-slate-800">${escapeHtml(formatDateTime(r.end_datetime))}</strong></span>
            </div>
            <div class="flex items-center gap-2">
              <i class="fa-regular fa-calendar text-emerald-500 w-4"></i>
              <span>ထုတ်ရက်: <strong class="text-slate-800">${escapeHtml(formatDate(r.lime_start_date))} ~ ${escapeHtml(formatDate(r.lime_end_date))}</strong></span>
            </div>
          </div>
        </div>

        <!-- Financial Breakdown Grid -->
        <div class="bg-slate-50 rounded-xl p-3 grid grid-cols-2 gap-2 text-xs">
          <div>
            <span class="text-slate-500 block">${STRINGS.limeQuantity}</span>
            <span class="font-bold text-slate-900">${formatNumber(limeQty, 0)}</span>
          </div>
          <div>
            <span class="text-slate-500 block">${STRINGS.calculatedWorker}</span>
            <span class="font-bold text-slate-900">${formatNumber(calcWorker)} K</span>
          </div>
          <div>
            <span class="text-slate-500 block">${STRINGS.calculatedStone}</span>
            <span class="font-bold text-slate-900">${formatNumber(calcStone)} K</span>
          </div>
          <div>
            <span class="text-slate-500 block">${STRINGS.calculatedWood}</span>
            <span class="font-bold text-slate-900">${formatNumber(calcWood)} K</span>
          </div>
          <div>
            <span class="text-slate-500 block">${STRINGS.furnaceFee}</span>
            <span class="font-bold text-slate-900">${formatNumber(furnaceFee)} K</span>
          </div>
          <div>
            <span class="text-slate-500 block">${STRINGS.calculatedTotalMmK}</span>
            <span class="font-bold text-blue-700">${formatNumber(calcTotalMmK)} K</span>
          </div>
        </div>

        <!-- TBH & Collect Amount Highlights -->
        <div class="flex items-center justify-between bg-amber-50/60 border border-amber-200/60 rounded-xl p-3 text-xs">
          <div>
            <span class="text-amber-800/70 block">${STRINGS.calculatedLimePriceTBH}</span>
            <span class="font-bold text-amber-900 text-sm">${formatNumber(calcLimePrice)} TBH</span>
          </div>
          <div class="text-right">
            <span class="text-emerald-800/70 block">${STRINGS.calculatedCollectAmount}</span>
            <span class="font-bold text-emerald-900 text-sm">${formatNumber(calcCollect)} TBH</span>
          </div>
        </div>

        ${r.note ? `<p class="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg italic line-clamp-2"><i class="fa-regular fa-comment-dots text-slate-400 mr-1.5"></i>${escapeHtml(r.note)}</p>` : ''}

        <!-- Card Actions (delegated click handler avoids inline attribute injection) -->
        <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <button type="button" data-action="detail" data-record-id="${escapeHtml(r.id)}" class="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition flex items-center gap-1">
            <i class="fa-solid fa-eye text-blue-600"></i>
            ${STRINGS.viewDetails}
          </button>
          <button type="button" data-action="edit" data-record-id="${escapeHtml(r.id)}" class="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition flex items-center gap-1">
            <i class="fa-solid fa-pen"></i>
            ${STRINGS.editRecord}
          </button>
          <button type="button" data-action="delete" data-record-id="${escapeHtml(r.id)}" class="px-3 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition flex items-center gap-1">
            <i class="fa-solid fa-trash"></i>
            ${STRINGS.deleteRecord}
          </button>
        </div>
      </div>
    `;
  }).join('');
}

// Form Submission Handler (Create or Update)
async function handleFormSubmit(e) {
  e.preventDefault();

  const submitBtn = document.getElementById('btn-submit');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.style.opacity = '0.7';
  }

  const recordNo = parseInt(document.getElementById('field-record-no').value, 10);
  const startDatetime = document.getElementById('field-start-datetime').value;
  const endDatetime = document.getElementById('field-end-datetime').value;
  const limeStartDate = document.getElementById('field-lime-start-date').value || null;
  const limeEndDate = document.getElementById('field-lime-end-date').value || null;
  const { values: fanValues } = getFanInputs();
  const limeQuantity = parseFloat(document.getElementById('field-lime-quantity').value) || 0;
  const workerRate = parseFloat(document.getElementById('field-worker-rate').value) || 0;
  const workerCalcQty = parseFloat(document.getElementById('field-worker-calc-qty').value) || 0;
  const stoneRate = parseFloat(document.getElementById('field-stone-rate').value) || 0;
  const stoneQuantity = parseFloat(document.getElementById('field-stone-quantity').value) || 0;
  const woodRate = parseFloat(document.getElementById('field-wood-rate').value) || 0;
  const woodQuantity = parseFloat(document.getElementById('field-wood-quantity').value) || 0;
  const furnaceFee = parseFloat(document.getElementById('field-furnace-fee').value) || 0;
  const limePrice = parseFloat(document.getElementById('field-lime-price').value) || 0;
  const exchangeRate = parseFloat(document.getElementById('field-exchange-rate').value) || 0;
  
  const kyatInputVal = document.getElementById('field-kyat-amount').value;
  const kyatAmount = (kyatInputVal !== '' && kyatInputVal !== undefined && kyatInputVal !== null) ? parseFloat(kyatInputVal) : null;
  const note = document.getElementById('field-note').value.trim() || null;

  const basePayload = {
    record_no: recordNo,
    start_datetime: startDatetime || null,
    end_datetime: endDatetime || null,
    lime_start_date: limeStartDate,
    lime_end_date: limeEndDate,
    lime_quantity: limeQuantity,
    worker_rate: workerRate,
    stone_rate: stoneRate,
    stone_quantity: stoneQuantity,
    wood_rate: woodRate,
    wood_quantity: woodQuantity,
    furnace_fee: furnaceFee,
    lime_price: limePrice,
    exchange_rate: exchangeRate,
    kyat_amount: kyatAmount,
    note: note,
    updated_at: new Date().toISOString()
  };

  const extendedMeta = {
    ...fanValues,
    worker_calc_qty: workerCalcQty
  };

  const payload = {
    ...basePayload,
    ...extendedMeta
  };

  saveFanMetaForRecord(recordNo, extendedMeta);

  try {
    if (!isSupabaseTableMissing && window.supabaseClient) {
      // Supabase is ready
      if (editingId) {
        let { error } = await window.supabaseClient
          .from('income_records')
          .update(payload)
          .eq('id', editingId);

        if (error && isMissingExtendedColumnError(error)) {
          const retry = await window.supabaseClient
            .from('income_records')
            .update(basePayload)
            .eq('id', editingId);
          error = retry.error;
        }

        if (error) throw error;
        showToast(STRINGS.successUpdate, 'success');
      } else {
        let { error } = await window.supabaseClient
          .from('income_records')
          .insert([payload]);

        if (error && isMissingExtendedColumnError(error)) {
          const retry = await window.supabaseClient
            .from('income_records')
            .insert([basePayload]);
          error = retry.error;
        }

        if (error) throw error;
        showToast(STRINGS.successSave, 'success');
      }
      resetForm();
      toggleFormCollapse(false);
      await fetchRecords();
    } else {
      // Fallback / Local mode
      let localList = getLocalRecords();
      if (editingId) {
        localList = localList.map(item => item.id === editingId ? { ...item, ...payload } : item);
        showToast(STRINGS.successUpdate, 'success');
      } else {
        const newRecord = {
          id: 'local_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
          created_at: new Date().toISOString(),
          ...payload
        };
        localList.unshift(newRecord);
        showToast(STRINGS.successSaveLocal, 'info');
      }
      saveLocalRecords(localList);
      syncRecordsToUI(localList);
      resetForm();
      toggleFormCollapse(false);
    }
  } catch (err) {
    console.error("Save error:", err);
    if (err.code === 'PGRST205' || (err.message && err.message.includes('income_records'))) {
      setConnectionStatus(false);
      let localList = getLocalRecords();
      const newRecord = {
        id: 'local_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
        created_at: new Date().toISOString(),
        ...payload
      };
      localList.unshift(newRecord);
      saveLocalRecords(localList);
      syncRecordsToUI(localList);
      resetForm();
      toggleFormCollapse(false);
      showToast(STRINGS.successSaveLocal, 'info');
    } else {
      showToast(STRINGS.errorGeneric, 'error');
    }
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.style.opacity = '1';
    }
  }
}

// Reset Form to Add Mode
function resetForm() {
  const form = document.getElementById('income-form');
  if (form) form.reset();

  editingId = null;
  const formTitle = document.getElementById('form-section-title');
  const submitText = document.getElementById('submit-btn-text');
  const btnCancel = document.getElementById('btn-cancel');
  const recordNoInput = document.getElementById('field-record-no');

  if (formTitle) formTitle.textContent = STRINGS.formTitleAdd;
  if (submitText) submitText.textContent = STRINGS.saveButton;
  if (btnCancel) btnCancel.classList.add('hidden');
  if (recordNoInput) recordNoInput.value = generateNextRecordNo();
  updateFanDisplays();
  calculateValues();
}

// Edit Record
window.editRecord = function(id) {
  const record = records.find(r => r.id === id);
  if (!record) return;

  editingId = id;
  toggleFormCollapse(true);
  const formTitle = document.getElementById('form-section-title');
  const submitText = document.getElementById('submit-btn-text');
  const btnCancel = document.getElementById('btn-cancel');

  if (formTitle) formTitle.textContent = STRINGS.formTitleEdit;
  if (submitText) submitText.textContent = STRINGS.updateButton;
  if (btnCancel) btnCancel.classList.remove('hidden');

  document.getElementById('field-record-no').value = record.record_no;
  document.getElementById('field-start-datetime').value = record.start_datetime ? record.start_datetime.substring(0, 16) : '';
  document.getElementById('field-end-datetime').value = record.end_datetime ? record.end_datetime.substring(0, 16) : '';
  document.getElementById('field-lime-start-date').value = record.lime_start_date || '';
  document.getElementById('field-lime-end-date').value = record.lime_end_date || '';
  FAN_FIELD_DEFS.forEach(({ id: elId, key }) => {
    const el = document.getElementById(elId);
    if (el) {
      const val = parseFloat(record[key]);
      el.value = (!Number.isNaN(val) && val > 0) ? val : '';
    }
  });
  document.getElementById('field-lime-quantity').value = record.lime_quantity ?? '';
  document.getElementById('field-worker-rate').value = record.worker_rate ?? '';
  const workerCalcQtyEl = document.getElementById('field-worker-calc-qty');
  if (workerCalcQtyEl) {
    const wqVal = parseFloat(record.worker_calc_qty);
    workerCalcQtyEl.value = (record.worker_calc_qty !== null && record.worker_calc_qty !== undefined && !Number.isNaN(wqVal)) ? record.worker_calc_qty : '';
  }
  document.getElementById('field-stone-rate').value = record.stone_rate ?? '';
  document.getElementById('field-stone-quantity').value = record.stone_quantity ?? '';
  document.getElementById('field-wood-rate').value = record.wood_rate ?? '';
  document.getElementById('field-wood-quantity').value = record.wood_quantity ?? '';
  document.getElementById('field-furnace-fee').value = record.furnace_fee ?? '';
  document.getElementById('field-lime-price').value = record.lime_price ?? '';
  document.getElementById('field-exchange-rate').value = record.exchange_rate ?? '';
  document.getElementById('field-kyat-amount').value = (record.kyat_amount !== null && record.kyat_amount !== undefined) ? record.kyat_amount : '';
  document.getElementById('field-note').value = record.note || '';

  updateFanDisplays();
  calculateValues();
  const formCard = document.getElementById('form-card-header');
  if (formCard) {
    formCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
};

// Modal Visibility Helper
function setModalVisibility(modalId, isOpen) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.classList.toggle('hidden', !isOpen);
  modal.classList.toggle('flex', isOpen);
}

// Delete Confirmation
window.confirmDeleteRecord = function(id) {
  currentDeletingId = id;
  setModalVisibility('modal-delete', true);
};

window.closeDeleteModal = function() {
  currentDeletingId = null;
  setModalVisibility('modal-delete', false);
};

async function executeDelete() {
  if (!currentDeletingId) return;

  try {
    if (!isSupabaseTableMissing && window.supabaseClient) {
      const { error } = await window.supabaseClient
        .from('income_records')
        .delete()
        .eq('id', currentDeletingId);

      if (error) throw error;
      showToast(STRINGS.successDelete, 'success');
      closeDeleteModal();
      await fetchRecords();
    } else {
      let localList = getLocalRecords();
      localList = localList.filter(item => item.id !== currentDeletingId);
      saveLocalRecords(localList);
      syncRecordsToUI(localList);
      showToast(STRINGS.successDelete, 'success');
      closeDeleteModal();
    }
  } catch (err) {
    console.error("Delete error:", err);
    showToast(STRINGS.errorGeneric, 'error');
  }
}

// Detail Modal
window.openDetailModal = function(id) {
  const r = records.find(item => item.id === id);
  if (!r) return;

  const {
    limeQty,
    totalFanSum,
    workerRate,
    workerCalcQty,
    stoneRate,
    stoneQty,
    woodRate,
    woodQty,
    furnaceFee,
    limePrice,
    exchangeRate,
    hasKyat,
    kyatAmount,
    calcWorker,
    calcStone,
    calcWood,
    calcTotalMmK,
    calcLimePrice,
    calcCollect
  } = computeRecordMetrics(r);

  const modalBody = document.getElementById('detail-modal-body');
  if (modalBody) {
    modalBody.innerHTML = `
      <div class="space-y-3">
        <div class="flex justify-between items-center bg-slate-50 p-3 rounded-xl">
          <span class="font-semibold text-slate-600">${STRINGS.recordNo}</span>
          <span class="font-bold text-blue-600 text-base">No. ${escapeHtml(r.record_no)}</span>
        </div>
        <div class="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl">
          <div><strong class="text-slate-500 block">${STRINGS.startDatetime}</strong> ${escapeHtml(formatDateTime(r.start_datetime))}</div>
          <div><strong class="text-slate-500 block">${STRINGS.endDatetime}</strong> ${escapeHtml(formatDateTime(r.end_datetime))}</div>
          <div class="col-span-2 pt-1 border-t border-slate-200"><strong class="text-slate-500 block">${STRINGS.limeStartDate} မှ ထိ</strong> ${escapeHtml(formatDate(r.lime_start_date))} ~ ${escapeHtml(formatDate(r.lime_end_date))}</div>
        </div>
        <div class="grid grid-cols-2 gap-2 text-xs bg-blue-50/50 p-3 rounded-xl border border-blue-100">
          <div><strong class="text-slate-500 block">${STRINGS.fan8Qty}</strong> ${formatNumber(parseFloat(r.fan_8_qty) || 0)}</div>
          <div><strong class="text-slate-500 block">${STRINGS.fan9Qty}</strong> ${formatNumber(parseFloat(r.fan_9_qty) || 0)}</div>
          <div><strong class="text-slate-500 block">${STRINGS.fan10Qty}</strong> ${formatNumber(parseFloat(r.fan_10_qty) || 0)}</div>
          <div><strong class="text-slate-500 block">${STRINGS.fan11Qty}</strong> ${formatNumber(parseFloat(r.fan_11_qty) || 0)}</div>
          <div><strong class="text-slate-500 block">${STRINGS.fan12Qty}</strong> ${formatNumber(parseFloat(r.fan_12_qty) || 0)}</div>
          <div><strong class="text-slate-500 block">${STRINGS.fan13Qty}</strong> ${formatNumber(parseFloat(r.fan_13_qty) || 0)}</div>
          <div><strong class="text-slate-500 block">${STRINGS.totalFanQty}</strong> ${formatNumber(totalFanSum, 2)} ဖန်</div>
          <div><strong class="text-slate-500 block">${STRINGS.limeQuantity}</strong> ${formatNumber(limeQty)}</div>
          <div><strong class="text-slate-500 block">${STRINGS.workerRate}</strong> ${formatNumber(workerRate)}</div>
          <div><strong class="text-slate-500 block">${STRINGS.workerCalcQty}</strong> ${formatNumber(workerCalcQty)}</div>
          <div><strong class="text-slate-500 block">${STRINGS.stoneRate}</strong> ${formatNumber(stoneRate)}</div>
          <div><strong class="text-slate-500 block">${STRINGS.stoneQuantity}</strong> ${formatNumber(stoneQty, 0)}</div>
          <div><strong class="text-slate-500 block">${STRINGS.woodRate}</strong> ${formatNumber(woodRate)}</div>
          <div><strong class="text-slate-500 block">${STRINGS.woodQuantity}</strong> ${formatNumber(woodQty, 0)}</div>
          <div><strong class="text-slate-500 block">${STRINGS.furnaceFee}</strong> ${formatNumber(furnaceFee)} K</div>
          <div><strong class="text-slate-500 block">${STRINGS.limePrice}</strong> ${formatNumber(limePrice)}</div>
          <div><strong class="text-slate-500 block">${STRINGS.exchangeRate}</strong> ${formatNumber(exchangeRate)}</div>
          <div><strong class="text-slate-500 block">${STRINGS.kyatAmount}</strong> ${hasKyat ? formatNumber(kyatAmount) + ' K' : 'မထည့်သွင်းပါ'}</div>
        </div>
        <div class="bg-emerald-50/60 border border-emerald-200/60 p-3 rounded-xl space-y-1.5 text-xs">
          <div class="flex justify-between"><span>${STRINGS.calculatedWorker}:</span><strong>${formatNumber(calcWorker)} K</strong></div>
          <div class="flex justify-between"><span>${STRINGS.calculatedStone}:</span><strong>${formatNumber(calcStone)} K</strong></div>
          <div class="flex justify-between"><span>${STRINGS.calculatedWood}:</span><strong>${formatNumber(calcWood)} K</strong></div>
          <div class="flex justify-between pt-1 border-t border-emerald-200 font-bold text-slate-900"><span>${STRINGS.calculatedTotalMmK}:</span><span class="text-blue-700">${formatNumber(calcTotalMmK)} K</span></div>
          <div class="flex justify-between font-bold text-slate-900"><span>${STRINGS.calculatedLimePriceTBH}:</span><span class="text-amber-700">${formatNumber(calcLimePrice)} TBH</span></div>
          <div class="flex justify-between font-bold text-slate-900"><span>${STRINGS.calculatedCollectAmount}:</span><span class="text-emerald-700 font-extrabold">${formatNumber(calcCollect)} TBH</span></div>
        </div>
        ${r.note ? `<div class="bg-slate-50 p-3 rounded-xl"><strong class="text-slate-500 block text-xs mb-1">${STRINGS.note}</strong><p class="text-xs text-slate-800 italic">${escapeHtml(r.note)}</p></div>` : ''}
      </div>
    `;
  }

  setModalVisibility('modal-detail', true);
};

window.closeDetailModal = () => setModalVisibility('modal-detail', false);
window.openSqlModal = () => setModalVisibility('modal-sql', true);
window.closeSqlModal = () => setModalVisibility('modal-sql', false);
window.openIosInstallModal = () => setModalVisibility('modal-ios-install', true);
window.closeIosInstallModal = () => setModalVisibility('modal-ios-install', false);

// Shared helper to detect missing extended fan/worker columns in older Supabase tables
function isMissingExtendedColumnError(err) {
  if (!err) return false;
  const msg = err.message || '';
  return err.code === 'PGRST204' || err.code === '42703' || msg.includes('fan_') || msg.includes('worker_calc_qty');
}

// JSON Backup & Restore State & Helpers
let pendingRestoreRecords = null;

function setRestoreStatus(message, isError = false) {
  const statusEl = document.getElementById('restore-file-status');
  if (!statusEl) return;
  if (!message) {
    statusEl.classList.add('hidden');
    statusEl.textContent = '';
    return;
  }
  statusEl.textContent = message;
  statusEl.className = isError
    ? 'rounded-lg px-3 py-2 text-xs leading-relaxed border bg-rose-50 border-rose-200 text-rose-700'
    : 'rounded-lg px-3 py-2 text-xs leading-relaxed border bg-blue-50 border-blue-200 text-blue-800';
}

function resetRestoreUI() {
  pendingRestoreRecords = null;
  const fileInput = document.getElementById('input-restore-file');
  if (fileInput) fileInput.value = '';
  const runBtn = document.getElementById('btn-run-restore');
  if (runBtn) runBtn.disabled = true;
  const runBtnText = document.getElementById('btn-run-restore-text');
  if (runBtnText) runBtnText.textContent = STRINGS.restoreRunBtn;
  setRestoreStatus('');
}

window.openBackupModal = function() {
  const countEl = document.getElementById('backup-current-count');
  if (countEl) countEl.textContent = formatNumber(records.length, 0);
  resetRestoreUI();
  setModalVisibility('modal-backup', true);
};

window.closeBackupModal = function() {
  resetRestoreUI();
  setModalVisibility('modal-backup', false);
};

function sanitizeNumeric(val) {
  const n = parseFloat(val);
  return Number.isFinite(n) ? n : 0;
}

function sanitizeNullableNumber(val) {
  if (val === null || val === undefined || (typeof val === 'string' && val.trim() === '')) return null;
  const n = parseFloat(val);
  return Number.isFinite(n) ? n : null;
}

function sanitizeNullableString(val) {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  return s === '' ? null : s;
}

function normalizeBackupRecord(item) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
  const recordNo = parseInt(item.record_no, 10);
  if (!Number.isFinite(recordNo) || recordNo < 0) return null;

  const base = {
    record_no: recordNo,
    start_datetime: sanitizeNullableString(item.start_datetime),
    end_datetime: sanitizeNullableString(item.end_datetime),
    lime_start_date: sanitizeNullableString(item.lime_start_date),
    lime_end_date: sanitizeNullableString(item.lime_end_date),
    lime_quantity: sanitizeNumeric(item.lime_quantity),
    worker_rate: sanitizeNumeric(item.worker_rate),
    stone_rate: sanitizeNumeric(item.stone_rate),
    stone_quantity: sanitizeNumeric(item.stone_quantity),
    wood_rate: sanitizeNumeric(item.wood_rate),
    wood_quantity: sanitizeNumeric(item.wood_quantity),
    furnace_fee: sanitizeNumeric(item.furnace_fee),
    lime_price: sanitizeNumeric(item.lime_price),
    exchange_rate: sanitizeNumeric(item.exchange_rate),
    kyat_amount: sanitizeNullableNumber(item.kyat_amount),
    note: sanitizeNullableString(item.note),
    created_at: sanitizeNullableString(item.created_at) || new Date().toISOString(),
    updated_at: sanitizeNullableString(item.updated_at) || new Date().toISOString()
  };

  const extended = {
    fan_8_qty: sanitizeNumeric(item.fan_8_qty),
    fan_9_qty: sanitizeNumeric(item.fan_9_qty),
    fan_10_qty: sanitizeNumeric(item.fan_10_qty),
    fan_11_qty: sanitizeNumeric(item.fan_11_qty),
    fan_12_qty: sanitizeNumeric(item.fan_12_qty),
    fan_13_qty: sanitizeNumeric(item.fan_13_qty),
    worker_calc_qty: sanitizeNumeric(item.worker_calc_qty)
  };

  return { base, extended, full: { ...base, ...extended } };
}

function handleDownloadBackup() {
  if (!records || records.length === 0) {
    showToast(STRINGS.backupNoRecords, 'info');
    return;
  }

  const backupPayload = {
    app: 'income-records',
    version: 1,
    exported_at: new Date().toISOString(),
    record_count: records.length,
    records: records.map(r => {
      const normalized = normalizeBackupRecord(r);
      return normalized ? { id: r.id, ...normalized.full } : r;
    })
  };

  const blob = new Blob([JSON.stringify(backupPayload, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const now = new Date();
  const dateStamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const link = document.createElement('a');
  link.href = url;
  link.download = `income-records-backup-${dateStamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  showToast(STRINGS.backupSuccess, 'success');
}

async function handleRestoreFileChange(e) {
  pendingRestoreRecords = null;
  const runBtn = document.getElementById('btn-run-restore');
  if (runBtn) runBtn.disabled = true;

  const file = e.target.files?.[0];
  if (!file) {
    setRestoreStatus('');
    return;
  }

  if (file.size > MAX_RESTORE_FILE_BYTES) {
    setRestoreStatus(STRINGS.restoreFileTooLarge, true);
    return;
  }

  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const rawList = Array.isArray(parsed)
      ? parsed
      : (parsed && Array.isArray(parsed.records) ? parsed.records : null);

    if (!rawList) {
      setRestoreStatus(STRINGS.restoreInvalidFile, true);
      return;
    }

    const normalizedList = rawList.map(normalizeBackupRecord).filter(Boolean);
    if (normalizedList.length === 0) {
      setRestoreStatus(STRINGS.restoreEmptyFile, true);
      return;
    }

    // Deduplicate by record_no (keep latest occurrence in file)
    const dedupMap = new Map();
    normalizedList.forEach(entry => {
      dedupMap.set(entry.base.record_no, entry);
    });
    pendingRestoreRecords = Array.from(dedupMap.values()).sort((a, b) => b.base.record_no - a.base.record_no);

    setRestoreStatus(`${file.name} — မှန်ကန်သည့် မှတ်တမ်း ${pendingRestoreRecords.length} ခု တွေ့ရှိပါသည်။`, false);
    if (runBtn) runBtn.disabled = false;
  } catch (err) {
    console.error('JSON restore parse error:', err);
    setRestoreStatus(STRINGS.restoreInvalidFile, true);
  }
}

function applyLocalRestore(entries, mode) {
  const now = Date.now();
  const makeLocalRecord = (entry, existingId) => ({
    id: existingId || `local_${now}_${entry.base.record_no}_${Math.random().toString(36).slice(2, 6)}`,
    ...entry.full
  });

  let nextList = [];
  if (mode === 'replace') {
    const newMetaMap = {};
    entries.forEach(entry => {
      newMetaMap[String(entry.base.record_no)] = entry.extended;
    });
    try {
      localStorage.setItem(FAN_META_STORAGE_KEY, JSON.stringify(newMetaMap));
    } catch (e) {
      console.warn('Fan meta storage write failed:', e);
    }
    nextList = entries.map(entry => makeLocalRecord(entry));
  } else {
    const existingMap = new Map();
    getLocalRecords().forEach(item => {
      existingMap.set(Number(item.record_no), item);
    });
    entries.forEach(entry => {
      const existing = existingMap.get(entry.base.record_no);
      existingMap.set(entry.base.record_no, makeLocalRecord(entry, existing?.id));
      saveFanMetaForRecord(entry.base.record_no, entry.extended);
    });
    nextList = Array.from(existingMap.values());
  }

  nextList.sort((a, b) => (Number(b.record_no) || 0) - (Number(a.record_no) || 0));
  saveLocalRecords(nextList);
  syncRecordsToUI(mergeFanMetaList(nextList));
}

async function handleExecuteRestore() {
  if (!pendingRestoreRecords || pendingRestoreRecords.length === 0) return;

  const mode = document.querySelector('input[name="restore-mode"]:checked')?.value === 'replace' ? 'replace' : 'merge';
  const entries = pendingRestoreRecords;
  const runBtn = document.getElementById('btn-run-restore');
  const runBtnText = document.getElementById('btn-run-restore-text');
  if (runBtn) runBtn.disabled = true;
  if (runBtnText) runBtnText.textContent = STRINGS.restoreRunningBtn;

  try {
    if (!isSupabaseTableMissing && window.supabaseClient) {
      // Persist extended metadata locally so fan/worker fields are never lost
      const metaMap = mode === 'replace' ? {} : getFanMetaMap();
      entries.forEach(entry => {
        metaMap[String(entry.base.record_no)] = entry.extended;
      });
      try {
        localStorage.setItem(FAN_META_STORAGE_KEY, JSON.stringify(metaMap));
      } catch (e) {
        console.warn('Fan meta storage write failed:', e);
      }

      let useBaseOnly = false;
      const chunkSize = 100;

      const insertChunked = async (list) => {
        for (let i = 0; i < list.length; i += chunkSize) {
          const chunk = list.slice(i, i + chunkSize);
          const rows = chunk.map(entry => (useBaseOnly ? entry.base : entry.full));
          let { error } = await window.supabaseClient.from('income_records').insert(rows);
          if (error && !useBaseOnly && isMissingExtendedColumnError(error)) {
            useBaseOnly = true;
            const retry = await window.supabaseClient
              .from('income_records')
              .insert(chunk.map(entry => entry.base));
            error = retry.error;
          }
          if (error) throw error;
        }
      };

      if (mode === 'replace') {
        const { data: existingRows, error: fetchErr } = await window.supabaseClient
          .from('income_records')
          .select('id');
        if (fetchErr) throw fetchErr;

        const existingIds = (existingRows || []).map(row => row.id).filter(Boolean);
        for (let i = 0; i < existingIds.length; i += chunkSize) {
          const idChunk = existingIds.slice(i, i + chunkSize);
          const { error: delErr } = await window.supabaseClient
            .from('income_records')
            .delete()
            .in('id', idChunk);
          if (delErr) throw delErr;
        }

        await insertChunked(entries);
      } else {
        const { data: existingRows, error: fetchErr } = await window.supabaseClient
          .from('income_records')
          .select('id, record_no');
        if (fetchErr) throw fetchErr;

        const existingByNo = new Map();
        (existingRows || []).forEach(row => {
          existingByNo.set(Number(row.record_no), row.id);
        });

        const toInsert = [];
        for (const entry of entries) {
          const matchId = existingByNo.get(entry.base.record_no);
          if (matchId) {
            const payload = useBaseOnly ? entry.base : entry.full;
            let { error: updErr } = await window.supabaseClient
              .from('income_records')
              .update(payload)
              .eq('id', matchId);
            if (updErr && !useBaseOnly && isMissingExtendedColumnError(updErr)) {
              useBaseOnly = true;
              const retry = await window.supabaseClient
                .from('income_records')
                .update(entry.base)
                .eq('id', matchId);
              updErr = retry.error;
            }
            if (updErr) throw updErr;
          } else {
            toInsert.push(entry);
          }
        }

        if (toInsert.length > 0) {
          await insertChunked(toInsert);
        }
      }

      await fetchRecords();
      window.closeBackupModal();
      showToast(STRINGS.restoreSuccess.replace('{count}', String(entries.length)), 'success');
    } else {
      applyLocalRestore(entries, mode);
      window.closeBackupModal();
      showToast(STRINGS.restoreSuccessLocal.replace('{count}', String(entries.length)), 'info');
    }
  } catch (err) {
    console.error('Restore error:', err);
    if (err.code === 'PGRST205' || (err.message && err.message.includes('income_records'))) {
      isSupabaseTableMissing = true;
      handleTableMissingFallback();
      applyLocalRestore(entries, mode);
      window.closeBackupModal();
      showToast(STRINGS.restoreSuccessLocal.replace('{count}', String(entries.length)), 'info');
    } else {
      showToast(STRINGS.restoreError, 'error');
      setRestoreStatus(STRINGS.restoreError, true);
      if (runBtn) runBtn.disabled = false;
      if (runBtnText) runBtnText.textContent = STRINGS.restoreRunBtn;
    }
  }
}

// Search & Filter Handler
function handleSearch(e) {
  const keyword = e.target.value.toLowerCase().trim();
  if (!keyword) {
    renderRecordsList(records);
    return;
  }

  const filtered = records.filter(r => {
    const noMatch = String(r.record_no).includes(keyword);
    const noteMatch = r.note && r.note.toLowerCase().includes(keyword);
    return noMatch || noteMatch;
  });

  renderRecordsList(filtered);
}

// Initialize Application Event Listeners & Boot
document.addEventListener('DOMContentLoaded', () => {
  renderApp();
  calculateValues();

  // Initial fetch
  fetchRecords();

  // Event Listeners for Live Calculations
  const calcInputs = [
    'field-lime-quantity', 'field-worker-rate', 'field-worker-calc-qty', 'field-stone-rate', 
    'field-stone-quantity', 'field-wood-rate', 'field-wood-quantity', 
    'field-furnace-fee', 'field-lime-price', 'field-exchange-rate', 'field-kyat-amount'
  ];

  calcInputs.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', calculateValues);
  });

  // Auto-sum (8) to (13) fan inputs into total lime quantity
  FAN_FIELD_DEFS.forEach(({ id }) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', syncTotalLimeFromFans);
  });


  // Form submit
  const form = document.getElementById('income-form');
  if (form) {
    form.addEventListener('submit', handleFormSubmit);
  }

  // Clear button
  const btnClear = document.getElementById('btn-clear');
  if (btnClear) {
    btnClear.addEventListener('click', resetForm);
  }

  // Cancel button
  const btnCancel = document.getElementById('btn-cancel');
  if (btnCancel) {
    btnCancel.addEventListener('click', resetForm);
  }

  // Refresh button with percentage loading animation
  const btnRefresh = document.getElementById('btn-refresh');
  if (btnRefresh) {
    btnRefresh.addEventListener('click', handleReloadWithProgress);
  }

  // Delegated click listener for record card actions
  const recordsContainer = document.getElementById('records-container');
  if (recordsContainer) {
    recordsContainer.addEventListener('click', (e) => {
      const actionBtn = e.target.closest('button[data-action][data-record-id]');
      if (!actionBtn) return;
      const { action, recordId } = actionBtn.dataset;
      if (action === 'detail') window.openDetailModal(recordId);
      else if (action === 'edit') window.editRecord(recordId);
      else if (action === 'delete') window.confirmDeleteRecord(recordId);
    });
  }

  // Backup & Restore button & modal controls
  const btnBackupRestore = document.getElementById('btn-backup-restore');
  if (btnBackupRestore) {
    btnBackupRestore.addEventListener('click', window.openBackupModal);
  }
  const btnDownloadBackup = document.getElementById('btn-download-backup');
  if (btnDownloadBackup) {
    btnDownloadBackup.addEventListener('click', handleDownloadBackup);
  }
  const inputRestoreFile = document.getElementById('input-restore-file');
  if (inputRestoreFile) {
    inputRestoreFile.addEventListener('change', handleRestoreFileChange);
  }
  const btnRunRestore = document.getElementById('btn-run-restore');
  if (btnRunRestore) {
    btnRunRestore.addEventListener('click', handleExecuteRestore);
  }

  // SQL Guide button
  const btnSqlGuide = document.getElementById('btn-sql-guide');
  if (btnSqlGuide) {
    btnSqlGuide.addEventListener('click', window.openSqlModal);
  }

  // Copy SQL button
  const btnCopySql = document.getElementById('btn-copy-sql');
  if (btnCopySql) {
    btnCopySql.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(STRINGS.sqlScriptContent);
        showToast(STRINGS.sqlCopied, 'success');
      } catch (err) {
        console.error('Clipboard write failed:', err);
        showToast(STRINGS.copyError, 'error');
      }
    });
  }

  // Delete confirm button
  const btnConfirmDelete = document.getElementById('btn-confirm-delete');
  if (btnConfirmDelete) {
    btnConfirmDelete.addEventListener('click', executeDelete);
  }

  // Search input (debounced to avoid re-rendering on every keystroke)
  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    let searchTimer = null;
    searchInput.addEventListener('input', (e) => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => handleSearch(e), 120);
    });
  }

  // Collapsible form toggle listeners
  const formHeader = document.getElementById('form-card-header');
  if (formHeader) {
    formHeader.addEventListener('click', () => toggleFormCollapse());
  }
  const btnOpenFormTop = document.getElementById('btn-open-form-top');
  if (btnOpenFormTop) {
    btnOpenFormTop.addEventListener('click', () => {
      toggleFormCollapse(true);
      const headerEl = document.getElementById('form-card-header');
      if (headerEl) headerEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  // PWA Install Prompt & Offline Status
  let deferredInstallPrompt = null;
  const btnPwaInstall = document.getElementById('btn-pwa-install');
  const btnPwaInstallText = document.getElementById('btn-pwa-install-text');
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const isIOS = /iphone|ipad|ipod/i.test(window.navigator.userAgent);

  if (!isStandalone && btnPwaInstall) {
    if (isIOS) {
      if (btnPwaInstallText) btnPwaInstallText.textContent = STRINGS.installOnIOS;
      btnPwaInstall.classList.remove('hidden');
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (btnPwaInstallText) btnPwaInstallText.textContent = STRINGS.installApp;
      btnPwaInstall.classList.remove('hidden');
    });

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      btnPwaInstall.classList.add('hidden');
    });

    btnPwaInstall.addEventListener('click', async () => {
      if (deferredInstallPrompt) {
        await deferredInstallPrompt.prompt();
        const { outcome } = await deferredInstallPrompt.userChoice;
        if (outcome === 'accepted') {
          deferredInstallPrompt = null;
          btnPwaInstall.classList.add('hidden');
        }
      } else if (isIOS) {
        window.openIosInstallModal();
      }
    });
  }

  const offlineIndicator = document.getElementById('offline-indicator');
  function updateOnlineStatus() {
    if (!offlineIndicator) return;
    if (navigator.onLine) {
      offlineIndicator.classList.add('hidden');
      offlineIndicator.classList.remove('flex');
    } else {
      offlineIndicator.classList.remove('hidden');
      offlineIndicator.classList.add('flex');
    }
  }
  updateOnlineStatus();
  window.addEventListener('online', updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);
});
