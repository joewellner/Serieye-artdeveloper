// SeriEYE demo — vanilla JS, no dependencies.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  const root = document.documentElement;
  const crate = $('.crate');
  const nav = $('.nav');
  const views = $$('.view');
  const labels = {
    home: { en: 'Nomadic by nature', fr: 'Nomadic by nature' },
    about: { en: 'About', fr: 'About' },
    events: { en: 'Editions', fr: 'Éditions' },
    contact: { en: 'Contact', fr: 'Contact' },
    privacy: { en: 'Privacy', fr: 'Confidentialité' },
  };
  let view = null;

  /* ---------- Language ---------- */
  $('.nav__lang').addEventListener('click', () => {
    root.dataset.lang = root.dataset.lang === 'en' ? 'fr' : 'en';
    root.lang = root.dataset.lang;
    onScroll();
  });

  /* ---------- One-time DOM prep ---------- */
  // Word-by-word text that lights up as it is read.
  $$('[data-words]').forEach(el => {
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    words.forEach((w, i) => {
      const span = document.createElement('span');
      span.className = 'w';
      span.textContent = w;
      el.append(span, i < words.length - 1 ? ' ' : '');
    });
  });
  // Seamless marquee.
  const track = $('.marquee__track');
  [...track.children].forEach(n => track.append(n.cloneNode(true)));
  // Compass ticks.
  const ticks = $('.compass__ticks');
  for (let i = 0; i < 12; i++) {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', 100); line.setAttribute('x2', 100);
    line.setAttribute('y1', 4); line.setAttribute('y2', i % 2 ? 9 : 14);
    line.setAttribute('transform', `rotate(${i * 30} 100 100)`);
    ticks.append(line);
  }

  /* ---------- Reveals ---------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.05 });
  const revealables = el => $$('.rv, .mask, .unveil', el);
  function arm(el) {
    revealables(el).forEach(n => { n.classList.remove('in'); io.observe(n); });
  }

  /* ---------- Router + crate transition ---------- */
  const routeOf = () => ({ about: 'about', events: 'events', contact: 'contact', privacy: 'privacy' })[location.hash.replace(/^#\/?/, '')] || 'home';

  async function go(name, first) {
    if (!first && name === view) { scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); return; }
    const lang = root.dataset.lang;
    $('.crate__label').textContent = first ? labels.home[lang] : labels[name][lang];
    if (!first) {
      crate.classList.add('is-quick');
      crate.classList.remove('is-open');
      await wait(reduced ? 0 : 850);
    }
    view = name;
    views.forEach(v => { v.hidden = v.dataset.view !== name; });
    const el = $(`.view[data-view="${name}"]`);
    document.title = el.dataset.title;
    $$('.nav__links a').forEach(a => a.classList.toggle('is-active', a.dataset.route === name));
    revealables(document).forEach(n => n.classList.remove('in'));
    scrollTo(0, 0);
    onScroll();
    syncFilm();
    if (first) await Promise.all([wait(reduced ? 0 : 1500), Promise.race([document.fonts.ready, wait(2500)])]);
    else await wait(reduced ? 0 : 220);
    crate.classList.add('is-open');
    await wait(reduced ? 0 : first ? 650 : 380);
    arm(el);
    arm($('.footer'));
  }
  addEventListener('hashchange', () => go(routeOf()));
  $('.nav__logo').addEventListener('click', e => { if (view === 'home') { e.preventDefault(); go('home'); } });
  $('[data-scroll-next]').addEventListener('click', e => {
    e.preventDefault();
    $('.manifesto').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  });

  /* ---------- Hero film: plays only on the home view, and can be paused ---------- */
  const film = $('.hero__film video');
  const filmBtn = $('.film-ctl__btn');
  const filmBar = $('.film-ctl__bar i');
  let filmWanted = !reduced;
  function syncFilm() {
    const play = filmWanted && view === 'home';
    if (play) film.play().catch(() => {}); else film.pause();
    filmBtn.setAttribute('aria-pressed', String(!filmWanted));
  }
  filmBtn.addEventListener('click', () => { filmWanted = !filmWanted; syncFilm(); });

  /* ---------- Eye cursor ---------- */
  const eye = $('.eye-cursor');
  const pupil = $('.eye-cursor__pupil');
  const cur = { x: innerWidth / 2, y: innerHeight / 2, tx: innerWidth / 2, ty: innerHeight / 2 };
  if (finePointer) {
    addEventListener('pointermove', e => {
      cur.tx = e.clientX; cur.ty = e.clientY;
      eye.classList.add('is-on');
      eye.classList.toggle('is-link', !!e.target.closest('a, button, label, .piece, .row'));
    }, { passive: true });
    addEventListener('pointerdown', () => { eye.classList.add('is-blink'); setTimeout(() => eye.classList.remove('is-blink'), 180); });
    document.addEventListener('pointerleave', () => eye.classList.remove('is-on'));
  }

  /* ---------- Events: image follows the cursor over a row ---------- */
  const peek = $('.peek');
  const peekImg = $('img', peek);
  $$('.row[data-peek]').forEach(row => {
    row.addEventListener('pointerenter', () => { peekImg.src = row.dataset.peek; peek.classList.add('is-on'); });
    row.addEventListener('pointerleave', () => peek.classList.remove('is-on'));
  });

  /* ---------- Invitation: the picture in the middle keeps changing ---------- */
  const slides = $$('[data-slides] img');
  let slide = 0;
  if (!reduced) setInterval(() => {
    if (view !== 'home' || document.hidden) return;
    slides.forEach(s => s.classList.remove('is-prev'));
    slides[slide].classList.replace('is-on', 'is-prev');
    slide = (slide + 1) % slides.length;
    slides[slide].classList.add('is-on');
  }, 2800);

  /* ---------- Contact form: delivered to the gallery's inbox by FormSubmit ---------- */
  const form = $('.form');
  const sendBtn = $('.form button[type="submit"]');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    $('.form__fail').hidden = true;
    sendBtn.disabled = true;
    $('.form__wait').hidden = false;
    // FormSubmit sometimes takes minutes: past 15 s, and on failure, offer the same message as a ready-made email.
    const d = Object.fromEntries(new FormData(form));
    const mail = 'mailto:serieye@gmail.com?subject=' + encodeURIComponent('SeriEYE website — ' + d.subject)
      + '&body=' + encodeURIComponent([d.message, '', d.name, d.phone].join('\n'));
    $$('.form__fail a, .form__slow a').forEach(a => { a.href = mail; });
    const slow = setTimeout(() => { $('.form__slow').hidden = false; }, 15000);
    try {
      // The previous site's Formspree form accepted messages but delivered them to an inbox nobody reads.
      const res = await fetch('https://formsubmit.co/ajax/serieye@gmail.com', {
        method: 'POST',
        keepalive: true, // FormSubmit can take a minute to answer: the message still leaves if the visitor closes the page
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), _subject: 'SeriEYE website — new message', _template: 'table' })
      });
      // FormSubmit answers 200 with success "false" when the inbox owner has not activated the form.
      if (String((await res.json()).success) !== 'true') throw new Error('not delivered');
      $('.form__done').hidden = false;
      sendBtn.hidden = true;
    } catch {
      $('.form__fail').hidden = false;
      sendBtn.disabled = false;
    }
    clearTimeout(slow);
    $('.form__slow').hidden = true;
    $('.form__wait').hidden = true;
  });

  /* ---------- Selection: a row browsed sideways, never blocking the page scroll ---------- */
  const selTrack = $('.sel__track');
  const selFloor = $('.sel__floor i');
  const selBtns = $$('.sel__btn');
  function syncSel() {
    const max = selTrack.scrollWidth - selTrack.clientWidth;
    selFloor.style.setProperty('--p', max > 0 ? (selTrack.scrollLeft / max).toFixed(4) : 0);
    selBtns[0].disabled = selTrack.scrollLeft < 4;
    selBtns[1].disabled = selTrack.scrollLeft > max - 4;
  }
  selTrack.addEventListener('scroll', syncSel, { passive: true });
  selBtns.forEach(btn => btn.addEventListener('click', () => {
    selTrack.scrollBy({ left: btn.dataset.dir * selTrack.clientWidth * .7, behavior: reduced ? 'auto' : 'smooth' });
  }));
  addEventListener('resize', onScroll);
  addEventListener('load', onScroll);

  let lastY = 0;
  function onScroll() {
    const vh = innerHeight;
    const y = scrollY;
    const live = $(`.view[data-view="${view}"]`);
    if (!live) return;

    // Nav: hide on the way down, flip colours over dark rooms.
    nav.classList.toggle('is-hidden', y > lastY && y > vh * .6);
    nav.classList.toggle('is-solid', y > 40);
    lastY = y;
    const dark = $$('[data-dark]').some(d => {
      if (!d.offsetParent) return false;
      const b = d.getBoundingClientRect();
      return b.top <= 44 && b.bottom >= 44;
    });
    nav.classList.toggle('is-dark', dark);

    // Words light up as they cross the middle of the screen.
    $$('[data-words]', live).forEach(el => {
      if (!el.offsetParent) return;
      const b = el.getBoundingClientRect();
      const p = reduced ? 1 : clamp((vh * .82 - b.top) / (b.height + vh * .32));
      const ws = el.children;
      const n = Math.round(p * ws.length);
      for (let i = 0; i < ws.length; i++) ws[i].classList.toggle('on', i < n);
    });

    // Cities drift in opposite directions.
    $$('.cities', live).forEach(c => {
      const b = c.getBoundingClientRect();
      c.style.setProperty('--p', clamp((vh - b.top) / (vh + b.height)).toFixed(4));
    });

    // Gentle parallax inside unveiled frames.
    if (!reduced) $$('[data-parallax]', live).forEach(img => {
      const b = img.parentElement.getBoundingClientRect();
      if (b.bottom < 0 || b.top > vh) return;
      img.style.setProperty('--py', `${((b.top + b.height / 2) - vh / 2) * -parseFloat(img.dataset.parallax)}px`);
    });

    // "SeriEYE is…": the compass points at the principle being read.
    if (view === 'about') {
      const items = $$('.is__list li');
      let best = 0, bestD = Infinity;
      items.forEach((li, i) => {
        const b = li.getBoundingClientRect();
        const d = Math.abs(b.top + b.height / 2 - vh / 2);
        if (d < bestD) { bestD = d; best = i; }
      });
      items.forEach((li, i) => li.classList.toggle('is-active', i === best));
      $('.compass__needle').style.setProperty('--i', best);
      $('.compass__num').textContent = String(best + 1).padStart(2, '0');
    }
  }
  addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Frame loop: cursor, fog, peek ---------- */
  let t0 = performance.now();
  function frame(t) {
    const dt = Math.min(64, t - t0); t0 = t;
    const k = 1 - Math.pow(.001, dt / 600);

    if (view === 'home' && film.duration) filmBar.style.setProperty('--p', (film.currentTime / film.duration).toFixed(4));

    if (finePointer) {
      const vx = cur.tx - cur.x, vy = cur.ty - cur.y;
      cur.x += vx * k * 1.6; cur.y += vy * k * 1.6;
      eye.style.transform = `translate3d(${cur.x}px,${cur.y}px,0)`;
      pupil.setAttribute('cx', 24 + clamp(vx / 12, -1, 1) * 9);   // the pupil looks where you are heading
      pupil.setAttribute('cy', 15 + clamp(vy / 12, -1, 1) * 4);
      if (peek.classList.contains('is-on')) peek.style.transform = `translate3d(${cur.x + 28}px,${cur.y - peek.offsetHeight / 2}px,0)`;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  go(routeOf(), true);
})();
