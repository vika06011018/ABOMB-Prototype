(() => {
  const actions = document.querySelector('#floatActions');
  const floating = actions?.closest('.floating');
  const helpButton = actions?.querySelector('[data-action="help"]');
  if (!floating || !helpButton) return;

  // Set data-support-partner on <html> for another partner and add its QR image paths here.
  const supportQrByPartner = {
    bomb: {
      line: 'assets/support/support-line-demo.png',
      telegram: 'assets/support/support-telegram-demo.png',
      demo: true // Set to false when both images are replaced with official support codes.
    }
  };
  const partner = document.documentElement.dataset.supportPartner || 'bomb';
  const supportQr = Object.hasOwn(supportQrByPartner, partner) ? supportQrByPartner[partner] : {};
  const channelNames = { line: '官方 LINE', telegram: 'Telegram' };
  const desktop = matchMedia('(min-width:900px)');
  const toggle = floating.querySelector('#floatToggle');

  const panel = document.createElement('section');
  panel.id = 'bombQuickPanel';
  panel.hidden = true;
  panel.setAttribute('aria-labelledby', 'support-panel-title');
  panel.innerHTML = `
    <button class="bqp-close" type="button" aria-label="關閉客服中心">×</button>
    <div class="bqp-head">
      <span class="bqp-icon" aria-hidden="true">♧</span>
      <div><div class="bqp-title" id="support-panel-title">客服中心</div>
        <div class="bqp-sub">選擇聯絡方式，查看合作商客服 QR Code。</div></div>
    </div>
    <div class="bqp-items">
      <button type="button" class="bqp-item" data-support-channel="line" aria-haspopup="dialog">
        <span class="bqp-rowtext"><strong>官方 LINE</strong><small>查看客服 QR Code</small></span>
        <span class="bqp-chevron" aria-hidden="true">›</span>
      </button>
      <button type="button" class="bqp-item" data-support-channel="telegram" aria-haspopup="dialog">
        <span class="bqp-rowtext"><strong>Telegram</strong><small>查看客服 QR Code</small></span>
        <span class="bqp-chevron" aria-hidden="true">›</span>
      </button>
    </div>`;
  panel.querySelector('.bqp-icon').innerHTML = helpButton.querySelector('svg')?.outerHTML || '♧';

  const qrDialog = document.createElement('dialog');
  qrDialog.className = 'support-qr-dialog';
  qrDialog.setAttribute('aria-labelledby', 'support-qr-title');
  qrDialog.innerHTML = `
    <h2 id="support-qr-title"></h2>
    <img class="support-qr-image" width="224" height="224" hidden>
    <p class="support-qr-status" role="status"></p>
    <form method="dialog"><button type="submit" class="goldbtn">關閉</button></form>`;
  document.body.append(panel, qrDialog);
  helpButton.setAttribute('aria-controls', panel.id);
  helpButton.setAttribute('aria-expanded', 'false');

  const qrImage = qrDialog.querySelector('img');
  const qrStatus = qrDialog.querySelector('.support-qr-status');
  qrImage.addEventListener('error', () => {
    qrImage.hidden = true;
    qrStatus.textContent = '客服 QR Code 暫時無法載入。';
  });

  function place() {
    if (panel.hidden) return;
    const rect = floating.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = panel;
    const gap = 12;
    const left = rect.left < innerWidth / 2 ? rect.right + gap : rect.left - width - gap;
    panel.style.left = Math.max(gap, Math.min(innerWidth - width - gap, left)) + 'px';
    panel.style.top = Math.max(gap, Math.min(innerHeight - height - gap, rect.top + (rect.height - height) / 2)) + 'px';
  }

  function closePanel(restoreFocus = false) {
    if (qrDialog.open) qrDialog.close();
    panel.hidden = true;
    helpButton.setAttribute('aria-expanded', 'false');
    if (restoreFocus) helpButton.focus();
  }

  function togglePanel() {
    if (!panel.hidden) {
      closePanel();
      return;
    }
    panel.hidden = false;
    helpButton.setAttribute('aria-expanded', 'true');
    place();
    panel.querySelector('[data-support-channel]').focus();
  }

  panel.addEventListener('click', event => {
    const channel = event.target.closest('[data-support-channel]')?.dataset.supportChannel;
    if (!channel) return;
    const label = channelNames[channel] + ' 客服 QR Code';
    const source = supportQr[channel];
    qrDialog.querySelector('h2').textContent = label;
    qrImage.alt = label;
    qrImage.hidden = !source;
    if (!source) qrStatus.textContent = '此合作商尚未設定此聯絡方式的客服 QR Code。';
    else if (supportQr.demo) qrStatus.textContent = '示範用 QR Code，掃描只會顯示測試文字。';
    else qrStatus.textContent = '請使用手機掃描，聯絡合作商客服。';
    if (source) qrImage.src = source;
    else qrImage.removeAttribute('src');
    qrDialog.showModal();
  });

  panel.querySelector('.bqp-close').addEventListener('click', () => closePanel(true));
  toggle?.addEventListener('click', () => closePanel());
  document.addEventListener('pointerdown', event => {
    if (!panel.hidden && !qrDialog.open && !event.target.closest('#bombQuickPanel,.floating')) closePanel();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.defaultPrevented && !panel.hidden && !qrDialog.open) {
      closePanel(true);
    }
  });
  desktop.addEventListener('change', () => {
    if (!desktop.matches) closePanel();
  });
  window.addEventListener('resize', place);
  window.addEventListener('scroll', place, { passive: true });
  new MutationObserver(place).observe(floating, { attributes: true, attributeFilter: ['style', 'class'] });

  actions.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    const action = button?.dataset.action;
    if (!['help', 'promo', 'referral-direct'].includes(action)) return;
    event.preventDefault();
    event.stopPropagation();

    if (action === 'help') {
      if (desktop.matches) togglePanel();
      return;
    }
    if (toggle && !actions.hidden) toggle.click();
    if (action === 'referral-direct') demoMember.openReferral();
    else if (!location.pathname.endsWith('/promotions.html')) demoMember.navigate('promotions.html');
  });
})();
