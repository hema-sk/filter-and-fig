/* Filter & Fig: all site interactions (vanilla JavaScript) */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const FALLBACK = 'assets/images/fallback.svg';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Image fallbacks ---------- */
  const useFallback = (img) => {
    if (img.dataset.failed) return;
    img.dataset.failed = 'true';
    img.src = FALLBACK;
  };
  $$('img').forEach((img) => {
    img.addEventListener('error', () => useFallback(img));
    if (img.complete && img.naturalWidth === 0 && img.loading !== 'lazy') useFallback(img);
  });

  /* ---------- Sticky header and back-to-top ---------- */
  const header = $('#header');
  const toTop = $('#toTop');
  const navLinks = $$('.nav__link');
  const sections = navLinks.map((link) => $(link.getAttribute('href')));

  const onScroll = () => {
    header.classList.toggle('scrolled', window.scrollY > 40);
    toTop.classList.toggle('show', window.scrollY > 700);

    // Active nav state: last tracked section whose top has passed 40% of the screen
    const marker = window.innerHeight * 0.4;
    let current = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= marker) current = i;
    });
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    if (atBottom) current = sections.length - 1;
    navLinks.forEach((link, i) => {
      if (i === current) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  toTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    $('.logo').focus({ preventScroll: true });
  });

  /* ---------- Mobile menu ---------- */
  const toggle = $('#navToggle');
  const setMenu = (open) => {
    header.classList.toggle('open', open);
    document.body.classList.toggle('locked', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    // Keep keyboard focus inside the header while the menu covers the page
    $('main').inert = open;
    $('.footer').inert = open;
  };
  toggle.addEventListener('click', () => setMenu(!header.classList.contains('open')));
  $$('#navPanel a, .header .logo').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && header.classList.contains('open')) {
      setMenu(false);
      toggle.focus();
    }
  });
  window.matchMedia('(min-width: 1024px)').addEventListener('change', (e) => {
    if (e.matches) setMenu(false);
  });

  /* ---------- Menu category tabs ---------- */
  const tabs = $$('[role="tab"]');
  const selectTab = (tab) => {
    tabs.forEach((t) => {
      const active = t === tab;
      t.setAttribute('aria-selected', String(active));
      t.tabIndex = active ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !active;
    });
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', (e) => {
      const moves = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
      if (!(e.key in moves)) return;
      e.preventDefault();
      const next = tabs[(moves[e.key] + tabs.length) % tabs.length];
      selectTab(next);
      next.focus();
    });
  });

  /* ---------- Dialog helpers (full menu and lightbox) ---------- */
  const openDialog = (dialog) => {
    dialog.showModal();
    document.body.classList.add('locked');
  };
  $$('dialog').forEach((dialog) => {
    dialog.addEventListener('close', () => document.body.classList.remove('locked'));
    dialog.addEventListener('click', (e) => {
      // Close on the close button or a click on the empty area around the content
      if (e.target === dialog || e.target.closest('[data-close]')) dialog.close();
    });
  });

  $('#openMenu').addEventListener('click', () => openDialog($('#menuModal')));

  /* ---------- Gallery lightbox ---------- */
  const lightbox = $('#lightbox');
  const lightboxImg = $('#lightboxImg');
  const caption = $('#lightboxCaption');
  const items = $$('.gallery__item');
  let index = 0;

  const show = (i) => {
    index = (i + items.length) % items.length;
    const source = $('img', items[index]);
    delete lightboxImg.dataset.failed;
    lightboxImg.src = source.getAttribute('src');
    lightboxImg.alt = source.alt;
    caption.textContent = items[index].dataset.caption;
  };
  lightboxImg.addEventListener('error', () => useFallback(lightboxImg));
  items.forEach((item, i) => item.addEventListener('click', () => {
    show(i);
    openDialog(lightbox);
  }));
  $$('[data-step]', lightbox).forEach((btn) => btn.addEventListener('click', () => show(index + Number(btn.dataset.step))));
  lightbox.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') show(index + 1);
    if (e.key === 'ArrowLeft') show(index - 1);
  });

  // Swipe support on touch screens
  let startX = null;
  lightbox.addEventListener('touchstart', (e) => { startX = e.changedTouches[0].clientX; }, { passive: true });
  lightbox.addEventListener('touchend', (e) => {
    if (startX === null) return;
    const delta = e.changedTouches[0].clientX - startX;
    if (Math.abs(delta) > 50) show(index + (delta < 0 ? 1 : -1));
    startX = null;
  }, { passive: true });

  /* ---------- Scroll reveal ---------- */
  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08 });
    document.documentElement.classList.add('js');
    $$('.reveal').forEach((el) => observer.observe(el));
  }

  /* ---------- Footer year ---------- */
  $('#year').textContent = new Date().getFullYear();
})();
