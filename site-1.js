const originalFeaturedArt = {
  baccarat: "assets/desktop-exclusive-baccarat.webp"
};

'use strict';

const $ = (selector) => document.querySelector(selector);
const games = [
  ['baccarat', 'Bomb 真人百家', '今天 14:26', '視訊'],
  ['pachinko', '小丑2', '今天 12:03', '電子'],
  ['fish', '黃金捕魚', '昨天 22:37', '捕魚'],
  ['slots', '經典老虎機', '昨天 19:15', '電子'],
  ['sports', '足球', '昨天 16:40', '體育'],
  ['lottery', '六合彩', '01/10 23:06', '彩票'],
  ['mahjong', '正宗十六張麻將', '01/10 20:48', '棋牌'],
  ['poker', '德州撲克', '01/09 21:32', '棋牌'],
  ['shark', '電子捕魚', '01/09 18:17', '捕魚'],
  ['thor', '雷神之鎚', '', '電子'],
  ['seth', '戰神賽特', '', '電子']
].map(([id, name, time, category]) => ({id, name, time, category}));

function readPreference(key, fallback, validate) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return validate(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

function savePreference(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Private or file browsing may disable storage. */ }
}

const favoritesKey = 'bomb-demo-favorites-featured-six';
let favorites = [...new Set(readPreference(favoritesKey, [], Array.isArray))]
  .filter((id) => games.some((game) => game.id === id));

const roomFavoritesKey = 'bomb-preview-favorites';

function setFavorite(key, id, saved) {
  const current = readPreference(key, key === favoritesKey ? favorites : [], Array.isArray);
  const next = saved ? [id, ...current.filter(value => value !== id)] : current.filter(value => value !== id);
  if (key === favoritesKey) favorites = next;
  savePreference(key, next);
  window.dispatchEvent(new Event('bomb-favorites-change'));
}

function favoriteItems() {
  const storedRooms = readPreference(roomFavoritesKey, [], Array.isArray);
  const cards = new Map([...document.querySelectorAll('.catalog-card[data-entry]')]
    .map(card => [card.dataset.entry, card]));
  const roomItems = [...new Set(storedRooms)].flatMap(room => {
    const card = cards.get(room);
    if (!card) return [];
    return [{key:roomFavoritesKey, id:room, room, title:room,
      art:card.querySelector('.catalog-art').getAttribute('src'),
      mark:{name:card.dataset.provider, logo:card.querySelector('.provider-image').getAttribute('src')}}];
  });
  const gameItems = favorites.flatMap(id => {
    const game = games.find(item => item.id === id);
    if (!game) return [];
    return [{key:favoritesKey, id, game, title:game.name, mark:homeProvider(game),
      art:originalFeaturedArt[id] ?? `assets/home-games/${id}.webp`}];
  });
  return [...roomItems, ...gameItems];
}

const labels = [
  '首頁', '視訊', '電子', '彩票', '棋牌', '捕魚', '體育', '優惠',
  '全部遊戲', '儲值', '優惠活動', '會員中心', '平台獨家', '玩過', '收藏',
  '推薦好友', '查看更多', '立即遊戲', '快速進入', '查看詳情', '最近遊玩', '關閉'
];

