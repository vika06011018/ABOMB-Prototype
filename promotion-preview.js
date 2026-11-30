const bombPromotion = (() => {
  const query = new URLSearchParams(location.search);
  const key = 'bomb-demo-promotion';
  const read = () => {
    try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
  };
  let saved = read();
  const requestedRole = query.get('role');
  const requestedFriend = query.get('friend');
  const preferences = {
    role: ['member','agent'].includes(requestedRole) ? requestedRole : saved.role || 'agent',
    friend: ['off','on'].includes(requestedFriend) ? requestedFriend === 'on' : saved.friend !== false
  };
  function state() { return {...saved, ...read()}; }
  function write(patch) {
    saved = {...state(), ...patch};
    try { localStorage.setItem(key, JSON.stringify(saved)); } catch {}
  }
  if (["member","agent"].includes(requestedRole) || ["off","on"].includes(requestedFriend)) write(preferences);
  const isAgent = preferences.role === 'agent';
  const friendEnabled = preferences.friend;
  document.documentElement.dataset.promotionRole = isAgent ? 'agent' : 'member';
  document.documentElement.dataset.friendPromotion = friendEnabled ? 'on' : 'off';

  function inviteUrl(type, preview = false) {
    const root = location.protocol === 'file:' && !preview
      ? 'https://vika06011018.github.io/ABOMB-Prototype/' : location.href;
    const url = new URL('index.html', root);
    url.searchParams.set(type, 'demo001');
    url.searchParams.set('v', String(state()[type + 'Version'] || 0));
    return url.href;
  }
  const guildEnabled = () => state().guild !== false;
  function setGuild(enabled) {
    const before = state();
    write({ guild:enabled, guildVersion:(before.guildVersion || 0) + Number(!enabled && before.guild !== false) });
  }
  if (requestedFriend === "off" && saved.friend !== undefined && !preferences.friend && !saved.friendDisabled) {
    write({friendDisabled:true, friendVersion:(saved.friendVersion || 0) + 1});
  } else if (requestedFriend === 'on') {
    write({friendDisabled:false});
  }

  document.addEventListener('DOMContentLoaded', () => {
    const type = query.has('guild') ? 'guild' : query.has('friend') && query.get('friend') === 'demo001' ? 'friend' : null;
    if (!type || !location.pathname.endsWith('/index.html')) return;
    const current = state();
    const active = type === 'guild' ? guildEnabled() : current.friend !== false;
    const valid = query.get(type) === 'demo001' && query.get('v') === String(current[type + 'Version'] || 0) && active;
    showModal('推廣註冊預覽', valid
      ? (type === 'guild' ? '此連結的新會員歸屬 demo001。' : '此連結的新會員歸屬分享者的直屬上級代理。') + ' 正式註冊服務待串接。'
      : '此推廣連結已失效。');
  });

  return {isAgent, friendEnabled, guildEnabled, setGuild, inviteUrl};
})();
