(() => {
  const hot = document.getElementById('home-hot');
  const directory = document.querySelector('.catalog');
  const controls = [...document.querySelectorAll('.home-layout-switch button')];
  const upperCards = ['featured', 'recent', 'favorites', 'app'].map(id => document.getElementById(id));
  const rail = hot.querySelector('.home-hot-tabs');
  const header = document.querySelector('header.top');
  function updateStickyOffset() {
    const height = header.getBoundingClientRect().height;
    hot.style.setProperty('--home-hot-sticky-top', Math.ceil(height) + 'px');
  }
  if (header) {
    updateStickyOffset();
    const headerObserver = new ResizeObserver(updateStickyOffset);
    headerObserver.observe(header);
  }
  const art = hot.querySelector('.home-hot-art');
  const title = hot.querySelector('h2');
  const summary = hot.querySelector('p');
  const providers = hot.querySelector('.home-hot-providers');
  const descriptions = [
    ['真人視訊', '探索百家樂及各家真人遊戲館。'],
    ['電子遊藝', '探索各式老虎機與主題遊戲。'],
    ['彩票遊戲', '瀏覽各館的彩種與玩法。'],
    ['棋牌遊戲', '探索麻將、撲克等棋牌玩法。'],
    ['體育遊戲', '瀏覽各家體育遊戲館。'],
    ['捕魚遊戲', '探索海底主題與各家捕魚遊戲館。']
  ];
  const desktop = matchMedia('(min-width:900px)');
  function layout(mode) {
    const classic = mode === 'classic' && !desktop.matches;
    hot.hidden = classic;
    directory.hidden = !classic;
    upperCards.forEach(section => { if (section) section.classList.toggle('home-classic-hidden', classic); });
    controls.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.layout === mode)));
    window.dispatchEvent(new Event('resize'));
  }
  function selectCategory(index) {
    for (const [position, tab] of [...rail.children].entries()) {
      tab.setAttribute('aria-pressed', String(position === index));
    }
    art.src = 'assets/home-layouts/' + index + '.webp';
    [title.textContent, summary.textContent] = descriptions[index];
    providers.replaceChildren();
    for (const card of directory.querySelectorAll('#catalog-' + index + ' .catalog-card')) {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', card.dataset.entry);
      const logo = card.querySelector('strong img');
      if (logo) button.append(logo.cloneNode());
      if (card.dataset.entry === 'BOMB 真人百家') button.classList.add('provider-baccarat');
      if (card.dataset.entry === 'BOMB 柏青 SLOT') button.classList.add('provider-pachinko');
      const label = document.createElement('span');
      label.textContent = card.dataset.entry;
      button.append(label);
      button.addEventListener('click', () => card.querySelector('footer button').click());
      providers.append(button);
    }
  }
  for (const [index, [name]] of categoryGroups.entries()) {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.textContent = name;
    tab.addEventListener('click', () => selectCategory(index));
    rail.append(tab);
  }
  controls.forEach(button => button.addEventListener('click', () => layout(button.dataset.layout)));
  desktop.addEventListener('change', () => layout('hot'));
  selectCategory(0);
  layout('hot');
})();
