(function(){
  const CHRONOS = window.CHRONOS = window.CHRONOS || {};
  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => Array.from(root.querySelectorAll(selector));

  function getState(){
    return CHRONOS.state || (CHRONOS.state = { cart: [] });
  }

  function getCartApi(){
    return window.phpApi?.cart || null;
  }

  function isAdminPage(){
    if (typeof CHRONOS.IS_ADMIN_PAGE === 'boolean') return CHRONOS.IS_ADMIN_PAGE;
    const page = document.body?.dataset?.page || '';
    return page.startsWith('admin-');
  }

  function normalizeCartItems(items){
    if (!Array.isArray(items)) return [];
    return items.map((item) => {
      const product = CHRONOS.normalizeProduct?.(item?.product);
      const quantity = Math.max(1, Number(item?.quantity || 1));
      if (!product) return null;
      return { product, quantity };
    }).filter(Boolean);
  }

  function saveCart(items){
    const state = getState();
    state.cart = normalizeCartItems(items);
    updateCartUI();
    return state.cart;
  }

  async function loadCart(options = {}){
    const api = getCartApi();
    if (!api) return [];
    const { data, error } = await api.get();
    if (error) {
      if (!options.silent) {
        CHRONOS.showToast('Ошибка корзины: ' + error.message, 'error');
      }
      return getState().cart || [];
    }
    return normalizeCartItems(data);
  }

  async function initCart(options = {}){
    const items = await loadCart(options);
    saveCart(items);
    return items;
  }

  async function addToCart(product){
    const api = getCartApi();
    if (!api || !product?.id) {
      CHRONOS.showToast('Ошибка корзины: backend недоступен', 'error');
      return;
    }
    const { data, error } = await api.add(product.id, 1);
    if (error) {
      CHRONOS.showToast('Ошибка корзины: ' + error.message, 'error');
      return;
    }
    saveCart(data);
    openCart();
    CHRONOS.showToast('Товар добавлен в корзину');
  }

  async function updateQuantity(id, quantity){
    const api = getCartApi();
    if (!api) {
      CHRONOS.showToast('Ошибка корзины: backend недоступен', 'error');
      return;
    }
    const { data, error } = quantity <= 0
      ? await api.remove(id)
      : await api.setQuantity(id, quantity);
    if (error) {
      CHRONOS.showToast('Ошибка корзины: ' + error.message, 'error');
      return;
    }
    saveCart(data);
  }

  async function clearCart(options = {}){
    const api = getCartApi();
    if (!api) {
      saveCart([]);
      return [];
    }
    const { data, error } = await api.clear();
    if (error) {
      if (!options.silent) {
        CHRONOS.showToast('Ошибка корзины: ' + error.message, 'error');
      }
      return getState().cart || [];
    }
    return saveCart(data);
  }

  function cartTotals(){
    const state = getState();
    const totalItems = state.cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    const totalPrice = state.cart.reduce((sum, item) => sum + Number(item.product.priceNum || 0) * Number(item.quantity || 0), 0);
    return { totalItems, totalPrice };
  }

  function syncCartState(isOpen){
    const overlay = $('#cart-overlay');
    const panel = $('#cart-panel');
    document.body.classList.toggle('cart-open', isOpen);
    [overlay, panel].forEach((element) => {
      if (!element) return;
      element.classList.toggle('open', isOpen);
      element.setAttribute('aria-hidden', String(!isOpen));
      if ('inert' in element) element.inert = !isOpen;
    });
  }

  function openCart(){
    syncCartState(true);
  }

  function closeCart(){
    syncCartState(false);
  }

  function renderCartPanel(){
    const state = getState();
    const { totalItems, totalPrice } = cartTotals();
    const prefix = isAdminPage() ? '../' : '';
    return `
      <div class="cart-drawer-head">
        <div class="flex items-center gap-3">
          <span class="cart-drawer-bag">${CHRONOS.icon('bag',18)}</span>
          <span class="text-sm tracking-[0.15em] uppercase font-body text-foreground">Корзина (${totalItems})</span>
        </div>
        <button id="cart-close-btn" class="cart-drawer-close" aria-label="Закрыть корзину">${CHRONOS.icon('close',20)}</button>
      </div>
      <div class="cart-drawer-body ${state.cart.length ? '' : 'is-empty'}">
        ${state.cart.length ? state.cart.map((item) => `
          <div class="cart-item-react">
            <a href="${prefix}product.html?id=${encodeURIComponent(item.product.slug || item.product.id)}" class="cart-item-thumb">
              <img src="${CHRONOS.productImage(item.product)}" alt="${CHRONOS.escapeAttr(item.product.name)}" class="w-full h-full object-contain">
            </a>
            <div class="cart-item-main">
              <div>
                <a href="${prefix}product.html?id=${encodeURIComponent(item.product.slug || item.product.id)}" class="cart-item-title">${CHRONOS.safeText(item.product.name)}</a>
                <p class="cart-item-subtitle">${CHRONOS.safeText(item.product.subtitle || '')}</p>
              </div>
              <div class="cart-item-bottom">
                <div class="cart-item-qty">
                  <button class="qty-minus" data-id="${CHRONOS.escapeAttr(item.product.id)}" aria-label="Уменьшить">${CHRONOS.icon('minus',12)}</button>
                  <span>${item.quantity}</span>
                  <button class="qty-plus" data-id="${CHRONOS.escapeAttr(item.product.id)}" aria-label="Увеличить">${CHRONOS.icon('plus',12)}</button>
                </div>
                <span class="cart-item-price numeric-ui">${CHRONOS.formatPrice(item.product.priceNum * item.quantity)}</span>
              </div>
            </div>
            <button class="remove-item cart-item-remove" data-id="${CHRONOS.escapeAttr(item.product.id)}" aria-label="Удалить">${CHRONOS.icon('close',14)}</button>
          </div>`).join('') : `
          <div class="cart-empty-react">
            <div class="cart-empty-icon">${CHRONOS.icon('bag',48)}</div>
            <p class="text-muted-foreground font-body text-sm">Ваша корзина пуста</p>
            <button id="cart-continue-btn" class="cart-continue-btn">Продолжить покупки</button>
          </div>`}
      </div>
      ${state.cart.length ? `
      <div class="cart-drawer-foot">
        <div class="flex items-center justify-between">
          <span class="text-sm tracking-[0.1em] uppercase font-body text-muted-foreground">Итого</span>
          <span class="text-xl font-display text-foreground numeric-ui">${CHRONOS.formatPrice(totalPrice)}</span>
        </div>
        <a href="${prefix}checkout.html" class="w-full py-4 text-sm tracking-[0.2em] uppercase font-body bg-foreground text-background text-center hover:bg-foreground/90 transition-colors block">Оформить заказ</a>
        <button id="cart-continue-btn" class="cart-continue-secondary">Продолжить покупки</button>
      </div>` : ''}`;
  }

  function updateCartUI(){
    const state = getState();
    const panel = $('#cart-panel');
    if (!panel) return;
    panel.innerHTML = renderCartPanel();
    $('#cart-close-btn')?.addEventListener('click', closeCart);
    $('#cart-continue-btn')?.addEventListener('click', closeCart);
    $$('.remove-item', panel).forEach((btn) => btn.addEventListener('click', (event) => {
      void updateQuantity(event.currentTarget.dataset.id, 0);
    }));
    $$('.qty-minus', panel).forEach((btn) => btn.addEventListener('click', (event) => {
      const id = event.currentTarget.dataset.id;
      const item = state.cart.find((entry) => CHRONOS.sameId(entry.product.id, id));
      if (item) void updateQuantity(id, item.quantity - 1);
    }));
    $$('.qty-plus', panel).forEach((btn) => btn.addEventListener('click', (event) => {
      const id = event.currentTarget.dataset.id;
      const item = state.cart.find((entry) => CHRONOS.sameId(entry.product.id, id));
      if (item) void updateQuantity(id, item.quantity + 1);
    }));
    CHRONOS.renderHeader?.();
  }

  Object.assign(CHRONOS, {
    loadCart,
    saveCart,
    initCart,
    addToCart,
    updateQuantity,
    clearCart,
    cartTotals,
    openCart,
    closeCart,
    syncCartState,
    renderCartPanel,
    updateCartUI,
  });
})();
