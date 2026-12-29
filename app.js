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

  // Skill links use the same shareable fragments as projects and demos.
  const known = [home, ...all('.case, .implementation, .section, footer, #main, details[id], [data-evidence]')];
  const skillLinks = all('.skill a', home);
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
      const about = document.getElementById(location.hash.slice(1))?.closest('#about');
      section = about ? '#about' : '#contact';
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
    const disclosure = target.closest('details');
    if (disclosure) disclosure.open = true;
    const architecture = target.closest('.architecture');
    if (architecture && target.dataset.view) {
      const control = all('.arch-switch button', architecture)
        .find(button => button.getAttribute('aria-controls') === target.dataset.view);
      control?.click();
    }
    reels.forEach(reel => reel.render(story ? target.id : null));
    $('.implementation.is-current')?.classList.remove('is-current');
    if (story) {
      target.classList.add('is-current');
      // Read the matching example even after a previous visit to the other tab.
      $('.compare .switch [data-entry]', target)?.click();
    }
    document.title = current === home ? initialTitle : $('h1', current).textContent + ' — 곽래영';
    html.classList.add('ready');
    const back = action === 'history' ? history.state : null;
    const skill = next === home && back?.skillIndex >= 0 ? skillLinks[back.skillIndex] : null;
    if (action !== 'load' || story || disclosure || architecture) {
      const opener = next === home && back?.project
        ? all('.feature', home).find(link => link.hash === back.project) : null;
      const focus = skill || opener || (target === disclosure ? $('summary', disclosure) : target);
      if (focus === target) target.tabIndex = -1;
      focus.focus({ preventScroll: true });
    }
    const behavior = !reduced.matches && !changed && action === 'click' ? 'smooth' : 'instant';
    if (skill) {
      // Opening a work sample can move the skills section by several screens.
      const top = skill.getBoundingClientRect().top + scrollY - back.skillTop;
      scrollTo({ top, behavior: 'instant' });
    } else if (Number.isFinite(back?.returnY)) {
      scrollTo({ top: back.returnY, behavior: 'instant' });
    } else if (scrollToTop) {
      scrollTo({ top: 0, behavior });
    } else {
      const destination = target.closest('.learning') || target;
      destination.scrollIntoView({ block: 'start', behavior: story || disclosure ? 'instant' : behavior });
    }
    syncNav();
  }
  all('a[href^="#"]').forEach(a => a.addEventListener('click', event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const hash = a.hash === '#top' || a.hash === '#main' ? '#' + current.id : a.hash;
    if (location.hash !== hash) {
      try {
        // Save the page we are leaving before the next view changes its height.
        const project = a.classList.contains('feature') ? hash : null;
        const skillIndex = skillLinks.indexOf(a);
        const skillTop = skillIndex < 0 ? null : a.getBoundingClientRect().top;
        history.replaceState({ returnY: scrollY, project, skillIndex, skillTop }, '', location.href);
        history.pushState(null, '', hash);
      }
      catch { location.hash = hash; }
    }
    route(hash, 'click');
  }));
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  addEventListener('hashchange', () => route(location.hash, 'history'));

  // Keep the card dimensions fixed while the offscreen screenshots wait.
  const covers = all('.project-card .cover');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-near');
        observer.unobserve(entry.target);
      }
    }, { rootMargin: '320px 0px' });
    covers.forEach(cover => observer.observe(cover));
  } else {
    covers.forEach(cover => cover.classList.add('is-near'));
  }

  // Drawing a running <img> onto a canvas only retrieves the first GIF frame.
  // The portfolio GIFs use cumulative, transparent patches. Give each patch its
  // own GIF header so the browser decodes it, then composite it at its offset.
  function splitGif(bytes) {
    const word = i => bytes[i] | (bytes[i + 1] << 8);
    const tableSize = flags => flags & 128 ? 3 * (2 << (flags & 7)) : 0;
    function skipBlocks(i) {
      while (bytes[i]) i += 1 + bytes[i];
      if (i >= bytes.length) throw new Error('Incomplete GIF block');
      return i + 1;
    }
    const frames = [];
    let offset = 13 + tableSize(bytes[10]);
    const header = bytes.slice(0, offset);
    let control = new Uint8Array();
    while (offset < bytes.length && bytes[offset] !== 0x3b) {
      const start = offset;
      if (bytes[start] === 0x21) {
        offset = skipBlocks(start + 2);
        if (bytes[start + 1] === 0xf9) control = bytes.subarray(start, offset);
        continue;
      }
      // Unsupported disposal modes use the native animated image fallback.
      if (bytes[start] !== 0x2c || ((control[3] >> 2) & 7) > 1) {
        throw new Error('Unsupported GIF frame');
      }
      const descriptor = bytes.slice(start, start + 10);
      offset = skipBlocks(start + 11 + tableSize(descriptor[9]));
      header.set(descriptor.subarray(5, 9), 6);
      descriptor.fill(0, 1, 5);
      const data = new Blob([header, control, descriptor, bytes.subarray(start + 10, offset),
        new Uint8Array([0x3b])], { type: 'image/gif' });
      const delay = (control[4] | (control[5] << 8)) * 10;
      frames.push({ x: word(start + 1), y: word(start + 3), delay: delay || 100, data });
      control = new Uint8Array();
    }
    if (!frames.length) throw new Error('Empty GIF');
    return { width: word(6), height: word(8), frames };
  }

  function playGif(canvas, url, ready, fallback) {
    const request = new AbortController();
    const { signal } = request;
    const context = canvas.getContext('2d');
    let frames, pending, timer, due = 0, remaining = 0, paused = false;

    function schedule() {
      if (paused || !pending) return;
      timer = setTimeout(paint, Math.max(0, due - performance.now()));
    }
    async function prepare(index) {
      const bitmap = await createImageBitmap(frames[index].data);
      if (signal.aborted) return bitmap.close();
      pending = { index, bitmap };
      schedule();
    }
    function paint() {
      const { index, bitmap } = pending;
      pending = null;
      const frame = frames[index];
      due = performance.now() + frame.delay;
      if (!index) context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, frame.x, frame.y);
      bitmap.close();
      if (canvas.hidden) ready();
      // Keep only the next patch decoded, even for the full-size desktop GIFs.
      prepare((index + 1) % frames.length).catch(fail);
    }
    function fail() {
      if (!signal.aborted) fallback();
    }
    async function load() {
      if (!context || !window.createImageBitmap) return fallback();
      const response = await fetch(url, { signal });
      if (!response.ok) throw new Error('GIF unavailable');
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (signal.aborted) return;
      const gif = splitGif(bytes);
      canvas.width = gif.width;
      canvas.height = gif.height;
      frames = gif.frames;
      await prepare(0);
    }
    load().catch(fail);
    return {
      toggle() {
        paused = !paused;
        if (paused) {
          clearTimeout(timer);
          remaining = Math.max(0, due - performance.now());
        } else {
          due = performance.now() + remaining;
          schedule();
        }
        return paused;
      },
      stop() {
        request.abort();
        clearTimeout(timer);
        pending?.bitmap.close();
      }
    };
  }

  // The detail view and the dialog share one selector, one GIF and one caption.
  const reels = all('.reel').map(root => {
    const project = root.closest('.case');
    const homeSlot = root.parentElement;
    const scenes = all('[data-gif]', root);
    const image = $('.display img', root);
    const canvas = $('canvas', root);
    const mask = $('.chat-mask', root);
    const still = $('.still', root);
    const description = $('.scene-description', root);
    const implementation = $('.scene-jump', root);
    const topic = $('.jump-topic', root);
    const error = $('.load-error', root);
    const show = $('.expand', root);
    let selected = 0;
    let loaded = -1;
    let player;

    function updateControl(paused) {
      const label = paused ? '이어 재생' : '일시정지';
      $('span', still).textContent = label;
      $('use', still).setAttribute('href', paused ? '#i-play' : '#i-pause');
      still.setAttribute('aria-label', '시연 ' + label);
    }
    function reset() {
      player?.stop();
      player = null;
      image.removeAttribute('src');
      image.hidden = canvas.hidden = true;
      mask?.setAttribute('hidden', '');
      still.disabled = true;
      still.hidden = false;
      error.hidden = true;
      updateControl(false);
      loaded = -1;
    }
    function render(storyId) {
      if (storyId) {
        const index = scenes.findIndex(scene => scene.dataset.story === storyId);
        if (index !== -1) selected = index;
      }
      const active = viewer.open ? viewer.contains(root) : current === project;
      if (!active) {
        if (loaded !== -1) reset();
        return;
      }
      const scene = scenes[selected];
      if (viewer.open) {
        $('#position').textContent = (selected + 1) + ' / ' + scenes.length;
      }
      if (loaded === selected) return;
      reset();
      scenes.forEach((button, i) => button.setAttribute('aria-pressed', String(i === selected)));
      description.textContent = scene.dataset.caption;
      const name = scene.textContent.slice(2).trim();
      image.alt = name + ' 시연';
      canvas.setAttribute('aria-label', image.alt);
      topic.textContent = scene.dataset.topic;
      implementation.href = '#' + scene.dataset.story;
      implementation.setAttribute('aria-label', name + ' 구현 보기, ' + scene.dataset.topic);
      loaded = selected;
      player = playGif(canvas, scene.dataset.gif, () => {
        canvas.hidden = false;
        mask?.toggleAttribute('hidden', scene.dataset.story !== 'rent-chat');
        still.disabled = false;
      }, () => {
        // Keep the original looping GIF usable when a local file blocks fetch.
        canvas.hidden = true;
        still.hidden = true;
        image.src = scene.dataset.gif;
      });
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
    image.addEventListener('load', () => {
      if (!image.hasAttribute('src')) return;
      image.hidden = false;
      mask?.toggleAttribute('hidden', scenes[loaded].dataset.story !== 'rent-chat');
    });
    image.addEventListener('error', () => {
      if (!image.hasAttribute('src')) return;
      image.hidden = true;
      mask?.setAttribute('hidden', '');
      error.hidden = false;
      still.disabled = true;
    });
    still.addEventListener('click', () => updateControl(player.toggle()));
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