const languages = {
  '繁中': ['zh-Hant', labels],
  '简中': ['zh-Hans', ['首页','视讯','电子','彩票','棋牌','捕鱼','体育','优惠','全部游戏','充值','优惠活动','会员中心','平台独家','玩过','我的最爱','推荐好友','查看更多','立即游戏','快速进入','查看详情','最近游玩','关闭']],
  EN: ['en', ['Home','Live','Slots','Lottery','Cards','Fishing','Sports','Offers','All games','Deposit','Offers','Account','Exclusives','Recent','Favorites','Refer friends','See more','Play now','Play','Details','Last played','Close']],
  VI: ['vi', ['Trang chủ','Trực tiếp','Slot','Xổ số','Bài','Câu cá','Thể thao','Ưu đãi','Tất cả','Nạp tiền','Ưu đãi','Tài khoản','Độc quyền','Đã chơi','Yêu thích','Mời bạn','Xem thêm','Chơi ngay','Vào chơi','Chi tiết','Chơi gần đây','Đóng']],
  '日本語': ['ja', ['ホーム','ライブ','スロット','宝くじ','カード','釣り','スポーツ','特典','全ゲーム','入金','特典','会員','限定','プレイ履歴','お気に入り','友達紹介','もっと見る','今すぐ遊ぶ','プレイ','詳細','最終プレイ','閉じる']],
  'ไทย': ['th', ['หน้าหลัก','สด','สล็อต','ลอตเตอรี่','ไพ่','ตกปลา','กีฬา','โปรโมชัน','เกมทั้งหมด','ฝากเงิน','โปรโมชัน','บัญชี','เกมพิเศษ','เล่นล่าสุด','เกมโปรด','ชวนเพื่อน','ดูเพิ่ม','เล่นเลย','เข้าเกม','รายละเอียด','เล่นล่าสุด','ปิด']]
};

const textNodes = [];
const labelPattern = /^(\s*)([^›]+?)(\s*›?\s*)$/;
document.querySelectorAll('.primary-menu button,.mobile-bottom button,.mobile-bottom strong,.deposit-mini,.section-heading,.section-link,.feature .goldbtn,.referral-copy .goldbtn,#modalClose').forEach((element) => {
  for (const node of element.childNodes) {
    if (node.nodeType !== Node.TEXT_NODE) continue;
    const match = node.textContent.match(labelPattern);
    if (match && labels.includes(match[2])) textNodes.push({node, match});
  }
});
let locale = readPreference('bomb-home-language', '繁中', (value) => Object.hasOwn(languages, value));
function translate(label) {
  return languages[locale][1][labels.indexOf(label)] ?? label;
}

function homeProvider(game) {
  if (game.id === 'baccarat' || game.id === 'pachinko') {
    return {name:'BOMB', logo:`assets/catalog/logo-${game.id === 'baccarat' ? 0 : 1}.webp`};
  }
  if (game.id === 'seth') return {name:'ATG', logo:'assets/provider-marks/atg-official.png'};
  const providers = {
    thor: ['RSG', 'rsg-official.svg'],
    mahjong: ['高登棋牌', 'provider-20.png'],
    sports: ['SUPER 體育', 'super-official.png']
  };
  const mark = providers[game.id];
  return mark ? {name:mark[0], logo:`assets/provider-marks/${mark[1]}`} : null;
}

const recentProviders = [
  {id:'thor', title:'RSG 電子', art:'assets/desktop-lobby/1-0.webp'},
  {id:'seth', title:'ATG 電子', art:'assets/lobby-banners/atg-warrior.webp'},
  {id:'mahjong', title:'高登棋牌', art:'assets/desktop-lobby/3-1.webp'}
];

function createCard(game, isFavorite, provider, item) {
  const title = item?.title ?? provider?.title ?? game.name;
  const card = document.createElement('button');
  card.type = 'button';
  card.className = isFavorite ? 'favorite-card neon' : 'game-card neon';
  const action = isFavorite
    ? `<span class="goldbtn">${translate('快速進入')} ›</span>`
    : '<span class="play-dot" aria-hidden="true">▶</span>';
  const art = item?.art ?? provider?.art ?? originalFeaturedArt[game.id] ?? `assets/home-games/${game.id}.webp`;
  const homeMark = item ? item.mark : homeProvider(game);
  card.innerHTML = `<picture><img class="game-art" src="${art}" alt=""></picture><span class="game-info"><strong>${homeMark ? `<img class="home-provider-image" src="${homeMark.logo}" alt="${homeMark.name}">` : ''}<span>${title}</span></strong></span>${action}`;
  if (isFavorite) {
    card.dataset.cover = item?.id ?? game.id;
    card.style.setProperty('--cover', `url("${art}")`);
  }
  card.addEventListener('click', () => item?.room ? roomTransfer.open(item.room) : openGame(game, provider?.title));
  const wrap = document.createElement('div');
  wrap.className = 'home-card-wrap';
  const heart = document.createElement('button');
  heart.type = 'button';
  heart.className = 'home-heart';
  const key = item?.key ?? favoritesKey;
  const id = item?.id ?? game.id;
  const saved = isFavorite || favorites.includes(id);
  heart.setAttribute('aria-pressed', String(saved));
  heart.setAttribute('aria-label', (saved ? '取消收藏 ' : '收藏 ') + title);
  heart.textContent = saved ? '♥' : '♡';
  heart.addEventListener('click', () => setFavorite(key, id, !saved));
  const play = document.createElement('span');
  play.className = 'home-play';
  if (provider) {
    const desktopLabel = document.createElement('span');
    desktopLabel.className = 'home-play-desktop';
    desktopLabel.textContent = translate('立即遊戲');
    const mobileLabel = document.createElement('span');
    mobileLabel.className = 'home-play-mobile';
    mobileLabel.textContent = translate('立即遊戲');
    play.append(desktopLabel, mobileLabel);
  } else {
    play.textContent = translate('立即遊戲');
  }
  wrap.append(card, heart, play);
  return wrap;
}

