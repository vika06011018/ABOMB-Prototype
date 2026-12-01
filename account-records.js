(() => {
  const view = document.querySelector('#recordsView');
  const select = view.querySelector('select');
  const periods = [...view.querySelectorAll('[data-period]')];
  const heading = view.querySelector('thead');
  const body = view.querySelector('tbody');
  const [subtotal, total] = view.querySelectorAll('.records-total');
  const [previous, next] = view.querySelectorAll('[data-step]');
  const count = view.querySelector('output');
  const taipeiDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit'
  });
  const numbers = new Intl.NumberFormat('zh-TW', { maximumFractionDigits: 2 });
  const pageSize = 6;
  const dayMs = 86400000;
  const taipeiTime = new Intl.DateTimeFormat('en-GB', {timeZone:'Asia/Taipei', timeStyle:'medium'});
  const guildKey = 'bomb-demo-guild-point-records-v1';
  const guildOption = select.querySelector('option[value="guild"]');
  const isAgent = bombPromotion.isAgent;
  guildOption.hidden = !isAgent;
  guildOption.disabled = !isAgent;
  let guildRows = [];
  if (isAgent) {
    try {
      const saved = JSON.parse(localStorage.getItem(guildKey));
      if (Array.isArray(saved)) guildRows = saved;
    } catch {}
  }
  window.guildPointRecords = {
    rows: guildRows,
    add(entries) {
      const at = new Date().toISOString();
      guildRows.unshift(...entries.map(entry => ({...entry, at})));
      try { localStorage.setItem(guildKey, JSON.stringify(guildRows)); } catch {}
    }
  };

  // Rows are demonstration data. Offsets are measured from today's Taiwan calendar date.
  const records = {
    deposit: { columns: ['日期','儲值型別','金額','狀態'], date: 0, money: [2], sum: 2, rows: [
      [1,'19:38:59','小額轉帳-04',1500,'派發'], [2,'10:12:31','小額轉帳-01',2500,'派發'],
      [3,'18:37:46','銀行轉帳-07',3300,'派發']
    ] },
    withdraw: { columns: ['日期','提領類型','金額','狀態','模擬後台操作'], date: 0, money: [2], sum: 2, rows: [
      [2,'10:16:32','USDT 錢包',5000,'完成',null]
    ] },
    game: { columns: ['遊戲分類','日期','有效遊戲','結果'], date: 1, money: [2,3], sum: 3, rows: [
      [0,'','DG真人',850,-850], [0,'','SUPER體育',1329,852.66],
      [1,'','DG真人',665,665], [2,'','DG真人',712.5,712.5],
      [3,'','DG真人',5206,2090], [4,'','DG真人',1754.75,-605.25],
      [5,'','SUPER體育',1800,-1800], [6,'','SUPER體育',900,1822.36],
      [7,'','熊貓體育',5352.5,-1320.16]
    ] },
    transfer: { columns: ['日期','從','至','金額','狀態'], date: 0, money: [3], sum: 3, rows: [
      [0,'17:46:06','主錢包','SUPER體育',2137,'成功'],
      [0,'17:43:46','WG體育','主錢包',2137,'成功'],
      [2,'17:19:12','主錢包','BOMB 真人百家',500,'成功']
    ] },
    login: { columns: ['登入時間','登入 IP','登入裝置','狀態'], date: 0, money: [], rows: [
      [0,'10:22:18','192.0.2.10','桌機','成功'], [1,'19:20:01','192.0.2.24','手機','成功']
    ] },
    bonus: { columns: ['類型','日期','金額','狀態','會員帳號'], date: 1, money: [2], sum: 2, rows: [] },
    offer: { columns: ['型別','日期','金額','狀態'], date: 1, money: [2], sum: 2, rows: [
      [0,'09:15:00','紅利',120,'成功'], [1,'06:50:14','優惠',288,'成功']
    ] },
    guild: { columns: ['日期','會員帳號','操作','點數','狀態'], date: 0, money: [3], sum: 3 },
    rebate: { columns: ['型別','日期','金額','狀態'], date: 1, money: [2], sum: 2, rows:
      [30.13,24.07,20.9,59.3,12.54,18.2,40.35] }
  };

  let period = 'today';
  let page = 1;
  function matchesPeriod(offset, today) {
    const daysSinceMonday = (today.getUTCDay() + 6) % 7;
    if (period === 'today') return offset === 0;
    if (period === 'week') return offset <= daysSinceMonday;
    return offset > daysSinceMonday && offset <= daysSinceMonday + 7;
  }

  const withdrawalActions = {'審核中': '模擬審核通過', '待派發': '模擬派發成功'};
  const demoLabel = view.querySelector('.records-demo');

  function datedRow(at, today, ...values) {
    const timestamp = new Date(at);
    const day = new Date(taipeiDate.format(timestamp) + 'T00:00:00Z');
    return [(today - day) / dayMs, taipeiTime.format(timestamp), ...values];
  }

  function isGuildBonus(record) {
    return (record.kind ?? (record.action === '紅利贈點' ? 'bonus' : 'points')) === 'bonus';
  }

  function render() {
    const type = select.value;
    const {columns, date, money, sum} = records[type];
    view.dataset.recordType = type;
    const today = new Date(taipeiDate.format(new Date()) + 'T00:00:00Z');
    let rows = records[type].rows;
    demoLabel.textContent = type === 'withdraw' ? '示範資料｜審核與派發皆為模擬操作' : '示範資料';
    if (type === 'guild') {
      rows = guildRows.filter(record => !isGuildBonus(record))
        .map(({at, account, action, value, status}) => datedRow(at, today, account, action, value, status));
    }
    if (type === 'bonus') {
      const sentBonuses = guildRows.filter(isGuildBonus)
        .map(({at, account, value, status}) => datedRow(at, today, '公會紅利贈送', value, status, account));
      rows = [...sentBonuses, ...rows];
    }
    if (type === 'withdraw') {
      const requests = window.demoWithdrawals.list()
        .map(({id, at, method, value, status}) => datedRow(at, today, method, value, status, id));
      rows = [...requests, ...rows];
    }
    if (type === 'rebate') {
      const first = (today.getUTCDay() + 6) % 7 + 1;
      const amounts = rows;
      rows = [
        ...amounts.slice(0, first).map((amount, offset) => [offset,'00:00:00','全站',amount,'已派發']),
        ...amounts.map((amount, index) => [first + 6 - index,'00:00:00','全站',amount,'已派發'])
      ];
    }
    const filtered = rows.filter(([offset]) => matchesPeriod(offset, today));
    const perPage = type === 'rebate' ? 7 : pageSize;
    const pages = Math.max(1, Math.ceil(filtered.length / perPage));
    page = Math.min(pages, Math.max(1, page));
    const visible = filtered.slice((page - 1) * perPage, page * perPage);

    heading.replaceChildren();
    const headerRow = heading.insertRow();
    for (const label of columns) {
      const cell = document.createElement('th');
      cell.scope = 'col';
      cell.textContent = label;
      headerRow.append(cell);
    }
    body.replaceChildren();
    for (const [offset, time, ...values] of visible) {
      const day = new Date(+today - offset * dayMs).toISOString().slice(0,10);
      const requestId = type === 'withdraw' ? values.pop() : null;
      values.splice(date, 0, day);
      const row = body.insertRow();
      values.forEach((value, index) => {
        const cell = row.insertCell();
        cell.textContent = money.includes(index) ? numbers.format(value) : value;
        if (index === date && time) {
          const clock = document.createElement('span');
          clock.className = 'records-clock';
          clock.textContent = time;
          cell.append(clock);
        }
        if (['成功','派發','已派發','完成'].includes(value) || (select.value === 'game' && index === sum && value > 0)) cell.classList.add('records-positive');
        if (select.value === 'game' && index === sum && value < 0) cell.classList.add('records-negative');
      });
      if (type === 'withdraw') {
        const actionCell = row.insertCell();
        const status = values[3];
        if (requestId && withdrawalActions[status]) {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'outline-gold withdrawal-demo-action';
          button.textContent = withdrawalActions[status];
          button.addEventListener('click', () => {
            window.demoWithdrawals.advance(requestId, status);
            // Rendering replaces rows, so find the updated row by its request ID.
            const updated = [...body.rows].find(item => item.dataset.requestId === requestId);
            (updated?.querySelector('button') ?? view.querySelector('h1')).focus();
          });
          row.dataset.requestId = requestId;
          actionCell.append(button);
        } else {
          actionCell.textContent = '—';
        }
      }
    }
    if (!visible.length) {
      const empty = body.insertRow().insertCell();
      empty.colSpan = columns.length;
      empty.className = 'records-empty';
      empty.textContent = '尚無資訊';
    }
    for (const [summary, entries] of [[subtotal, visible], [total, filtered]]) {
      summary.hidden = sum === undefined;
      if (summary.hidden) continue;
      const index = 2 + sum - Number(sum > date);
      const cents = entries.reduce((balance, row) => balance + Math.round(row[index] * 100), 0);
      summary.querySelector('strong').textContent = numbers.format(cents / 100);
    }
    count.textContent = '共 ' + filtered.length + ' 筆資料 · 第 ' + page + '/' + pages + ' 頁';
    previous.disabled = page === 1;
    next.disabled = page === pages;
  }

  select.addEventListener('change', () => { page = 1; render(); });
  for (const button of periods) button.addEventListener('click', () => {
    period = button.dataset.period;
    for (const option of periods) option.setAttribute('aria-pressed', String(option === button));
    page = 1;
    render();
  });
  for (const button of [previous,next]) button.addEventListener('click', () => {
    page += Number(button.dataset.step);
    render();
  });
  function openFromHash() {
    const [route, query] = location.hash.split('?');
    const type = new URLSearchParams(query).get('type');
    if (route !== '#game-records' || !Object.hasOwn(records, type) || (type === 'guild' && !isAgent)) return;
    select.value = type;
    periods[0].click();
  }
  window.addEventListener('hashchange', openFromHash);
  window.addEventListener('pageshow', render);
  window.addEventListener('demo-withdrawals-change', () => { if (select.value === 'withdraw') render(); });
  openFromHash();
  render();
})();
