(() => {
  const view = document.querySelector('#withdrawView');
  const get = id => view.querySelector('#withdraw-' + id);
  const form = get('form');
  const amount = get('amount');
  const error = get('amount-error');
  const submit = get('submit');
  const destination = get('destination');
  const methods = view.querySelectorAll('[data-withdraw-method]');
  const remainingTurnover = 0; // Eligible sample so the prototype can demonstrate confirmation.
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
  const states = ['審核中', '待派發', '完成'];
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

  window.demoWithdrawals = {
    list: () => readState().requests ?? [],
    advance(id, expectedStatus) {
      const state = readState();
      const requests = state.requests ?? [];
      const index = requests.findIndex(request => request.id === id && request.status === expectedStatus);
      const nextStatus = states[states.indexOf(expectedStatus) + 1];
      if (index < 0 || expectedStatus === '完成' || !states.includes(expectedStatus)) return;
      const timestamp = new Date().toISOString();
      const milestone = nextStatus === '完成' ? 'completedAt' : 'reviewedAt';
      requests[index] = {...requests[index], status: nextStatus, [milestone]: timestamp};
      writeState({...state, requests});
    }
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
      status: states[0]
    };
    writeState({
      day: current.day,
      used: current.used + 1,
      freeUsed: current.freeUsed + Number(current.freeUsed < freeLimit),
      requests: [request, ...window.demoWithdrawals.list()]
    });
    form.reset();
    refreshAmount();
    get('history-title').focus();
  });

  const timestampFormat = new Intl.DateTimeFormat('zh-TW', {
    timeZone: 'Asia/Taipei', dateStyle: 'short', timeStyle: 'short', hourCycle: 'h23'
  });

  function renderHistory() {
    const requests = window.demoWithdrawals.list();
    const history = get('history');
    const queue = get('demo-queue');
    history.replaceChildren();
    queue.replaceChildren();

    function empty(container, message) {
      const text = document.createElement('p');
      text.textContent = message;
      container.append(text);
    }

    if (!requests.length) empty(history, '目前沒有提領紀錄。');
    if (!requests.some(request => request.status !== '完成')) {
      empty(queue, '目前沒有待處理的提領。');
    }

    for (const request of requests) {
      const {id, at, method, value, status, reviewedAt, completedAt} = request;
      const record = document.createElement('article');
      record.className = 'withdraw-history-entry';
      const title = document.createElement('h3');
      title.textContent = method + '　' + format.format(value) + ' 點';
      const state = document.createElement('strong');
      state.className = 'withdraw-history-state';
      state.dataset.status = status;
      state.textContent = status;
      record.append(title, state);
      const steps = document.createElement('dl');
      for (const [label, time] of [['提交時間', at], ['審核通過', reviewedAt], ['派發完成', completedAt]]) {
        const term = document.createElement('dt');
        const detail = document.createElement('dd');
        term.textContent = label;
        detail.textContent = time ? timestampFormat.format(new Date(time)) : '—';
        steps.append(term, detail);
      }
      record.append(steps);
      history.append(record);

      if (status === '完成') continue;
      const task = document.createElement('div');
      task.className = 'withdraw-queue-entry';
      const description = document.createElement('span');
      description.textContent = method + ' · ' + format.format(value) + ' 點 · ' + status;
      const action = document.createElement('button');
      action.type = 'button';
      action.className = 'outline-gold';
      action.textContent = status === '審核中' ? '模擬審核通過' : '模擬派發成功';
      action.dataset.requestId = id;
      action.addEventListener('click', () => {
        window.demoWithdrawals.advance(id, status);
        const nextAction = [...queue.querySelectorAll('button')].find(button => button.dataset.requestId === id);
        (nextAction ?? get('history-title')).focus();
      });
      task.append(description, action);
      queue.append(task);
    }
  }

  window.addEventListener('demo-withdrawals-change', renderHistory);
  window.addEventListener('pageshow', renderHistory);
  renderHistory();
  setMethod('bank');
})();
