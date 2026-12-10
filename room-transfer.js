const roomTransfer = (() => {
  const {balances: key, withdrawals: withdrawalKey} = demoMember.walletStorage;
  let previewWithdrawals = [];
  const format = new Intl.NumberFormat('zh-TW');
  const cents = points => Math.round(points * 100);
  const validPoints = points => Number.isFinite(points) && Number.isSafeInteger(cents(points)) && Math.abs(points - cents(points) / 100) < 1e-8;
  const initial = { wallet: 1000000, rooms: {} };
  let fallback = initial;
  let localWalletOnly = false;
  function readStoredWallet() {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      if (value === null) return localWalletOnly ? fallback : initial;
      if (validPoints(value?.wallet) && value.wallet >= 0 && value.rooms &&
          Object.values(value.rooms).every(points => validPoints(points) && points >= 0)) return value;
    } catch {}
    return fallback;
  }
  // A submitted withdrawal is the debit record, so persisting the request also
  // reserves its points. The wallet's stored value excludes withdrawal debits.
  function withdrawnPoints() {
    const saved = readPreference(withdrawalKey, {}, value => Array.isArray(value?.requests));
    return [...(saved.requests ?? []), ...previewWithdrawals].reduce((sum, request) => {
      const value = request?.value;
      return !request?.sample && validPoints(value) && value > 0 ? sum + cents(value) : sum;
    }, 0) / 100;
  }

  function read() {
    const stored = readStoredWallet();
    return {...stored, wallet:(cents(stored.wallet) - cents(withdrawnPoints())) / 100};
  }

  function walletForStorage(state) {
    return {...state, wallet:(cents(state.wallet) + cents(withdrawnPoints())) / 100};
  }

  const pointsAt = (state, room) => Object.hasOwn(state.rooms, room) ? state.rooms[room] : 0;
  function save(state) {
    fallback = walletForStorage(state);
    try {
      localStorage.setItem(key, JSON.stringify(fallback));
      localWalletOnly = false;
    } catch { localWalletOnly = true; }
    window.dispatchEvent(new Event('bomb-room-balances'));
  }

  const dialog = document.createElement('dialog');
  dialog.className = 'room-transfer';
  dialog.setAttribute('aria-labelledby', 'room-transfer-title');
  dialog.innerHTML = `
    <header><h2 id="room-transfer-title"></h2><button type="button" data-close aria-label="關閉">×</button></header>
    <form>
      <div class="room-transfer-direction">
        <div>轉出<strong data-from></strong><output data-available></output></div>
        <span aria-hidden="true">→</span>
        <div>轉入<strong data-to></strong><output data-destination></output></div>
      </div>
      <div class="room-transfer-amount">
        <input type="text" inputmode="decimal" aria-label="轉點金額" placeholder="請輸入轉帳金額">
        <button type="button" data-all>全額轉點</button>
      </div>
      <p role="status" data-status></p>
      <footer><button type="submit" data-confirm>確認轉點</button><button type="button" data-enter>進入遊戲</button></footer>
      <button type="button" data-favorite hidden></button>
    </form>`;
  document.body.append(dialog);
  const field = selector => dialog.querySelector(selector);
  const input = field('input');
  const status = field('[data-status]');
  let room, isReturn, favorite;

  function update() {
    const state = read();
    const balance = pointsAt(state, room);
    field('[data-available]').textContent = format.format(isReturn ? balance : state.wallet);
    field('[data-destination]').textContent = format.format(isReturn ? state.wallet : balance);
  }

  function open(name, returning = false, favoriteAction) {
    room = name;
    isReturn = returning;
    favorite = favoriteAction;
    field('h2').textContent = returning ? '轉回主錢包' : '快速轉點';
    field('[data-from]').textContent = returning ? room : '主錢包';
    field('[data-to]').textContent = returning ? '主錢包' : room;
    field('[data-enter]').hidden = returning;
    field('[data-favorite]').hidden = !favorite;
    field('[data-favorite]').textContent = favorite?.label ?? '';
    status.textContent = '';
    input.value = '';
    update();
    if (!dialog.open) dialog.showModal();
    input.focus();
  }

  field('[data-close]').addEventListener('click', () => dialog.close());
  field('[data-all]').addEventListener('click', () => {
    const state = read();
    input.value = format.format(isReturn ? pointsAt(state, room) : state.wallet);
    status.textContent = '';
  });
  input.addEventListener('input', () => { status.textContent = ''; });
  function showEntryPreview(message = '') {
    dialog.close();
    window.dispatchEvent(new CustomEvent('bomb-game-entry', {detail:room}));
    showModal(room, message + '遊戲入口預覽，正式遊戲房網址待提供。');
  }

  field('[data-enter]').addEventListener('click', () => {
    if (input.value.trim()) {
      field('form').requestSubmit();
      return;
    }
    if (pointsAt(read(), room) > 0) {
      showEntryPreview();
      return;
    }
    status.textContent = '請先輸入要轉入遊戲房的點數。';
    input.focus();
  });
  field('[data-favorite]').addEventListener('click', () => favorite?.run());
  field('form').addEventListener('submit', event => {
    event.preventDefault();
    const raw = input.value.replaceAll(',', '').trim();
    const amount = Number(raw);
    if (!/^\d+(\.\d{1,2})?$/.test(raw)) {
      status.textContent = '請輸入大於 0、至多兩位小數的點數。';
      return;
    }
    const error = move(isReturn ? room : '', isReturn ? '' : room, amount);
    if (error) {
      status.textContent = error;
      update();
      return;
    }
    input.value = '';
    update();
    const points = format.format(amount) + ' 點。';
    if (isReturn) status.textContent = '已轉回主錢包 ' + points;
    else showEntryPreview('已轉入 ' + points);
  });
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== withdrawalKey && event.key !== null) return;
    if (dialog.open) update();
    window.dispatchEvent(new Event('bomb-room-balances'));
  });
  function refreshWallet() {
    const label = '$ ' + read().wallet.toLocaleString('zh-TW', {minimumFractionDigits:2, maximumFractionDigits:2});
    for (const element of document.querySelectorAll('[data-room-wallet]')) {
      element.textContent = label;
    }
  }
  window.addEventListener('bomb-room-balances', refreshWallet);
  window.addEventListener('demo-withdrawals-change', () => {
    if (dialog.open) update();
    window.dispatchEvent(new Event('bomb-room-balances'));
  });
  window.addEventListener('pageshow', refreshWallet);
  refreshWallet();

  function move(from, to, amount) {
    if (from === to) return '轉出與轉入不可相同。';
    if (!validPoints(amount) || amount <= 0) return '請輸入大於 0、至多兩位小數的點數。';
    const state = read();
    const source = from ? pointsAt(state, from) : state.wallet;
    const destination = to ? pointsAt(state, to) : state.wallet;
    if (amount > source) return '可轉出的點數不足。';
    if (!validPoints(destination + amount)) return '轉入後的點數超過上限。';
    const next = {...state, rooms:{...state.rooms}};
    if (from) next.rooms[from] = (cents(source) - cents(amount)) / 100;
    else next.wallet = (cents(source) - cents(amount)) / 100;
    if (to) next.rooms[to] = (cents(destination) + cents(amount)) / 100;
    else next.wallet = (cents(destination) + cents(amount)) / 100;
    save(next);
  }

  function returnAll() {
    const state = read();
    const total = Object.values(state.rooms).reduce((sum, points) => sum + cents(points), 0) / 100;
    const wallet = (cents(state.wallet) + cents(total)) / 100;
    if (total && validPoints(wallet)) save({...state, wallet, rooms: {}});
    else if (total) return 0;
    return total;
  }
  return {
    open,
    withdrawalKey,
    setPreviewWithdrawals(requests) { previewWithdrawals = requests; },
    guildRecords: () => read().guildRecords ?? [],
    commitGuild(entries, delta) {
      const state = read();
      const wallet = (cents(state.wallet) + cents(delta)) / 100;
      if (wallet < 0) return '主錢包點數不足。';
      if (!validPoints(wallet)) return '主錢包點數超過上限。';
      const next = walletForStorage({...state, wallet, guildRecords: [...entries, ...(state.guildRecords ?? [])]});
      try { localStorage.setItem(key, JSON.stringify(next)); }
      catch { return '無法儲存錢包異動，請再試一次。'; }
      fallback = next;
      window.dispatchEvent(new Event('bomb-room-balances'));
    },
    wallet: () => read().wallet,
    balance: name => pointsAt(read(), name),
    activeRooms: () => Object.keys(read().rooms).filter(name => pointsAt(read(), name) > 0),
    move,
    returnAll,
    format: points => format.format(points)
  };
})();
