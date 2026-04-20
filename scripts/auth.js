(function(){
  const CHRONOS = window.CHRONOS = window.CHRONOS || {};
  const $ = (selector, root=document) => root.querySelector(selector);

  function getState(){
    return CHRONOS.state || (CHRONOS.state = { session: null, user: null, isAdmin: false });
  }

  function getSb(){
    return CHRONOS.sb || window.supabaseClient || null;
  }

  async function applySessionState(session){
    const state = getState();
    const sb = getSb();
    state.session = session || null;
    state.user = session?.user || null;
    state.isAdmin = false;
    if (state.user && sb && typeof sb.rpc === 'function') {
      const { data } = await sb.rpc('has_role', { _user_id: state.user.id, _role: 'admin' });
      state.isAdmin = !!data;
    }
    return state;
  }

  async function initAuth(){
    const state = getState();
    const sb = getSb();
    if (!sb || !sb.auth || typeof sb.auth.getSession !== 'function') {
      state.session = null;
      state.user = null;
      state.isAdmin = false;
      return;
    }
    try {
      const { data: { session } } = await sb.auth.getSession();
      await applySessionState(session || null);
    } catch (error) {
      console.warn('Ошибка syncAuth, сайт продолжит работу без авторизации.', error);
      state.session = null;
      state.user = null;
      state.isAdmin = false;
    }
  }

  function renderAuthPage(){
    const sb = getSb();
    const modeParam = new URL(location.href).searchParams.get('mode');
    let mode = modeParam === 'register' ? 'register' : 'login';
    let showPassword = false;
    const app = $('#app');
    const draw = () => {
      const brandName = CHRONOS.BRAND_NAME || 'Галерея Времени';
      CHRONOS.setPageMeta?.(mode === 'login' ? `Вход — ${brandName}` : `Регистрация — ${brandName}`);
      app.innerHTML = `
      <div class="min-h-screen bg-background flex items-center justify-center px-4 auth-page-react">
        <div class="w-full max-w-md">
          <a href="index.html" class="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors font-body mb-8">${CHRONOS.icon('left',16)} Вернуться на главную</a>
          <a href="index.html" class="block brand-mark text-3xl tracking-[0.16em] text-foreground text-center mb-10 auth-brand-link">${brandName}</a>
          <div class="border border-border bg-background p-8 md:p-10 auth-card-react">
            <h1 class="font-display text-2xl md:text-3xl text-foreground mb-2">${mode === 'login' ? 'Вход' : 'Регистрация'}</h1>
            <p class="text-sm text-muted-foreground mb-8 font-body">${mode === 'login' ? 'Войдите в личный кабинет' : 'Создайте личный кабинет'}</p>
            <form id="auth-form" class="space-y-5">
              ${mode === 'register' ? `<div><label class="block text-xs tracking-[0.1em] uppercase text-muted-foreground mb-2 font-body">Имя</label><input name="name" type="text" class="auth-input-react" placeholder="Ваше имя" required></div>` : ''}
              <div><label class="block text-xs tracking-[0.1em] uppercase text-muted-foreground mb-2 font-body">Email</label><input name="email" type="email" class="auth-input-react" placeholder="email@example.com" required></div>
              <div><label class="block text-xs tracking-[0.1em] uppercase text-muted-foreground mb-2 font-body">Пароль</label><div class="auth-password-wrap"><input id="auth-password" name="password" type="${showPassword ? 'text' : 'password'}" class="auth-input-react has-toggle" placeholder="••••••••" required minlength="6"><button type="button" id="toggle-password" class="auth-password-toggle" aria-label="Показать или скрыть пароль">${showPassword ? CHRONOS.icon('eyeOff',16) : CHRONOS.icon('eye',16)}</button></div></div>
              <button type="submit" class="accent-hover-btn w-full h-12 bg-foreground text-background text-sm tracking-[0.15em] uppercase font-body hover:bg-foreground/90 transition-colors">${mode === 'login' ? 'Войти' : 'Создать аккаунт'}</button>
            </form>
            <div class="mt-6 text-center"><button id="auth-switch" class="auth-switch-btn text-sm text-muted-foreground hover:text-foreground transition-colors font-body">${mode === 'login' ? 'Нет аккаунта? Зарегистрироваться' : 'Уже есть аккаунт? Войти'}</button></div>
          </div>
        </div>
      </div>`;
      $('#auth-switch').addEventListener('click', () => {
        mode = mode === 'login' ? 'register' : 'login';
        showPassword = false;
        draw();
      });
      $('#toggle-password')?.addEventListener('click', () => {
        showPassword = !showPassword;
        const passwordInput = $('#auth-password');
        const toggleButton = $('#toggle-password');
        if (!passwordInput || !toggleButton) return;
        const value = passwordInput.value;
        passwordInput.type = showPassword ? 'text' : 'password';
        passwordInput.value = value;
        toggleButton.innerHTML = showPassword ? CHRONOS.icon('eyeOff',16) : CHRONOS.icon('eye',16);
        passwordInput.focus({ preventScroll: true });
        const cursor = value.length;
        if (typeof passwordInput.setSelectionRange === 'function') {
          passwordInput.setSelectionRange(cursor, cursor);
        }
      });
      $('#auth-form').addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!sb || !sb.auth) {
          CHRONOS.showToast('Авторизация недоступна в офлайн-режиме', 'error');
          return;
        }
        const fd = new FormData(event.currentTarget);
        const email = String(fd.get('email') || '');
        const password = String(fd.get('password') || '');
        let res;
        if (mode === 'login') {
          res = await sb.auth.signInWithPassword({ email, password });
        } else {
          res = await sb.auth.signUp({ email, password, options: { data: { display_name: String(fd.get('name') || '') } } });
        }
        if (res.error) {
          CHRONOS.showToast(res.error.message, 'error');
          return;
        }
        CHRONOS.showToast(mode === 'login' ? 'Вы вошли в систему' : 'Регистрация успешна');
        location.href = 'index.html';
      });
    };
    draw();
  }

  async function renderProfilePage(){
    const state = getState();
    const sb = getSb();
    const app = $('#app');
    if (!state.user) {
      location.href = 'auth.html';
      return;
    }
    CHRONOS.setPageMeta?.(`Личный кабинет — ${CHRONOS.BRAND_NAME || 'Галерея Времени'}`);
    const statusLabels = { new:'Новый', processing:'В обработке', shipped:'Отправлен', delivered:'Доставлен', cancelled:'Отменён' };
    const statusClass = { new:'status-accent', processing:'status-primary', shipped:'status-accent', delivered:'status-accent', cancelled:'status-cancelled' };
    let list = [];
    if (sb) {
      const { data: orders, error } = await sb.from('orders').select('*').eq('user_id', state.user.id).order('created_at', { ascending: false });
      if (error) {
        CHRONOS.showToast('Ошибка: ' + error.message, 'error');
      } else {
        list = orders || [];
      }
    }
    const displayName = state.user.user_metadata?.display_name || (state.user.email || '').split('@')[0] || 'Пользователь';
    const initials = displayName.slice(0,2).toUpperCase();
    const createdAt = new Date(state.user.created_at).toLocaleDateString('ru-RU', { day:'numeric', month:'long', year:'numeric' });
    app.innerHTML = `
      <div class="min-h-screen bg-background profile-page-react">
        <div class="pt-28 pb-20 section-padding"><div class="max-w-5xl mx-auto">
          <div><a href="index.html" class="inline-flex items-center gap-2 text-xs tracking-[0.15em] uppercase text-muted-foreground hover:text-foreground transition-colors font-body mb-12">${CHRONOS.icon('left',14)} На главную</a></div>
          <div class="relative mb-16">
            <div class="flex flex-col md:flex-row items-start md:items-center gap-8">
              <div class="relative"><div class="profile-avatar-react">${CHRONOS.safeText(initials)}</div><div class="profile-status-dot"></div></div>
              <div class="flex-1"><h1 class="text-4xl md:text-5xl font-display font-bold text-foreground tracking-tight leading-none mb-4">${CHRONOS.safeText(displayName)}</h1><div class="flex flex-wrap gap-x-6 gap-y-2"><span class="flex items-center gap-2 text-sm text-muted-foreground font-body">${CHRONOS.icon('mail',13)} ${CHRONOS.safeText(state.user.email || '')}</span><span class="flex items-center gap-2 text-sm text-muted-foreground font-body">${CHRONOS.icon('calendar',13)} С ${CHRONOS.safeText(createdAt)}</span></div></div>
              <button id="logout-btn" class="profile-logout-btn">${CHRONOS.icon('logout',14)} Выйти</button>
            </div><div class="divider-line mt-10"></div>
          </div>
          <div class="grid md:grid-cols-3 gap-6 mb-14">
            <div class="profile-stat-card"><p class="text-xs text-muted-foreground font-body tracking-wide uppercase mb-2">Заказов</p><p class="text-2xl md:text-3xl font-display font-bold text-foreground numeric-ui">${list.length}</p></div>
            <div class="profile-stat-card"><p class="text-xs text-muted-foreground font-body tracking-wide uppercase mb-2">Сумма покупок</p><p class="text-2xl md:text-3xl font-display font-bold text-foreground numeric-ui">${CHRONOS.formatPrice(list.reduce((sum, order) => sum + Number(order.total || 0), 0))}</p></div>
            <div class="profile-stat-card"><p class="text-xs text-muted-foreground font-body tracking-wide uppercase mb-2">Последний заказ</p><p class="text-2xl md:text-3xl font-display font-bold text-foreground numeric-ui">${list.length ? new Date(list[0].created_at).toLocaleDateString('ru-RU', { day:'numeric', month:'short' }) : '—'}</p></div>
          </div>
          <div><div class="flex items-center justify-between mb-8"><h2 class="text-2xl font-display font-bold text-foreground">История заказов</h2>${list.length ? `<span class="text-xs text-muted-foreground font-body tracking-wide">${list.length} ${CHRONOS.plural(list.length,['заказ','заказа','заказов'])}</span>` : ''}</div>
            ${!list.length ? `<div class="bg-card border border-border py-16 px-8 text-center"><div class="mx-auto text-border mb-6">${CHRONOS.icon('bag',48)}</div><p class="text-lg font-display font-semibold text-foreground mb-2">Заказов пока нет</p><p class="text-sm text-muted-foreground font-body mb-8 max-w-sm mx-auto">Откройте каталог и выберите часы, которые подчеркнут ваш стиль</p><a href="catalog.html" class="inline-flex items-center gap-2 bg-foreground text-background px-8 py-3 text-sm font-body tracking-[0.1em] uppercase">Каталог ${CHRONOS.icon('right',14)}</a></div>` : `<div class="space-y-3">${list.map((order) => {
              const items = Array.isArray(order.items) ? order.items : [];
              const itemCount = items.reduce((sum, item) => sum + Number(item.quantity || 1), 0);
              return `<div class="profile-order-card"><div class="profile-order-row"><div class="profile-order-icon">${CHRONOS.icon('package',18)}</div><div class="flex-1 min-w-0"><div class="flex items-center gap-3 mb-1 flex-wrap"><p class="text-sm font-body font-medium text-foreground">${new Date(order.created_at).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'})}</p><span class="profile-order-status"><span class="profile-order-status-dot ${statusClass[order.status] || 'status-accent'}"></span>${statusLabels[order.status] || 'Новый'}</span></div><p class="text-xs text-muted-foreground font-body">${itemCount} ${CHRONOS.plural(itemCount,['товар','товара','товаров'])}${items.length ? `<span class="ml-1 opacity-60"> · ${items.map((item) => CHRONOS.safeText(item.name || 'Товар')).join(', ')}</span>` : ''}</p></div><div class="text-right shrink-0"><p class="text-lg font-display font-bold text-foreground numeric-ui">${CHRONOS.formatPrice(order.total)}</p><span class="profile-order-arrow">${CHRONOS.icon('right',14)}</span></div></div></div>`;
            }).join('')}</div>`}
          </div>
        </div></div>
      </div>`;
    $('#logout-btn').addEventListener('click', async () => {
      if (sb?.auth) {
        const { error } = await sb.auth.signOut();
        if (error) {
          CHRONOS.showToast('Ошибка: ' + error.message, 'error');
          return;
        }
      }
      location.href = 'index.html';
    });
  }

  Object.assign(CHRONOS, {
    applySessionState,
    initAuth,
    renderAuthPage,
    renderProfilePage,
  });
})();
