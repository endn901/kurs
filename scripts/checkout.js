(function(){
  const CHRONOS = window.CHRONOS = window.CHRONOS || {};
  const $ = (selector, root=document) => root.querySelector(selector);
  const BRAND_NAME = CHRONOS.BRAND_NAME || 'Галерея Времени';

  function getState(){
    return CHRONOS.state || { cart: [], user: null };
  }

  function getSb(){
    return CHRONOS.sb || window.supabaseClient || null;
  }

  async function submitOrder(form, totalPrice){
    const app = $('#app');
    const state = getState();
    const fd = new FormData(form);
    const sb = getSb();
    const payload = {
      user_id: state.user?.id || null,
      customer_name: String(fd.get('name') || ''),
      customer_email: String(fd.get('email') || ''),
      customer_phone: String(fd.get('phone') || ''),
      customer_address: String(fd.get('address') || ''),
      items: state.cart.map((item) => ({ id: item.product.id, slug: item.product.slug, name: item.product.name, price: item.product.priceNum, quantity: item.quantity })),
      total: totalPrice,
      status: 'new'
    };
    const { error } = await sb.from('orders').insert(payload);
    if (error) {
      CHRONOS.showToast('Ошибка заказа: ' + error.message, 'error');
      return;
    }
    await CHRONOS.clearCart({ silent: true });
    app.innerHTML = `<div class="min-h-screen bg-background pt-32 pb-24 section-padding flex items-center justify-center"><div class="text-center flex flex-col items-center gap-6 max-w-md"><div class="w-16 h-16 border-2 border-foreground flex items-center justify-center">${CHRONOS.icon('check',28)}</div><h1 class="text-3xl md:text-4xl font-display text-foreground">Заказ оформлен</h1><p class="text-muted-foreground font-body leading-relaxed">Спасибо за покупку! Мы свяжемся с вами в ближайшее время для подтверждения заказа.</p><a href="index.html" class="inline-block border border-foreground px-10 py-4 text-sm tracking-[0.2em] uppercase text-foreground hover:bg-foreground hover:text-background font-body mt-4">На главную</a></div></div>`;
    CHRONOS.showToast('Заказ создан');
  }

  async function renderCheckoutPage(){
    const app = $('#app');
    const state = getState();
    const { totalPrice } = CHRONOS.cartTotals();
    CHRONOS.setPageMeta?.(`Оформление заказа — ${BRAND_NAME}`);
    if (!state.cart.length) {
      app.innerHTML = `<div class="min-h-screen bg-background pt-32 pb-24 section-padding flex items-center justify-center"><div class="text-center flex flex-col items-center gap-4"><h1 class="text-3xl font-display text-foreground">Корзина пуста</h1><a href="catalog.html" class="text-sm tracking-[0.15em] uppercase text-muted-foreground">← Вернуться к покупкам</a></div></div>`;
      return;
    }
    app.innerHTML = `
      <div class="min-h-screen bg-background pt-24 pb-16 section-padding checkout-page-react">
        <a href="catalog.html" class="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors font-body mb-12">${CHRONOS.icon('left',16)} <span class="tracking-[0.1em] uppercase">Назад</span></a>
        <h1 class="text-3xl md:text-4xl font-display text-foreground mb-12">Оформление заказа</h1>
        <div class="grid lg:grid-cols-5 gap-16">
          <form id="checkout-form" class="lg:col-span-3 flex flex-col gap-6">
            <p class="text-sm tracking-[0.2em] uppercase text-foreground font-body">Контактные данные</p>
            ${[
              ['name','Имя и фамилия','text','Иван Иванов'],
              ['email','Email','email',state.user?.email || 'ivan@example.com'],
              ['phone','Телефон','tel','+7 (999) 123-45-67']
            ].map((field) => `<div class="flex flex-col gap-2"><label class="text-xs text-muted-foreground font-body tracking-wide uppercase">${field[1]}</label><input name="${field[0]}" type="${field[2]}" required placeholder="${field[3]}" class="checkout-input-react"></div>`).join('')}
            <div class="flex flex-col gap-2"><label class="text-xs text-muted-foreground font-body tracking-wide uppercase">Адрес доставки</label><textarea name="address" required rows="3" placeholder="Город, улица, дом, квартира" class="checkout-input-react checkout-textarea-react resize-none"></textarea></div>
            <button type="submit" class="accent-hover-btn w-full py-4 mt-4 text-sm tracking-[0.2em] uppercase font-body bg-foreground text-background hover:bg-foreground/90 transition-colors">Подтвердить заказ - ${CHRONOS.formatPrice(totalPrice)}</button>
            <p class="text-xs text-muted-foreground font-body text-center">Бесплатная доставка по России • Оплата при получении</p>
          </form>
          <div class="lg:col-span-2"><div class="border border-border p-6 flex flex-col gap-6"><p class="text-sm tracking-[0.2em] uppercase text-foreground font-body">Ваш заказ</p><div class="flex flex-col gap-4">${state.cart.map((item) => `<div class="flex gap-4"><div class="w-16 h-16 bg-secondary flex-shrink-0 flex items-center justify-center p-2"><img src="${CHRONOS.productImage(item.product)}" class="w-full h-full object-contain"></div><div class="flex-1"><p class="font-display text-sm text-foreground">${CHRONOS.safeText(item.product.name)}</p><p class="text-xs text-muted-foreground font-body">${item.quantity} × ${CHRONOS.safeText(item.product.price)}</p></div><p class="text-sm font-body text-foreground numeric-ui">${CHRONOS.formatPrice(item.product.priceNum * item.quantity)}</p></div>`).join('')}</div><div class="divider-line"></div><div class="flex justify-between items-center"><span class="text-sm text-muted-foreground font-body">Доставка</span><span class="text-sm text-foreground font-body">Бесплатно</span></div><div class="divider-line"></div><div class="flex justify-between items-center"><span class="text-sm tracking-[0.1em] uppercase font-body text-foreground">Итого</span><span class="text-xl font-display text-foreground numeric-ui">${CHRONOS.formatPrice(totalPrice)}</span></div></div></div>
        </div>
      </div>`;
    $('#checkout-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      await submitOrder(event.currentTarget, totalPrice);
    });
  }

  Object.assign(CHRONOS, {
    renderCheckoutPage,
    submitOrder,
  });
})();
