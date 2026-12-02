(() => {
  const sharing = document.querySelector('#guild-sharing');
  const link = document.querySelector('#guild-url');
  const code = document.querySelector('#guild-code');
  const status = document.querySelector('#guild-status');
  const canvas = document.querySelector('#guild-qr');
  const download = document.querySelector('#guild-download');
  const friendLink = document.querySelector('#ref-url');
  if (bombPromotion.friendEnabled) {
    friendLink.value = bombPromotion.inviteUrl('friend');
    const oldImage = document.querySelector('.ref-qr img');
    oldImage.src = renderPromotionQr(document.createElement('canvas'), friendLink.value);
    document.querySelector('.ref-qr a[download]').href = oldImage.src;
  }
  if (!bombPromotion.isAgent) return;

  function renderSharing() {
    const enabled = bombPromotion.guildEnabled();
    sharing.hidden = !enabled;
    status.textContent = enabled ? '' : '公會推廣已關閉，原有連結與 QR Code 已失效。';
    code.textContent = enabled ? bombPromotion.guildCode : '';
    link.value = enabled ? bombPromotion.inviteUrl('guild') : '';
    if (enabled) download.href = renderPromotionQr(canvas, link.value);
    else {
      download.removeAttribute('href');
      canvas.width = 0;
    }
  }
  window.addEventListener('pageshow', renderSharing);
  window.addEventListener('storage', event => {
    if (event.key === 'bomb-demo-promotion') renderSharing();
  });
  async function copyValue(field, label) {
    try {
      await navigator.clipboard.writeText(field.value ?? field.textContent);
      status.textContent = '已複製' + label + '。';
    } catch {
      if (field.select) { field.focus(); field.select(); }
      else {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(field);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      status.textContent = '已選取' + label + '，可手動複製。';
    }
  }
  const copy = () => copyValue(link, '公會推廣連結');
  document.querySelector('#guild-copy').addEventListener('click', copy);
  document.querySelector('#guild-copy-code').addEventListener('click', () => copyValue(code, '公會推廣碼'));
  document.querySelector('#guild-share').addEventListener('click', async () => {
    try {
      if (navigator.share) {
        await navigator.share({title:'BOMB 公會推廣',url:link.value});
        return;
      }
    } catch (error) { if (error.name === 'AbortError') return; }
    await copy();
  });
  document.querySelector('#guild-share-qr').addEventListener('click', async () => {
    try {
      const blob = await new Promise(resolve => canvas.toBlob(resolve,'image/png'));
      if (blob) {
        const file = new File([blob],'BOMB-公會推廣-QR.png',{type:'image/png'});
        if (navigator.canShare?.({files:[file]})) {
          await navigator.share({title:'BOMB 公會推廣',files:[file]});
          return;
        }
      }
    } catch (error) { if (error.name === 'AbortError') return; }
    if (!bombPromotion.guildEnabled()) return;
    download.click();
    status.textContent = '已下載 QR Code，可將圖片傳給好友。';
  });
  renderSharing();

})();
