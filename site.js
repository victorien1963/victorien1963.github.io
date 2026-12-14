(() => {
  'use strict';
  const $ = (s) => document.querySelector(s),
    $$ = (s) => [...document.querySelectorAll(s)],
    root = document.documentElement;
  const icon = (n) => '<svg aria-hidden="true"><use href="#' + n + '"/></svg>';
  const reduce = () =>
    root.classList.contains('still') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pad = (n) => String(n).padStart(2, '0');
  const smoothTo = (el) =>
    el.scrollIntoView({ behavior: reduce() ? 'instant' : 'smooth', block: 'start' });
  function theme(isDark) {
    root.classList.toggle('dark', isDark);
    const el = $('.theme'),
      title = isDark ? '切換淺色模式' : '切換深色模式';
    el.innerHTML = icon(isDark ? 'sun' : 'moon');
    el.setAttribute('aria-label', title);
    el.title = title;
    $('meta[name=theme-color]').content = isDark ? '#081517' : '#f6faf8';
  }
  try {
    theme(localStorage.getItem('vic-yen-theme') !== 'light');
  } catch {}
  $('.theme').onclick = () => {
    theme(!root.classList.contains('dark'));
    try {
      localStorage.setItem('vic-yen-theme', root.classList.contains('dark') ? 'dark' : 'light');
    } catch {}
  };
  function menu(open) {
    $('.menu').setAttribute('aria-expanded', open);
    $('header').classList.toggle('expanded', open);
  }
  $('.menu').onclick = () => menu(!$('header').classList.contains('expanded'));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && $('header').classList.contains('expanded')) {
      menu(false);
      $('.menu').focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.menu')) menu(false);
  });
  const navlinks = $$('nav a'),
    sections = navlinks.map((e) => $(e.hash));
  let scrollFlag = false;
  function track() {
    $('header').classList.toggle('scrolled', scrollY > 18);
    const bottom = window.innerHeight,
      page = document.documentElement.scrollHeight;
    const index = sections.reduce(
      (active, node, i) => (node.getBoundingClientRect().top <= bottom * 0.32 ? i : active),
      0
    );
    navlinks.forEach((el, i) => {
      const active = i === index && $('#contact').getBoundingClientRect().top > bottom * 0.55;
      el.classList.toggle('active', active);
      if (active) el.setAttribute('aria-current', 'location');
      else el.removeAttribute('aria-current');
    });
    $('.progress').style.transform =
      'scaleX(' + Math.min(1, Math.max(0, scrollY / (page - bottom))) + ')';
    syncCareer();
    scrollFlag = false;
  }
  function schedule() {
    if (!scrollFlag) {
      scrollFlag = true;
      requestAnimationFrame(track);
    }
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  matchMedia('(max-width:820px)').addEventListener('change', () => menu(false));
  let group = 'pick',
    shown = [],
    current,
    mediaIndex = 0,
    caseBox = $('#case'),
    zoom = $('#zoom');
  const src = (id) =>
    typeof portfolioImages !== 'undefined' ? portfolioImages[id] : 'assets/' + id + '.webp';
  function cover(p) {
    let devices = [1, 0, 2].map((i) => p.images[i]).filter(Boolean);
    if (p.phone)
      return (
        '<span class="mockup phones">' +
        devices
          .map(
            ([name]) => '<span class="device"><img loading="lazy" alt="" src="' + src(name) + '"></span>'
          )
          .join('') +
        '</span>'
      );
    let bar = ['zone', 'bank', 'museum'].includes(p.id)
      ? ''
      : '<span class="window-bar"><i></i><i></i><i></i></span>';
    return (
      '<span class="mockup"><span class="screen">' +
      bar +
      '<img loading="lazy" alt="" src="' +
      src(p.images[0][0]) +
      '"></span></span>'
    );
  }
  const cards = d3
    .select('.works')
    .selectAll('button')
    .data(projects, (p) => p.id)
    .join('button')
    .attr('type', 'button')
    .attr('class', (p) => 'project' + (p.night ? ' night' : ''))
    .attr('data-id', (p) => p.id)
    .attr('aria-haspopup', 'dialog')
    .style('--tone', (p) => p.tone)
    .html(
      (p) =>
        '<span class="cover">' +
        cover(p) +
        '</span><span class="project-info"><span><strong>' +
        p.name +
        '</strong><small>' +
        p.subtitle +
        '</small></span><span class="round project-arrow">' +
        icon('up-right') +
        '</span></span>'
    )
    .on('click', (_, p) => openCase(p));
  function showFilter(id, animate = true) {
    group = id;
    shown = projects.filter((p, i) => (id === 'pick' ? i < 6 : id === 'all' || p.type.includes(id)));
    cards.each(function (p) {
      this.hidden = !shown.includes(p);
      if (!this.hidden && animate && !reduce())
        this.animate(
          [
            { opacity: 0.25, transform: 'translateY(21px)' },
            { opacity: 1, transform: 'translateY(0)' },
          ],
          {
            duration: 550,
            delay: Math.min(5, shown.indexOf(p)) * 54,
            fill: 'backwards',
            easing: 'cubic-bezier(.2,.86,.32,1)',
          }
        );
    });
    $$('.filters button').forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.group === group))
    );
    $('.more').innerHTML =
      (id === 'all' ? '收合為精選作品' : '看全部 ' + projects.length + ' 件作品') +
      icon(id === 'all' ? 'down' : 'plus');
    $('.more').classList.toggle('collapse', id === 'all');
    $('#resultCount').textContent = '顯示 ' + shown.length + ' 件作品';
    schedule();
  }
  $$('.filters button').forEach((b) => (b.onclick = () => showFilter(b.dataset.group)));
  $('.more').onclick = () => {
    const before = group,
      all = group === 'all';
    showFilter(all ? 'pick' : 'all', false);
    const dest = before === 'pick' ? $('.project:nth-child(7)') : $('#projects');
    if (before === 'pick') dest.focus({ preventScroll: true });
    else $('.filters [aria-pressed=true]').focus({ preventScroll: true });
    smoothTo(dest);
  };
  showFilter('pick', false);
  function updateMedia(idx) {
    const list = current.images;
    mediaIndex = (idx + list.length) % list.length;
    let [name, caption] = list[mediaIndex];
    const img = $('.display-img img');
    img.src = src(name);
    img.alt = caption;
    $('.media-controls p').innerHTML =
      (list.length > 1 ? '<small>' + pad(mediaIndex + 1) + ' / ' + pad(list.length) + '</small>' : '') +
      caption;
    if (!reduce())
      img.animate(
        [
          { opacity: 0.35, transform: 'translateX(8px)' },
          { opacity: 1, transform: 'translateX(0px)' },
        ],
        { duration: 270 }
      );
    if (zoom.open) zoomPicture();
  }
  function zoomPicture() {
    const img = $('.display-img img').cloneNode(true);
    zoom.scrollTo(0, 0);
    $('#zoom>div').replaceChildren(img);
    zoom.classList.remove('full');
    if (!zoom.open) zoom.showModal();
    img.onclick = (e) => {
      e.stopPropagation();
      zoom.classList.toggle('full');
      zoom.scrollTo(0, 0);
    };
  }
  let sequence;
  function openCase(p, list = shown) {
    current = p;
    sequence = list;
    const multi = p.images.length > 1;
    $('.case-count').textContent = p.kind + (p.date ? '  /  ' + p.date : '');
    const html =
      '<div class="case-title"><h2 id="case-title">' +
      p.name +
      '</h2><p>' +
      p.subtitle +
      '</p></div>' +
      '<div class="case-grid"><div class="scene" style="--tone:' +
      p.tone +
      '"><button type="button" class="display-img" aria-label="放大專案畫面"><img alt=""><span class="expand"><svg viewBox="0 0 24 24"><path d="M9 3H3v6m18 0V3h-6M3 15v6h6m6 0h6v-6"/></svg></span></button><div class="media-controls">' +
      (multi
        ? '<button type="button" class="round prev" aria-label="上一張圖片">' +
          icon('arrow') +
          '</button>'
        : '') +
      '<p aria-live="polite"></p>' +
      (multi
        ? '<button type="button" class="round next" aria-label="下一張圖片">' +
          icon('arrow') +
          '</button>'
        : '') +
      '</div></div>' +
      '<div class="case-description"><p>' +
      p.intro +
      '</p><p>' +
      p.detail +
      '</p><div class="tech">' +
      p.tags.map((t) => '<span>' + t + '</span>').join('') +
      '</div>' +
      (p.url
        ? '<a class="inline" href="' +
          p.url +
          '" target="_blank" rel="noopener noreferrer">專案網站 ' +
          icon('up-right') +
          '</a>'
        : '') +
      '</div></div>' +
      '<div class="case-bottom"><button type="button" class="prev">' +
      icon('arrow') +
      '上一件作品</button><span class="micro">' +
      pad(sequence.indexOf(p) + 1) +
      ' / ' +
      pad(sequence.length) +
      '</span><button type="button" class="next">下一件作品' +
      icon('arrow') +
      '</button></div>';
    $('.inside').innerHTML = html;
    $('.display-img').onclick = zoomPicture;
    if (multi) {
      $('.media-controls .prev').onclick = () => updateMedia(mediaIndex - 1);
      $('.media-controls .next').onclick = () => updateMedia(mediaIndex + 1);
    }
    $('.case-bottom .prev').onclick = () => changeCase(-1);
    $('.case-bottom .next').onclick = () => changeCase(1);
    updateMedia(0);
    if (!caseBox.open) caseBox.showModal();
    caseBox.scrollTop = 0;
    $('#case .close').focus({ preventScroll: true });
  }
  function changeCase(d) {
    openCase(sequence[(sequence.indexOf(current) + d + sequence.length) % sequence.length], sequence);
  }
  [caseBox, zoom].forEach((el) => {
    el.querySelector('.close').onclick = () => el.close();
    el.onclick = (e) => {
      if (e.target === el || e.target === $('#zoom>div')) el.close();
    };
    el.onkeydown = (e) => {
      if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
      e.preventDefault();
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      if (current.images.length > 1) updateMedia(mediaIndex + dir);
      else if (!zoom.open) changeCase(dir);
    };
    let x0 = 0,
      y0 = 0;
    const touchArea = el === caseBox ? el.querySelector('.inside') : el;
    touchArea.addEventListener(
      'touchstart',
      (e) => {
        x0 = e.touches[0].clientX;
        y0 = e.touches[0].clientY;
      },
      { passive: true }
    );
    touchArea.addEventListener(
      'touchend',
      (e) => {
        let dx = e.changedTouches[0].clientX - x0,
          dy = e.changedTouches[0].clientY - y0;
        if (
          Math.abs(dx) > 60 &&
          Math.abs(dx) > Math.abs(dy) * 1.7 &&
          current.images.length > 1 &&
          !zoom.classList.contains('full')
        )
          updateMedia(mediaIndex + (dx < 0 ? 1 : -1));
      },
      { passive: true }
    );
  });
  zoom.onclose = () => zoom.classList.remove('full');
  $('.jobs').innerHTML = jobs
    .map(
      ([date, end, company, position, body, tech, project, language], i) =>
        '<details class="job" ' +
        (language ? 'lang="' + language + '" ' : '') +
        (!i ? 'open' : '') +
        '><summary><span><time>' +
        date +
        ' — ' +
        end +
        '</time><h3>' +
        (Array.isArray(company)
          ? company[0] + ' <span class="company-en" lang="en">' + company[1] + '</span>'
          : company) +
        '</h3><span class="role">' +
        position +
        '</span></span><span class="round">' +
        icon('plus') +
        '</span></summary><div class="job-copy">' +
        body +
        '<small>' +
        tech +
        '</small>' +
        (project
          ? '<button type="button" class="inline" data-case="' +
            project +
            '">看相關作品 ' +
            icon('up-right') +
            '</button>'
          : '') +
        '</div></details>'
    )
    .join('');
  $$('[data-case]').forEach(
    (b) =>
      (b.onclick = () =>
        openCase(
          projects.find((p) => p.id === b.dataset.case),
          projects
        ))
  );
  // A new arrangement for each job, following the same geometric vocabulary as the cover.
  const tiles = d3.select('#career-art').selectAll('rect').data(d3.range(40)).join('rect');
  const careerSection = $('.jobs'),
    careerGrid = $('#career-art');
  let careerIndex = -1;
  // Each role supplies a keyframe. The vertical reading line passes through
  // the actual rows, even after an entry has expanded and changed their heights.
  const jobRows = $$('.job');
  const sizes = [13, 23, 39, 45, 45];
  const tileSize = (i, k) => sizes[(i * 11 + (i % 8) * Math.floor(i / 8) + k * 3) % 5];
  const tileRound = (i, k) => ((i + Math.floor(i / 8) + k) % 4 < 2 ? 1 : 0);
  let palette = [],
    themeKey = '';
  function loadPalette() {
    const style = getComputedStyle(root);
    palette = [
      style.getPropertyValue('--accent').trim(),
      '#11beb1',
      '#087c82',
      '#2d9da7',
      style.getPropertyValue('--line').trim(),
    ];
    themeKey = root.className;
  }
  function swatch(i, k) {
    return palette[(i + Math.floor(i / 8) + k * 2) % palette.length];
  }
  function syncCareer() {
    if (reduce() || !careerGrid.getClientRects().length) return;
    const view = innerHeight,
      box = careerSection.getBoundingClientRect();
    if (box.top > view || box.bottom < 0) return;
    const marker = view * 0.47;
    const centers = jobRows.map((el) => {
      const r = el.getBoundingClientRect();
      return r.top + r.height * 0.5;
    });
    const left = Math.max(0, Math.min(jobRows.length - 2, d3.bisectRight(centers, marker) - 1));
    const f = Math.max(0, Math.min(1, (marker - centers[left]) / (centers[left + 1] - centers[left])));
    const at = left + f;
    if (themeKey !== root.className) {
      loadPalette();
      careerIndex = -1;
    }
    if (Math.abs(at - careerIndex) < 0.0001) return;
    careerIndex = at;
    const right = left + 1;
    const shade = palette.map((c, i) => d3.interpolateRgb(c, palette[(i + 2) % 5]));
    tiles.interrupt().each(function (i) {
      const phase = d3.easeSinInOut(Math.max(0, Math.min(1, (f - (i % 8) * 0.032) / 0.776)));
      const side = tileSize(i, left) * (1 - phase) + tileSize(i, right) * phase;
      const round = tileRound(i, left) * (1 - phase) + tileRound(i, right) * phase;
      const x = 26 + 50 * (i % 8),
        y = 27 + 50 * Math.floor(i / 8);
      d3.select(this)
        .attr('x', x - side / 2)
        .attr('y', y - side / 2)
        .attr('width', side)
        .attr('height', side)
        .attr('rx', (side * round) / 2)
        .attr('fill', shade[(i + Math.floor(i / 8) + left * 2) % 5](phase));
    });
  }
  loadPalette();
  new MutationObserver(schedule).observe(root, { attributes: true, attributeFilter: ['class'] });
  function careerArt(k) {
    if (careerIndex === k) return;
    careerIndex = k;
    if (themeKey !== root.className) loadPalette();
    const size = (i) => tileSize(i, k);
    const corners = (i) => (tileRound(i, k) * size(i)) / 2;
    const target =
      k === 0 && tiles.attr('width') === null
        ? tiles
        : tiles
            .interrupt()
            .transition()
            .duration(reduce() ? 0 : 480)
            .delay((i) => (reduce() ? 0 : (i % 8) * 24))
            .ease(d3.easeCubicInOut);
    target
      .attr('x', (i) => 26 + 50 * (i % 8) - size(i) / 2)
      .attr('y', (i) => 27 + 50 * Math.floor(i / 8) - size(i) / 2)
      .attr('width', size)
      .attr('height', size)
      .attr('rx', corners)
      .attr('fill', (i) => swatch(i, k));
  }
  careerArt(0);
  jobRows.forEach((el, i) => {
    // A moving pointer may preview a role. Scrolling under a resting mouse
    // must not override the scroll-driven pose.
    el.onpointermove = (e) => {
      if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) careerArt(i);
    };
    el.querySelector('summary').onfocus = () => careerArt(i);
    el.ontoggle = () => {
      schedule();
      if (el.open) {
        careerArt(i);
        if (!reduce())
          el.querySelector('.job-copy').animate(
            [
              { opacity: 0, transform: 'translateY(-5px)' },
              { opacity: 1, transform: 'translateY(0)' },
            ],
            { duration: 310 }
          );
      }
    };
  });
  const marks = [
    '<path d="m15 13-12 11 12 11M33 13l12 11-12 11M28 6 20 42"/>',
    '<ellipse cx="24" cy="10" rx="17" ry="6.5"/><path d="M7 10v28c0 9 34 9 34 0V10M7 24c0 9 34 9 34 0"/>',
    '<circle cx="24" cy="15" r="12"/><circle cx="15" cy="31" r="12"/><circle cx="33" cy="31" r="12"/>',
    '<path d="M22 2Q23 21 42 22Q23 23 22 42Q21 23 2 22Q21 21 22 2ZM39 30v15m-7.5-7.5h15"/>',
  ];
  $('.skill-rows').innerHTML = skills
    .map(
      ([name, en, items], i) =>
        '<div class="skill"><svg class="mark" aria-hidden="true" viewBox="0 0 48 48">' +
        marks[i] +
        '</svg><h3>' +
        name +
        '<small>' +
        en +
        '</small></h3><p>' +
        items +
        '</p></div>'
    )
    .join('');
  let timer;
  $('#copyMail').onclick = async () => {
    const mail = $('.email a').textContent.trim();
    let copied = false;
    try {
      await navigator.clipboard.writeText(mail);
      copied = true;
    } catch {
      const a = document.createElement('textarea');
      a.value = mail;
      Object.assign(a.style, { position: 'fixed', top: '0', opacity: '0' });
      document.body.append(a);
      a.select();
      try {
        copied = document.execCommand('copy');
      } catch {}
      a.remove();
      $('#copyMail').focus({ preventScroll: true });
    }
    $('#copied').textContent = copied ? '已複製信箱' : '請選取信箱複製';
    clearTimeout(timer);
    timer = setTimeout(() => ($('#copied').textContent = ''), 2100);
  };
  track();
})();
