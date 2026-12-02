(() => {
  const key = 'bomb-site-settings';
  const themes = new Set(['original', 'red', 'navy', 'indigo', 'bronze', 'gold']);
  let settings = { theme: 'original', music: false, haptics: false };

  function restore() {
    try {
      const stored = JSON.parse(localStorage.getItem(key));
      if (!stored) return;
      const theme = { f:'bronze', h:'gold' }[stored.theme] ?? stored.theme;
      settings = {
        theme: themes.has(theme) ? theme : 'original',
        music: stored.music === true,
        haptics: stored.haptics === true
      };
    } catch { /* Use the current settings when storage is unavailable. */ }
  }

  function applyTheme() {
    if (settings.theme === 'original') delete document.documentElement.dataset.siteTheme;
    else document.documentElement.dataset.siteTheme = settings.theme;
  }

  restore();
  applyTheme();
  const previewTheme = location.pathname.endsWith('/index.html') && window.parent !== window
    ? new URLSearchParams(location.search).get('theme-preview') : null;
  if (themes.has(previewTheme)) {
    settings.theme = previewTheme;
    applyTheme();
    return;
  }

  if (window.parent !== window && new URLSearchParams(location.search).get('preview') === 'app-guide') return;

  const tracks = [
    'berrydeep-80s-retro-wave-inspirational-643443.mp3',
    'berrydeep-80s-synth-pop-643404.mp3',
    'berrydeep-action-sport-rock-643431.mp3',
    'berrydeep-retro-quirky-fun-upbeat-643396.mp3',
    'berrydeep-soundscape-643451.mp3',
    'korshunmusic-christmas-music-643532.mp3',
  ];
  const trackTitles = ['80s 復古浪潮', '80s 合成器流行', '動感運動搖滾', '復古輕快', '氛圍音景', '聖誕音樂'];
  const music = new Audio();
  music.preload = 'none';
  let track = 0;
  let resumeAt = 0;
  try {
    const saved = JSON.parse(sessionStorage.getItem('bomb-background-track'));
    if (Number.isInteger(saved?.track) && saved.track >= 0 && saved.track < tracks.length) {
      track = saved.track;
      resumeAt = Number.isFinite(saved.time) && saved.time >= 0 ? saved.time : 0;
    }
  } catch { /* Start with the first track when storage is unavailable. */ }

  function playMusic() {
    if (!settings.music || !music.paused) return;
    if (!music.getAttribute('src')) {
      music.src = 'assets/music/' + tracks[track];
      if (resumeAt) music.currentTime = resumeAt;
    }
    music.play().catch(() => { /* Retry on the next user interaction if autoplay is blocked. */ });
  }

  let trackSelect;
  function changeTrack(index) {
    music.pause();
    track = index;
    resumeAt = 0;
    music.src = 'assets/music/' + tracks[track];
    if (trackSelect) trackSelect.value = String(track);
  }
  music.addEventListener('ended', () => {
    changeTrack((track + 1) % tracks.length);
    playMusic();
  });
  document.addEventListener('click', playMusic);
  document.addEventListener('keydown', playMusic);
  window.addEventListener('pagehide', () => {
    try { sessionStorage.setItem('bomb-background-track', JSON.stringify({track, time: music.currentTime || resumeAt})); } catch {}
    music.pause();
  });

  const initControls = () => {
    const preview = document.querySelector('#site-home-preview');
    const saveTheme = document.querySelector('#site-theme-save');
    const themeStatus = document.querySelector('#site-theme-status');
    let draftTheme = settings.theme;

    function refreshPreview() {
      if (!preview) return;
      const src = 'index.html?theme-preview=' + encodeURIComponent(draftTheme);
      if (preview.getAttribute('src') !== src) preview.setAttribute('src',src);
      saveTheme.disabled = draftTheme === settings.theme;
    }

    const volume = document.querySelector('#site-volume');
    const quickMusic = document.querySelector('[data-music-toggle]');
    const closeMusic = document.querySelector('[data-music-off]');
    trackSelect = document.querySelector('#site-music-track');
    if (trackSelect) {
      for (const [index, title] of trackTitles.entries()) trackSelect.add(new Option(title, String(index)));
      trackSelect.value = String(track);
    }
    const haptics = document.querySelector('#site-haptics');
    const status = document.querySelector('#site-haptic-status');

    function refresh() {
      applyTheme();
      if (settings.music) playMusic();
      else music.pause();
      for (const option of document.querySelectorAll('[name="site-theme"]')) {
        option.checked = option.value === draftTheme;
      }
      if (volume) volume.checked = settings.music;
      if (quickMusic) {
        quickMusic.setAttribute('aria-checked', String(settings.music));
      }
      if (closeMusic) closeMusic.disabled = !settings.music;
      if (haptics) haptics.checked = settings.haptics;
      refreshPreview();
    }

    function save() {
      try { localStorage.setItem(key, JSON.stringify(settings)); }
      catch { /* Preferences still work in the current page. */ }
      refresh();
    }

    document.querySelector('#site-theme-options')?.addEventListener('change', event => {
      if (!event.target.matches('[name="site-theme"]')) return;
      if (!themes.has(event.target.value)) return;
      draftTheme = event.target.value;
      themeStatus.textContent = draftTheme === settings.theme ? '' : '預覽中，尚未儲存。';
      refreshPreview();
    });
    saveTheme?.addEventListener('click', () => {
      settings.theme = draftTheme;
      save();
      themeStatus.textContent = '配色已儲存。';
    });
    volume?.addEventListener('change', () => {
      settings.music = volume.checked;
      save();
    });
    trackSelect?.addEventListener('change', () => {
      changeTrack(Number(trackSelect.value));
      save();
    });
    closeMusic?.addEventListener('click', () => {
      settings.music = false;
      save();
    });
    quickMusic?.addEventListener('click', () => {
      settings.music = !settings.music;
      save();
    });
    haptics?.addEventListener('change', () => {
      settings.haptics = haptics.checked;
      save();
      if (settings.haptics && !navigator.vibrate?.(18)) {
        status.textContent = '此瀏覽器目前無法播放震動。';
      } else {
        status.textContent = '';
      }
    });
    document.addEventListener('click', event => {
      if (!settings.haptics || !matchMedia('(max-width:899px) and (pointer:coarse)').matches) return;
      if (!event.target.closest('button:not(:disabled),a[href],.deposit-tile')) return;
      navigator.vibrate?.(12);
    });
    window.addEventListener('storage', event => {
      if (event.key !== key) return;
      const wasSaved = draftTheme === settings.theme;
      restore();
      if (wasSaved) draftTheme = settings.theme;
      refresh();
    });
    window.addEventListener('pageshow', () => {
      const wasSaved = draftTheme === settings.theme;
      restore();
      if (wasSaved) draftTheme = settings.theme;
      refresh();
    });
    refresh();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initControls, { once:true });
  else initControls();
})();