function renderFavorites() {
  const grid = $('#favoriteGrid');
  if (!grid) return;
  const items = favoriteItems();
  grid.replaceChildren(...items.slice(0, 6).map(item => createCard(item.game, true, null, item)));
  $('#favorites').hidden = demoMember.isGuest() || !items.length;
}

const recentKey = 'bomb-demo-play-history';
let played = readPreference(recentKey, [], Array.isArray)
  .filter(id => games.some(game => game.id === id));
function renderRecent() {
  const grid = $('#recentGrid');
  if (!grid) return;
  const cards = played.slice(0, 6)
    .map(id => createCard(games.find(game => game.id === id), false, recentProviders.find(provider => provider.id === id)));
  grid.replaceChildren(...cards);
  $('#recent').hidden = demoMember.isGuest() || !cards.length;
}

window.addEventListener('bomb-favorites-change', () => {
  renderRecent();
  renderFavorites();
});

window.addEventListener('bomb-game-entry', event => {
  const name = event.detail;
  const id = recentProviders.find(provider => provider.title === name)?.id
    ?? ({'BOMB 真人百家':'baccarat','BOMB 柏青 SLOT':'pachinko'}[name])
    ?? games.find(game => game.name === name)?.id;
  if (!id || demoMember.isGuest()) return;
  played = [id, ...played.filter(item => item !== id)];
  savePreference(recentKey, played);
  renderRecent();
});

function setLanguage(language) {
  locale = language;
  document.documentElement.lang = languages[locale][0];
  $('#languageLabel').textContent = locale;
  for (const {node, match} of textNodes) node.textContent = match[1] + translate(match[2]) + match[3];
  for (const button of $('#languageMenu').querySelectorAll('button')) {
    const selected = button.dataset.lang === locale;
    button.setAttribute('aria-pressed', String(selected));
    if (selected) $('#languageFlag').src = button.querySelector('.language-flag').src;
  }
  renderRecent();
  renderFavorites();
  savePreference('bomb-home-language', locale);
}

const modal = $('#modalWrap');
const closeButton = $('#modalClose');
const secondary = $('#modalSecondary');
let onSecondary;
let returnFocus;

function showModal(title, message, items = [], secondaryAction) {
  modal.classList.remove('announcement-dialog');
  $('#modalTitle').textContent = title;
  $('#modalText').textContent = message;
  const list = document.createElement('div');
  list.className = 'modal-content-list';
  for (const [label, action] of items) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', action);
    list.append(button);
  }
  $('#modalContent').replaceChildren(list);
  secondary.hidden = !secondaryAction;
  secondary.textContent = secondaryAction?.label ?? '';
  onSecondary = secondaryAction?.run;
  if (!modal.open) {
    returnFocus = document.activeElement;
    modal.showModal();
  }
  closeButton.focus();
}

