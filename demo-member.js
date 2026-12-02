const demoMember = (() => {
  const stateKey = 'bomb-demo-member-state';
  const query = new URLSearchParams(location.search);
  const filePreview = location.protocol === 'file:';
  let afterLogin = 'index.html';
  const accountRoute = location.pathname.endsWith('/deposit.html');
  const memberActions = new Set(['deposit', 'withdraw', 'transfer', 'personal', 'member', 'notifications']);

  function readGuestState() {
    if (filePreview) return query.get('member') === 'guest';
    try {
      return query.get('member') === 'guest' || localStorage.getItem(stateKey) === 'guest';
    } catch {
      return query.get('member') === 'guest';
    }
  }

  function guestUrl(href) {
    const url = new URL(href, location.href);
    url.searchParams.set('member', 'guest');
    return url.href;
  }

  function setGuest(isGuest) {
    try {
      if (isGuest) localStorage.setItem(stateKey, 'guest');
      else localStorage.removeItem(stateKey);
    } catch { /* The URL carries the guest state when storage is unavailable. */ }
    location.assign(isGuest ? guestUrl('index.html') : afterLogin);
  }

  function render() {
    const guest = readGuestState();
    if (guest && accountRoute) {
      location.replace(guestUrl('index.html'));
      return;
    }

    document.documentElement.classList.toggle('demo-guest', guest);
    const header = document.querySelector('.top-actions');
    let login = header?.querySelector('.demo-login');
    if (guest && !accountRoute && header && !login) {
      login = document.createElement('button');
      login.type = 'button';
      login.className = 'outline-gold demo-login';
      login.textContent = '登入';
      login.addEventListener('click', () => { afterLogin = 'index.html'; window.openDemoAuth(); });
      header.prepend(login);
    }
    if (login) login.hidden = !guest;
  }

  document.addEventListener('click', event => {
    if (!readGuestState()) return;
    const control = event.target.closest('[data-action], a[href]');
    if (!control) return;
    if (memberActions.has(control.dataset.action) || (control.matches('a') && new URL(control.href).pathname.endsWith('/deposit.html'))) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const route = control.dataset.action === 'notifications' ? '#announcements' : control.matches('a') ? new URL(control.href).hash : '';
      afterLogin = ['#referral', '#announcements'].includes(route) ? 'deposit.html' + route : 'index.html';
      const currentDialog = control.closest('dialog[open]');
      currentDialog?.close();
      window.openDemoAuth?.();
      return;
    }

    // Local files can have separate storage buckets, so carry the state between preview pages.
    if (!filePreview) return;
    if (control.matches('a') && control.protocol === 'file:' && new URL(control.href).pathname.endsWith('.html')) {
      control.href = guestUrl(control.href);
    }
  }, true);

  window.addEventListener('pageshow', render);
  render();
  return {
    nicknameError(name) {
      if (!/^[\p{Script=Han}A-Za-z]{1,5}$/u.test(name)) return '暱稱限 1 至 5 個中文字或英文字母。';
      if (/(幹你|幹恁|幹林|操你|操他|他媽|你媽|媽的|白痴|白癡|智障|雞掰|機掰|三小|靠北|靠杯|靠腰|賤人|婊子|垃圾|fuck|fuk|shit|bitch|cunt|dick|whore|slut)/iu.test(name)) return '暱稱含有不當詞語，請修改。';
      return '';
    },
    login: () => setGuest(false),
    openReferral() {
      if (!readGuestState()) {
        location.assign('deposit.html#referral');
        return;
      }
      afterLogin = 'deposit.html#referral';
      window.openDemoAuth?.();
    },
    logout: () => setGuest(true),
    navigate(href) {
      location.assign(filePreview && readGuestState() ? guestUrl(href) : href);
    },
  };
})();
