(function(){
  const CHRONOS = window.CHRONOS = window.CHRONOS || {};
  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => Array.from(root.querySelectorAll(selector));

  function getState(){
    return CHRONOS.state || { user: null };
  }

  function getSb(){
    return CHRONOS.sb || window.supabaseClient || null;
  }

  function renderReviews(product, productReviews, reviewProductId, canAttachReviewsToProduct){
    const state = getState();
    const reviewsSection = $('#product-reviews-section');
    if (!reviewsSection) return;
    const averageRating = productReviews.length ? (productReviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / productReviews.length).toFixed(1) : null;
    reviewsSection.innerHTML = `
      <div class="product-reviews-head">
        <div>
          <p class="text-sm tracking-[0.3em] uppercase text-muted-foreground font-body mb-3">Отзывы</p>
          <h2 class="text-3xl md:text-4xl font-display text-foreground">Мнение владельцев</h2>
        </div>
        <div class="product-reviews-stats">
          <div>${averageRating ? `<span class="product-reviews-average numeric-ui">${CHRONOS.safeText(averageRating)}</span>${CHRONOS.reviewStars(Math.round(Number(averageRating)), 14)}` : '<span class="product-reviews-average">Новый</span>'}</div>
          <p class="text-sm text-muted-foreground font-body">${productReviews.length ? `${productReviews.length} ${CHRONOS.plural(productReviews.length, ['отзыв', 'отзыва', 'отзывов'])}` : 'Пока нет отзывов'}</p>
        </div>
      </div>
      <div class="product-reviews-grid">
        <div class="product-reviews-list">${productReviews.length ? productReviews.map((review) => `
          <article class="product-review-card">
            <div class="product-review-meta">
              <div>
                <p class="font-display text-lg text-foreground">${CHRONOS.safeText(review.author_name)}</p>
                <p class="text-xs tracking-[0.14em] uppercase text-muted-foreground font-body">${CHRONOS.safeText(CHRONOS.formatReviewDate(review.created_at))}${review.product_name ? ` • ${CHRONOS.safeText(review.product_name)}` : ''}</p>
              </div>
              ${CHRONOS.reviewStars(review.rating, 14)}
            </div>
            <p class="text-sm text-foreground font-body leading-relaxed">${CHRONOS.safeText(review.body)}</p>
            ${review.admin_reply ? `<div class="product-review-reply"><p class="text-xs tracking-[0.16em] uppercase text-muted-foreground font-body mb-2">Ответ администратора</p><p class="text-sm text-foreground font-body leading-relaxed">${CHRONOS.safeText(review.admin_reply)}</p></div>` : ''}
          </article>`).join('') : `<div class="product-review-empty"><p class="text-lg font-display text-foreground mb-2">Станьте первым, кто оставит отзыв</p><p class="text-sm text-muted-foreground font-body">Поделитесь впечатлениями о модели ${CHRONOS.safeText(product.name)} — после модерации отзыв появится на сайте.</p></div>`}</div>
        <div class="product-review-form-card">
          <div class="mb-6">
            <p class="text-sm tracking-[0.24em] uppercase text-muted-foreground font-body mb-3">Ваш отзыв</p>
            <h3 class="text-2xl font-display text-foreground">Расскажите о впечатлениях</h3>
          </div>
          ${state.user ? (canAttachReviewsToProduct ? `
            <form id="product-review-form" class="product-review-form">
              <div>
                <label class="text-xs tracking-[0.12em] uppercase text-muted-foreground font-body mb-2 block">Ваше имя</label>
                <input name="author_name" class="product-review-input" value="${CHRONOS.escapeAttr(state.user.user_metadata?.display_name || (state.user.email || '').split('@')[0] || '')}" placeholder="Как вас представить в отзыве">
              </div>
              <div>
                <label class="text-xs tracking-[0.12em] uppercase text-muted-foreground font-body mb-2 block">Оценка</label>
                <select name="rating" class="product-review-input" required>
                  <option value="5">5 — Отлично</option>
                  <option value="4">4 — Очень хорошо</option>
                  <option value="3">3 — Нормально</option>
                  <option value="2">2 — Есть замечания</option>
                  <option value="1">1 — Не понравилось</option>
                </select>
              </div>
              <div>
                <label class="text-xs tracking-[0.12em] uppercase text-muted-foreground font-body mb-2 block">Текст отзыва</label>
                <textarea name="body" rows="6" class="product-review-input product-review-textarea" minlength="10" maxlength="1200" placeholder="Опишите, что вам понравилось: дизайн, материалы, удобство, посадка на руке…" required></textarea>
              </div>
              <button type="submit" class="product-review-submit accent-hover-btn">Отправить отзыв</button>
              <p class="review-submit-note">Отзыв появится на сайте после проверки администратором.</p>
            </form>` : `
            <div class="product-review-login">
              <p class="text-sm text-muted-foreground font-body leading-relaxed">Отзывы для этой модели станут доступны после того, как товар будет сохранён в каталоге через админку.</p>
            </div>`
          ) : `
            <div class="product-review-login">
              <p class="text-sm text-muted-foreground font-body leading-relaxed">Чтобы оставить отзыв о модели ${CHRONOS.safeText(product.name)}, войдите в личный кабинет.</p>
              <a href="auth.html" class="product-review-login-cta">Войти в кабинет ${CHRONOS.icon('right',14)}</a>
            </div>`}
        </div>
      </div>`;

    $('#product-review-form')?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const submitBtn = form.querySelector('button[type="submit"]');
      const fd = new FormData(form);
      submitBtn.disabled = true;
      const sb = getSb();
      const { error } = await sb.from('reviews').insert({
        product_id: reviewProductId,
        author_name: String(fd.get('author_name') || '').trim(),
        rating: Number(fd.get('rating') || 5),
        body: String(fd.get('body') || '').trim()
      });
      submitBtn.disabled = false;
      if (error) {
        CHRONOS.showToast(error.message, 'error');
        return;
      }
      form.reset();
      form.querySelector('select[name="rating"]').value = '5';
      form.querySelector('input[name="author_name"]').value = state.user?.user_metadata?.display_name || (state.user?.email || '').split('@')[0] || '';
      CHRONOS.showToast('Спасибо! Отзыв отправлен на модерацию.');
    });
  }

  async function renderProductPage(){
    const sb = getSb();
    const id = new URL(location.href).searchParams.get('id');
    const watch = CHRONOS.findProduct?.(id || '');
    if (!watch) {
      $('#app').innerHTML = `<div class="min-h-screen bg-background flex items-center justify-center"><div class="text-center"><h1 class="font-display text-3xl text-foreground mb-4">Товар не найден</h1><a href="catalog.html" class="text-sm tracking-[0.15em] uppercase text-muted-foreground">← Вернуться в каталог</a></div></div>`;
      CHRONOS.setPageMeta?.(`Товар не найден — ${CHRONOS.BRAND_NAME || 'Галерея Времени'}`);
      return;
    }
    CHRONOS.setPageMeta?.(`${watch.name} — ${CHRONOS.BRAND_NAME || 'Галерея Времени'}`, watch.description || CHRONOS.DEFAULT_META_DESCRIPTION);
    const productBrand = String(watch.name || '').trim().split(/\s+/)[0] || `Бутик ${CHRONOS.BRAND_NAME || 'Галерея Времени'}`;
    let selectedImage = 0;
    const galleryImages = CHRONOS.ensureProductImages(watch);
    $('#app').innerHTML = `
      <div class="min-h-screen bg-background pt-24 pb-16 section-padding product-page-react">
        <a href="catalog.html" class="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground font-body mb-12">${CHRONOS.icon('left',16)} <span class="tracking-[0.1em] uppercase">Назад к каталогу</span></a>
        <div class="grid lg:grid-cols-2 gap-16 product-page-grid">
          <div class="flex flex-col gap-4">
            <div class="aspect-square bg-secondary flex items-center justify-center p-12 product-gallery-stage"><img id="main-product-image" src="${CHRONOS.productImage(watch)}" alt="${CHRONOS.escapeAttr(watch.name)}" class="w-full h-full object-contain product-main-image react-gallery-image"></div>
            <div class="product-thumbs-grid">${galleryImages.map((img, index) => `<button class="aspect-square bg-secondary flex items-center justify-center p-4 thumb-btn ${index === 0 ? 'is-active' : ''}" data-index="${index}"><img src="${CHRONOS.productImage(watch, index)}" alt="${CHRONOS.escapeAttr(watch.name)} — миниатюра ${index + 1}" class="w-full h-full object-contain"></button>`).join('')}</div>
          </div>
          <div class="flex flex-col justify-center">
            <div class="flex flex-col gap-8 product-summary-block">
              <div><p class="text-sm tracking-[0.3em] uppercase text-muted-foreground font-body mb-2">${CHRONOS.safeText(productBrand)}</p><h1 class="text-4xl md:text-5xl font-display text-foreground mb-2 premium-text">${CHRONOS.safeText(watch.name)}</h1><p class="text-muted-foreground font-body">${CHRONOS.safeText(watch.subtitle || '')}</p></div>
              <p class="text-3xl font-display text-foreground numeric-ui">${CHRONOS.safeText(watch.price)}</p>
              <div class="divider-line"></div>
              <p class="text-muted-foreground font-body leading-relaxed text-base">${CHRONOS.safeText(watch.description || '')}</p>
              <div class="divider-line"></div>
              <div class="flex flex-col gap-3"><p class="text-sm tracking-[0.2em] uppercase text-foreground font-body mb-1">Характеристики</p>${(watch.specs || []).map((spec) => `<div class="flex justify-between items-center py-2 border-b border-border last:border-0"><span class="text-sm text-muted-foreground font-body">${CHRONOS.safeText(spec.label)}</span><span class="text-sm text-foreground font-body">${CHRONOS.safeText(spec.value)}</span></div>`).join('')}</div>
              <button id="buy-btn" class="accent-hover-btn w-full py-4 text-sm tracking-[0.2em] uppercase font-body border border-foreground text-foreground hover:bg-foreground hover:text-background transition-all duration-300 flex items-center justify-center gap-2">${CHRONOS.icon('bag',16)} <span>В корзину</span></button>
              <p class="text-xs text-muted-foreground font-body text-center">Бесплатная доставка по России • 14 дней на возврат</p>
            </div>
          </div>
        </div>
        <section id="product-reviews-section" class="product-reviews-shell"></section>
      </div>`;
    const buyBtn = $('#buy-btn');
    const setAddedState = (added) => {
      if (!buyBtn) return;
      buyBtn.classList.toggle('product-buy-added', added);
      buyBtn.innerHTML = added ? `${CHRONOS.icon('check',16)} <span>Добавлено</span>` : `${CHRONOS.icon('bag',16)} <span>В корзину</span>`;
    };
    buyBtn?.addEventListener('click', () => {
      CHRONOS.addToCart(watch);
      setAddedState(true);
      setTimeout(() => setAddedState(false), 1500);
    });
    const mainImage = $('#main-product-image');
    const swapGalleryImage = (nextIndex, immediate=false) => {
      selectedImage = Number(nextIndex);
      if (!mainImage) return;
      const nextSrc = CHRONOS.productImage(watch, selectedImage);
      if (mainImage.dataset.currentSrc === nextSrc && !immediate) return;
      mainImage.dataset.currentSrc = nextSrc;
      if (immediate) {
        mainImage.src = nextSrc;
      } else {
        mainImage.classList.add('is-transitioning');
        setTimeout(() => { mainImage.src = nextSrc; }, 140);
        setTimeout(() => { mainImage.classList.remove('is-transitioning'); }, 420);
      }
      $$('.thumb-btn').forEach((thumb, index) => thumb.classList.toggle('is-active', index === selectedImage));
    };
    mainImage.dataset.currentSrc = CHRONOS.productImage(watch, selectedImage);
    $$('.thumb-btn').forEach((button) => button.addEventListener('click', () => {
      swapGalleryImage(Number(button.dataset.index));
    }));

    const reviewProductId = Number(watch.id);
    const canAttachReviewsToProduct = Number.isInteger(reviewProductId) && reviewProductId > 0;
    let productReviews = [];
    try {
      if (canAttachReviewsToProduct && sb) {
        const { data } = await sb.from('reviews').select('*').eq('product_id', reviewProductId).eq('status', 'approved').order('created_at', { ascending: false });
        productReviews = Array.isArray(data) ? data.map(CHRONOS.normalizeReview).filter(Boolean) : [];
      }
    } catch (error) {
      console.warn('Не удалось загрузить отзывы', error);
    }

    renderReviews(watch, productReviews, reviewProductId, canAttachReviewsToProduct);
  }

  Object.assign(CHRONOS, {
    renderReviews,
    renderProductPage,
  });
})();