function openGame(game, providerRoom) {
  const isFavorite = favorites.includes(game.id);
  const room = providerRoom ?? {baccarat:'BOMB 真人百家', pachinko:'BOMB 柏青 SLOT', seth:'ATG 電子'}[game.id] ?? game.name;
  roomTransfer.open(room, false, {
    label: isFavorite ? '取消最愛' : '加入最愛',
    run: () => {
      setFavorite(favoritesKey, game.id, !isFavorite);
      openGame(game, providerRoom);
    }
  });
}

function openHomeGameList(title, ids, isRecent = false) {
  const items = isRecent ? ids.flatMap(id => {
    const game = games.find(item => item.id === id);
    if (!game) return [];
    const provider = recentProviders.find(item => item.id === id);
    return [{game, provider, title:provider?.title ?? game.name, mark:homeProvider(game),
      art:provider?.art ?? originalFeaturedArt[id] ?? `assets/home-games/${id}.webp`}];
  }) : favoriteItems();
  const emptyMessage = isRecent ? '目前沒有遊玩紀錄。' : '目前沒有收藏的遊戲。';
  const message = items.length ? (isRecent ? '近7天遊戲過' : '') : emptyMessage;
  showModal(translate(title), message);
  if (!items.length) return;

  const grid = document.createElement('div');
  grid.className = 'home-modal-cards';
  for (const {game, provider, room, title:name, art, mark} of items) {
    const card = document.createElement('article');
    card.className = 'home-modal-card';
    card.innerHTML = `<img class="home-modal-art" src="${art}" alt="">
      <div class="home-modal-card-copy">
        ${mark ? `<img class="home-modal-logo" src="${mark.logo}" alt="">` : ''}
        <strong>${name}</strong>
        <button type="button" aria-label="立即遊戲 ${name}">立即遊戲 ›</button>
      </div>`;
    card.querySelector('button').addEventListener('click', () => {
      if (room) roomTransfer.open(room);
      else openGame(game, provider?.title);
    });
    grid.append(card);
  }
  $('#modalContent').replaceChildren(grid);
}

function openCatalog(category) {
  const items = games.filter((game) => !category || game.category === category);
  showModal(category ?? translate('全部遊戲'), '選擇遊戲可查看入口與收藏狀態。', items.map((game) => [
    game.name + (favorites.includes(game.id) ? ' ★' : ''),
    () => openGame(game)
  ]));
}

const placeholder = (title, text) => () => showModal(title, '原型互動。' + text);

function openAppGuide(os) {
  demoMember.navigate(os ? `app-guide.html#${os}` : 'app-guide.html');
}

const isCatalogPage = document.documentElement.classList.contains('catalog-route');
if (isCatalogPage) {
  document.title = '全部遊戲｜BOMB 娛樂平台';
  document.querySelector('.catalog').hidden = false;
  document.querySelector('.mobile-bottom [data-action="home"]').classList.remove('active');
  const catalogTab = document.querySelector('.mobile-bottom [data-action="all"]');
  catalogTab?.classList.add('active');
  catalogTab?.setAttribute('aria-current', 'page');
}

const isDepositPage = document.body.classList.contains('deposit-page');

function openAccountView(hash = '#deposit-title') {
  if (isDepositPage) {
    location.hash = hash;
  } else {
    demoMember.navigate(hash === '#deposit-title' ? 'deposit.html' : 'deposit.html' + hash);
  }
}

function openAnnouncementMenu() {
  showModal('最新公告', '');
  modal.classList.add('announcement-dialog');
  const list = document.createElement('div');
  list.className = 'announcement-links';
  const destinations = [
    ['系統公告', '查看網站公告與維護消息', 'deposit.html#announcements'],
    ['限時活動', '查看限時活動內容', 'promotions.html#featured'],
    ['VIP 專屬禮遇', '查看 VIP 專屬活動', 'promotions.html#vip']
  ];
  for (const [title, text, url] of destinations) {
    const link = document.createElement('a');
    link.href = url;
    const heading = document.createElement('strong');
    heading.textContent = title;
    const description = document.createElement('small');
    description.textContent = text;
    link.append(heading, description);
    list.append(link);
  }
  $('#modalContent').replaceChildren(list);
}

