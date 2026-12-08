(() => {
  const referral = typeof bombPromotion === 'undefined' ? null : bombPromotion.registrationReferral();
  const dialog = document.createElement('dialog');
  dialog.className = 'demo-auth';
  dialog.setAttribute('aria-labelledby', 'demo-auth-title');

  const verificationFields = id => `
    <label>手機號碼<span class="auth-phone"><span aria-hidden="true">+886</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel-national" pattern="0?9[0-9]{8}" placeholder="09XXXXXXXX" required></span></label>
    <button type="button" class="auth-text auth-send">發送驗證碼</button>
    <p class="auth-code" role="status" hidden></p>
    <label for="${id}-code">電話驗證碼<input id="${id}-code" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" required></label>`;

  dialog.innerHTML = `
    <header class="auth-masthead">
      <div class="auth-brand" aria-label="ABOMB">ABOMB</div>
      <h2 id="demo-auth-title">會員登入</h2>
      <button type="button" class="auth-close" aria-label="關閉">×</button>
    </header>
    <div class="auth-tabs" role="tablist" aria-label="會員入口">
      <button type="button" role="tab" id="auth-login-tab" data-auth-tab="login" aria-controls="auth-login">登入</button>
      <button type="button" role="tab" id="auth-register-tab" data-auth-tab="register" aria-controls="auth-register">註冊</button>
    </div>
    <p class="auth-note">原型試用，請輸入測試資料。</p>
    <section id="auth-login" role="tabpanel" aria-labelledby="auth-login-tab">
      <form autocomplete="off">
        <label>帳號<input name="account" autocomplete="off" required placeholder="請輸入帳號"></label>
        <label>密碼<input name="password" type="password" autocomplete="off" required placeholder="請輸入密碼"></label>
        <div class="auth-options"><label><input name="remember" type="checkbox">記住密碼</label><button type="button" class="auth-text" data-auth-tab="reset">忘記密碼</button></div>
        <button class="goldbtn auth-submit" type="submit">登入</button>
      </form>
    </section>
    <section id="auth-register" role="tabpanel" aria-labelledby="auth-register-tab" hidden>
      <form autocomplete="off">
        <div class="auth-dealer"><span id="auth-referral-label">經銷商</span><p id="auth-referral-code" class="static-code" aria-labelledby="auth-referral-label"></p><small id="auth-referral-note"></small></div>
        <div class="auth-register-verification">${verificationFields('register')}</div>
        <label>帳號<input name="account" required placeholder="請輸入帳號"></label>
        <label>密碼<input name="password" type="password" minlength="8" required placeholder="至少 8 個字元"></label>
        <label>確認密碼<input name="confirm" type="password" required placeholder="請再次輸入密碼"></label>
        <label>暱稱<input name="nickname" type="text" autocomplete="nickname" placeholder="最多 5 個中文字或英文字母" required></label>
        <label>LINE<input name="line" required placeholder="請輸入 LINE ID"></label>
        <label class="auth-consent"><input type="checkbox" name="consent" required><span>我已符合法定年齡並同意相關的 <a href="company.html#terms" target="_blank" rel="noopener">使用條款</a> 和 <a href="company.html#privacy" target="_blank" rel="noopener">隱私政策</a></span></label>
        <button class="goldbtn auth-submit" type="submit">註冊</button>
      </form>
    </section>
    <section id="auth-reset" aria-label="忘記密碼" hidden>
      <button type="button" class="auth-text auth-back" data-auth-tab="login" aria-label="返回登入">返回</button>
      <form autocomplete="off">
        ${verificationFields('reset')}
        <label>新密碼<input name="password" type="password" minlength="8" required placeholder="至少 8 個字元"></label>
        <label>確認新密碼<input name="confirm" type="password" required placeholder="請再次輸入新密碼"></label>
        <button type="submit" class="goldbtn auth-submit">送出</button>
      </form>
    </section>
    <p class="auth-feedback" role="status" hidden></p>`;
  document.body.append(dialog);
  const title = dialog.querySelector('h2');
  const tabs = [...dialog.querySelectorAll('[role="tab"]')];
  const panels = [...dialog.querySelectorAll('section')];
  const referralField = dialog.querySelector('#auth-referral-code');
  const referralNote = dialog.querySelector('#auth-referral-note');
  if (referral?.valid) {
    dialog.querySelector('#auth-referral-label').textContent = ({guild: '公會推薦碼', friend: '好友推薦碼', official: '經銷商'})[referral.type];
    referralField.textContent = referral.code;
    referralNote.hidden = referral.type === 'official';
    referralNote.textContent = '已從分享連結帶入，無法修改。';
  } else if (referral) {
    referralNote.textContent = '推薦連結無效或已失效，請向分享者索取新連結。';
  }

  const feedback = dialog.querySelector('.auth-feedback');

  function select(key, focus = true) {
    const reset = key === 'reset';
    title.textContent = reset ? '忘記密碼' : key === 'register' ? '會員註冊' : '會員登入';
    dialog.querySelector('.auth-tabs').hidden = reset;
    feedback.hidden = true;
    for (const tab of tabs) {
      const active = tab.dataset.authTab === key;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    }
    for (const panel of panels) {
      panel.hidden = panel.id !== 'auth-' + key;
      if (!panel.hidden && focus) panel.querySelector('input').focus();
    }
  }

  function notify(message) {
    feedback.textContent = message;
    feedback.hidden = false;
  }

  dialog.addEventListener('click', event => {
    if (event.target === dialog || event.target.closest('.auth-close')) dialog.close();
    const control = event.target.closest('[data-auth-tab]');
    if (control) {
      select(control.dataset.authTab, control.getAttribute('role') !== 'tab');
      if (control.getAttribute('role') === 'tab') control.focus();
    }
  });

  dialog.querySelector('.auth-tabs').addEventListener('keydown', event => {
    if (!['ArrowRight','ArrowLeft','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs[1] : tabs.find(tab => tab !== document.activeElement);
    select(next.dataset.authTab, false);
    next.focus();
  });

  dialog.addEventListener('close', () => {
    for (const form of dialog.querySelectorAll('form')) {
      form.reset();
      form.elements.remember?.dispatchEvent(new Event('change'));
    }
    for (const hint of dialog.querySelectorAll('.auth-code')) hint.hidden = true;
  });

  for (const form of dialog.querySelectorAll('form')) {
    const {phone, code, password, confirm, remember} = form.elements;
    const hint = form.querySelector('.auth-code');
    if (phone) {
      phone.addEventListener('input', () => { hint.hidden = true; });
      form.querySelector('.auth-send').addEventListener('click', () => {
        if (!phone.reportValidity()) return;
        code.value = '';
        hint.textContent = '示範驗證碼：123456（未發送簡訊）';
        hint.hidden = false;
        feedback.hidden = true;
        code.focus();
      });
    }
    if (remember) {
      remember.addEventListener('change', () => {
        form.autocomplete = remember.checked ? 'on' : 'off';
        form.elements.account.autocomplete = remember.checked ? 'username' : 'off';
        password.autocomplete = remember.checked ? 'current-password' : 'off';
      });
    }
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (phone && (hint.hidden || code.value !== '123456')) {
        notify('請先取得並輸入正確的示範驗證碼。');
        code.focus();
        return;
      }
      if (confirm && confirm.value !== password.value) {
        notify('兩次輸入的密碼不一致。');
        confirm.focus();
        return;
      }
      if (form.closest('#auth-login')) {
        demoMember.login();
        return;
      }
      const registered = Boolean(form.closest('#auth-register'));
      if (registered) {
        const nickname = form.elements.nickname;
        const issue = demoMember.nicknameError(nickname.value);
        if (issue) { notify(issue); nickname.focus(); return; }
      }
      const currentReferral = registered && referral ? bombPromotion.registrationReferral() : null;
      if (currentReferral && !currentReferral.valid) {
        notify('推薦連結無效或已失效，請向分享者索取新連結。');
        return;
      }
      form.reset();
      hint.hidden = true;
      select('login');
      notify(registered ? (currentReferral
        ? '已完成示範註冊，推薦碼：' + currentReferral.code + '。'
        : '已完成示範註冊，可直接試用登入。') : '已完成示範重設。可使用測試資料試用登入。');
    });
  }

  window.openDemoAuth = (mode) => {
    if (dialog.open) return;
    const initial = mode ?? (referral && referral.type !== 'official' ? 'register' : 'login');
    select(initial, false);
    dialog.showModal();
    dialog.querySelector('#auth-' + initial + ' input').focus();
  };
  if (referral && referral.type !== 'official' && (location.pathname.endsWith('/') || location.pathname.endsWith('/index.html'))) window.openDemoAuth();
})();
