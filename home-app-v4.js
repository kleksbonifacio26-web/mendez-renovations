(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const menu = $('.mobile-menu');
  const nav = $('.links');
  const servicesMenu = $('.service-nav');
  const closeMenu = () => {
    nav.classList.remove('open');
    nav.style.removeProperty('max-height');
    document.body.classList.remove('menu-open');
    menu.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-label', 'Open menu');
    menu.textContent = '☰';
    servicesMenu.open = false;
  };
  function updateMenuHeight() {
    if (!nav.classList.contains('open')) return;
    const bottom = window.visualViewport
      ? window.visualViewport.height + window.visualViewport.offsetTop
      : window.innerHeight;
    nav.style.maxHeight = Math.max(0, bottom - nav.getBoundingClientRect().top) + 'px';
  }
  window.addEventListener('resize', updateMenuHeight);
  window.addEventListener('scroll', updateMenuHeight, {passive: true});
  window.visualViewport?.addEventListener('resize', updateMenuHeight);
  $('.nav').addEventListener('focusout', event => {
    if (event.relatedTarget && !$('.nav').contains(event.relatedTarget)) closeMenu();
  });
  menu.addEventListener('click', () => {
    if (nav.classList.contains('open')) { closeMenu(); return; }
    nav.classList.add('open');
    document.body.classList.add('menu-open');
    updateMenuHeight();
    menu.setAttribute('aria-expanded', 'true');
    menu.setAttribute('aria-label', 'Close menu');
    menu.textContent = '×';
  });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
  document.addEventListener('click', event => {
    if (!servicesMenu.contains(event.target)) servicesMenu.open = false;
    if (!$('.nav').contains(event.target)) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      const wasOpen = nav.classList.contains('open');
      const serviceWasOpen = servicesMenu.open;
      closeMenu();
      if (wasOpen) menu.focus();
      else if (serviceWasOpen) servicesMenu.querySelector('summary').focus();
    }
  });
  matchMedia('(min-width: 851px)').addEventListener('change', closeMenu);

  const hero = $('.heroimg');
  if (hero) {
    const toggle = $('.hero-toggle');
    const pause = $('#motion-toggle');
    let paused = reduced.matches;
    const swap = () => {
      hero.classList.toggle('alt');
      toggle.textContent = hero.classList.contains('alt') ? '02 / 02 ↔' : '01 / 02 ↔';
    };
    const updatePause = () => {
      document.body.classList.toggle('motion-paused', paused);
      pause.setAttribute('aria-pressed', String(paused));
      pause.disabled = reduced.matches;
      pause.textContent = reduced.matches ? 'Reduced motion' : paused ? 'Resume motion' : 'Pause motion';
    };
    toggle.addEventListener('click', swap);
    pause.addEventListener('click', () => { paused = !paused; updatePause(); });
    reduced.addEventListener('change', () => { paused = reduced.matches; updatePause(); });
    updatePause();
    setInterval(() => { if (!paused && !document.hidden && hero.getBoundingClientRect().bottom > 0) swap(); }, 8500);
  }
  if ('IntersectionObserver' in window && !reduced.matches) {
    document.body.classList.add('reveal-ready');
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('in'); observer.unobserve(entry.target); }
    }), { threshold: .12 });
    document.querySelectorAll('.sectionhead,.servicebody,.about>div,.value').forEach(el => {
      el.classList.add('reveal'); observer.observe(el);
    });
  }

  const form = $('#demo-form');
  if (form) {
    const params = new URLSearchParams(location.search);
    const service = params.get('service');
    if (Array.from(form.elements.service.options).some(option => option.value === service)) form.elements.service.value = service;
    const area = params.get('area');
    if (['Kennesaw', 'Woodstock', 'Marietta', 'Dallas', 'Cartersville', 'Canton'].includes(area)) {
      form.elements.details.value = 'I would like to confirm service availability in ' + area + '.';
    }
    form.onsubmit = event => {
      event.preventDefault();
      $('#form-result').textContent = 'Demo preview complete for ' + form.elements.service.value + '. Nothing was sent or saved. Call (678) 551-1239 to request a real free estimate.';
      $('#form-result').focus();
    };
    form.querySelector('[type="submit"]').disabled = false;
  }
  document.querySelectorAll('.part').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('.part').forEach(other => other.setAttribute('aria-pressed', String(other === button)));
    const name = ['Roofing', 'Painting', 'Siding', 'Gutters'][Number(button.dataset.part)];
    if (form) form.elements.service.value = name;
    $('#explorer-link').textContent = 'Explore ' + name.toLowerCase();
    $('#explorer-link').href = name.toLowerCase() + '.html';
    $('#model-status').textContent = name + ($('.model-stage').classList.contains('ready') ? ' selected · drag to rotate the house' : ' selected · static house preview');
  }));

  const range = $('#compare-range');
  if (range) {
    const before = $('#compare-before');
    const after = $('#compare-after');
    const update = () => {
      after.style.clipPath = `inset(0 0 0 ${range.value}%)`;
      $('#compare-line').style.left = range.value + '%';
      range.setAttribute('aria-valuetext', range.value + '% before, ' + (100 - Number(range.value)) + '% after');
    };
    range.addEventListener('input', update);
    update();
    let requestId = 0;
    $('#compare-file').addEventListener('change', event => {
      const file = event.target.files[0];
      if (!file) return;
      const currentId = ++requestId;
      if (!file.type.startsWith('image/') || file.size > 20 * 1024 * 1024) {
        $('#compare-message').textContent = 'Choose an image smaller than 20 MB.'; return;
      }
      const url = URL.createObjectURL(file);
      const photo = new Image();
      photo.onload = () => {
        URL.revokeObjectURL(url);
        if (currentId !== requestId) return;
        if (photo.height < photo.width * 1.1) {
          $('#compare-message').textContent = 'Choose a vertically stacked before-and-after photograph.'; return;
        }
        // Retain the V2 optional local-file preview; supplied default crops are separate files.
        const w = photo.width, half = Math.floor(photo.height / 2);
        const pad = Math.round(w * .02), gap = Math.round(half * .025);
        const results = [0, 1].map(index => {
          const canvas = document.createElement('canvas');
          canvas.width = w - pad * 2; canvas.height = half - gap * 2;
          canvas.getContext('2d').drawImage(photo, pad, index * half + gap, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
          return canvas.toDataURL('image/jpeg', .9);
        });
        before.src = results[0]; after.src = results[1];
        $('.compnote').firstElementChild.textContent = 'LOCAL COMPARISON PREVIEW · NOT UPLOADED';
        $('.compnote').lastElementChild.textContent = 'Source: local file selected for this session';
        $('#compare-view').style.aspectRatio = `${w - 2 * pad}/${half - 2 * gap}`;
        before.alt = 'Before: locally selected comparison image';
        after.alt = 'After: locally selected comparison image';
        $('#compare-message').textContent = 'Local photo preview only. Nothing was uploaded or saved.';
      };
      photo.onerror = () => { URL.revokeObjectURL(url); if (currentId === requestId) $('#compare-message').textContent = 'This image could not be opened. Choose a JPEG, PNG, or WebP file.'; };
      photo.src = url;
    });
    $('#reset-comparison').addEventListener('click', () => {
      requestId++;
      before.src = 'assets/before.jpg'; after.src = 'assets/after.jpg';
      $('.compnote').firstElementChild.textContent = 'ILLUSTRATIVE RENOVATION · NOT MENDEZ WORK';
      $('.compnote').lastElementChild.textContent = 'Brett Jordan / Unsplash';
      before.alt = 'Before: original rear exterior with an open garage and unfinished garden';
      after.alt = 'After: the same property with a rear extension, white exterior finish and paved patio';
      $('#compare-view').style.aspectRatio = '1600 / 1186';
      $('#compare-file').value = ''; range.value = '50'; update();
      $('#compare-message').textContent = 'Original illustrative comparison restored.';
    });
  }

  document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('[data-filter]').forEach(other => other.setAttribute('aria-pressed', String(other === button)));
    let visible = 0;
    document.querySelectorAll('.project-card').forEach(card => {
      card.hidden = button.dataset.filter !== 'All' && card.dataset.category !== button.dataset.filter;
      if (!card.hidden) visible++;
    });
    $('#gallery-count').textContent = visible + ' illustrative images';
  }));
  const dialog = $('#project-dialog');
  if (dialog && typeof dialog.showModal === 'function') {
    let trigger;
    document.querySelectorAll('.project-open').forEach(link => link.addEventListener('click', event => {
      event.preventDefault(); trigger = link;
      $('#project-image').src = link.getAttribute('href');
      $('#project-image').alt = link.querySelector('img').alt;
      $('#project-title').textContent = link.dataset.title;
      $('#project-description').textContent = link.dataset.description;
      dialog.showModal();
      document.body.style.overflow = 'hidden';
    }));
    dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) { const r = dialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close(); } });
    dialog.addEventListener('close', () => { document.body.style.overflow = ''; if (trigger) trigger.focus(); });
  }
  const canvas = $('#house-canvas');
  if (canvas) {
    const controls = document.querySelectorAll('.model-controls button');
    const status = $('#model-status');
    const loadScript = src => new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
    async function loadHouse() {
      try {
        status.textContent = 'Loading interactive house…';
        await loadScript('assets/house-data.js');
        controls.forEach(button => { button.disabled = false; });
        await loadScript('house-viewer.js');
      } catch {
        status.textContent = 'Interactive model unavailable. Explore the services using the static house preview.';
        controls.forEach(button => { button.disabled = true; });
      }
    }
    controls.forEach(button => { button.disabled = true; });
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          observer.disconnect();
          loadHouse();
        }
      }, {rootMargin: '450px 0px'});
      observer.observe(canvas.parentElement);
    } else {
      loadHouse();
    }
  }
})();