const actions = {
  home: () => (isDepositPage || isCatalogPage || document.body.classList.contains('promotions-page') || document.body.dataset.supportPage || document.querySelector('#desktop-games')) ? demoMember.navigate('index.html') : window.scrollTo({top:0, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'}),
  all: () => { if (!isCatalogPage) demoMember.navigate('all-games.html'); },
  recent: () => openHomeGameList('玩過', played, true),
  favorites: () => openHomeGameList('收藏'),
  'referral-direct': () => demoMember.openReferral(),
  referral: () => showModal('推薦好友', '依序取得推薦資訊、分享給好友並確認活動條件。', [
    ['1　取得推薦資訊', () => { modal.close(); demoMember.openReferral(); }],
    ['2　分享給好友', () => { modal.close(); demoMember.openReferral(); }],
    ['3　確認活動條件', () => demoMember.navigate('promotions.html#refer-friend')]
  ]),
  deposit: () => openAccountView(),
  withdraw: () => openAccountView('#withdraw'),
  transfer: () => openAccountView('#transfer'),
  personal: () => openAccountView('#personal-center'),
  logout: () => demoMember.logout(),
  login: () => demoMember.openAuth('login'),
  register: () => demoMember.openAuth('register'),
  support: () => { if (!document.body.dataset.supportPage) demoMember.navigate('support.html'); },
  'member-language': () => {
    showModal('語言', '');
    const choices = document.createElement('div');
    choices.className = 'modal-content-list';
    for (const option of $('#languageMenu').querySelectorAll('[data-lang]')) {
      const choice = option.cloneNode(true);
      delete choice.dataset.lang;
      choice.addEventListener('click', () => { setLanguage(option.dataset.lang); modal.close(); });
      choices.append(choice);
    }
    $('#modalContent').replaceChildren(choices);
  },
  promo: () => { if (!document.body.classList.contains('promotions-page')) demoMember.navigate('promotions.html'); },
  notifications: () => openAccountView('#announcements'),
  announcements: openAnnouncementMenu,
  member: () => showModal('會員中心', '會員資料等待正式串接。', [['收藏', () => showModal('收藏', '管理已收藏遊戲。', favorites.map((id) => {
    const game = games.find((item) => item.id === id);
    return [game.name, () => openGame(game)];
  }))]]),
  help: () => demoMember.navigate('company.html#help-register'),
  android: () => openAppGuide('android'),
  ios: () => openAppGuide('ios'),
  'app-guide': () => openAppGuide(),
  about: placeholder('關於我們', '正式平台資訊等待提供。'),
  terms: placeholder('使用條款', '正式使用條款等待提供。'),
  privacy: placeholder('隱私政策', '正式隱私政策等待提供。')
};

const toolsButton = $('.header-menu-toggle');
const toolsPanel = $('#header-tools');
function setHeaderTools(open) {
  toolsButton.setAttribute('aria-expanded', String(open));
  toolsButton.setAttribute('aria-label', open ? '關閉工具選單' : '開啟工具選單');
  if (!open) openMenu(null);
}
toolsButton?.addEventListener('click', () =>
  setHeaderTools(toolsButton.getAttribute('aria-expanded') !== 'true'));
if (toolsButton && toolsPanel) {
  const mobile = matchMedia('(max-width: 899px)');
  mobile.addEventListener('change', () => setHeaderTools(false));
  document.addEventListener('click', event => {
    if (toolsButton.getAttribute('aria-expanded') !== 'true') return;
    const outside = !toolsButton.contains(event.target) && !toolsPanel.contains(event.target);
    if (outside || event.target.closest('#inboxBell')) setHeaderTools(false);
  });
}

const menus = [
  ['#memberMenuButton', '#memberMenu'],
  ['#languageBtn', '#languageMenu']
].map(([button, menu]) => [$(button), $(menu)]).filter(([button, menu]) => button && menu);

function openMenu(activeMenu) {
  for (const [button, menu] of menus) {
    menu.classList.toggle('open', menu === activeMenu);
    button.setAttribute('aria-expanded', String(menu === activeMenu));
  }
}
for (const [button, menu] of menus) {
  button.addEventListener('click', () => {
    openMenu(menu.classList.contains('open') ? null : menu);
  });
}

document.addEventListener('keydown', event => {
  const activeMenu = menus.find(([, menu]) => menu.classList.contains('open'));
  if (event.key !== 'Escape') return;
  if (activeMenu) {
    openMenu(null);
    activeMenu[0].focus();
  } else if (toolsButton?.getAttribute('aria-expanded') === 'true') {
    setHeaderTools(false);
    toolsButton.focus();
  }
});

document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-game], [data-action], [data-category], [data-lang]');
  if (target?.closest('.dropdown') || !event.target.closest('.top-drop')) openMenu(null);
  if (!target) return;
  if (target.dataset.game) {
    openGame(games.find((game) => game.name === target.dataset.game));
  } else if (target.dataset.category) {
    openCatalog(target.dataset.category);
  } else if (target.dataset.lang) {
    setLanguage(target.dataset.lang);
    $('#languageBtn').focus();
  } else {
    if (target.matches('a')) event.preventDefault();
    actions[target.dataset.action]?.();
  }
});

