(function(){
  const CHRONOS = window.CHRONOS = window.CHRONOS || {};
  const page = document.body.dataset.page;
  const IS_ADMIN_PAGE = !!(page && page.startsWith('admin-'));
  const sb = window.supabaseClient || null;

  CHRONOS.page = page;
  CHRONOS.IS_ADMIN_PAGE = IS_ADMIN_PAGE;
  CHRONOS.BASE = IS_ADMIN_PAGE ? '..' : '.';
  CHRONOS.sb = sb;
  CHRONOS.BRAND_NAME = 'Галерея Времени';
  CHRONOS.DEFAULT_META_DESCRIPTION = `${CHRONOS.BRAND_NAME} — бутик оригинальных часов мировых марок с гарантией, подбором и доставкой.`;

  CHRONOS.state = {
    session: null,
    user: null,
    isAdmin: false,
    cart: [],
    products: [],
    content: {},
    reviews: [],
    backendError: null,
  };

  function rememberBackendError(message){
    if (!message) return;
    CHRONOS.state.backendError = CHRONOS.state.backendError || message;
  }

  async function loadProducts(){
    const state = CHRONOS.state;
    if (!sb || typeof sb.from !== 'function') {
      state.products = [];
      rememberBackendError('Товары загружаются только из БД. Проверьте backend API.');
      return;
    }
    const { data, error } = await sb.from('products').select('*').eq('is_active', true).order('created_at', { ascending: false });
    if (error) {
      console.warn('Не удалось загрузить товары из API.', error);
      state.products = [];
      rememberBackendError(error.message);
      return;
    }
    state.products = Array.isArray(data) ? data.map(CHRONOS.normalizeProduct) : [];
  }

  async function loadReviews(){
    const state = CHRONOS.state;
    if (!sb || typeof sb.from !== 'function') {
      state.reviews = [];
      return;
    }
    const { data, error } = await sb.from('reviews').select('*').eq('status', 'approved').order('created_at', { ascending: false });
    if (error) {
      console.warn('Не удалось загрузить отзывы из API.', error);
      state.reviews = [];
      rememberBackendError(error.message);
      return;
    }
    state.reviews = Array.isArray(data) ? data.map(CHRONOS.normalizeReview).filter(Boolean) : [];
  }

  async function loadContent(){
    const state = CHRONOS.state;
    state.content = {};
    if (!sb || typeof sb.from !== 'function') {
      rememberBackendError('Контент загружается только из БД. Проверьте backend API.');
      return;
    }
    const { data, error } = await sb.from('site_content').select('*');
    if (error) {
      console.warn('Не удалось загрузить контент сайта из API.', error);
      rememberBackendError(error.message);
      return;
    }
    (data || []).forEach((item) => {
      state.content[item.section_key] = item;
    });
  }

  function findProduct(id){
    return CHRONOS.state.products.find((product) => product.slug === id || CHRONOS.sameId(product.id, id));
  }

  function setPageMeta(title, description){
    document.title = title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) return;
    const safeDescription = String(description || CHRONOS.DEFAULT_META_DESCRIPTION)
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 155) || CHRONOS.DEFAULT_META_DESCRIPTION;
    metaDesc.setAttribute('content', safeDescription);
  }

  function initScrollProgress() {
    document.querySelector('.scroll-progress')?.remove();

    const bar = document.createElement('div');
    bar.className = 'scroll-progress';
    document.body.prepend(bar);

    const syncProgress = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? (window.scrollY / max) * 100 : 0;
      bar.style.width = pct + '%';
    };

    window.addEventListener('scroll', syncProgress, { passive: true });
    syncProgress();
  }

  function initScrollToTop() {
    document.querySelector('.scroll-top-btn')?.remove();

    const btn = document.createElement('button');
    btn.className = 'scroll-top-btn';
    btn.setAttribute('aria-label', 'Наверх');
    btn.innerHTML = `<i class="ph-thin ph-arrow-up" style="font-size:18px"></i>`;
    document.body.appendChild(btn);

    const syncVisibility = () => {
      btn.classList.toggle('visible', window.scrollY > 500);
    };

    window.addEventListener('scroll', syncVisibility, { passive: true });
    btn.addEventListener('click', () => {
      if (typeof CHRONOS.scrollTo === 'function') {
        CHRONOS.scrollTo('top');
        return;
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    syncVisibility();
  }

  Object.assign(CHRONOS, {
    loadProducts,
    loadReviews,
    loadContent,
    findProduct,
    setPageMeta,
    initScrollProgress,
    initScrollToTop,
  });

  async function main(){
    const isAdminPage = IS_ADMIN_PAGE;

    if (!isAdminPage) {
      await CHRONOS.initSmoothScroll?.();
      document.querySelector('#cart-overlay')?.addEventListener('click', CHRONOS.closeCart);
      CHRONOS.initScrollProgress?.();
      CHRONOS.initScrollToTop?.();
    }

    await CHRONOS.initAuth();

    if (!isAdminPage) {
      await Promise.all([loadProducts(), loadContent(), loadReviews(), CHRONOS.initCart?.({ silent: true })]);

      CHRONOS.renderHeader?.();
      CHRONOS.renderFooter?.();
      CHRONOS.updateCartUI?.();
      CHRONOS.closeCart?.();
    }

    if (!isAdminPage && CHRONOS.state.backendError) {
      setTimeout(() => CHRONOS.showToast(CHRONOS.state.backendError, 'error'), 300);
    }

    if (sb && sb.auth && typeof sb.auth.onAuthStateChange === 'function') {
      sb.auth.onAuthStateChange(async (_event, session) => {
        await CHRONOS.applySessionState(session || null);
        if (!isAdminPage) {
          await CHRONOS.initCart?.({ silent: true });
          CHRONOS.renderHeader?.();
          CHRONOS.updateCartUI?.();
        }
      });
    }

    switch(page){
      case 'home':
        CHRONOS.renderHomePage();
        CHRONOS.animateCounters?.();
        break;
      case 'catalog':
        await CHRONOS.renderCatalogPage();
        break;
      case 'product':
        await CHRONOS.renderProductPage();
        break;
      case 'checkout':
        await CHRONOS.renderCheckoutPage();
        break;
      case 'auth':
        CHRONOS.renderAuthPage();
        break;
      case 'profile':
        await CHRONOS.renderProfilePage();
        break;
      case 'admin-dashboard':
        await CHRONOS.renderAdminDashboard();
        break;
      case 'admin-products':
        await CHRONOS.renderAdminProducts();
        break;
      case 'admin-orders':
        await CHRONOS.renderAdminOrders();
        break;
      case 'admin-reviews':
        await CHRONOS.renderAdminReviews();
        break;
      case 'admin-content':
        location.href = 'index.html';
        break;
      default:
        document.querySelector('#app').innerHTML = '<div class="min-h-screen flex items-center justify-center"><p>Страница не найдена</p></div>';
    }

    if (!isAdminPage) {
      CHRONOS.closeCart?.();
    }
    CHRONOS.initAnimations?.(document);
    CHRONOS.handleInitialHashScroll?.();
  }

  main();
})();
