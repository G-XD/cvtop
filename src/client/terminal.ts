// Enhance the native disclosures. Only text already rendered for this language
// can appear in the process table, the inspector or search.
(() => {
  const get = <T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = document) =>
    root.querySelector<T>(selector)!;
  const all = <T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = document) =>
    Array.from(root.querySelectorAll<T>(selector));
  const value = (element: Element | null) => element?.textContent?.replace(/\s+/g, ' ').trim() || '';
  const inspect = get<HTMLDialogElement>('#inspect');
  if (!inspect || typeof inspect.showModal !== 'function') return;
  const panel = get('.panel-body', inspect);
  const hint = get('.panel-hint', inspect);
  const listHint = value(hint);
  const help = get<HTMLDialogElement>('#keys');
  const menu = get<HTMLButtonElement>('#menu-toggle');
  const view = get<HTMLButtonElement>('[data-view]');
  const narrow = matchMedia('(max-width: 760px)');
  const finder = get('#finder');
  const query = get<HTMLInputElement>('#query');
  const sections = all('main section');
  const spans = new Map(all('.timeline [data-pid]').map(el => [Number(el.dataset.pid), el]));
  // The first row is the keyboard starting point even without an initial highlight.
  let selected = 0;
  let parent = { index: -1, name: '' };

  const entries = all('.process').map((node, index) => {
    const summary = get('summary', node);
    const name = value(get('.name b', summary));
    const context = value(get('.context', summary));
    const time = value(get('.time', summary));
    const status = value(get('.state', summary));
    const record = get('.record', node);
    const section = node.closest('section')!;
    const topics = node.dataset.topics?.split(' ') ?? [];
    const category = section.querySelector('h2')?.firstChild?.textContent?.trim();
    const child = node.classList.contains('child');
    if (!child) parent = { index, name };
    const owner = child ? parent.name : '';
    const text = [value(get('h2', section)), owner, name, context, time, status,
      value(get('.pid', summary)), value(record)].join(' ').toLowerCase();
    const button = document.createElement('button');
    button.type = 'button';
    button.className = summary.className;
    button.setAttribute('aria-label', name);
    button.setAttribute('aria-description', [owner, time, status, context].filter(Boolean).join(' · '));
    button.setAttribute('aria-controls', 'inspect');
    button.setAttribute('aria-expanded', 'false');
    button.tabIndex = index === selected ? 0 : -1;
    button.append(...Array.from(summary.childNodes));
    node.replaceChildren(button);
    button.addEventListener('click', () => toggleEntry(index));
    button.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || !finder.hidden || inspect.open || help.open) return;
      if (!node.hasAttribute('data-selected')) select(index, { focus: document.activeElement?.matches('.row'), reveal: false });
    });
    return {
      node, button, section, name, time, status, context, record, text, topics, category,
      span: spans.get(parent.index + 1), parent: child ? parent.index : -1,
    };
  });

  function select(index: number, options: { focus?: boolean; reveal?: boolean } = {}) {
    const { focus, reveal = focus } = options;
    const item = entries[index];
    if (!item || item.node.hidden) return;
    const previous = entries[selected];
    previous.node.removeAttribute('data-selected');
    previous.span?.removeAttribute('data-selected');
    previous.button.tabIndex = -1;
    selected = index;
    item.node.dataset.selected = '';
    item.span?.setAttribute('data-selected', '');
    item.button.tabIndex = 0;
    if (focus) item.button.focus({ preventScroll: true });
    if (reveal) item.node.scrollIntoView({ block: 'nearest' });
  }

  function step(delta: number) {
    for (let index = selected + delta; index >= 0 && index < entries.length; index += delta) {
      if (!entries[index].node.hidden) return index;
    }
    return selected;
  }

  function showEntry(index: number) {
    const item = entries[index];
    if (!item || item.node.hidden) return;
    clearSearch(false);
    entries[selected].button.setAttribute('aria-expanded', 'false');
    item.button.setAttribute('aria-expanded', 'true');
    const parentName = entries[item.parent]?.name;
    const role = value(item.record.querySelector('.role'));
    get('#entry-heading').textContent = item.name;
    get('#entry-meta').textContent = [parentName, role, item.time, item.status].filter(Boolean).join(' · ');
    const content = item.record.cloneNode(true) as HTMLElement;
    content.querySelector('.role')?.remove();
    get('#entry-links').replaceChildren(...Array.from(content.querySelectorAll('.links')));
    get('#entry-text').replaceChildren(content);

    const related = get('#related');
    const list = get('div', related);
    const heading = get('h3', related);
    const children = entries.some(e => e.parent === index);
    heading.textContent = children ? heading.dataset.children! : heading.dataset.more!;
    list.replaceChildren();
    entries.forEach((child, i) => {
      const sameTopic = i !== index && item.topics.some(topic => child.topics.includes(topic));
      if (children ? child.parent !== index : !sameTopic) return;
      const button = document.createElement('button');
      button.type = 'button';
      const title = document.createElement('b');
      title.textContent = children ? value(get('.name', child.button)) : child.name;
      const caption = document.createElement('span');
      caption.textContent = children ? child.context : [child.category, child.context].filter(Boolean).join(' · ');
      button.append(title, caption);
      button.addEventListener('click', () => showEntry(i));
      list.append(button);
    });
    related.hidden = !list.children.length;
    get('span', view).textContent = view.dataset.shut!;
    const wasOpen = inspect.open;
    if (!wasOpen) {
      if (narrow.matches) inspect.showModal();
      else inspect.show();
    }
    select(index, { focus: !narrow.matches });
    for (const button of all<HTMLButtonElement>('[data-step]', inspect)) {
      button.disabled = step(Number(button.dataset.step)) === index;
    }
    if (narrow.matches && (!wasOpen || !inspect.contains(document.activeElement) || document.activeElement?.matches(':disabled'))) {
      panel.focus({ preventScroll: true });
    }
    panel.scrollTop = 0;
  }

  function closeEntry(focus = true) {
    if (!inspect.open) return;
    inspect.close();
    entries[selected]?.button.setAttribute('aria-expanded', 'false');
    get('span', view).textContent = view.dataset.open!;
    if (focus) select(selected, { focus });
  }
  function toggleEntry(index: number) {
    if (inspect.open && index === selected) closeEntry();
    else showEntry(index);
  }
  inspect.addEventListener('cancel', event => {
    event.preventDefault();
    closeEntry();
  });
  inspect.addEventListener('focusin', () => { hint.textContent = hint.dataset.browse!; });
  inspect.addEventListener('focusout', () => { hint.textContent = listHint; });
  for (const el of all('[data-close]', inspect)) el.addEventListener('click', () => closeEntry());
  for (const el of all('[data-step]', inspect)) {
    el.addEventListener('click', () => showEntry(step(Number(el.dataset.step))));
  }
  view.addEventListener('click', () => toggleEntry(selected));

  // A downward swipe only dismisses a sheet already scrolled to its start.
  let swipe: Touch | undefined;
  inspect.addEventListener('touchstart', event => {
    swipe = narrow.matches && panel.scrollTop <= 0 && event.touches.length === 1 ? event.touches[0] : undefined;
  }, { passive: true });
  inspect.addEventListener('touchend', event => {
    const end = event.changedTouches[0];
    if (swipe && end && panel.scrollTop <= 0) {
      const dy = end.clientY - swipe.clientY;
      if (dy > 80 && dy > 2 * Math.abs(end.clientX - swipe.clientX)) closeEntry();
    }
    swipe = undefined;
  });

  let beforeSearch = selected;
  function filter() {
    const terms = query.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    let count = 0;
    const shown = new Set<Element>();
    let first = -1;
    entries.forEach((item, i) => {
      item.node.hidden = !terms.every(word => item.text.includes(word));
      if (!item.node.hidden) {
        if (first < 0) first = i;
        shown.add(item.section);
        count++;
      }
    });
    for (const section of sections) section.hidden = terms.length > 0 && !shown.has(section);
    get('#no-matches').hidden = count > 0;
    get('#match-count').textContent = count + '/' + entries.length;
    view.disabled = !count;
    if (count) select(terms.length ? first : beforeSearch, { reveal: true });
    else entries[selected]?.span?.removeAttribute('data-selected');
  }
  function openSearch() {
    if (!finder.hidden) return;
    closeEntry(false);
    beforeSearch = selected;
    finder.hidden = false;
    query.focus({ preventScroll: true });
    filter();
  }
  function clearSearch(restore = true) {
    if (finder.hidden) return;
    finder.hidden = true;
    query.value = '';
    for (const section of sections) section.hidden = false;
    for (const item of entries) item.node.hidden = false;
    get('#no-matches').hidden = true;
    view.disabled = false;
    if (restore) select(beforeSearch, { focus: true });
  }
  get('[data-search]').addEventListener('click', openSearch);
  get('[data-close]', finder).addEventListener('click', () => clearSearch());
  query.addEventListener('input', filter);
  query.addEventListener('keydown', event => {
    if (event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === 'Escape') clearSearch();
    else if (event.key === 'Enter') showEntry(selected);
    else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      select(step(event.key === 'ArrowDown' ? 1 : -1), { reveal: true });
    } else return;
    event.preventDefault();
  });

  function menuOpen(open: boolean) {
    menu.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('menu-open', open);
  }
  menu.addEventListener('click', () => menuOpen(menu.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target as Node)) menuOpen(false);
  });
  narrow.addEventListener('change', () => {
    menuOpen(false);
    if (inspect.open) {
      closeEntry(false);
      showEntry(selected);
    }
  });
  function about() {
    clearSearch(false);
    help.showModal();
  }
  for (const button of all('[data-about]')) button.addEventListener('click', event => {
    event.preventDefault();
    about();
  });
  get('[data-close]', help).addEventListener('click', () => help.close());
  help.addEventListener('click', event => {
    if (event.target !== help) return;
    const r = help.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) help.close();
  });
  for (const anchor of all<HTMLAnchorElement>('#commands a[href^="#"]:not([data-about]), #keys nav a')) {
    anchor.addEventListener('click', event => {
      const section = document.getElementById(anchor.hash.slice(1));
      if (!section) return;
      event.preventDefault();
      help.close();
      clearSearch(false);
      closeEntry(false);
      section.scrollIntoView({ block: 'nearest' });
      const first = entries.findIndex(item => item.section === section);
      if (first >= 0) select(first, { focus: true });
    });
  }
  document.addEventListener('keydown', event => {
    const { key } = event;
    if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || help.open) return;
    const target = event.target as HTMLElement;
    if (target.isContentEditable || target.closest('input, textarea, select')) return;
    if (key === 'Escape') {
      if (menu.getAttribute('aria-expanded') === 'true') {
        menuOpen(false);
        menu.focus();
      } else if (!finder.hidden) clearSearch();
      else if (inspect.open) closeEntry();
      else return;
    } else if (key === '/' || key === 'F9') {
      menuOpen(false);
      openSearch();
    } else if (key === '?' || key === 'F1') {
      menuOpen(false);
      about();
    } else if (/^F([2-7]|10)$/.test(key)) {
      const command = get('[data-key="' + key + '"]');
      if (!command) return;
      command.click();
    } else if (inspect.open && key === 'ArrowLeft') {
      if (inspect.contains(target) && !narrow.matches) select(selected, { focus: true });
      else closeEntry();
    } else if (key === 'ArrowRight') {
      if (!inspect.open) showEntry(selected);
      panel.focus({ preventScroll: true });
    } else if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'j' || key === 'k') {
      if (inspect.open && inspect.contains(target) && !narrow.matches) return;
      const next = step(key === 'ArrowDown' || key === 'j' ? 1 : -1);
      if (inspect.open) showEntry(next);
      else select(next, { focus: true });
    } else if (key === 'Enter' && !target.closest('button,a')) {
      toggleEntry(selected);
    } else return;
    event.preventDefault();
  });

  // A static page can age across months, including the start of a new job.
  const uptime = get('.uptime');
  const chart = get('.timeline');
  const month = (s: string) => Number(s.slice(0, 4)) * 12 + Number(s.slice(5, 7));
  function endMonth(row: HTMLElement, today: string) {
    const end = row.dataset.end ?? (row.classList.contains('running') ? today : undefined);
    return end && end > today ? today : end;
  }
  function refreshTimeline(today: string) {
    if (!chart || today <= chart.dataset.month!) return;
    const year = Number(today.slice(0, 4));
    const first = Number(chart.dataset.year);
    if (year < first) return;
    if (year !== Number(chart.dataset.month!.slice(0, 4))) {
      const years = year - first + 1;
      chart.style.setProperty('--months', String(years * 12));
      chart.setAttribute('aria-label', chart.getAttribute('aria-label')!.replace(/\d{4}$/, String(year)));
      const count = Math.min(4, years);
      get('.ruler', chart).replaceChildren(...Array.from({ length: count }, (_, i) => {
        const tick = document.createElement('span');
        const offset = Math.round(i * (years - 1) / Math.max(1, count - 1));
        tick.textContent = String(first + offset);
        tick.style.left = offset * 100 / years + '%';
        return tick;
      }));
    }
    for (const [pid, span] of spans) {
      const row = entries[pid - 1].node;
      const start = row.dataset.start ?? row.dataset.end!;
      if (start > today) continue;
      const last = endMonth(row, today) ?? start;
      span.style.setProperty('--length', String(month(last) - month(start) + 1));
      if (span.hidden) {
        span.hidden = false;
        span.closest<HTMLElement>('.meter')!.hidden = false;
        chart.hidden = false;
      }
    }
    chart.dataset.month = today;
  }
  if (uptime || chart) {
    let previous = '';
    function update() {
      const today = new Date().toISOString().slice(0, 7);
      if (previous === today) return;
      previous = today;
      refreshTimeline(today);
      if (!uptime) return;
      const months = new Set<number>();
      for (const row of all('.process.job')) {
        const start = row.dataset.start;
        const end = endMonth(row, today);
        if (!start || !end) continue;
        const last = month(end);
        for (let n = month(start); n <= last; n++) months.add(n);
      }
      const y = Math.floor(months.size / 12), m = months.size % 12;
      get('span', uptime).textContent = [y && y + uptime.dataset.years!, m && m + uptime.dataset.months!].filter(Boolean).join(' ');
      uptime.hidden = !months.size;
    }
    update();
    setInterval(update, 60000);
    document.addEventListener('visibilitychange', update);
  }
  if (document.body.classList.contains('emphasis')) select(selected);
  document.documentElement.classList.add('enhanced');
})();