closeButton.addEventListener('click', () => modal.close());
secondary.addEventListener('click', () => onSecondary?.());
modal.addEventListener('close', () => {
  if (returnFocus?.isConnected) returnFocus.focus();
  else $('#recentGrid .game-card')?.focus();
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || modal.open) return;
  const activeMenu = menus.find(([,menu]) => menu.classList.contains('open'));
  openMenu(null);
  activeMenu?.[0].focus();
});



setLanguage(locale);

const hero = $('#hero');
if (hero) {
  const slideCopy = [
    ['多元遊戲 一站暢玩', '全新娛樂平台', '真人・電子・彩票・棋牌・捕魚・體育賽事', '真人 × 電子 × 多元玩法'],
    ['首儲優惠', '首儲優惠', '限時活動・原型預覽', '限時活動・原型預覽'],
    ['VIP 專屬禮遇', 'VIP 專屬禮遇', '會員優惠・原型預覽', '會員優惠・原型預覽']
  ];
  const slideLabels = [...hero.querySelectorAll('.hero-copy .desktop-title,.hero-copy .mobile-title')];
  const dots = [...$('#bannerDots').querySelectorAll('button')];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let slide = 0;
  let timer;
  let touchStart;

  function setSlide(next) {
    slide = (next + slideCopy.length) % slideCopy.length;
    hero.dataset.slide = String(slide);
    slideLabels.forEach((node, index) => { node.textContent = slideCopy[slide][index]; });
    dots.forEach((dot, index) => {
      dot.classList.toggle('on', index === slide);
      dot.setAttribute('aria-current', String(index === slide));
    });
  }

  function scheduleSlide() {
    clearTimeout(timer);
    if (reducedMotion.matches || document.hidden || hero.matches(':hover, :focus-within')) return;
    timer = setTimeout(() => { setSlide(slide + 1); scheduleSlide(); }, 6500);
  }
  function changeSlide(next) {
    setSlide(next);
    scheduleSlide();
  }
  $('#bannerPrev').addEventListener('click', () => changeSlide(slide - 1));
  $('#bannerNext').addEventListener('click', () => changeSlide(slide + 1));
  dots.forEach((dot, index) => dot.addEventListener('click', () => changeSlide(index)));
  hero.addEventListener('touchstart', (event) => {
    const {clientX, clientY} = event.changedTouches[0];
    touchStart = {clientX, clientY};
  }, {passive:true});
  hero.addEventListener('touchend', (event) => {
    if (!touchStart) return;
    const dx = event.changedTouches[0].clientX - touchStart.clientX;
    const dy = event.changedTouches[0].clientY - touchStart.clientY;
    if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy)) changeSlide(slide + (dx < 0 ? 1 : -1));
    touchStart = null;
  }, {passive:true});
  for (const event of ['pointerenter','pointerleave','focusin','focusout']) {
    hero.addEventListener(event, () => setTimeout(scheduleSlide, 0));
  }
  document.addEventListener('visibilitychange', scheduleSlide);
  reducedMotion.addEventListener('change', scheduleSlide);
  setSlide(0);
  scheduleSlide();
}
