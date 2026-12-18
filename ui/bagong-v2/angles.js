/* 两张建筑插画只在首页闲置时自动轮播。 */
(() => {
  const card = document.getElementById('postcard');
  const input = document.getElementById('ask');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const query = new URLSearchParams(location.search);
  const fixed = query.get('play') === '0' || (query.has('angle') && query.get('play') !== '1');
  let timer;

  function setView(angle) {
    card.dataset.angle = angle;
    const en = document.documentElement.lang === 'en';
    card.setAttribute('aria-label', angle === 'corner'
      ? (en ? 'Domed corner' : '穹顶街角')
      : (en ? 'Brick façade' : '红砖立面'));
  }

  function schedule() {
    clearInterval(timer);
    if (fixed || motion.matches || document.hidden || !card.getClientRects().length ||
        document.body.classList.contains('has-chat') || document.activeElement === input ||
        document.querySelector('dialog[open]')) return;
    timer = setInterval(() => {
      setView(card.dataset.angle === 'corner' ? 'facade' : 'corner');
    }, 8000);
  }

  setView(query.get('angle') === 'facade' ? 'facade' : 'corner');
  const changes = new MutationObserver(schedule);
  changes.observe(document.body, { attributes:true, attributeFilter:['class'] });
  for (const dialog of document.querySelectorAll('dialog')) {
    changes.observe(dialog, { attributes:true, attributeFilter:['open'] });
  }
  new MutationObserver(() => setView(card.dataset.angle))
    .observe(document.documentElement, { attributes:true, attributeFilter:['lang'] });
  for (const type of ['focus','blur']) input.addEventListener(type, schedule);
  for (const type of ['visibilitychange','bagong:theme']) document.addEventListener(type, schedule);
  motion.addEventListener('change', schedule);
  window.addEventListener('pageshow', schedule);
  new ResizeObserver(schedule).observe(card);
  schedule();
})();
