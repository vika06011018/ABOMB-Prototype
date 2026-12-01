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

  const codes = {friend: 'demo001', guild: 'G-demo001'};

  function inviteUrl(type, preview = false) {
    const root = location.protocol === 'file:' && !preview
      ? 'https://vika06011018.github.io/ABOMB-Prototype/' : location.href;
    const url = new URL('index.html', root);
    url.searchParams.set(type, codes[type]);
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

  function registrationReferral() {
    const types = ['friend', 'guild'].filter(type => query.has(type));
    if (!types.length) return {valid: true, type: 'official', code: 'ABOMB'};
    const [type] = types;
    const current = state();
    const code = query.get(type);
    const recognized = code === codes[type] || (type === 'guild' && code === 'demo001');
    const active = type === 'guild' ? guildEnabled() : current.friend !== false;
    const valid = types.length === 1 && query.getAll(type).length === 1 && recognized && active
      && query.get('v') === String(current[type + 'Version'] || 0);
    return {valid, type, code: valid ? codes[type] : ''};
  }

  return {isAgent, friendEnabled, guildEnabled, setGuild, inviteUrl, registrationReferral, guildCode: codes.guild};
})();
