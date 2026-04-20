(function(){
  const CHRONOS = window.CHRONOS = window.CHRONOS || {};
  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => Array.from(root.querySelectorAll(selector));

  function getState(){
    return CHRONOS.state || { user: null, isAdmin: false };
  }

  function getSb(){
    return CHRONOS.sb || window.supabaseClient || null;
  }

  function productSlugExists(products, slug, currentProductId = null){
    const normalized = String(slug || '').trim().toLowerCase();
    if (!normalized) return false;
    return products.some((item) => {
      if (currentProductId != null && CHRONOS.sameId(item.id, currentProductId)) return false;
      return String(item.slug || '').trim().toLowerCase() === normalized;
    });
  }

  function productSaveErrorMessage(error){
    const raw = String(error?.message || '').trim();
    if (!raw) return 'Не удалось сохранить товар';
    if (raw.includes('slug') && raw.toLowerCase().includes('duplicate')) {
      return 'Товар с таким slug уже существует. Укажите другой slug.';
    }
    return raw;
  }

  function renderAdminError(active, title, message){
    $('#app').innerHTML = adminLayout(
      active,
      `<h1 class="text-3xl font-display font-bold text-foreground mb-8">${CHRONOS.safeText(title)}</h1>
       <div class="bg-card border border-border rounded-md p-6 admin-list-card">
         <p class="text-sm text-muted-foreground font-body">${CHRONOS.safeText(message)}</p>
       </div>`
    );
    bindAdminLogout();
  }

  function adminLayout(active, contentHtml){
    const prefix = '..';
    const footer = $('#site-footer');
    const navItems = [
      ['dashboard', 'index.html', 'dashboard', 'Панель'],
      ['products', 'products.html', 'package', 'Товары'],
      ['orders', 'orders.html', 'bag', 'Заказы'],
      ['reviews', 'reviews.html', 'star', 'Отзывы'],
    ];
    if (footer) footer.innerHTML = '';
    return `
      <div class="admin-shell">
        <aside class="admin-sidebar">
          <div class="p-6 border-b border-border admin-brand">
            <h1 class="brand-mark text-xl tracking-[0.04em] text-foreground">${CHRONOS.BRAND_NAME || 'Галерея Времени'}</h1>
            <p class="text-xs text-muted-foreground font-body mt-1">Панель администратора</p>
          </div>
          <nav class="flex-1 p-4 space-y-1">
            ${navItems.map(([key, href, iconName, label]) => `<a href="${href}" class="${active === key ? 'active' : ''}">${CHRONOS.icon(iconName, 18)} ${label}</a>`).join('')}
          </nav>
          <div class="p-4 border-t border-border space-y-2 admin-sidebar-bottom">
            <a href="${prefix}/index.html" class="admin-sidebar-link">${CHRONOS.icon('left', 18)} На сайт</a>
            <button id="admin-logout-btn" class="admin-sidebar-link admin-sidebar-link-danger w-full">${CHRONOS.icon('logout', 18)} Выйти</button>
          </div>
        </aside>
        <main class="admin-main">
          <div class="p-8 admin-content-wrap">${contentHtml}</div>
        </main>
      </div>`;
  }

  async function ensureAdmin(){
    const state = getState();
    if (!state.user || !state.isAdmin) {
      location.href = '../auth.html';
      return false;
    }
    return true;
  }

  function bindAdminLogout(){
    const sb = getSb();
    $('#admin-logout-btn')?.addEventListener('click', async () => {
      if (!sb?.auth) {
        CHRONOS.showToast('Ошибка: backend авторизации недоступен', 'error');
        return;
      }
      const { error } = await sb.auth.signOut();
      if (error) {
        CHRONOS.showToast('Ошибка: ' + error.message, 'error');
        return;
      }
      location.href = '../index.html';
    });
  }

  async function renderAdminDashboard(){
    const sb = getSb();
    if (!await ensureAdmin()) return;

    const [products, orders, reviews] = await Promise.all([
      sb.from('products').select('id', { count: 'exact', head: true }),
      sb.from('orders').select('id', { count: 'exact', head: true }),
      sb.from('reviews').select('id', { count: 'exact', head: true }),
    ]);

    const summaryError = [products, orders, reviews].find((item) => item.error)?.error;
    if (summaryError) {
      renderAdminError('dashboard', 'Панель управления', summaryError.message);
      return;
    }

    const cards = [
      ['Товары', products.count || 0, 'accent', CHRONOS.icon('package', 20)],
      ['Заказы', orders.count || 0, 'primary', CHRONOS.icon('bag', 20)],
      ['Отзывы', reviews.count || 0, 'accent', CHRONOS.icon('star', 20)],
    ];

    $('#app').innerHTML = adminLayout('dashboard', `
      <h1 class="text-3xl font-display font-bold text-foreground mb-8">Панель управления</h1>
      <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        ${cards.map((card) => `
          <div class="bg-card border border-border rounded-md p-6 admin-stat-card">
            <div class="flex items-center justify-between mb-4">
              <span class="text-sm text-muted-foreground font-body">${card[0]}</span>
              <div class="bg-${card[2]} p-2">${card[3]}</div>
            </div>
            <p class="text-4xl font-display font-bold text-foreground numeric-ui">${card[1]}</p>
          </div>`).join('')}
      </div>`);
    bindAdminLogout();
  }

  async function renderAdminOrders(){
    const sb = getSb();
    if (!await ensureAdmin()) return;

    const { data, error } = await sb.from('orders').select('*').order('created_at', { ascending: false });
    if (error) {
      renderAdminError('orders', 'Заказы', error.message);
      return;
    }

    const orders = Array.isArray(data) ? data.slice() : [];

    $('#app').innerHTML = adminLayout('orders', `
      <div class="flex items-center justify-between gap-4 mb-8">
        <h1 class="text-3xl font-display font-bold text-foreground">Заказы</h1>
        <p class="text-sm text-muted-foreground font-body">Всего: ${orders.length}</p>
      </div>
      <div id="admin-orders-list"></div>`);
    bindAdminLogout();

    const listEl = $('#admin-orders-list');

    function draw(){
      listEl.innerHTML = orders.length ? `<div class="space-y-4">${orders.map((order) => {
        const items = Array.isArray(order.items) ? order.items : [];
        return `
          <article class="bg-card border border-border rounded-md p-5 admin-list-card" data-id="${order.id}">
            <div class="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-3">
              <div>
                <p class="font-display font-semibold text-foreground">${CHRONOS.safeText(order.customer_name)}</p>
                <p class="text-sm text-muted-foreground font-body">${CHRONOS.safeText(order.customer_email)} · ${CHRONOS.safeText(order.customer_phone || '—')}</p>
                ${order.customer_address ? `<p class="text-sm text-muted-foreground font-body mt-1">${CHRONOS.safeText(order.customer_address)}</p>` : ''}
                <p class="text-xs text-muted-foreground font-body mt-1">${new Date(order.created_at).toLocaleString('ru-RU')}</p>
              </div>
              <div class="flex flex-wrap items-center gap-3">
                <span class="text-lg font-display font-bold text-foreground numeric-ui">${CHRONOS.formatPrice(order.total)}</span>
                <select class="h-10 min-w-[160px] border border-border bg-background px-3 order-status admin-field">
                  ${[['new', 'Новый'], ['processing', 'В обработке'], ['shipped', 'Отправлен'], ['delivered', 'Доставлен'], ['cancelled', 'Отменён']].map(([value, label]) => `<option value="${value}" ${order.status === value ? 'selected' : ''}>${label}</option>`).join('')}
                </select>
                <button class="inline-flex items-center justify-center gap-2 border px-4 py-2 text-sm border-border admin-secondary-btn delete-order-btn" type="button">${CHRONOS.icon('trash', 16)} Удалить</button>
              </div>
            </div>
            ${items.length ? `<div class="border-t border-border pt-3 mt-3">${items.map((item) => `<p class="text-sm text-muted-foreground font-body">${CHRONOS.safeText(item.name)} × ${item.quantity} — ${CHRONOS.formatPrice(item.price)}</p>`).join('')}</div>` : ''}
          </article>`;
      }).join('')}</div>` : `<p class="text-muted-foreground font-body text-center py-12">Заказов пока нет</p>`;

      $$('.order-status', listEl).forEach((select) => select.addEventListener('change', async (event) => {
        const card = event.currentTarget.closest('[data-id]');
        const id = card?.dataset.id;
        if (!id) return;
        const status = event.currentTarget.value;
        const { error: updateError } = await sb.from('orders').update({ status }).eq('id', id);
        if (updateError) {
          CHRONOS.showToast('Ошибка: ' + updateError.message, 'error');
          return;
        }
        const target = orders.find((item) => CHRONOS.sameId(item.id, id));
        if (target) target.status = status;
        CHRONOS.showToast('Статус обновлён');
      }));

      $$('.delete-order-btn', listEl).forEach((button) => button.addEventListener('click', async () => {
        const card = button.closest('[data-id]');
        const id = card?.dataset.id;
        if (!id || !confirm('Удалить этот заказ?')) return;
        const { error: deleteError } = await sb.from('orders').delete().eq('id', id);
        if (deleteError) {
          CHRONOS.showToast('Ошибка: ' + deleteError.message, 'error');
          return;
        }
        const index = orders.findIndex((item) => CHRONOS.sameId(item.id, id));
        if (index >= 0) orders.splice(index, 1);
        draw();
        CHRONOS.showToast('Заказ удалён');
      }));
    }

    draw();
  }

  async function renderAdminProducts(){
    const sb = getSb();
    if (!await ensureAdmin()) return;

    const { data, error } = await sb.from('products').select('*').order('created_at', { ascending: false });
    if (error) {
      renderAdminError('products', 'Товары', error.message);
      return;
    }

    const products = data || [];

    $('#app').innerHTML = adminLayout('products', `
      <div class="flex items-center justify-between mb-8">
        <h1 class="text-3xl font-display font-bold text-foreground">Товары</h1>
        <button id="new-product-btn" class="inline-flex items-center justify-center gap-2 border px-4 py-2 text-sm border-foreground bg-foreground text-background admin-primary-btn">${CHRONOS.icon('plus', 18)} Добавить товар</button>
      </div>
      <div id="product-form-wrap"></div>
      <div class="space-y-3">
        ${products.length ? products.map((product) => `
          <div class="bg-card border border-border rounded-md p-4 flex items-start justify-between gap-4 admin-list-card">
            <div class="flex gap-4">
              <div class="w-16 h-16 bg-secondary rounded-md flex items-center justify-center p-2 admin-thumb">
                <img src="${CHRONOS.resolveAsset(product.images?.[0] || '')}" class="w-full h-full object-contain">
              </div>
              <div>
                <p class="font-display font-semibold text-foreground">${CHRONOS.safeText(product.name)}</p>
                <p class="text-sm text-muted-foreground font-body">${CHRONOS.safeText(product.slug)}</p>
                <p class="text-sm text-muted-foreground font-body">${CHRONOS.safeText(product.price_display || product.price || CHRONOS.formatPrice(product.priceNum))}</p>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <button class="icon-btn edit-product" data-id="${product.id}">${CHRONOS.icon('pencil', 16)}</button>
              <button class="icon-btn delete-product" data-id="${product.id}">${CHRONOS.icon('trash', 16)}</button>
            </div>
          </div>`).join('') : `<p class="text-muted-foreground font-body text-center py-12">Товаров пока нет</p>`}
      </div>`);
    bindAdminLogout();

    const empty = {
      name: '',
      slug: '',
      price: 0,
      price_display: '',
      subtitle: '',
      description: '',
      images: [''],
      specs: [{ label: '', value: '' }],
      is_active: true,
    };

    function drawForm(product){
      const draft = product
        ? {
            ...product,
            images: product.images?.length ? product.images : [''],
            specs: Array.isArray(product.specs) && product.specs.length ? product.specs : [{ label: '', value: '' }],
          }
        : JSON.parse(JSON.stringify(empty));
      const numericPrice = Number.isFinite(Number(draft.priceNum))
        ? Number(draft.priceNum)
        : Number(String(draft.price || 0).replace(/[^\d.-]/g, '')) || 0;

      $('#product-form-wrap').innerHTML = `
        <div class="bg-card border border-border rounded-md p-6 mb-8 admin-form-card">
          <div class="flex justify-between items-center mb-4">
            <h2 class="text-lg font-display font-semibold text-foreground">${product ? 'Редактировать товар' : 'Новый товар'}</h2>
            <button id="cancel-product-form" class="icon-btn admin-icon-btn">${CHRONOS.icon('close', 18)}</button>
          </div>
          <form id="product-form" class="space-y-4">
            <div class="form-grid two">
              <div>
                <label class="text-sm text-muted-foreground font-body mb-1 block">Название *</label>
                <input name="name" class="w-full border border-border bg-background px-3 py-2 text-sm admin-field" value="${CHRONOS.escapeAttr(draft.name || '')}" required>
              </div>
              <div>
                <label class="text-sm text-muted-foreground font-body mb-1 block">Slug *</label>
                <input name="slug" class="w-full border border-border bg-background px-3 py-2 text-sm admin-field" value="${CHRONOS.escapeAttr(draft.slug || '')}" required>
              </div>
              <div>
                <label class="text-sm text-muted-foreground font-body mb-1 block">Цена (число) *</label>
                <input name="price" type="number" class="w-full border border-border bg-background px-3 py-2 text-sm admin-field" value="${CHRONOS.escapeAttr(numericPrice)}" required>
              </div>
              <div>
                <label class="text-sm text-muted-foreground font-body mb-1 block">Цена для показа *</label>
                <input name="price_display" class="w-full border border-border bg-background px-3 py-2 text-sm admin-field" value="${CHRONOS.escapeAttr(draft.price_display || draft.price || '')}" required>
              </div>
            </div>
            <div>
              <label class="text-sm text-muted-foreground font-body mb-1 block">Подзаголовок</label>
              <input name="subtitle" class="w-full border border-border bg-background px-3 py-2 text-sm admin-field" value="${CHRONOS.escapeAttr(draft.subtitle || '')}">
            </div>
            <div>
              <label class="text-sm text-muted-foreground font-body mb-1 block">Описание</label>
              <textarea name="description" rows="4" class="w-full border border-border bg-background px-3 py-2 text-sm admin-field">${CHRONOS.safeText(draft.description || '')}</textarea>
            </div>
            <div class="form-grid two">
              <div>
                <label class="text-sm text-muted-foreground font-body mb-2 block">Изображения (по одной ссылке в строке)</label>
                <textarea name="images" rows="4" class="w-full border border-border bg-background px-3 py-2 text-sm admin-field">${CHRONOS.safeText((draft.images || []).join('\n'))}</textarea>
                <p class="text-xs text-muted-foreground font-body mt-2">Можно вставить ссылки вручную или загрузить файл ниже.</p>
              </div>
              <div>
                <label class="text-sm text-muted-foreground font-body mb-2 block">Загрузка изображения</label>
                <input name="image_file" type="file" accept="image/png,image/jpeg,image/webp,image/gif" class="w-full border border-border bg-background px-3 py-2 text-sm admin-field">
                <p class="text-xs text-muted-foreground font-body mt-2">Файл загрузится в папку uploads и автоматически добавится первым изображением товара.</p>
                ${(draft.images || []).some((src) => String(src || '').startsWith('uploads/')) ? `<label class="mt-3 inline-flex items-center gap-2 text-xs text-muted-foreground font-body"><input name="replace_uploaded_images" type="checkbox"> Удалить старые загруженные файлы из uploads при сохранении</label>` : ''}
                ${draft.images && draft.images[0] ? `<div class="mt-3 flex items-center gap-3"><img src="${CHRONOS.resolveAsset(draft.images[0])}" alt="Предпросмотр" class="w-20 h-20 object-contain bg-secondary rounded-md p-2 border border-border"><span class="text-xs text-muted-foreground font-body break-all">${CHRONOS.safeText(draft.images[0])}</span></div>` : ''}
              </div>
            </div>
            <div>
              <label class="text-sm text-muted-foreground font-body mb-2 block">Характеристики (формат: Метка: Значение)</label>
              <textarea name="specs" rows="5" class="w-full border border-border bg-background px-3 py-2 text-sm admin-field">${CHRONOS.safeText((draft.specs || []).map((spec) => `${spec.label}: ${spec.value}`).join('\n'))}</textarea>
            </div>
            <label class="inline-flex items-center gap-2 text-sm"><input name="is_active" type="checkbox" ${draft.is_active !== false ? 'checked' : ''}> Активный товар</label>
            <div class="flex gap-2">
              <button class="inline-flex items-center justify-center gap-2 border px-4 py-2 text-sm border-foreground bg-foreground text-background admin-primary-btn" type="submit">${CHRONOS.icon('save', 16)} Сохранить</button>
              <button class="inline-flex items-center justify-center border px-4 py-2 text-sm border-border admin-secondary-btn" type="button" id="cancel-product-btn">Отмена</button>
            </div>
          </form>
        </div>`;

      $('#cancel-product-form').onclick = () => $('#product-form-wrap').innerHTML = '';
      $('#cancel-product-btn').onclick = () => $('#product-form-wrap').innerHTML = '';
      $('#product-form').onsubmit = async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const submitBtn = form.querySelector('button[type="submit"]');
        const fd = new FormData(form);
        const uploadFile = fd.get('image_file');
        let images = String(fd.get('images') || '').split('\n').map((value) => value.trim()).filter(Boolean);
        const replaceUploadedImages = fd.get('replace_uploaded_images') === 'on';

        if (replaceUploadedImages) images = images.filter((src) => !String(src || '').startsWith('uploads/'));

        if (uploadFile && uploadFile.size > 0) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Загрузка...';
          const uploaded = await window.phpApi.uploadImage(uploadFile);
          if (uploaded.error) {
            CHRONOS.showToast('Ошибка загрузки: ' + uploaded.error.message, 'error');
            submitBtn.disabled = false;
            submitBtn.innerHTML = `${CHRONOS.icon('save', 16)} Сохранить`;
            return;
          }
          if (uploaded.data?.path) images = [uploaded.data.path, ...images.filter((src) => src !== uploaded.data.path)];
        }

        const payload = {
          name: String(fd.get('name') || ''),
          slug: String(fd.get('slug') || ''),
          price: Number(fd.get('price') || 0),
          price_display: String(fd.get('price_display') || ''),
          subtitle: String(fd.get('subtitle') || '') || null,
          description: String(fd.get('description') || '') || null,
          images,
          specs: String(fd.get('specs') || '')
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean)
            .map((line) => {
              const index = line.indexOf(':');
              return index > -1
                ? { label: line.slice(0, index).trim(), value: line.slice(index + 1).trim() }
                : { label: line, value: '' };
            })
            .filter((item) => item.label && item.value),
          is_active: fd.get('is_active') === 'on',
        };

        if (productSlugExists(products, payload.slug, product?.id ?? null)) {
          CHRONOS.showToast('Товар с таким slug уже существует. Укажите другой slug.', 'error');
          submitBtn.disabled = false;
          submitBtn.innerHTML = `${CHRONOS.icon('save', 16)} Сохранить`;
          form.querySelector('[name="slug"]')?.focus();
          return;
        }

        let res;
        if (product) res = await sb.from('products').update(payload).eq('id', product.id);
        else res = await sb.from('products').insert(payload);

        submitBtn.disabled = false;
        submitBtn.innerHTML = `${CHRONOS.icon('save', 16)} Сохранить`;

        if (res.error) {
          CHRONOS.showToast('Ошибка: ' + productSaveErrorMessage(res.error), 'error');
        } else {
          CHRONOS.showToast(product ? 'Товар обновлён' : 'Товар создан');
          location.reload();
        }
      };
    }

    $('#new-product-btn').addEventListener('click', () => drawForm(null));
    $$('.edit-product').forEach((button) => button.addEventListener('click', () => drawForm(products.find((product) => CHRONOS.sameId(product.id, button.dataset.id)))));
    $$('.delete-product').forEach((button) => button.addEventListener('click', async () => {
      if (!confirm('Удалить этот товар?')) return;
      const { error: deleteError } = await sb.from('products').delete().eq('id', button.dataset.id);
      if (deleteError) CHRONOS.showToast('Ошибка: ' + deleteError.message, 'error');
      else location.reload();
    }));
  }

  async function renderAdminReviews(){
    const sb = getSb();
    if (!await ensureAdmin()) return;

    const { data, error } = await sb.from('reviews').select('*').order('created_at', { ascending: false });
    if (error) {
      renderAdminError('reviews', 'Отзывы', error.message);
      return;
    }

    const reviews = Array.isArray(data) ? data.map(CHRONOS.normalizeReview).filter(Boolean) : [];
    const counts = {
      all: reviews.length,
      pending: reviews.filter((review) => review.status === 'pending').length,
      approved: reviews.filter((review) => review.status === 'approved').length,
      rejected: reviews.filter((review) => review.status === 'rejected').length,
    };

    $('#app').innerHTML = adminLayout('reviews', `
      <div class="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-8">
        <div>
          <h1 class="text-3xl font-display font-bold text-foreground mb-2">Отзывы</h1>
          <p class="text-sm text-muted-foreground font-body">Модерируйте отзывы клиентов, отвечайте на них и выводите лучшие на главную страницу.</p>
        </div>
        <div class="admin-review-summary">
          <div class="admin-review-pill"><span>Всего</span><strong>${counts.all}</strong></div>
          <div class="admin-review-pill"><span>Новые</span><strong>${counts.pending}</strong></div>
          <div class="admin-review-pill"><span>Одобрено</span><strong>${counts.approved}</strong></div>
          <div class="admin-review-pill"><span>Отклонено</span><strong>${counts.rejected}</strong></div>
        </div>
      </div>
      <div class="admin-review-toolbar mb-6">
        <label class="text-xs tracking-[0.12em] uppercase text-muted-foreground font-body">Фильтр</label>
        <select id="admin-review-filter" class="admin-field min-w-[220px]">
          <option value="all">Все отзывы</option>
          <option value="pending">Только новые</option>
          <option value="approved">Только одобренные</option>
          <option value="rejected">Только отклонённые</option>
          <option value="featured">Только на главной</option>
        </select>
      </div>
      <div id="admin-reviews-list"></div>`);
    bindAdminLogout();

    const listEl = $('#admin-reviews-list');
    const filterEl = $('#admin-review-filter');

    function reviewStatusText(status){
      return status === 'approved' ? 'Одобрен' : status === 'rejected' ? 'Отклонён' : 'На модерации';
    }

    function draw(){
      const mode = filterEl?.value || 'all';
      const filtered = reviews.filter((review) => {
        if (mode === 'all') return true;
        if (mode === 'featured') return !!review.is_featured;
        return review.status === mode;
      });

      listEl.innerHTML = filtered.length ? `<div class="space-y-4">${filtered.map((review) => `
        <article class="bg-card border border-border rounded-md p-5 admin-review-card" data-id="${review.id}">
          <div class="admin-review-head">
            <div>
              <div class="flex items-center gap-3 flex-wrap mb-2">
                <p class="font-display text-xl text-foreground">${CHRONOS.safeText(review.author_name)}</p>
                <span class="admin-review-status admin-review-status--${CHRONOS.escapeAttr(review.status || 'pending')}">${CHRONOS.safeText(reviewStatusText(review.status))}</span>
                ${review.is_featured ? '<span class="admin-review-status admin-review-status--featured">Главная</span>' : ''}
              </div>
              <p class="text-sm text-muted-foreground font-body">${CHRONOS.safeText(review.author_email || '—')} • ${CHRONOS.safeText(review.product_name || 'Общий отзыв')}</p>
              <p class="text-xs text-muted-foreground font-body mt-1">${CHRONOS.safeText(CHRONOS.formatReviewDate(review.created_at))}</p>
            </div>
            <div class="flex flex-col items-end gap-2">${CHRONOS.reviewStars(review.rating, 13)}</div>
          </div>
          <p class="text-sm text-foreground font-body leading-relaxed mt-4">${CHRONOS.safeText(review.body)}</p>
          <div class="admin-review-form-grid mt-5">
            <div>
              <label class="text-xs tracking-[0.12em] uppercase text-muted-foreground font-body mb-2 block">Статус</label>
              <select class="admin-field review-status-select">
                <option value="pending" ${review.status === 'pending' ? 'selected' : ''}>На модерации</option>
                <option value="approved" ${review.status === 'approved' ? 'selected' : ''}>Одобрить</option>
                <option value="rejected" ${review.status === 'rejected' ? 'selected' : ''}>Отклонить</option>
              </select>
            </div>
            <label class="admin-review-featured text-sm text-foreground font-body"><input type="checkbox" class="review-featured-toggle" ${review.is_featured ? 'checked' : ''}> Показывать на главной</label>
          </div>
          <div class="mt-4">
            <label class="text-xs tracking-[0.12em] uppercase text-muted-foreground font-body mb-2 block">Ответ администратора</label>
            <textarea class="admin-field review-reply-textarea" rows="4" placeholder="Этот ответ будет виден под отзывом на сайте">${CHRONOS.safeText(review.admin_reply || '')}</textarea>
          </div>
          <div class="flex flex-wrap gap-3 mt-5">
            <button class="inline-flex items-center justify-center gap-2 border px-4 py-2 text-sm border-foreground bg-foreground text-background admin-primary-btn save-review-btn" type="button">${CHRONOS.icon('save', 16)} Сохранить</button>
            <button class="inline-flex items-center justify-center gap-2 border px-4 py-2 text-sm border-border admin-secondary-btn delete-review-btn" type="button">${CHRONOS.icon('trash', 16)} Удалить</button>
          </div>
        </article>`).join('')}</div>` : `<p class="text-muted-foreground font-body text-center py-12">Отзывы по выбранному фильтру не найдены</p>`;

      $$('.save-review-btn', listEl).forEach((button) => button.addEventListener('click', async () => {
        const card = button.closest('[data-id]');
        const id = card?.dataset.id;
        if (!id) return;
        const payload = {
          status: $('.review-status-select', card)?.value || 'pending',
          is_featured: !!$('.review-featured-toggle', card)?.checked,
          admin_reply: $('.review-reply-textarea', card)?.value || '',
        };
        const { error: updateError } = await sb.from('reviews').update(payload).eq('id', id);
        if (updateError) {
          CHRONOS.showToast('Ошибка: ' + updateError.message, 'error');
          return;
        }
        const target = reviews.find((item) => CHRONOS.sameId(item.id, id));
        if (target) Object.assign(target, CHRONOS.normalizeReview({ ...target, ...payload }));
        draw();
        CHRONOS.showToast('Отзыв обновлён');
      }));

      $$('.delete-review-btn', listEl).forEach((button) => button.addEventListener('click', async () => {
        const card = button.closest('[data-id]');
        const id = card?.dataset.id;
        if (!id || !confirm('Удалить этот отзыв?')) return;
        const { error: deleteError } = await sb.from('reviews').delete().eq('id', id);
        if (deleteError) {
          CHRONOS.showToast('Ошибка: ' + deleteError.message, 'error');
          return;
        }
        const index = reviews.findIndex((item) => CHRONOS.sameId(item.id, id));
        if (index >= 0) reviews.splice(index, 1);
        draw();
        CHRONOS.showToast('Отзыв удалён');
      }));
    }

    filterEl?.addEventListener('change', draw);
    draw();
  }

  async function renderAdminContent(){
    location.href = 'index.html';
  }

  Object.assign(CHRONOS, {
    adminLayout,
    ensureAdmin,
    renderAdminDashboard,
    renderAdminOrders,
    renderAdminProducts,
    renderAdminReviews,
    renderAdminContent,
  });
})();
