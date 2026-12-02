(() => {
  if (!bombPromotion.isAgent) return;
  const seeds = [
    ['demo012','2026/11/29 15:20',12500,500,120],
    ['demo008','2026/11/26 10:45',8200,150,80],
    ['demo004','2026/11/21 18:30',4600,60,0],
    ['demo016','2026/11/20 13:05',6800,300,100],
    ['demo017','2026/11/19 11:25',2800,0,40],
    ['demo021','2026/11/18 16:45',1800,100,0],
    ...Array.from({length:29}, (_, index) => [
      'demo' + String(22 + index).padStart(3,'0'),
      '2026/10/' + String(30 - index).padStart(2,'0') + ' 10:30',
      1500 + index * 230,
      (index % 7) * 100,
      (index % 4) * 50,
    ]),
  ].map(([account,date,wallet,points,bonus]) => ({account,date,wallet,points,bonus}));
  const members = seeds.map((seed, index) => ({...seed, nickname: index === 0 ? '小金' : '會員 ' + seed.account.slice(4)}));
  const get = id => document.getElementById('guild-' + id);
  const view = document.querySelector('#guildMembersView');
  const query = get('account-query');
  const body = get('members-list');
  const selected = new Set();
  const pageSize = 10;
  const format = new Intl.NumberFormat('zh-TW', {maximumFractionDigits: 2});
  const cents = value => Math.round(value * 100);
  const totalFor = entries => entries.reduce((sum, entry) => sum + cents(entry.value), 0) / 100;
  const batchButtons = [...view.querySelectorAll('[data-guild-batch]')];
  const [previous,next] = view.querySelectorAll('[data-guild-page]');
  const pageCheck = get('select-page');
  const clearSelection = get('clear-selection');
  const dialog = get('wallet-dialog');
  const form = get('wallet-form');
  const fields = get('wallet-fields');
  const review = get('wallet-review');
  const amount = get('wallet-input');
  const singleTabs = get('single-tabs');
  const typeTabs = get('type-tabs');
  const submit = get('wallet-submit');
  const error = get('wallet-error');
  const confirm = get('wallet-confirm');
  const result = get('operation-result');
  let page = 1;
  let operation;
  let plan;

  const matching = () => members.filter(member => [member.account, member.nickname].some(value => value.toLowerCase().includes(query.value.trim().toLowerCase())));
  const onPage = rows => rows.slice((page - 1) * pageSize, page * pageSize);
  const memberName = member => member.account + '（' + member.nickname + '）';
  const label = action => action === 'recover' ? '收回' : '贈送';
  const actionLabel = (action, member, kind) => {
    if (action === 'send' && member) return kind === 'bonus' ? '紅利' : '贈送';
    return label(action);
  };
  const category = kind => kind === 'points' ? '贈點' : '紅利';

  function render() {
    const filtered = matching();
    const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
    page = Math.max(1, Math.min(pages,page));
    const visible = onPage(filtered);
    get('count').textContent = '共 ' + filtered.length + ' 位';
    get('page').textContent = filtered.length ? '第 ' + page + ' 頁，共 ' + pages + ' 頁' : '共 0 筆資料';
    previous.disabled = page === 1;
    next.disabled = page === pages;
    body.replaceChildren();
    for (const member of visible) {
      const row = body.insertRow();
      const identity = document.createElement('label');
      identity.className = 'guild-wallet-identity';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = selected.has(member.account);
      checkbox.dataset.account = member.account;
      checkbox.setAttribute('aria-label','選取 ' + member.account);
      const name = document.createElement('span');
      name.className = 'guild-member-details';
      for (const [caption, value, tag] of [
        ['註冊時間', member.date, 'span'],
        ['會員帳號', member.account, 'strong'],
        ['暱稱', member.nickname, 'span']
      ]) {
        const line = document.createElement('span');
        line.className = 'guild-member-detail';
        const label = document.createElement('small');
        label.textContent = caption;
        const text = document.createElement(tag);
        text.textContent = value;
        line.append(label, text);
        name.append(line);
      }
      identity.append(checkbox,name);
      row.insertCell().append(identity);
      row.insertCell().textContent = format.format(member.wallet);
      for (const kind of ['points','bonus']) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = kind === 'points' ? 'goldbtn' : 'guild-red';
        button.dataset.kind = kind;
        button.dataset.account = member.account;
        button.textContent = category(kind);
        button.setAttribute('aria-label',member.account + ' ' + category(kind));
        row.insertCell().append(button);
      }
    }
    if (!visible.length) {
      const empty = body.insertRow().insertCell();
      empty.colSpan = 4;
      empty.textContent = '尚無符合條件的會員';
    }
    updateSelection();
  }

  function updateSelection() {
    const boxes = [...body.querySelectorAll('input[type=checkbox]')];
    for (const box of boxes) box.checked = selected.has(box.dataset.account);
    const active = boxes.filter(box => box.checked).length;
    pageCheck.checked = boxes.length > 0 && active === boxes.length;
    pageCheck.indeterminate = active > 0 && active < boxes.length;
    pageCheck.disabled = !boxes.length;
    clearSelection.disabled = selected.size === 0;
    get('selected').textContent = '已選 ' + selected.size + ' 位';
    for (const button of batchButtons) button.disabled = !selected.size;
  }

  const available = member => Math.max(0, member.wallet);

  function renderTotal() {
    const {member, kind, action} = operation;
    const value = amount.valueAsNumber;
    const preview = member && kind === 'points';
    const recovering = action === 'recover';
    const limit = preview && recovering ? available(member) : 0;
    const exceedsLimit = preview && recovering && value > limit;
    const valid = amount.checkValidity() && !exceedsLimit;
    submit.disabled = Boolean(preview && !valid);
    error.textContent = exceedsLimit ? '最多可收回 ' + format.format(limit) + ' 點。' : '';
    if (preview) {
      get('wallet-preview-amount').textContent = valid ? format.format(value) + ' 點' : '—';
      get('wallet-preview-balance').textContent = valid
        ? format.format((cents(member.wallet) + (recovering ? -1 : 1) * cents(value)) / 100) + ' 點' : '—';
    }
    get('wallet-total').textContent = operation.member || amount.disabled || !amount.checkValidity()
      ? '' : '贈送' + (kind === 'bonus' ? '紅利' : '點數') + ' · 每位 ' + format.format(value) + ' 點，共 ' + format.format(cents(value) * operation.members.length / 100) + ' 點';
  }

  function renderFields() {
    const {member,kind,action} = operation;
    const all = !member && action === 'recover';
    const preview = Boolean(member) && kind === 'points';
    singleTabs.hidden = !preview;
    dialog.classList.toggle('guild-member-points', preview);
    const previewLabel = get('wallet-preview-label');
    previewLabel.textContent = action === 'recover' ? '本次收回' : '本次贈送';
    for (const cell of [previewLabel, get('wallet-preview-amount'), ...dialog.querySelectorAll('.guild-wallet-after')]) {
      cell.hidden = !preview;
    }
    typeTabs.hidden = Boolean(member) || all;
    get('wallet-member').hidden = !member;
    get('recover-all').hidden = !all;
    get('batch-count').hidden = Boolean(member);
    get('batch-count').textContent = '已選 ' + operation.members.length + ' 位會員';
    for (const tab of singleTabs.querySelectorAll('button')) tab.setAttribute('aria-pressed',String(tab.dataset.walletAction === action));
    for (const tab of typeTabs.querySelectorAll('button')) tab.setAttribute('aria-pressed',String(tab.dataset.walletKind === kind));
    amount.disabled = all;
    amount.hidden = all;
    const amountLabel = get('wallet-input-label');
    amountLabel.hidden = all;
    amountLabel.textContent = member ? actionLabel(action, member, kind) : kind === 'bonus' ? '每位會員紅利' : '每位會員點數';
    amount.placeholder = kind === 'bonus' ? '請輸入紅利' : '請輸入點數';
    submit.textContent = member ? '確認' : '檢查名單';
    submit.classList.toggle('guild-red',Boolean(member) && action === 'recover');
    submit.classList.toggle('goldbtn',!member || action !== 'recover');
    error.textContent = '';
    renderTotal();
  }

  function open(member, kind, action = 'send') {
    operation = {member,kind:kind ?? 'points',action,members:member ? [member] : members.filter(item => selected.has(item.account))};
    if (!operation.members.length) return;
    plan = null;
    form.reset();
    fields.hidden = false;
    review.hidden = true;
    get('wallet-title').textContent = member ? (kind === 'points' ? '該會員贈點' : category(kind)) : '批次' + label(action);
    if (member) {
      get('wallet-account').textContent = memberName(member);
      get('wallet-balance').textContent = format.format(member.wallet) + ' 點';
    }
    renderFields();
    dialog.showModal();
    (amount.disabled ? submit : amount).focus();
  }

  singleTabs.addEventListener('click', event => {
    const tab = event.target.closest('button[data-wallet-action]');
    if (!tab || singleTabs.hidden) return;
    operation.action = tab.dataset.walletAction;
    amount.value = '';
    renderFields();
  });
  typeTabs.addEventListener('click', event => {
    const tab = event.target.closest('button[data-wallet-kind]');
    if (!tab) return;
    operation.kind = tab.dataset.walletKind;
    renderFields();
  });

  body.addEventListener('change', event => {
    const box = event.target.closest('input[data-account]');
    if (!box) return;
    if (box.checked) selected.add(box.dataset.account);
    else selected.delete(box.dataset.account);
    updateSelection();
  });
  body.addEventListener('click', event => {
    const button = event.target.closest('button[data-kind]');
    if (button) open(members.find(item => item.account === button.dataset.account),button.dataset.kind);
  });
  pageCheck.addEventListener('change', () => {
    for (const member of onPage(matching())) {
      if (pageCheck.checked) selected.add(member.account);
      else selected.delete(member.account);
    }
    updateSelection();
  });
  clearSelection.addEventListener('click', () => { selected.clear(); updateSelection(); });
  for (const button of [previous,next]) button.addEventListener('click', () => { page += Number(button.dataset.guildPage); render(); });
  for (const button of batchButtons) button.addEventListener('click', () => open(null,null,button.dataset.guildBatch));
  get('search').addEventListener('submit', event => { event.preventDefault(); page = 1; render(); });
  query.addEventListener('input', () => { page = 1; render(); });
  get('wallet-close').addEventListener('click', () => dialog.close());
  get('wallet-back').addEventListener('click', () => { plan = null; review.hidden = true; fields.hidden = false; (amount.disabled ? submit : amount).focus(); });
  amount.addEventListener('input', renderTotal);

  function apply(action, kind, entries, skipped) {
    const total = totalFor(entries);
    const name = action === 'recover' ? '收回' : (kind === 'bonus' ? '紅利贈點' : '贈送');
    const at = new Date().toISOString();
    const records = [...entries, ...skipped].map(({member,value}) => ({
      at, account: member.account, kind, action: name, value, status: value ? '成功' : '未收回'
    }));
    const walletError = roomTransfer.commitGuild(records, action === 'recover' ? total : -total);
    if (walletError) return walletError;
    result.textContent = name + '完成，共 ' + entries.length + ' 位、' + format.format(total) + ' 點。';
    const history = get('operation-history');
    history.hidden = false;
    history.href = kind === 'bonus' ? '#game-records?type=bonus' : '#game-records?type=guild';
    history.textContent = kind === 'bonus' ? '查看紅利紀錄' : '查看會員互轉';
    dialog.close();
    render();
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const {action,kind,member,members:targets} = operation;
    const all = !member && action === 'recover';
    if (!all && !amount.reportValidity()) return;
    const value = amount.valueAsNumber;
    if (member) {
      if (action === 'recover' && value > available(member)) {
        error.textContent = '可收回額度不足，目前可收回 ' + format.format(available(member)) + ' 點。';
        return;
      }
      if (action === 'recover') recover([{member, value}], [], false);
      else requestPin(action, kind, [{member, value}], []);
      return;
    }
    const entries = targets.map(target => ({member:target,value:all ? available(target) : value}));
    const eligible = entries.filter(entry => entry.value > 0);
    const skipped = entries.filter(entry => entry.value === 0);
    plan = {action,kind,eligible,skipped};
    const total = totalFor(eligible);
    get('wallet-summary').textContent = all
      ? '全部收回，共 ' + format.format(total) + ' 點'
      : '贈送' + (kind === 'bonus' ? '紅利' : '點數') + ' · 每位 ' + format.format(value) + ' 點，共 ' + format.format(total) + ' 點';
    const checks = get('wallet-checks');
    checks.replaceChildren();
    for (const entry of entries) {
      const line = document.createElement('li');
      const points = format.format(entry.value) + ' 點';
      if (all) {
        line.className = 'guild-recovery-row';
        for (const text of [memberName(entry.member), '收回', points]) {
          const cell = document.createElement('span');
          cell.textContent = text;
          line.append(cell);
        }
      } else {
        line.textContent = memberName(entry.member) + '｜贈送 ' + points;
      }
      checks.append(line);
    }
    confirm.disabled = !eligible.length;
    confirm.textContent = '確認' + label(action) + ' ' + eligible.length + ' 位';
    confirm.classList.toggle('guild-red', all);
    confirm.classList.toggle('goldbtn', !all);
    fields.hidden = true;
    review.hidden = false;
    get('wallet-back').focus();
  });

  confirm.addEventListener('click', () => {
    if (!plan?.eligible.length) return;
    const {action,kind,eligible,skipped} = plan;
    if (action === 'recover') recover(eligible, skipped, true);
    else requestPin(action, kind, eligible, skipped);
  });
  function reconcile() {
    for (const [index, member] of members.entries()) Object.assign(member, seeds[index]);
    for (const record of window.guildPointRecords.read()) {
      const member = members.find(item => item.account === record.account);
      if (!member || record.status !== '成功') continue;
      const delta = record.action === '收回' ? -record.value : record.value;
      member.wallet = (cents(member.wallet) + cents(delta)) / 100;
    }
  }

  const pinDialog = get('pin-dialog');
  const pinForm = get('pin-confirm');
  const pinError = get('pin-error');
  const changeForm = get('pin-change');
  const pinKey = 'bomb-demo-guild-pin';
  let pending;
  let confirming = false;

  async function digest(pin) {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pin));
    return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
  }
  async function verifyPin(pin) {
    const saved = readPreference(pinKey, '', value => typeof value === 'string');
    return saved ? await digest(pin) === saved : pin === '123456';
  }
  changeForm.addEventListener('submit', async event => {
    event.preventDefault();
    const {current, next, repeat} = changeForm.elements;
    const status = get('pin-status');
    if (!await verifyPin(current.value)) { status.textContent = '目前轉點密碼不符。'; return; }
    if (next.value !== repeat.value) { status.textContent = '兩次新密碼不一致。'; return; }
    try {
      localStorage.setItem(pinKey, JSON.stringify(await digest(next.value)));
      changeForm.reset();
      status.textContent = '轉點密碼已修改。';
    } catch { status.textContent = '目前無法儲存轉點密碼。'; }
  });

  let recovering = false;
  async function recover(entries, skipped, all) {
    if (recovering) return;
    recovering = true;
    const currentOperation = operation;
    const currentPlan = plan;
    const status = all ? get('wallet-summary') : error;
    const execute = () => {
      if (!dialog.open || operation !== currentOperation || plan !== currentPlan) return;
      reconcile();
      if ([...entries, ...skipped].some(({member, value}) =>
        all ? value !== available(member) : value > available(member))) {
        status.textContent = '會員錢包已變更，請重新確認收回點數。';
        return;
      }
      const issue = apply('recover', 'points', entries, skipped);
      if (issue) status.textContent = issue;
    };
    try {
      if (navigator.locks) await navigator.locks.request('bomb-demo-wallet-write', execute);
      else execute();
    } catch {
      status.textContent = '目前無法收回點數，請再試一次。';
    } finally {
      recovering = false;
    }
  }

  function requestPin(action, kind, entries, skipped) {
    pending = {action, kind, entries, skipped};
    pinForm.reset();
    pinError.textContent = '';
    pinDialog.showModal();
    pinForm.elements.pin.focus();
  }
  get('pin-cancel').addEventListener('click', () => pinDialog.close());
  pinDialog.addEventListener('close', () => { pending = null; pinForm.reset(); });
  pinForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (!pending || confirming) return;
    const transaction = pending;
    confirming = true;
    try {
      if (!await verifyPin(pinForm.elements.pin.value)) {
        pinError.textContent = '轉點密碼不正確。';
        return;
      }
      const execute = () => {
        if (!pinDialog.open || pending !== transaction) return;
        reconcile();
        const {action, kind, entries, skipped} = transaction;
        const issue = apply(action, kind, entries, skipped);
        if (issue) { pinError.textContent = issue; return; }
        pending = null;
        pinDialog.close();
      };
      if (navigator.locks) await navigator.locks.request('bomb-demo-wallet-write', execute);
      else execute();
    } catch {
      pinError.textContent = '無法驗證轉點密碼，請再試一次。';
    } finally {
      confirming = false;
    }
  });

  function refresh() {
    reconcile();
    render();
  }
  window.addEventListener('bomb-room-balances', refresh);
  refresh();
})();
