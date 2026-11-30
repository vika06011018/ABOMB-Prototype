(() => {
  if (!bombPromotion.isAgent) return;
  const members = [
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
  const get = id => document.getElementById('guild-' + id);
  const view = document.querySelector('#guildMembersView');
  const query = get('account-query');
  const body = get('members-list');
  const selected = new Set();
  const pageSize = 10;
  const format = new Intl.NumberFormat('zh-TW');
  const batchButtons = [...view.querySelectorAll('[data-guild-batch]')];
  const [previous,next] = view.querySelectorAll('[data-guild-page]');
  const pageCheck = get('select-page');
  const clearSelection = get('clear-selection');
  const dialog = get('wallet-dialog');
  const form = get('wallet-form');
  const fields = get('wallet-fields');
  const review = get('wallet-review');
  const amount = get('wallet-input');
  const type = get('wallet-type');
  const confirm = get('wallet-confirm');
  const result = get('operation-result');
  let page = 1;
  let operation;
  let plan;

  const matching = () => members.filter(member => member.account.includes(query.value.trim().toLowerCase()));
  const onPage = rows => rows.slice((page - 1) * pageSize, page * pageSize);
  const label = action => action === 'recover' ? '收回' : '贈送';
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
      const date = document.createElement('small');
      date.textContent = member.date;
      const account = document.createElement('strong');
      account.textContent = member.account;
      name.append(date,account);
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

  function renderTotal() {
    const value = amount.valueAsNumber;
    get('wallet-total').textContent = operation.member || !amount.checkValidity()
      ? '' : operation.members.length + ' 位 × ' + format.format(value) + ' 點 = ' + format.format(value * operation.members.length) + ' 點';
  }

  function open(member, kind, action) {
    operation = {member,kind,action,members:member ? [member] : members.filter(item => selected.has(item.account))};
    if (!operation.members.length) return;
    plan = null;
    form.reset();
    fields.hidden = false;
    review.hidden = true;
    get('wallet-title').textContent = member ? category(kind) : '批次' + label(action);
    get('wallet-member').hidden = !member;
    get('wallet-type-label').hidden = Boolean(member);
    if (member) {
      get('wallet-account').textContent = member.account;
      get('wallet-balance').textContent = format.format(member.wallet);
    }
    get('wallet-input-label').textContent = member ? '點數' : '每位會員點數';
    for (const button of form.querySelectorAll('button[type=submit]')) button.hidden = member ? button.value === 'batch' : button.value !== 'batch';
    renderTotal();
    dialog.showModal();
    amount.focus();
  }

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
  get('wallet-back').addEventListener('click', () => { plan = null; review.hidden = true; fields.hidden = false; amount.focus(); });
  amount.addEventListener('input', renderTotal);

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!amount.reportValidity()) return;
    const action = operation.action ?? event.submitter?.value;
    if (!['send','recover'].includes(action)) return;
    const kind = operation.kind ?? type.value;
    const value = amount.valueAsNumber;
    const entries = operation.members.map(member => ({
      member, eligible:action === 'send' || (member[kind] >= value && member.wallet >= value)
    }));
    const eligible = entries.filter(entry => entry.eligible);
    plan = {action,kind,value,eligible};
    get('wallet-summary').textContent = label(action) + category(kind) + ' · 每位 ' + format.format(value) +
      ' 點 · 可處理 ' + eligible.length + ' 位，共 ' + format.format(eligible.length * value) + ' 點';
    const checks = get('wallet-checks');
    checks.replaceChildren();
    for (const entry of entries) {
      const line = document.createElement('li');
      line.textContent = entry.member.account + (entry.eligible ? '｜可處理' :
        '｜額度不足（可收回 ' + format.format(Math.min(entry.member[kind],entry.member.wallet)) + ' 點）');
      checks.append(line);
    }
    confirm.disabled = !eligible.length;
    confirm.textContent = '確認' + label(action) + ' ' + eligible.length + ' 位';
    confirm.classList.toggle('guild-red', action === 'recover');
    confirm.classList.toggle('goldbtn', action === 'send');
    fields.hidden = true;
    review.hidden = false;
    get('wallet-back').focus();
  });

  confirm.addEventListener('click', () => {
    if (!plan?.eligible.length) return;
    const {action,kind,value,eligible} = plan;
    plan = null;
    const delta = action === 'recover' ? -value : value;
    for (const {member} of eligible) {
      member[kind] += delta;
      member.wallet += delta;
    }
    const skipped = operation.members.filter(member => !eligible.some(entry => entry.member === member));
    result.textContent = label(action) + '完成：' + eligible.map(entry => entry.member.account).join('、') +
      (skipped.length ? '。未處理（額度不足）：' + skipped.map(member => member.account).join('、') : '。');
    dialog.close();
    render();
  });
  render();
})();
