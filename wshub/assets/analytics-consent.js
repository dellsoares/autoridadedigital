/* WS Hub — Consentimento compartilhado GA4 e eventos públicos | v2 */
(() => {
  'use strict';

  if (window.WSHubConsent) return;
  window.WSHubConsent = true;

  const path = location.pathname.replace(/index\.html$/, '').replace(/\/?$/, '/');
  if (!['/wshub/', '/wshub/cursos/'].includes(path)) return;
  const area = path === '/wshub/cursos/' ? 'catalogo' : 'home';

  function installEvents(analytics) {
    const emit = (name, params = {}) => {
      if (analytics.status() !== 'granted') return;
      analytics.event(name, { hub_area: area, ...params });
    };
    const slug = value => /^[a-z0-9][a-z0-9_-]{0,79}$/.test(value || '') ? value : '';
    const categories = new Set(['jovens','ia','comunicacao','tecnologia','carreira','institucional']);
    const sections = new Set(['cursos','propostas','aluno','ferramentas','experiencias','lab']);
    let searchTimer;
    let lastSearch = null;

    // Capture antes que o catálogo reconstrua o DOM ao selecionar um curso.
    document.addEventListener('click', e => {
      const target = e.target instanceof Element ? e.target : e.target?.parentElement;
      if (!target) return;

      const toggle = target.closest('#course-grid .course-toggle');
      if (toggle) {
        const id = slug(toggle.closest('.course-row')?.dataset.slug);
        if (id && toggle.getAttribute('aria-expanded') !== 'true') {
          emit('view_course', { course_id: id });
        }
        return;
      }
      const filter = target.closest('#filters [data-cat]');
      if (filter && categories.has(filter.dataset.cat)) {
        emit('category_filter', { course_category: filter.dataset.cat,
          filter_action: filter.getAttribute('aria-pressed') === 'true' ? 'remove' : 'apply' });
        return;
      }
      if (target.closest('#all')) {
        lastSearch = null;
        clearTimeout(searchTimer);
        emit('catalog_reset');
        return;
      }
      const tab = target.closest('.node[data-section], .module-tab[data-tab]');
      if (tab) {
        const name = tab.dataset.section || tab.dataset.tab;
        if (sections.has(name)) emit('hub_section_select', { hub_section: name });
        return;
      }

      const anchor = target.closest('a[href]');
      if (!anchor) return;
      let url;
      try { url = new URL(anchor.getAttribute('href'), location.href); } catch { return; }
      const destination = url.pathname.replace(/index\.html$/, '').replace(/\/?$/, '/');
      if (url.origin === location.origin) {
        if (destination === '/wshub/aluno/' || destination.startsWith('/wshub/aluno/')) {
          const detail = anchor.closest('.detail');
          const selected = detail && (detail.closest('.course-row') || document.querySelector('#course-grid .course-row.selected'));
          const id = slug(selected?.dataset.slug);
          if (id && anchor.closest('.detail-footer')) {
            emit('course_access_click', { course_id: id });
          } else {
            emit('portal_access');
          }
        } else if (destination === '/wshub/cursos/' && area === 'home') {
          emit('catalog_access');
        } else if (destination === '/wshub/lab/') {
          emit('lab_access_click');
        }
      }
      if (url.protocol === 'mailto:' || url.protocol === 'tel:' ||
          ['wa.me','api.whatsapp.com','web.whatsapp.com'].includes(url.hostname)) {
        const method = url.protocol === 'mailto:' ? 'email' : url.protocol === 'tel:' ? 'telefone' : 'whatsapp';
        emit('contact_click', { contact_method: method });
      }
    }, true);

    // Nunca envia termos digitados, nomes, e-mails, códigos ou conteúdo de formulários.
    const search = document.getElementById('course-search');
    search?.addEventListener('input', () => {
      clearTimeout(searchTimer);
      if (!search.value.trim()) { lastSearch = null; return; }
      if (analytics.status() !== 'granted') return;
      searchTimer = setTimeout(() => {
        if (analytics.status() !== 'granted') return;
        const current = search.value.trim();
        if (!current || current === lastSearch) return;
        lastSearch = current; // somente em memória, nunca transmitido
        const count = document.getElementById('count')?.textContent.match(/^\s*(\d+)/);
        emit('course_search', count ? { results_count: Number(count[1]) } : {});
      }, 800);
    });

    // Observa abertura real de diálogos, inclusive os acionados por botões dinâmicos.
    for (const [id, name] of [['proposal-dialog','proposal_open'], ['major-dialog','major_h_open']]) {
      const dialog = document.getElementById(id);
      if (!dialog) continue;
      let wasOpen = dialog.open;
      new MutationObserver(() => {
        if (dialog.open && !wasOpen) emit(name);
        wasOpen = dialog.open;
      }).observe(dialog, { attributes: true, attributeFilter: ['open'] });
    }

    // O Formspree recebe o POST nativo; a resposta não é observável nesta página.
    // Registra tentativa de envio, nunca lead confirmado. Não interfere no formulário.
    document.addEventListener('submit', e => {
      if (e.target?.id === 'proposal-form') emit('proposal_submit_attempt');
    });
  }

  function init() {
    const analytics = window.WSAnalytics;
    if (!analytics) return;
    installEvents(analytics);

    const style = document.createElement('style');
    style.textContent = `
      #ws-consent {
        position: fixed;
        bottom: 16px;
        left: 16px;
        z-index: 9999;
        width: min(350px, calc(100vw - 32px));
        box-sizing: border-box;
        padding: 18px;
        background: #061a34;
        color: #f5f8ff;
        border: 1px solid #cba753;
        border-radius: 14px;
        box-shadow: 0 8px 32px #0005;
        font-family: inherit;
        font-size: 13px;
        line-height: 1.6;
      }
      #ws-consent[hidden] { display: none !important; }
      #ws-consent strong { color: #ffcf70; font-size: 15px; }
      #ws-consent p { margin: 10px 0 14px; color: #d5e4f2; }
      .ws-consent-actions { display: flex; gap: 8px; }
      #ws-consent button {
        flex: 1;
        padding: 10px;
        border: 1px solid #cba753;
        border-radius: 8px;
        cursor: pointer;
        font: inherit;
        font-weight: 600;
      }
      #ws-consent-accept { background: #ffcf70; color: #061a34; }
      #ws-consent-reject { background: transparent; color: #f5f8ff; }
      #ws-consent-settings {
        display: block;
        margin: 12px auto;
        padding: 4px 8px;
        background: transparent;
        border: 0;
        color: inherit;
        font: inherit;
        font-size: 12px;
        text-decoration: underline;
        cursor: pointer;
      }
      #ws-consent button:focus-visible,
      #ws-consent-settings:focus-visible {
        outline: 2px solid #ffcf70;
        outline-offset: 3px;
      }
    `;
    document.head.appendChild(style);

    const banner = document.createElement('section');
    banner.id = 'ws-consent';
    banner.setAttribute('aria-label', 'Privacidade e cookies');
    banner.innerHTML = `
      <strong>Privacidade e cookies</strong>
      <p>
        Utilizamos cookies opcionais do Google Analytics
        para entender como o WS Hub é utilizado e melhorar
        sua experiência. Você pode recusar sem perder
        acesso ao conteúdo.
      </p>
      <div class="ws-consent-actions">
        <button type="button" id="ws-consent-reject">Recusar</button>
        <button type="button" id="ws-consent-accept">Aceitar análise</button>
      </div>
    `;
    banner.hidden = analytics.status() !== null;
    document.body.appendChild(banner);

    const settings = document.createElement('button');
    settings.type = 'button';
    settings.id = 'ws-consent-settings';
    settings.textContent = 'Privacidade e cookies';
    (document.querySelector('footer') || document.body).appendChild(settings);

    banner.querySelector('#ws-consent-accept').addEventListener('click', () => {
      analytics.accept();
      banner.hidden = true;
      settings.focus();
    });
    banner.querySelector('#ws-consent-reject').addEventListener('click', () => {
      analytics.reject();
      banner.hidden = true;
      settings.focus();
    });
    settings.addEventListener('click', () => {
      banner.hidden = false;
      banner.querySelector('#ws-consent-reject').focus();
    });
  }

  function start() {
    if (window.WSAnalytics) { init(); return; }
    const script = document.createElement('script');
    script.src = '/shared/analytics.js';
    script.onload = init;
    document.head.appendChild(script);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
