import { searchMetrics, type SearchDoc } from '../lib/search';

function readIndex(): SearchDoc[] {
  const el = document.getElementById('search-index');
  if (!el?.textContent) return [];
  try {
    return JSON.parse(el.textContent) as SearchDoc[];
  } catch {
    return [];
  }
}

function setupTheme(): void {
  const btn = document.querySelector<HTMLButtonElement>('[data-theme-toggle]');
  if (!btn) return;
  const applyLabel = () => {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    btn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
  };
  applyLabel();
  btn.addEventListener('click', () => {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    const next = dark ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('theme', next);
    } catch {
      /* ignore quota or private mode */
    }
    applyLabel();
  });
}

function setupNav(): void {
  const btn = document.querySelector<HTMLButtonElement>('[data-nav-toggle]');
  const backdrop = document.querySelector<HTMLElement>('[data-nav-backdrop]');
  const setOpen = (open: boolean) => {
    if (open) document.documentElement.setAttribute('data-nav-open', 'true');
    else document.documentElement.removeAttribute('data-nav-open');
    btn?.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn?.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  btn?.addEventListener('click', () => {
    setOpen(!document.documentElement.hasAttribute('data-nav-open'));
  });
  backdrop?.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setOpen(false);
  });
  document.querySelectorAll('#sidebar a').forEach((link) => {
    link.addEventListener('click', () => setOpen(false));
  });
  document.querySelectorAll('.nav-group summary a').forEach((link) => {
    link.addEventListener('click', (event) => event.stopPropagation());
  });
}

function setupHeaderHeight(): void {
  const bar = document.querySelector<HTMLElement>('.topbar');
  if (!bar) return;
  const apply = () => {
    document.documentElement.style.setProperty('--topbar-h', `${bar.offsetHeight}px`);
  };
  apply();
  window.addEventListener('resize', apply);
}

function setupCopy(): void {
  document.body.addEventListener('click', async (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const btn = target.closest<HTMLButtonElement>('[data-copy]');
    if (!btn) return;
    const text = btn.getAttribute('data-copy') || '';
    const previous = btn.textContent;
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = 'Copied';
    } catch {
      btn.textContent = 'Copy failed';
    }
    window.setTimeout(() => {
      btn.textContent = previous;
    }, 1400);
  });
}

function highlight(text: string, query: string): DocumentFragment {
  const frag = document.createDocumentFragment();
  const needle = query.trim().toLowerCase();
  if (needle.length < 2) {
    frag.append(text);
    return frag;
  }
  const lower = text.toLowerCase();
  let index = 0;
  while (index < text.length) {
    const at = lower.indexOf(needle, index);
    if (at < 0) {
      frag.append(text.slice(index));
      break;
    }
    if (at > index) frag.append(text.slice(index, at));
    const mark = document.createElement('mark');
    mark.textContent = text.slice(at, at + needle.length);
    frag.append(mark);
    index = at + needle.length;
  }
  return frag;
}

