(() => {
  const profile = document.querySelector('.personal-desktop-profile');
  const tabs = profile.querySelectorAll('[data-profile-tab]');
  function selectTab(selected) {
    for (const tab of tabs) {
      const active = tab === selected;
      tab.setAttribute('aria-pressed', String(active));
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
    }
  }
  for (const tab of tabs) tab.addEventListener('click', () => selectTab(tab));
  document.querySelector('.deposit-side [data-deposit-view="personal"]').addEventListener('click', () => selectTab(tabs[0]));
  function selectTabFromHash() {
    const [route, query] = location.hash.split('?');
    if (route !== '#personal-center') return;
    const requested = new URLSearchParams(query).get('tab');
    selectTab([...tabs].find(tab => tab.dataset.profileTab === requested) ?? tabs[0]);
  }
  document.querySelector('#memberMenu a[href$="?tab=details"]').addEventListener('click', () => {
    if (location.hash === '#personal-center?tab=details') selectTabFromHash();
  });
  window.addEventListener('hashchange', selectTabFromHash);
  selectTabFromHash();

  const {levels, groups, invitationOnly, rules, withdrawalTurnoverProgress} = vipProgram;
  const textElement = (tag, text) => Object.assign(document.createElement(tag), {textContent:text});
  const {total, vip2Threshold} = withdrawalTurnoverProgress;
  const money = new Intl.NumberFormat('zh-TW');
  document.getElementById('profile-withdrawal-turnover').textContent = '$' + money.format(total);
  document.getElementById('profile-withdrawal-turnover-remaining').textContent = vip2Threshold === null
    ? '待確認'
    : '$' + money.format(Math.max(0, vip2Threshold - total));

  const benefits = ['升級禮金','每週好運紅包','介紹禮金','生日禮金','免費提領','每日提領金額上限'];
  const rows = groups.flatMap(group => group.rows);
  for (const [id, index] of [['profile-current-benefits',0], ['profile-next-benefits',1]]) {
    const list = document.getElementById(id);
    for (const label of benefits) {
      const benefitName = label === '免費提領' ? '每日免費提領次數' : label;
      const row = rows.find(entry => entry[0].split('（')[0] === benefitName);
      const value = row?.[index + 1];
      if ((!value || value === '—') && label !== '免費提領') continue;
      const item = document.createElement('div');
      item.append(textElement('dt',label),textElement('dd',value && value !== '—' ? (label === '免費提領' ? value.replace(/\s*次$/, ' 次') : value) : '待確認'));
      list.append(item);
    }
  }

  const table = profile.querySelector('.vip-comparison');
  for (const level of levels) {
    const heading = textElement('th', level);
    heading.scope = 'col';
    table.tHead.rows[0].append(heading);
  }
  {
    for (const group of groups) {
      const body = table.createTBody();
      const title = textElement('th',group.title);
      title.colSpan = levels.length + 1;
      title.scope = 'rowgroup';
      body.insertRow().append(title);
      for (const [label,...values] of group.rows) {
        const row = body.insertRow();
        const name = textElement('th',label);
        name.scope = 'row';
        row.append(name);
        for (const level of levels) {
          row.append(textElement('td', invitationOnly.includes(level) ? '邀請制' : values[levels.indexOf(level)] ?? '—'));
        }
      }
    }
  }
  for (const [title, description] of rules) {
    const item = document.createElement('li');
    item.append(textElement('strong',title),textElement('p',description));
    document.querySelector('#vip-rule-list').append(item);
  }
  const editButton = document.querySelector('#profile-edit');
  const editForm = document.querySelector('#profile-edit-form');
  const editControls = editForm.querySelector('.profile-edit-actions');
  const message = document.querySelector('#profile-edit-status');
  const fields = [...editForm.querySelectorAll('input[name]')];
  const storageKey = 'bomb-demo-profile-details-demo001';
  let details = {name: '示範會員'};
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && typeof saved === 'object') details = {...details, ...saved};
  } catch { /* Use the demo information when storage is unavailable. */ }
  editForm.elements.birthday.max = new Intl.DateTimeFormat('sv-SE', {
    timeZone:'Asia/Taipei', dateStyle:'short'
  }).format();

  function renderDetails(editing) {
    editButton.hidden = editing;
    editControls.hidden = !editing;
    for (const field of fields) {
      const display = field.previousElementSibling;
      display.hidden = editing;
      field.hidden = !editing;
      field.disabled = !editing;
      field.value = details[field.name] ?? '';
      display.textContent = field.value || (['name','birthday','phone','email'].includes(field.name) ? '未填寫' : '未綁定');
    }
  }

  editButton.addEventListener('click', () => {
    message.hidden = true;
    renderDetails(true);
    fields[0].focus();
  });
  document.querySelector('#profile-edit-cancel').addEventListener('click', () => {
    renderDetails(false);
    editButton.focus();
  });
  editForm.addEventListener('submit', event => {
    event.preventDefault();
    details = Object.fromEntries(fields.map(field => [field.name, field.value.trim()]));
    let feedback = '資料已儲存在目前瀏覽器。';
    try { localStorage.setItem(storageKey, JSON.stringify(details)); }
    catch { feedback = '已更新本頁資料。關閉頁面後可能無法保留。'; }
    renderDetails(false);
    message.textContent = feedback;
    message.hidden = false;
    editButton.focus();
  });
  renderDetails(false);
})();
