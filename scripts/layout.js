(function(){
  const CHRONOS = window.CHRONOS = window.CHRONOS || {};
  const $ = (selector, root=document) => root.querySelector(selector);
  const BRAND_NAME = CHRONOS.BRAND_NAME || 'Галерея Времени';
  const ESCAPED_BRAND_NAME = CHRONOS.safeText(BRAND_NAME);

  function brandMarkInline(extraClass=''){
    const className = ['brand-mark', 'brand-mark-inline', extraClass].filter(Boolean).join(' ');
    return `<span class="${className}">${ESCAPED_BRAND_NAME}</span>`;
  }

  function getState(){
    return CHRONOS.state || { cart: [], content: {}, user: null, isAdmin: false };
  }

  function getPage(){
    return CHRONOS.page || document.body?.dataset?.page || '';
  }

  function isAdminPage(){
    if (typeof CHRONOS.IS_ADMIN_PAGE === 'boolean') return CHRONOS.IS_ADMIN_PAGE;
    return getPage().startsWith('admin-');
  }

  function clearAnimatedPanelState(panel){
    if (!panel) return;
    clearTimeout(panel._hideTimer);
    if (panel._panelAnimationFrame) {
      cancelAnimationFrame(panel._panelAnimationFrame);
      panel._panelAnimationFrame = null;
    }
    if (panel._onPanelTransitionEnd) {
      panel.removeEventListener('transitionend', panel._onPanelTransitionEnd);
      panel._onPanelTransitionEnd = null;
    }
  }

  function getAnimatedPanelExpandedHeight(panel){
    if (!panel) return 0;
    const styles = window.getComputedStyle(panel);
    const borderTop = parseFloat(styles.borderTopWidth || '0') || 0;
    const borderBottom = parseFloat(styles.borderBottomWidth || '0') || 0;
    return Math.ceil(panel.scrollHeight + borderTop + borderBottom);
  }

  function finishAnimatedPanelHide(panel){
    if (!panel) return;
    panel.classList.add('hidden');
    panel.style.height = '0px';
    clearAnimatedPanelState(panel);
  }

  function showAnimatedPanel(panel){
    if (!panel) return;
    clearAnimatedPanelState(panel);
    const startHeight = panel.getBoundingClientRect().height;
    panel.classList.remove('hidden');
    panel.style.height = `${startHeight}px`;
    panel.offsetHeight;
    panel.classList.add('open');
    const targetHeight = getAnimatedPanelExpandedHeight(panel);
    panel._onPanelTransitionEnd = (event) => {
      if (event.target !== panel || event.propertyName !== 'height') return;
      if (!panel.classList.contains('open')) return;
      panel.style.height = 'auto';
      clearAnimatedPanelState(panel);
    };
    panel.addEventListener('transitionend', panel._onPanelTransitionEnd);
    panel._panelAnimationFrame = requestAnimationFrame(() => {
      panel.style.height = `${targetHeight}px`;
    });
  }

  function hideAnimatedPanel(panel){
    if (!panel) return;
    clearAnimatedPanelState(panel);
    panel.style.height = `${panel.getBoundingClientRect().height}px`;
    panel.offsetHeight;
    panel.classList.remove('open');
    panel._onPanelTransitionEnd = (event) => {
      if (event.target !== panel || event.propertyName !== 'height') return;
      if (!panel.classList.contains('open')) finishAnimatedPanelHide(panel);
    };
    panel.addEventListener('transitionend', panel._onPanelTransitionEnd);
    panel._panelAnimationFrame = requestAnimationFrame(() => {
      panel.style.height = '0px';
    });
    panel._hideTimer = setTimeout(() => {
      if (!panel.classList.contains('open')) finishAnimatedPanelHide(panel);
    }, 380);
  }

  const REVEAL_THRESHOLD = 0.08;
  const REVEAL_ROOT_MARGIN = '0px 0px -12% 0px';
  const INITIAL_REVEAL_VIEWPORT_RATIO = 0.72;
  const INITIAL_REVEAL_MIN_BOTTOM_RATIO = 0.12;
  const DEFAULT_REVEAL_DISTANCE = '30px';
  const DEFAULT_REVEAL_DURATION = '.8s';
  const CARD_STAGGER_MS = 150;
  const LENIS_SCRIPT_SRC = 'https://cdn.jsdelivr.net/npm/lenis@1.3.21/dist/lenis.min.js';
  const CARD_SELECTOR = '.product-card, .feature-card, .review-card, .bg-card, .admin-list-card, .profile-order-card, .faq-item';
  const BLOCK_SELECTOR = '.catalog-back, .catalog-hero, .catalog-controls, .catalog-meta, .admin-sidebar, .admin-main > *, .form-grid > div, .space-y-4 > div, [data-anim]';
  const HEADING_SELECTOR = 'main h1, main h2, main h3, footer h3';
  const COUNTER_DURATION_MS = 2600;
  const COUNTER_FRAME_MS = 1000 / 24;

  function setMotionVar(element, name, value, force=false){
    if (!element) return;
    if (force || !element.style.getPropertyValue(name)) {
      element.style.setProperty(name, value);
    }
  }

  function isCardTarget(element){
    return !!(element && element.matches(CARD_SELECTOR));
  }

  function isHeadingTarget(element){
    if (!element || !element.matches(HEADING_SELECTOR)) return false;
    return !element.closest(CARD_SELECTOR);
  }

  function getSiblingMotionIndex(element, matcher){
    if (!element?.parentElement) return 0;
    const siblings = Array.from(element.parentElement.children).filter((item) => matcher(item));
    const index = siblings.indexOf(element);
    return index < 0 ? 0 : index;
  }

  function shouldRevealImmediately(element){
    if (!element) return false;
    const rect = element.getBoundingClientRect();
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 0;
    if (!viewportHeight) return false;

    return rect.top <= viewportHeight * INITIAL_REVEAL_VIEWPORT_RATIO
      && rect.bottom >= viewportHeight * INITIAL_REVEAL_MIN_BOTTOM_RATIO;
  }

  function bindRevealElement(element, type='block'){
    if (!element || element.classList.contains('reveal-bound')) return;

    element.classList.add('reveal', 'reveal-bound');
    element.dataset.motionType = type;

    if (!element.dataset.anim) {
      element.dataset.anim = 'up';
    }

    setMotionVar(element, '--reveal-distance', DEFAULT_REVEAL_DISTANCE);
    setMotionVar(element, '--reveal-duration', DEFAULT_REVEAL_DURATION);

    if (type === 'heading') {
      element.style.setProperty('--reveal-delay', '0ms');
      return;
    }

    if (type === 'card') {
      const staggerIndex = Math.min(getSiblingMotionIndex(element, isCardTarget), 8);
      element.style.setProperty('--reveal-delay', `${staggerIndex * CARD_STAGGER_MS}ms`);
      return;
    }

    if (!element.style.getPropertyValue('--reveal-delay')) {
      element.style.setProperty('--reveal-delay', '0ms');
    }
  }

  function ensureRevealObserver(){
    if (CHRONOS.revealObserver) return CHRONOS.revealObserver;
    if (typeof window.IntersectionObserver !== 'function') return null;

    CHRONOS.revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, {
      threshold: REVEAL_THRESHOLD,
      rootMargin: REVEAL_ROOT_MARGIN
    });

    return CHRONOS.revealObserver;
  }

  function startCounterTicker(){
    if (CHRONOS.counterTickerRunning) return;
    CHRONOS.counterTickerRunning = true;

    function tick(now) {
      const activeCounters = CHRONOS.activeCounters || new Set();

      activeCounters.forEach((state) => {
        if (!state.startTime) {
          state.startTime = now;
        }

        const elapsed = now - state.startTime;
        const progress = Math.min(elapsed / state.duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const nextValue = progress >= 1 ? state.target : Math.round(eased * state.target);
        const shouldFlush = (now - state.lastFlush) >= COUNTER_FRAME_MS || progress >= 1;

        if (shouldFlush && nextValue !== state.currentValue) {
          state.currentValue = nextValue;
          state.element.textContent = `${nextValue}${state.suffix}`;
          state.lastFlush = now;
        }

        if (progress >= 1) {
          state.element.textContent = `${state.target}${state.suffix}`;
          activeCounters.delete(state);
        }
      });

      if (activeCounters.size) {
        requestAnimationFrame(tick);
        return;
      }

      CHRONOS.counterTickerRunning = false;
    }

    requestAnimationFrame(tick);
  }

  function queueCounterAnimation(element, target, suffix){
    CHRONOS.activeCounters = CHRONOS.activeCounters || new Set();

    CHRONOS.activeCounters.add({
      element,
      target,
      suffix,
      duration: target >= 100 ? COUNTER_DURATION_MS : 2200,
      startTime: 0,
      currentValue: -1,
      lastFlush: 0,
    });

    startCounterTicker();
  }

  function initCounters(root=document){
    const counters = root.querySelectorAll('[data-counter]');
    if (!counters.length) return;

    if (typeof window.IntersectionObserver !== 'function') {
      counters.forEach((element) => {
        const target = parseInt(element.dataset.counter || '', 10);
        const suffix = element.dataset.suffix || '';
        if (!Number.isNaN(target)) element.textContent = `${target}${suffix}`;
      });
      return;
    }

    if (!CHRONOS.counterObserver) {
      CHRONOS.counterObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;

          const element = entry.target;
          if (element.dataset.counterAnimated === 'true') {
            observer.unobserve(element);
            return;
          }

          const target = parseInt(element.dataset.counter || '', 10);
          const suffix = element.dataset.suffix || '';
          if (Number.isNaN(target)) {
            observer.unobserve(element);
            return;
          }

          element.dataset.counterAnimated = 'true';
          queueCounterAnimation(element, target, suffix);
          observer.unobserve(element);
        });
      }, { threshold: REVEAL_THRESHOLD });
    }

    counters.forEach((element) => {
      if (element.dataset.counterObserved === 'true') return;
      const suffix = element.dataset.suffix || '';
      element.textContent = `0${suffix}`;
      element.dataset.counterObserved = 'true';
      CHRONOS.counterObserver.observe(element);
    });
  }

  function initAnimations(root=document){
    root.querySelectorAll(BLOCK_SELECTOR).forEach((element) => bindRevealElement(element, isCardTarget(element) ? 'card' : 'block'));
    root.querySelectorAll(CARD_SELECTOR).forEach((element) => bindRevealElement(element, 'card'));
    root.querySelectorAll(HEADING_SELECTOR).forEach((element) => {
      if (isHeadingTarget(element)) bindRevealElement(element, 'heading');
    });

    root.querySelectorAll('.product-card, .bg-card, .icon-btn').forEach((element) => element.classList.add('lift-hover'));
    root.querySelectorAll('a.border, button.border, .catalog-filter-btn, .icon-btn').forEach((element) => element.classList.add('btn-animated'));

    const observer = ensureRevealObserver();
    if (observer) {
      root.querySelectorAll('.reveal').forEach((element) => {
        if (element.dataset.revealObserved === 'true') return;
        element.dataset.revealObserved = 'true';
        observer.observe(element);
      });
    } else {
      root.querySelectorAll('.reveal').forEach((element) => element.classList.add('is-visible'));
    }

    requestAnimationFrame(() => {
      root.querySelectorAll('.reveal').forEach((element) => {
        if (shouldRevealImmediately(element)) {
          element.classList.add('is-visible');
        }
      });
    });

    initCounters(root);
  }

  function loadExternalScript(src, key){
    if (document.querySelector(`script[data-loader="${key}"]`)) {
      return new Promise((resolve, reject) => {
        const existing = document.querySelector(`script[data-loader="${key}"]`);
        if (existing.dataset.loaded === 'true') {
          resolve();
          return;
        }
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)), { once: true });
      });
    }

    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.dataset.loader = key;
      script.addEventListener('load', () => {
        script.dataset.loaded = 'true';
        resolve();
      }, { once: true });
      script.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)), { once: true });
      document.head.appendChild(script);
    });
  }

  function getHeaderOffset(){
    const header = document.querySelector('#site-header header');
    return header ? Math.round(header.getBoundingClientRect().height + 12) : 0;
  }

  function normalizePathname(pathname){
    const normalized = String(pathname || '/').replace(/\/index\.html$/i, '/');
    return normalized === '' ? '/' : normalized;
  }

  function resolveScrollTop(target, offset=getHeaderOffset()){
    if (typeof target === 'number') return Math.max(0, target);
    if (target === 'top' || target === 'start') return 0;
    if (target === 'bottom' || target === 'end') return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    let element = null;

    if (target instanceof HTMLElement) {
      element = target;
    } else if (typeof target === 'string') {
      try {
        element = document.querySelector(target);
      } catch (_error) {
        element = null;
      }
    }

    if (!element) return null;
    return Math.max(0, window.scrollY + element.getBoundingClientRect().top - offset);
  }

  function scrollToTarget(target, options={}){
    const scrollTop = resolveScrollTop(target, options.offset ?? getHeaderOffset());
    if (scrollTop === null) return;

    if (CHRONOS.lenis && typeof CHRONOS.lenis.scrollTo === 'function') {
      CHRONOS.lenis.scrollTo(scrollTop, {
        duration: options.duration,
        lerp: options.lerp,
        immediate: options.immediate,
        lock: options.lock,
        force: options.force,
        onComplete: options.onComplete,
      });
      return;
    }

    window.scrollTo({ top: scrollTop, behavior: options.immediate ? 'auto' : 'smooth' });
    if (typeof options.onComplete === 'function') {
      requestAnimationFrame(options.onComplete);
    }
  }

  function bindAnchorScrolling(){
    if (CHRONOS.anchorScrollBound) return;
    CHRONOS.anchorScrollBound = true;

    document.addEventListener('click', (event) => {
      const link = event.target.closest('a[href]');
      if (!link || link.target === '_blank' || event.defaultPrevented) return;

      const rawHref = link.getAttribute('href') || '';
      if (!rawHref.includes('#')) return;

      let url;
      try {
        url = new URL(link.href, window.location.href);
      } catch (_error) {
        return;
      }

      if (url.origin !== window.location.origin || normalizePathname(url.pathname) !== normalizePathname(window.location.pathname) || !url.hash) return;

      const hash = decodeURIComponent(url.hash);
      let target = null;

      try {
        target = document.querySelector(hash);
      } catch (_error) {
        target = null;
      }

      if (!target) return;

      event.preventDefault();
      history.pushState(null, '', url.hash);
      scrollToTarget(target);
    });

    window.addEventListener('hashchange', () => {
      CHRONOS.initialHashHandled = false;
      handleInitialHashScroll();
    });
  }

  async function initSmoothScroll(){
    if (CHRONOS.lenisInitPromise) return CHRONOS.lenisInitPromise;

    CHRONOS.lenisInitPromise = (async () => {
      bindAnchorScrolling();

      $('#cart-panel')?.setAttribute('data-lenis-prevent', '');

      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        return null;
      }

      if (typeof window.Lenis !== 'function') {
        try {
          await loadExternalScript(LENIS_SCRIPT_SRC, 'lenis');
        } catch (error) {
          console.warn('Lenis failed to load.', error);
          return null;
        }
      }

      if (typeof window.Lenis !== 'function') return null;
      if (CHRONOS.lenis) return CHRONOS.lenis;

      const lenis = new window.Lenis({
        autoRaf: true,
        smoothWheel: true,
        syncTouch: false,
        allowNestedScroll: true,
        lerp: 0.085,
        wheelMultiplier: 0.95,
      });

      CHRONOS.lenis = lenis;
      document.documentElement.classList.add('lenis');
      return lenis;
    })();

    return CHRONOS.lenisInitPromise;
  }

  function handleInitialHashScroll(){
    if (CHRONOS.initialHashHandled) return;

    const hash = decodeURIComponent(window.location.hash || '');
    if (!hash || hash === '#') return;

    let target = null;
    try {
      target = document.querySelector(hash);
    } catch (_error) {
      target = null;
    }

    if (!target) return;

    CHRONOS.initialHashHandled = true;
    requestAnimationFrame(() => requestAnimationFrame(() => scrollToTarget(target)));
  }

  function renderHeader(){
    const state = getState();
    const { totalItems } = CHRONOS.cartTotals();
    const header = $('#site-header');
    if (!header) return;
    const homePrefix = isAdminPage() ? '../' : '';
    const profileHref = `${homePrefix}${state.user ? 'profile.html' : 'auth.html'}`;
    header.innerHTML = `
      <header class="fixed top-0 left-0 right-0 z-40 bg-background/80 header-blur site-header-classic">
        <div class="section-padding site-header-classic-bar flex items-center justify-between h-20">
          <a href="${homePrefix}index.html" class="brand-mark text-2xl tracking-[0.04em] text-foreground site-brand-link site-brand-animated">${CHRONOS.BRAND_NAME || 'Галерея Времени'}</a>
          <nav class="site-nav site-nav-links" id="site-nav">
            <a href="${homePrefix}index.html" class="text-sm tracking-[0.15em] uppercase text-muted-foreground hover:text-foreground transition-colors font-body site-nav-link">Главная</a>
            <a href="${homePrefix}catalog.html" class="text-sm tracking-[0.15em] uppercase text-muted-foreground hover:text-foreground transition-colors font-body site-nav-link">Каталог</a>
            <a href="${homePrefix}index.html#about" class="text-sm tracking-[0.15em] uppercase text-muted-foreground hover:text-foreground transition-colors duration-300 font-body site-nav-link">О нас</a>
            <a href="${homePrefix}index.html#showroom" class="text-sm tracking-[0.15em] uppercase text-muted-foreground hover:text-foreground transition-colors duration-300 font-body site-nav-link">Контакты</a>
            <a href="${profileHref}" class="text-sm tracking-[0.15em] uppercase text-muted-foreground hover:text-foreground transition-colors font-body site-nav-link site-nav-mobile-only">${state.user ? 'Профиль' : 'Войти'}</a>
            ${state.isAdmin ? `<a href="${homePrefix}admin/index.html" class="text-sm tracking-[0.15em] uppercase text-muted-foreground hover:text-foreground transition-colors font-body site-nav-link site-nav-mobile-only">Админ</a>` : ''}
          </nav>
          <div class="flex items-center gap-5 site-header-actions">
            <button class="burger-btn" id="burger-btn" aria-label="Меню" aria-expanded="false" aria-controls="site-nav">
              <span></span><span></span><span></span>
            </button>
            ${state.isAdmin ? `<a href="${homePrefix}admin/index.html" class="text-foreground hover:text-muted-foreground transition-colors site-header-action-link" aria-label="Админ">${CHRONOS.icon('shield',20)}</a>` : ''}
            <a href="${profileHref}" class="text-foreground hover:text-muted-foreground transition-colors site-header-action-link" aria-label="Профиль">${CHRONOS.icon('user',20)}</a>
            <button id="cart-open-btn" class="header-icon-btn relative text-foreground hover:text-muted-foreground transition-colors" aria-label="Корзина">
              ${CHRONOS.icon('bag',20)}
              ${totalItems > 0 ? `<span class="cart-count-badge">${totalItems}</span>` : ''}
            </button>
          </div>
        </div>
        <div class="divider-line"></div>
      </header>`;
    $('#cart-open-btn')?.addEventListener('click', CHRONOS.openCart);
    const burger = document.getElementById('burger-btn');
    const nav = document.getElementById('site-nav');
    if (burger && nav) {
      burger.addEventListener('click', () => {
        const isOpen = nav.classList.toggle('nav-open');
        burger.setAttribute('aria-expanded', String(isOpen));
      });
      nav.querySelectorAll('.site-nav-link').forEach((link) => link.addEventListener('click', () => {
        nav.classList.remove('nav-open');
        burger.setAttribute('aria-expanded', 'false');
      }));
    }
  }

  function renderFooter(){
    const footer = $('#site-footer');
    if (!footer || isAdminPage()) {
      if (footer) footer.innerHTML = '';
      return;
    }
    const content = getState().content || {};
    footer.innerHTML = `
      <footer id="contacts" class="py-16 section-padding border-t border-border">
        <div class="grid md:grid-cols-3 gap-12">
          <div>
            <h3 class="brand-mark text-2xl tracking-[0.04em] text-foreground mb-4 site-footer-brand">${BRAND_NAME}</h3>
            <p class="text-sm text-muted-foreground font-body leading-relaxed">${CHRONOS.safeText(content.footer?.title || 'Минималистичные часы')}<br />${CHRONOS.safeText(content.footer?.subtitle || 'премиум-класса с 2014 года.')}</p>
          </div>
          <div>
            <p class="text-sm tracking-[0.2em] uppercase text-foreground font-body mb-4">Контакты</p>
            <div class="flex flex-col gap-2 text-sm text-muted-foreground font-body">
              <span>chronos@yandex.ru</span>
              <span>+7 (495) 123-45-67</span>
              <span>Москва, ул. Тверская, 12</span>
            </div>
          </div>
          <div>
            <p class="text-sm tracking-[0.2em] uppercase text-foreground font-body mb-4">Навигация</p>
            <div class="flex flex-col gap-2 text-sm text-muted-foreground font-body">
              <a href="index.html#коллекция" class="hover:text-foreground transition-colors">Коллекция</a>
              <a href="index.html#about" class="hover:text-foreground transition-colors">О нас</a>
              <a href="index.html#showroom" class="hover:text-foreground transition-colors">Контакты</a>
            </div>
          </div>
        </div>
        <div class="divider-line mt-12 mb-8"></div>
        <p class="text-xs text-muted-foreground font-body text-center">© 2026 ${brandMarkInline()}. Все права защищены.</p>
      </footer>`;
  }

  Object.assign(CHRONOS, {
    showAnimatedPanel,
    hideAnimatedPanel,
    initAnimations,
    initCounters,
    initSmoothScroll,
    scrollTo: scrollToTarget,
    handleInitialHashScroll,
    renderHeader,
    renderFooter,
  });
})();
