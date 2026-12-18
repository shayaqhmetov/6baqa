import './style.css';
import type { Work, WorkKind } from './types';
import {
  applyStaticStrings,
  getLang,
  langSwitchHtml,
  t,
  wireLangSwitch,
} from './i18n';

const grid = document.querySelector<HTMLDivElement>('#work-grid');
const countEl = document.querySelector<HTMLParagraphElement>('#work-count');
const langSlot = document.querySelector<HTMLDivElement>('#lang-switch');
const filterEl = document.querySelector<HTMLElement>('#work-filter');

type Filter = 'all' | WorkKind;
const FILTERS: Filter[] = ['all', 'games', 'tools'];

/** Active filter lives in the query string (?kind=games) so it's linkable. */
function readFilter(): Filter {
  const k = new URLSearchParams(location.search).get('kind');
  return k === 'games' || k === 'tools' ? k : 'all';
}

const lang = getLang();

/** Minimal HTML escaping for text interpolated into card markup. */
function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function cardMarkup(work: Work, position: number): string {
  // Eager-load the first row (above the fold); lazy-load the rest.
  const loading = position < 3 ? 'eager' : 'lazy';
  const label = `${work.title} — ${work.category}, ${work.year}`;
  return `
    <a class="card" href="./work.html?slug=${encodeURIComponent(work.slug)}" aria-label="${esc(label)}">
      <div class="card-frame">
        <img class="card-poster" src="${esc(work.poster)}" alt="${esc(work.title)}" loading="${loading}" decoding="async">
        <img class="card-preview" src="${esc(work.preview)}" alt="" aria-hidden="true" loading="${loading}" decoding="async">
        <span class="card-index">${esc(work.index)}</span>
      </div>
      <div class="card-head">
        <h2 class="card-title">${esc(work.title)}</h2>
        <span class="card-year">${esc(work.year)}</span>
      </div>
      <p class="card-category">${esc(work.category)}</p>
    </a>`;
}

async function render(): Promise<void> {
  applyStaticStrings(lang);
  if (langSlot) {
    langSlot.innerHTML = langSwitchHtml(lang);
    wireLangSwitch();
  }

  if (!grid) return;
  try {
    const res = await fetch(`/api/works?lang=${lang}`);
    if (!res.ok) throw new Error(`API responded ${res.status}`);
    const works: Work[] = await res.json();

    grid.removeAttribute('aria-busy');

    const show = (filter: Filter): void => {
      const list = filter === 'all' ? works : works.filter((w) => w.kind === filter);
      grid.innerHTML = list.length
        ? list.map(cardMarkup).join('')
        : `<p class="work-error mono">${t('grid.empty', lang)}</p>`;
      if (countEl) {
        countEl.textContent = `${t('meta.count', lang)} — ${String(list.length).padStart(2, '0')}`;
      }
      if (filterEl) {
        filterEl.innerHTML = FILTERS.map((f) => {
          const n = f === 'all' ? works.length : works.filter((w) => w.kind === f).length;
          const active = f === filter;
          return `<button type="button" class="filter-btn${active ? ' is-active' : ''}" data-filter="${f}"${
            active ? ' aria-pressed="true"' : ' aria-pressed="false"'
          }>${esc(t(`filter.${f}`, lang))}<sup>${n}</sup></button>`;
        }).join('');
        filterEl.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach((b) => {
          b.addEventListener('click', () => {
            const next = b.dataset.filter as Filter;
            const url = new URL(location.href);
            if (next === 'all') url.searchParams.delete('kind');
            else url.searchParams.set('kind', next);
            history.replaceState(null, '', url);
            show(next);
          });
        });
      }
    };
    show(readFilter());
  } catch (err) {
    grid.removeAttribute('aria-busy');
    grid.innerHTML = `<p class="work-error mono">${t('grid.error', lang)}</p>`;
    console.error('[6baqa] failed to load works:', err);
  }
}

void render();
