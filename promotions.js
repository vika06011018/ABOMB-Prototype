(() => {
  const list = document.querySelector('.promo-list');
  const items = [...list.querySelectorAll('details')];
  const config = window.bombPromotionConfig;
  for (const item of items) {
    const campaign = config?.[item.dataset.promoId];
    const period = item.querySelector('.promo-period');
    period.textContent = '活動時間 ' + (campaign?.period || '待公告');
    period.hidden = false;

    item.addEventListener('toggle', () => {
      if (!item.open) return;
      for (const sibling of items) if (sibling !== item) sibling.open = false;
    });
    if (item.dataset.promoId === "referral") continue;
    const action = campaign?.action;
    const needsSupport = action?.mode === 'support';
    const label = action?.label || (needsSupport ? '聯繫客服申請' : '申請活動');
    const destination = action?.url && URL.canParse(action.url, location.href)
      ? new URL(action.url, location.href) : null;
    const isLiveLink = destination && ['https:', 'http:'].includes(destination.protocol);
    const control = document.createElement(isLiveLink ? 'a' : 'button');
    control.className = 'goldbtn';
    control.textContent = label;
    if (isLiveLink) {
      control.href = destination.href;
    } else {
      control.type = 'button';
      if (needsSupport) {
        control.dataset.action = 'help';
      } else {
        control.addEventListener('click', () => {
          const title = item.querySelector('h2').textContent;
          showModal(label, title + '為原型示範活動。正式申請服務尚未開放。');
        });
      }
    }
    item.querySelector('.promo-actions').append(control);


  }
  const filters = [...document.querySelectorAll('.promo-filters button')];
  const select = document.querySelector('#promo-category');

  function filterBy(category) {
    select.value = category;
    for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.filter === category));
    for (const item of items) {
      item.hidden = category !== 'all' && item.dataset.promoCategory !== category;
      if (item.hidden) item.open = false;
    }
  }

  for (const button of filters) button.addEventListener('click', () => filterBy(button.dataset.filter));
  select.addEventListener('change', () => filterBy(select.value));

  function openLinkedCampaign() {
    const category = location.hash.slice(1);
    if (['featured', 'vip'].includes(category)) {
      filterBy(category);
      return;
    }
    if (location.hash !== '#refer-friend') return;
    filterBy('all');
    const campaign = document.getElementById('refer-friend');
    campaign.open = true;
    requestAnimationFrame(() => campaign.scrollIntoView({block: 'start'}));
  }
  window.addEventListener('hashchange', openLinkedCampaign);
  openLinkedCampaign();
})();
