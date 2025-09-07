// script.js — تصميم عصري + وظائف كاملة للحاسبة
(function(){
  // عناصر DOM
  const baseEl = document.getElementById('baseAmount');
  const taxEl = document.getElementById('taxAmount');
  const totalEl = document.getElementById('totalAmount');
  const rateEl = document.getElementById('taxRate');

  const outBase = document.getElementById('outBase');
  const outTax = document.getElementById('outTax');
  const outTotal = document.getElementById('outTotal');

  const rateLabel = document.getElementById('rateLabel');
  const taxBar = document.getElementById('taxBar');

  const clearBtn = document.getElementById('clearBtn');
  const saveBtn = document.getElementById('saveBtn');
  const copyBtn = document.getElementById('copyBtn');
  const exportBtn = document.getElementById('exportBtn');

  const historyList = document.getElementById('historyList');
  const exportHistory = document.getElementById('exportHistory');
  const clearHistory = document.getElementById('clearHistory');

  const currencyBtn = document.getElementById('currencyBtn');
  const presets = document.querySelectorAll('.preset');
  const themeToggle = document.getElementById('themeToggle');
  const toastEl = document.getElementById('toast');

  let currency = currencyBtn.textContent || 'ر.س';
  let suppress = false;

  // تنسيقات أرقام عربية
  function fmt(n){
    if (n === null || isNaN(n)) return '-';
    return Number(n).toLocaleString('ar-EG', {minimumFractionDigits:2, maximumFractionDigits:2}) + ' ' + currency;
  }

  function round(v){
    if (isNaN(v)) return '';
    return (Math.round((v + Number.EPSILON) * 100) / 100).toFixed(2);
  }

  function getRate(){
    const r = parseFloat(rateEl.value);
    return isNaN(r) ? 0 : r;
  }

  // حسابات ثلاثية الحالة
  function updateFromBase(){
    if (suppress) return;
    suppress = true;
    const base = parseFloat(baseEl.value);
    const rate = getRate();
    if (!isNaN(base)){
      const tax = base * rate / 100;
      const total = base + tax;
      taxEl.value = round(tax);
      totalEl.value = round(total);
      renderResult(base, tax, total);
    } else clearResult();
    suppress = false;
  }

  function updateFromTotal(){
    if (suppress) return;
    suppress = true;
    const total = parseFloat(totalEl.value);
    const rate = getRate();
    if (!isNaN(total)){
      const base = rate === 0 ? total : total / (1 + rate/100);
      const tax = total - base;
      baseEl.value = round(base);
      taxEl.value = round(tax);
      renderResult(base, tax, total);
    } else clearResult();
    suppress = false;
  }

  function updateFromTax(){
    if (suppress) return;
    suppress = true;
    const tax = parseFloat(taxEl.value);
    const rate = getRate();
    if (!isNaN(tax)){
      const base = rate === 0 ? 0 : (tax * 100) / rate;
      const total = base + tax;
      baseEl.value = round(base);
      totalEl.value = round(total);
      renderResult(base, tax, total);
    } else clearResult();
    suppress = false;
  }

  function renderResult(base, tax, total){
    outBase.textContent = fmt(base);
    outTax.textContent = fmt(tax);
    outTotal.textContent = fmt(total);
    rateLabel.textContent = `${getRate()}%`;
    updateBar(getRate());
  }

  function clearResult(){
    outBase.textContent = outTax.textContent = outTotal.textContent = '-';
    updateBar(0);
  }

  function updateBar(rate){
    const width = Math.max(4, Math.min(100, rate));
    taxBar.style.width = width + '%';
  }

  // أحداث الإدخال (debounced لتحسين الأداء)
  baseEl.addEventListener('input', debounce(updateFromBase, 160));
  totalEl.addEventListener('input', debounce(updateFromTotal, 160));
  taxEl.addEventListener('input', debounce(updateFromTax, 160));
  rateEl.addEventListener('input', () => {
    if (suppress) return;
    if (baseEl.value) updateFromBase();
    else if (totalEl.value) updateFromTotal();
    else if (taxEl.value) updateFromTax();
    // حدّث حالة أزرار النِسَب
    highlightPreset(rateEl.value);
  });

  // مسح الحقول
  clearBtn.addEventListener('click', () => {
    suppress = true;
    baseEl.value = taxEl.value = totalEl.value = '';
    clearResult();
    suppress = false;
    showToast('تمت الإعادة إلى حالة البداية');
  });

  // سجل محلي
  const STORAGE_KEY = 'aymanTax_history_v2';
  function loadHistory(){ try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch(e){ return []; } }
  function saveHistory(arr){ localStorage.setItem(STORAGE_KEY, JSON.stringify(arr)); }

  function addHistory(entry){
    const arr = loadHistory();
    arr.unshift(entry);
    if (arr.length > 80) arr.splice(80);
    saveHistory(arr);
    renderHistory();
  }

  function renderHistory(){
    const arr = loadHistory();
    historyList.innerHTML = '';
    if (!arr.length){
      historyList.innerHTML = '<li class="muted">لا يوجد عمليات محفوظة بعد</li>';
      return;
    }
    for (const it of arr){
      const li = document.createElement('li');
      li.innerHTML = `<div>
        <div><strong>${it.total}</strong></div>
        <div class="meta">${it.base} • ضريبة ${it.tax} • ${it.rate}%</div>
      </div>
      <div class="meta">${it.at}</div>`;
      historyList.appendChild(li);
    }
  }

  saveBtn.addEventListener('click', () => {
    const base = parseFloat(baseEl.value), tax = parseFloat(taxEl.value), total = parseFloat(totalEl.value);
    if (isNaN(total) || isNaN(base) || isNaN(tax)) {
      showToast('يرجى حساب القيم أولاً قبل الحفظ', true);
      return;
    }
    const now = new Date();
    addHistory({
      base: fmt(base),
      tax: fmt(tax),
      total: fmt(total),
      rate: getRate(),
      at: now.toLocaleString('ar-EG')
    });
    showToast('تمت إضافة العملية إلى السجل');
  });

  exportHistory.addEventListener('click', () => {
    const arr = loadHistory();
    if (!arr.length) { showToast('لا يوجد سجل للتصدير', true); return; }
    const rows = [['المبلغ الشامل','المبلغ الأساسي','قيمة الضريبة','النسبة','الوقت']];
    for (const r of arr) rows.push([r.total, r.base, r.tax, r.rate, r.at]);
    const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
    downloadBlob(csv, 'history.csv','text/csv;charset=utf-8;');
    showToast('تم تصدير السجل');
  });

  clearHistory.addEventListener('click', () => {
    if (!confirm('هل تريد حذف سجل العمليات؟')) return;
    localStorage.removeItem(STORAGE_KEY);
    renderHistory();
    showToast('تم حذف السجل');
  });

  // نسخ وتصدير ملخص
  copyBtn.addEventListener('click', () => {
    const text = `المبلغ الأساسي: ${outBase.textContent}\nقيمة الضريبة: ${outTax.textContent}\nالمبلغ الشامل: ${outTotal.textContent}\nنسبة الضريبة: ${getRate()}%`;
    navigator.clipboard?.writeText(text).then(()=> {
      showToast('تم نسخ الملخص');
    }, ()=> showToast('فشل النسخ', true));
  });

  exportBtn.addEventListener('click', () => {
    const header = ['المبلغ الأساسي','قيمة الضريبة','المبلغ الشامل','النسبة'];
    const row = [outBase.textContent, outTax.textContent, outTotal.textContent, getRate() + '%'];
    const csv = header.join(',') + '\n' + row.map(c => `"${c}"`).join(',');
    downloadBlob(csv, 'summary.csv','text/csv;charset=utf-8;');
    showToast('تم تصدير الملخص');
  });

  // تبديل العملة
  const currencyPool = ['ر.س','د.إ','ج.م','$','د.ت'];
  currencyBtn.addEventListener('click', () => {
    const idx = currencyPool.indexOf(currency);
    currency = currencyPool[(idx + 1) % currencyPool.length];
    currencyBtn.textContent = currency;
    if (baseEl.value || taxEl.value || totalEl.value){
      if (baseEl.value) updateFromBase();
      else if (totalEl.value) updateFromTotal();
      else if (taxEl.value) updateFromTax();
    }
    showToast('تم تغيير العملة إلى ' + currency);
  });

  // أزرار نسب سريعة
  presets.forEach(btn => {
    btn.addEventListener('click', () => {
      presets.forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      rateEl.value = btn.dataset.rate;
      rateEl.dispatchEvent(new Event('input'));
      btn.animate([{transform:'scale(1.03)'},{transform:'scale(1)'}],{duration:160});
    });
  });

  function highlightPreset(value){
    presets.forEach(b => b.classList.toggle('active', b.dataset.rate === String(Number(value))));
  }

  // وضع داكن
  function setTheme(theme){
    document.documentElement.setAttribute('data-theme', theme);
    themeToggle.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
    themeToggle.textContent = theme === 'dark' ? '☀️' : '🌙';
  }
  themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('aymanTax_theme', next);
  });

  // تحميل اولي
  (function init(){
    const savedTheme = localStorage.getItem('aymanTax_theme') || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    setTheme(savedTheme === 'dark' ? 'dark' : 'light');
    renderHistory();
    clearResult();
  })();

  // مساعدات
  function downloadBlob(content, filename, mime){
    const blob = new Blob([content], {type: mime || 'application/octet-stream'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  }

  // toast
  let toastTimer = null;
  function showToast(msg, isError){
    toastEl.textContent = msg;
    toastEl.style.background = isError ? 'rgba(239,68,68,0.95)' : 'rgba(15,23,36,0.92)';
    toastEl.setAttribute('aria-hidden','false');
    toastEl.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(()=> {
      toastEl.style.opacity = '0';
      toastEl.setAttribute('aria-hidden','true');
    }, 1600);
  }

  // debounce
  function debounce(fn, wait){
    let t;
    return function(...args){
      clearTimeout(t);
      t = setTimeout(()=> fn.apply(this, args), wait);
    };
  }

})();