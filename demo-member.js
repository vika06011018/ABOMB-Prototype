const demoMember = (() => {
  const stateKey = 'bomb-demo-member-state';
  const walletStorage = Object.freeze({
    balances: 'bomb-demo-room-balances',
    withdrawals: 'bomb-demo-withdraw-quota-demo001',
    legacyGuildRecords: 'bomb-demo-guild-point-records-v1'
  });
  const query = new URLSearchParams(location.search);
  const filePreview = location.protocol === 'file:';
  let afterLogin = 'index.html';
  const accountRoute = location.pathname.endsWith('/deposit.html');
  const memberActions = new Set(['deposit', 'withdraw', 'transfer', 'personal', 'member', 'notifications']);

  function readGuestState() {
    const mode = query.get('member');
    if (mode === 'guest' || mode === 'demo') return mode === 'guest';
    if (filePreview) return true;
    try { return localStorage.getItem(stateKey) !== 'demo'; }
    catch { return true; }
  }

  function previewUrl(href, guest) {
    const url = new URL(href, location.href);
    url.searchParams.set('member', guest ? 'guest' : 'demo');
    return url.href;
  }

  function setGuest(isGuest) {
    try {
      if (!isGuest) {
        // Start a fresh demo wallet on login, including its session transactions.
        for (const key of Object.values(walletStorage)) localStorage.removeItem(key);
      }
      localStorage.setItem(stateKey, isGuest ? 'guest' : 'demo');
    } catch {}
    location.assign(previewUrl(isGuest ? 'index.html' : afterLogin, isGuest));
  }

  function render() {
    const guest = readGuestState();
    if (guest && accountRoute) {
      location.replace(previewUrl('index.html', true));
      return;
    }
    document.documentElement.classList.toggle('demo-guest', guest);
  }

  document.addEventListener('click', event => {
    const guest = readGuestState();
    const control = event.target.closest('[data-action], a[href]');
    if (!control) return;
    if (guest && (memberActions.has(control.dataset.action) || (control.matches('a') && new URL(control.href).pathname.endsWith('/deposit.html')))) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const routes = {deposit:'#deposit-title',withdraw:'#withdraw',transfer:'#transfer',personal:'#personal-center',notifications:'#announcements'};
      const route = control.matches('a') ? new URL(control.href).hash : routes[control.dataset.action];
      afterLogin = route ? 'deposit.html' + route : 'index.html';
      const currentDialog = control.closest('dialog[open]');
      currentDialog?.close();
      window.openDemoAuth?.();
      return;
    }

    // Local files can have separate storage buckets, so carry the state between preview pages.
    if (!filePreview) return;
    if (control.matches('a') && control.protocol === 'file:' && new URL(control.href).pathname.endsWith('.html')) {
      control.href = previewUrl(control.href, guest);
    }
  }, true);

  window.addEventListener('pageshow', render);
  render();
  return {
    isGuest: readGuestState,
    walletStorage,
    openAuth(mode) { afterLogin = 'index.html'; window.openDemoAuth?.(mode); },
    nicknameError(name) {
      if (!/^[\p{Script=Han}A-Za-z]{1,5}$/u.test(name)) return '暱稱限 1 至 5 個中文字或英文字母。';
      if (/(幹你|幹恁|幹林|操你|操他|他媽|你媽|媽的|白痴|白癡|智障|雞掰|機掰|三小|靠北|靠杯|靠腰|賤人|婊子|垃圾|fuck|fuk|shit|bitch|cunt|dick|whore|slut)/iu.test(name)) return '暱稱含有不當詞語，請修改。';
      return '';
    },
    login: () => setGuest(false),
    openReferral() {
      if (!readGuestState()) {
        location.assign(filePreview ? previewUrl('deposit.html#referral', false) : 'deposit.html#referral');
        return;
      }
      afterLogin = 'deposit.html#referral';
      window.openDemoAuth?.();
    },
    logout: () => setGuest(true),
    navigate(href) {
      location.assign(filePreview ? previewUrl(href, readGuestState()) : href);
    },
  };
})();
