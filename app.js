'use strict';
(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const html = document.documentElement;
  const themeButton = $('#theme');
  const themeColor = $('meta[name="theme-color"]');
  const initialTitle = document.title;
  const pages = all('.page');
  const home = $('#home');
  const nav = all('nav a');
  const viewer = $('#viewer');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let current = home;

  function updateTheme() {
    const dark = html.dataset.theme === 'dark';
    const label = dark ? '라이트 모드로 전환' : '다크 모드로 전환';
    themeButton.title = label;
    themeButton.setAttribute('aria-label', label);
    themeColor.content = dark ? '#0d171e' : '#ffffff';
  }
  themeButton.addEventListener('click', () => {
    html.dataset.theme = html.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('gwakry-theme', html.dataset.theme); } catch {}
    updateTheme();
  });
  updateTheme();
  all('svg').forEach(el => el.setAttribute('aria-hidden', 'true'));
  all('a[href^="https://github.com/"]').forEach(a => {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    if (!a.hasAttribute('aria-label')) a.setAttribute('aria-label', a.textContent.trim() + ' (새 창)');
  });

  // Each case has a shareable URL fragment that also works from a local file.
  const known = [home, ...all('.case, .implementation, .section, footer, #main')];
  function syncNav() {
    let section = current === home ? '' : '#projects';
    const top = $('.top').offsetHeight + 100;
    if (current === home) {
      for (const area of all('.section')) {
        if (area.getBoundingClientRect().top <= top) section = '#' + area.id;
      }
    }
    const atEnd = innerHeight + scrollY >= html.scrollHeight - 3;
    if (atEnd && (current === home || location.hash === '#contact')) {
      // On wide screens both sections can fit at the end of the page.
      section = location.hash === '#about' ? '#about' : '#contact';
    }
    for (const a of nav) {
      if (a.hash === section) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    }
  }
  let frame = 0;
  addEventListener('scroll', () => {
    if (!frame) frame = requestAnimationFrame(() => { syncNav(); frame = 0; });
  }, { passive: true });
  addEventListener('resize', syncNav);
  function route(hash, action) {
    const target = known.find(el => '#' + el.id === hash) || home;
    const next = target.closest('.case') || home;
    const story = target.classList.contains('implementation');
    // A dialog opened from the home page temporarily owns the project's reel.
    if (viewer.open) {
      const active = dialogReel();
      viewer.close();
      active?.restore();
    }
    const changed = next !== current;
    const scrollToTop = target === home || target === next || target.id === 'main';
    current = next;
    pages.forEach(page => { page.hidden = page !== next; });
    reels.forEach(reel => reel.render(story ? target.id : null));
    $('.implementation.is-current')?.classList.remove('is-current');
    if (story) {
      target.classList.add('is-current');
      // Read the matching example even after a previous visit to the other tab.
      $('.compare .switch [data-entry]', target)?.click();
    }
    document.title = current === home ? initialTitle : $('h1', current).textContent + ' — 곽래영';
    html.classList.add('ready');
    if (action !== 'load' || story) {
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
    const behavior = !reduced.matches && !changed && action === 'click' ? 'smooth' : 'instant';
    if (action === 'history' && Number.isFinite(history.state?.returnY)) {
      scrollTo({ top: history.state.returnY, behavior: 'instant' });
    } else if (scrollToTop) {
      scrollTo({ top: 0, behavior });
    } else {
      target.scrollIntoView({ block: 'start', behavior: story ? 'instant' : behavior });
    }
    syncNav();
  }
  all('a[href^="#"]').forEach(a => a.addEventListener('click', event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const hash = a.hash === '#top' || a.hash === '#main' ? '#' + current.id : a.hash;
    if (location.hash !== hash) {
      try {
        if (a.classList.contains('scene-jump')) {
          history.replaceState({ ...history.state, returnY: scrollY }, '', location.href);
        }
        history.pushState(null, '', hash);
      }
      catch { location.hash = hash; }
    }
    route(hash, 'click');
  }));
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  addEventListener('hashchange', () => route(location.hash, 'history'));
  // The detail view and the dialog share one selector, one GIF and one caption.
  const reels = all('.reel').map(root => {
    const project = root.closest('.case');
    const homeSlot = root.parentElement;
    const scenes = all('[data-gif]', root);
    const image = $('.display img', root);
    const canvas = $('canvas', root);
    const still = $('.still', root);
    const description = $('.scene-description', root);
    const implementation = $('.scene-jump', root);
    const topic = $('.jump-topic', root);
    const error = $('.load-error', root);
    const show = $('.expand', root);
    let selected = 0;
    let loaded = -1;
    let frozen = false;

    function setStill(value) {
      if (value && (!image.complete || !image.naturalWidth)) return;
      if (value) {
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        canvas.getContext('2d').drawImage(image, 0, 0);
      }
      frozen = value;
      image.hidden = value;
      canvas.hidden = !value;
      $('span', still).textContent = value ? '반복 재생' : '정지 화면';
      $('use', still).setAttribute('href', value ? '#i-play' : '#i-pause');
      still.setAttribute('aria-label', value ? '시연 반복 재생' : '정지 화면 보기');
    }
    function render(storyId) {
      if (storyId) {
        const index = scenes.findIndex(scene => scene.dataset.story === storyId);
        if (index !== -1) selected = index;
      }
      const active = viewer.open ? viewer.contains(root) : current === project;
      if (!active) {
        if (loaded !== -1) {
          image.removeAttribute('src');
          loaded = -1;
          setStill(false);
        }
        return;
      }
      const scene = scenes[selected];
      if (viewer.open) {
        $('#position').textContent = (selected + 1) + ' / ' + scenes.length;
      }
      if (loaded === selected) return;
      scenes.forEach((button, i) => button.setAttribute('aria-pressed', String(i === selected)));
      description.textContent = scene.dataset.caption;
      const name = scene.textContent.slice(2).trim();
      image.alt = name + ' 시연';
      topic.textContent = scene.dataset.topic;
      implementation.href = '#' + scene.dataset.story;
      implementation.setAttribute('aria-label', name + ' 구현 보기, ' + scene.dataset.topic);
      still.disabled = true;
      error.hidden = true;
      setStill(false);
      loaded = selected;
      image.src = scene.dataset.gif;
    }
    function select(index) {
      selected = (index + scenes.length) % scenes.length;
      render();
    }
    function change(step) { select(selected + step); }
    function open() {
      if (viewer.open) return;
      if (homeSlot.offsetHeight) homeSlot.style.minHeight = homeSlot.offsetHeight + 'px';
      $('#caption').textContent = $('h1', project).textContent + ' 시연';
      $('.player', viewer).append(root);
      viewer.showModal();
      viewer.scrollTop = 0;
      render();
    }
    function restore() {
      homeSlot.append(root);
      homeSlot.style.minHeight = '';
      render();
    }
    image.addEventListener('load', () => { still.disabled = false; });
    image.addEventListener('error', () => {
      if (!image.hasAttribute('src')) return;
      image.hidden = true;
      error.hidden = false;
      still.disabled = true;
    });
    still.addEventListener('click', () => setStill(!frozen));
    show.addEventListener('click', open);
    scenes.forEach((button, i) => {
      button.addEventListener('click', () => select(i));
      const story = document.getElementById(button.dataset.story);
      $('.replay', story).addEventListener('click', () => {
        selected = i;
        open();
      });
    });
    const shortcut = all('[data-watch]').find(button => button.dataset.watch === project.id);
    shortcut.addEventListener('click', open);
    return { root, render, change, restore };
  });
  function dialogReel() { return reels.find(reel => viewer.contains(reel.root)); }
  $('.previous', viewer).addEventListener('click', () => dialogReel()?.change(-1));
  $('.next', viewer).addEventListener('click', () => dialogReel()?.change(1));
  $('.close', viewer).addEventListener('click', () => viewer.close());
  viewer.addEventListener('close', () => {
    if (!viewer.open) dialogReel()?.restore();
  });
  viewer.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    dialogReel()?.change(event.key === 'ArrowLeft' ? -1 : 1);
  });
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const rect = viewer.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) viewer.close();
  });

  // Switch only the architecture views belonging to this project.
  all('.architecture').forEach(section => {
    const controls = all('.arch-switch button', section);
    function select(active) {
      controls.forEach(button => {
        const selected = button === active;
        button.setAttribute('aria-pressed', String(selected));
        document.getElementById(button.getAttribute('aria-controls')).hidden = !selected;
      });
    }
    controls.forEach(button => button.addEventListener('click', () => select(button)));
    select(controls[0]);
  });

  // Changing demos alone leaves the comparison controls undisturbed.
  all('.compare .switch').forEach(group => {
    const buttons = all('button', group);
    const panels = all('.step-panel', group.parentElement);
    function select(index) {
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
      panels.forEach((panel, i) => { panel.hidden = i !== index; });
    }
    select(buttons.findIndex(b => b.getAttribute('aria-pressed') === 'true'));
    buttons.forEach((button, i) => button.addEventListener('click', () => select(i)));
  });
  route(location.hash, 'load');

  let timer;
  $('#copy-email').addEventListener('click', async () => {
    const email = $('#email');
    const status = $('#notice');
    try {
      await navigator.clipboard.writeText(email.textContent.trim());
      status.textContent = '이메일 주소를 복사했습니다.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(email);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      status.textContent = '선택된 이메일 주소를 복사해 주세요.';
    }
    clearTimeout(timer);
    timer = setTimeout(() => { status.textContent = ''; }, 2700);
  });
})();
