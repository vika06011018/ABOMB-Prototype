(() => {
  const view = document.querySelector('#withdrawView');
  const get = id => view.querySelector('#withdraw-' + id);
  const form = get('form');
  const amount = get('amount');
  const error = get('amount-error');
  const submit = get('submit');
  const destination = get('destination');
  const methods = view.querySelectorAll('[data-withdraw-method]');
  // Prototype data. The production service must supply and enforce these values.
  const shortfallPreview = new URLSearchParams(location.search).get('withdrawal-demo') === 'shortfall';
  const requiredTurnover = Number(view.dataset.turnoverRequired);
  const completedTurnover = Number(shortfallPreview ? view.dataset.turnoverDemoShortfall : view.dataset.turnoverCompleted);
  const remainingTurnover = Math.max(0, requiredTurnover - completedTurnover);
  const demoUsdtRate = 33.65;
  const paidFee = 30;
  const minAmount = 1000;
  const maxAmount = 100000;
  const amountStep = 100;
  const memberTier = vipProgram.levels[0];
  const benefits = vipProgram.groups.find(group => group.title === '提領權益').rows;
  const freeByTier = benefits.find(row => row[0] === '每日免費提領次數');
  const freeLimit = Number.parseInt(freeByTier[vipProgram.levels.indexOf(memberTier) + 1],10) || 0;
  // Prototype policy until the platform supplies its separate daily total limit.
  const totalLimit = Math.max(1,freeLimit);
  const quotaKey = 'bomb-demo-withdraw-quota-demo001';
  const calendar = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei', dateStyle:'short'});
  const format = new Intl.NumberFormat('zh-TW');
  get('turnover-remaining').textContent = format.format(remainingTurnover);
  get('turnover-completed').textContent = format.format(completedTurnover);
  get('turnover-status').textContent = remainingTurnover > 0
    ? '流水未達標，還差 ' + format.format(remainingTurnover) + ' 點'
    : '原型示範帳號已達流水門檻。';
  get('turnover-status').classList.toggle('withdraw-error', remainingTurnover > 0);
  let savedState = {};

  function readState() {
    try {
      const stored = JSON.parse(localStorage.getItem(quotaKey));
      if (stored && typeof stored === 'object') return stored;
    } catch {}
    return savedState;
  }

  function writeState(state) {
    savedState = state;
    try { localStorage.setItem(quotaKey, JSON.stringify(state)); } catch {}
    window.dispatchEvent(new Event('demo-withdrawals-change'));
  }

  const savedRequests = () => readState().requests ?? [];
  const now = Date.now();
  const todayStart = Date.parse(calendar.format(now) + 'T00:00:00+08:00');
  const sampleTime = offset => new Date(Math.max(todayStart, now - offset)).toISOString();
  const samples = [
    {at: sampleTime(3600000), method: '銀行帳戶', value: 2500, status: '處理中', sample: true},
    {at: sampleTime(7200000), method: 'USDT 錢包', value: 5000, status: '完成',
      completedAt: sampleTime(5400000), sample: true}
  ];
  window.demoWithdrawals = {
    list: () => [...savedRequests(), ...samples]
      .map(request => ({...request, status: request.status === '完成' ? '完成' : '處理中'}))
      .sort((left, right) => right.at.localeCompare(left.at))
  };
  let method = 'bank';

  function currentUsage() {
    const today = calendar.format(new Date());
    const saved = readState();
    return saved.day === today ? saved : {day:today, used:0, freeUsed:0};
  }

  function feeFor(current) {
    return current.freeUsed < freeLimit ? 0 : paidFee;
  }

  function formatAmountInput() {
    const raw = amount.value.replaceAll(',', '');
    if (!/^\d+$/.test(raw)) return;
    const formatted = raw.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    if (formatted === amount.value) return;

    const digitsBeforeCaret = amount.value.slice(0, amount.selectionStart).replaceAll(',', '').length;
    let caret = 0;
    let digitsSeen = 0;
    while (digitsSeen < digitsBeforeCaret) {
      if (formatted[caret] !== ',') digitsSeen += 1;
      caret += 1;
    }
    amount.value = formatted;
    amount.setSelectionRange(caret, caret);
  }

  function refreshAmount() {
    const current = currentUsage();
    const fee = feeFor(current);
    get('used').textContent = current.used + '/' + totalLimit;
    get('free').textContent = current.freeUsed + '/' + freeLimit;
    get('fee-value').textContent = format.format(fee) + ' 點';
    const raw = amount.value.replaceAll(',', '');
    const value = Number(raw);
    let message = '';
    if (amount.value) {
      if (!/^\d+$/.test(raw)) message = '請輸入有效的提領點數。';
      else if (value < minAmount) message = '提領點數至少需 ' + format.format(minAmount) + ' 點。';
      else if (value > maxAmount) message = '提領點數上限為 ' + format.format(maxAmount) + ' 點。';
      else if (value % amountStep !== 0) message = '請輸入 ' + format.format(amountStep) + ' 的倍數。';
    }
    amount.setCustomValidity(message);
    error.textContent = message;
    error.hidden = !message;
    if (message) amount.setAttribute('aria-invalid','true');
    else amount.removeAttribute('aria-invalid');
    get('confirm').textContent = amount.validity.valid
      ? method === 'bank'
        ? format.format(Math.max(0,value - fee)) + ' 點'
        : format.format(value / demoUsdtRate) + ' USDT'
      : '—';
    submit.disabled = remainingTurnover > 0 || current.used >= totalLimit || !form.checkValidity();
  }

  function setMethod(nextMethod) {
    method = nextMethod;
    const bank = method === 'bank';
    for (const button of methods) button.setAttribute('aria-pressed',String(button.dataset.withdrawMethod === method));
    get('rate').hidden = bank;
    get('fee').hidden = !bank;
    get('u-note').hidden = bank;
    get('confirm-label').textContent = bank ? '實際提領' : 'U 實際提領';
    get('destination-label').firstChild.textContent = bank ? '銀行帳戶 ' : 'USDT 錢包 ';
    destination.replaceChildren(new Option(bank ? '請選擇銀行帳戶' : '請選擇 USDT 錢包',''));
    destination.add(bank
      ? new Option(demoVerifiedBankAccount.bank + '｜' + demoVerifiedBankAccount.number,'demo-bank')
      : new Option('示範 USDT 錢包（TRC20）','demo-usdt'));
    refreshAmount();
  }

  for (const button of methods) button.addEventListener('click', () => setMethod(button.dataset.withdrawMethod));
  amount.addEventListener('input', formatAmountInput);
  form.addEventListener('input', refreshAmount);
  form.addEventListener('change', refreshAmount);
  form.addEventListener('reset', () => requestAnimationFrame(refreshAmount));
  window.addEventListener('pageshow', refreshAmount);
  window.addEventListener('storage', event => {
    if (event.key === quotaKey || event.key === null) {
      refreshAmount();
      window.dispatchEvent(new Event('demo-withdrawals-change'));
    }
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const current = currentUsage();
    if (remainingTurnover > 0 || current.used >= totalLimit || !form.reportValidity()) return;
    const request = {
      id: current.day + '-' + (current.used + 1),
      at: new Date().toISOString(),
      method: method === 'bank' ? '銀行帳戶' : 'USDT 錢包',
      value: Number(amount.value.replaceAll(',', '')),
      status: '處理中'
    };
    writeState({
      day: current.day,
      used: current.used + 1,
      freeUsed: current.freeUsed + Number(current.freeUsed < freeLimit),
      requests: [request, ...savedRequests()]
    });
    form.reset();
    refreshAmount();
    get('status').textContent = '提領已送出，請到交易紀錄查看。';
  });

  setMethod('bank');
})();