function setupSearch(docs: SearchDoc[]): void {
  const form = document.querySelector<HTMLFormElement>('.search-form');
  const input = form?.querySelector<HTMLInputElement>('input[name="q"]');
  const list = form?.querySelector<HTMLUListElement>('.suggest');
  if (!form || !input || !list) return;

  let active = -1;
  let results: SearchDoc[] = [];

  const close = () => {
    list.hidden = true;
    list.replaceChildren();
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    active = -1;
  };

  const paint = () => {
    list.replaceChildren();
    const query = input.value;
    if (!query.trim()) {
      close();
      return;
    }
    if (!results.length) {
      const item = document.createElement('li');
      item.className = 'suggest-empty';
      item.textContent = 'No matching metrics';
      list.append(item);
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      return;
    }
    results.forEach((doc, index) => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = doc.href;
      link.id = `suggest-${index}`;
      link.setAttribute('role', 'option');
      if (index === active) link.setAttribute('aria-selected', 'true');
      const title = document.createElement('span');
      title.className = 's-title';
      title.append(highlight(doc.title, query));
      const meta = document.createElement('span');
      meta.className = 's-meta';
      meta.textContent = doc.categoryTitle;
      link.append(title, meta);
      item.append(link);
      list.append(item);
    });
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    if (active >= 0) input.setAttribute('aria-activedescendant', `suggest-${active}`);
    else input.removeAttribute('aria-activedescendant');
  };

  const recompute = () => {
    results = searchMetrics(docs, input.value, 8);
    active = -1;
    paint();
  };

  input.addEventListener('input', recompute);
  input.addEventListener('focus', () => {
    if (input.value.trim()) {
      results = searchMetrics(docs, input.value, 8);
      paint();
    }
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!input.value.trim()) return;
      event.preventDefault();
      results = searchMetrics(docs, input.value, 8);
      if (!results.length) {
        active = -1;
        paint();
        return;
      }
      if (event.key === 'ArrowDown') active = Math.min(active + 1, results.length - 1);
      else active = Math.max(active - 1, 0);
      paint();
      return;
    }
    if (event.key === 'Enter' && active >= 0 && results[active]) {
      event.preventDefault();
      window.location.href = results[active].href;
      return;
    }
    if (event.key === 'Escape') close();
  });
  document.addEventListener('click', (event) => {
    if (!form.contains(event.target as Node)) close();
  });
  document.addEventListener('keydown', (event) => {
    const target = event.target;
    const typing = target instanceof HTMLElement && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');
    if (!typing && event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      input.focus();
      input.select();
    }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      input.focus();
      input.select();
    }
  });
}

function setupSearchPage(docs: SearchDoc[]): void {
  const root = document.querySelector<HTMLElement>('[data-search-page]');
  if (!root) return;
  const heading = document.getElementById('search-heading');
  const count = document.getElementById('search-count');
  const params = new URLSearchParams(window.location.search);
  const query = (params.get('q') || '').slice(0, 80);
  const input = document.querySelector<HTMLInputElement>('input[name="q"]');
  if (input && query) input.value = query;

  if (!query) {
    if (heading) heading.textContent = 'Search metrics';
    if (count) count.textContent = 'Try PE, EPS, promoter, dividend, or a formula word.';
    return;
  }

  const results = searchMetrics(docs, query, 40);
  if (heading) heading.textContent = `Results for “${query}”`;
  if (count) {
    count.textContent = results.length === 1 ? '1 metric' : `${results.length} metrics`;
  }
  if (!results.length) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = `Nothing matches “${query}”. Try PE, promoter, or dividend.`;
    root.replaceChildren(empty);
    return;
  }

  const list = document.createElement('div');
  list.className = 'metric-list';
  for (const doc of results) {
    const link = document.createElement('a');
    link.className = 'metric-row';
    link.href = doc.href;
    const title = document.createElement('span');
    title.className = 'metric-row-title';
    title.append(highlight(doc.title, query));
    const def = document.createElement('span');
    def.className = 'metric-row-def';
    def.textContent = doc.definition;
    link.append(title, def);
    list.append(link);
  }
  root.replaceChildren(list);
}

function scrollSidebar(): void {
  const sidebar = document.querySelector<HTMLElement>('#sidebar');
  const current = sidebar?.querySelector<HTMLElement>('[aria-current="page"]');
  if (!sidebar || !current) return;
  const sidebarBox = sidebar.getBoundingClientRect();
  const currentBox = current.getBoundingClientRect();
  if (currentBox.top < sidebarBox.top || currentBox.bottom > sidebarBox.bottom) {
    sidebar.scrollTop += currentBox.top - sidebarBox.top - sidebarBox.height / 3;
  }
}

const docs = readIndex();
setupTheme();
setupNav();
setupHeaderHeight();
setupCopy();
setupSearchPage(docs);
setupSearch(docs);
scrollSidebar();
