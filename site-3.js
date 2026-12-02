(() => {
  const actions = document.querySelector('#floatActions');
  if (!actions) return;

  const destinations = {
    help: 'company.html#support',
    promo: 'promotions.html',
    referral: 'deposit.html#referral'
  };

  actions.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    const destination = destinations[button?.dataset.action];
    if (!destination) return;
    event.preventDefault();
    event.stopPropagation();

    const toggle = document.querySelector('#floatToggle');
    if (toggle && !actions.hidden) toggle.click();

    if (button.dataset.action === 'referral') {
      demoMember.openReferral();
      return;
    }

    const target = new URL(destination, location.href);
    if (target.pathname === location.pathname && target.hash) {
      location.hash = target.hash;
      document.getElementById(target.hash.slice(1))?.scrollIntoView({block:'start'});
    } else if (target.pathname !== location.pathname) {
      demoMember.navigate(destination);
    }
  });
})();
