(function(){
  const CHRONOS = window.CHRONOS = window.CHRONOS || {};
  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => Array.from(root.querySelectorAll(selector));
  const BRAND_NAME = CHRONOS.BRAND_NAME || 'Галерея Времени';
  const ESCAPED_BRAND_NAME = CHRONOS.safeText(BRAND_NAME);

  function brandMarkInline(extraClass=''){
    const className = ['brand-mark', 'brand-mark-inline', extraClass].filter(Boolean).join(' ');
    return `<span class="${className}">${ESCAPED_BRAND_NAME}</span>`;
  }

  function withBrandMark(text, extraClass=''){
    const escaped = CHRONOS.safeText(text || '');
    return escaped.split(ESCAPED_BRAND_NAME).join(brandMarkInline(extraClass));
  }

  const DEFAULT_TESTIMONIALS = [
    { id: 'fallback-1', author_name: 'Алексей М.', body: `Выбирал универсальную модель на каждый день, и в ${BRAND_NAME} помогли быстро сравнить варианты. В итоге остановился на Tissot PRX — часы приехали в полном комплекте и с гарантией.`, rating: 5, product_name: 'Tissot PRX', is_featured: true },
    { id: 'fallback-2', author_name: 'Екатерина В.', body: 'Покупали Seiko Presage в подарок. Консультант подробно рассказал по размерам, механизму и ремешкам, поэтому выбрать было спокойно и легко.', rating: 5, product_name: 'Seiko Presage', is_featured: true },
    { id: 'fallback-3', author_name: 'Дмитрий К.', body: 'Нравится, что здесь не перегруженный каталог, а действительно отобранные модели. Остановился на Orient Bambino — аккуратная классика на каждый день.', rating: 5, product_name: 'Orient Bambino', is_featured: true }
  ];
  const FAQ_ITEMS = [
    {
      q: 'Как долго идёт доставка?',
      a: 'По Москве — 1–2 дня курьером. По России — 3–7 дней через СДЭК или Почту России. Экспресс-доставка доступна при оформлении заказа.'
    },
    {
      q: 'Можно ли примерить часы перед покупкой?',
      a: 'Да, приезжайте в наш шоурум на ул. Тверской, 12. Мы работаем пн–сб с 11:00 до 21:00. Рекомендуем позвонить заранее.'
    },
    {
      q: 'Какая гарантия на часы?',
      a: `На все часы действует официальная гарантия производителя и поддержка магазина ${BRAND_NAME}. Поможем с сервисом, консультацией и обращением по гарантии после покупки.`
    },
    {
      q: 'Можно ли вернуть или обменять товар?',
      a: 'Да, в течение 14 дней с момента получения при условии сохранности товарного вида и комплектации согласно закону о защите прав потребителей.'
    },
    {
      q: 'Есть ли рассрочка или кредит?',
      a: 'Да, мы работаем с рассрочкой 0% на 6 и 12 месяцев через Тинькофф Банк. Оформление занимает несколько минут онлайн.'
    },
  ];

  function getState(){
    return CHRONOS.state || { products: [], reviews: [], content: {} };
  }

  function getReviewInitials(review){
    const authorName = String(review?.author_name || 'Клиент магазина').trim();
    const initials = authorName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0] || '')
      .join('')
      .toUpperCase();
    return initials || 'К';
  }

  function reviewCard(review, index){
    const authorName = review.author_name || 'Клиент магазина';
    const productName = review.product_name || '';
    const reviewBody = review.body || '';
    const initials = getReviewInitials(review);

    return `
      <div class="review-card" data-anim="up" style="--reveal-distance:30px;--reveal-duration:.5s;--reveal-delay:${index * 120}ms">
        <div class="review-top">
          ${CHRONOS.reviewStars(review.rating || 5, 14)}
          <span class="review-product-tag">${CHRONOS.safeText(productName)}</span>
        </div>
        <blockquote class="review-quote">
          <span class="review-quote-mark" aria-hidden="true">&laquo;</span>
          <span class="review-quote-text">${withBrandMark(reviewBody)}</span>
          <span class="review-quote-mark" aria-hidden="true">&raquo;</span>
        </blockquote>
        <div class="review-author">
          <div class="review-avatar">${initials}</div>
          <div class="review-author-info">
            <span class="review-author-name">&mdash; ${CHRONOS.safeText(authorName)}</span>
            <span class="review-author-date">${CHRONOS.safeText(CHRONOS.formatReviewDate(review.created_at))}</span>
          </div>
        </div>
      </div>`;
  }

  function homeTestimonialsMarkup(){
    const state = getState();
    const featured = state.reviews.filter((review) => review.is_featured);
    const list = (featured.length ? featured : state.reviews).slice(0, 3);
    const source = list.length ? list : DEFAULT_TESTIMONIALS;
    return source.map((review, index) => reviewCard(review, index)).join('');
  }

  function renderContactForm() {
    return `
      <div class="contact-form-inner faq-contact-card">
        <p class="contact-form-eyebrow">Напишите нам</p>
        <p class="contact-form-sub">Ответим в течение рабочего дня</p>

        <div class="contact-form" id="contact-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="cf-name">Имя</label>
              <input class="form-input" type="text" id="cf-name" placeholder="Ваше имя" autocomplete="name" />
            </div>
            <div class="form-group">
              <label class="form-label" for="cf-email">Email</label>
              <input class="form-input" type="email" id="cf-email" placeholder="email@example.com" autocomplete="email" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="cf-message">Сообщение</label>
            <textarea class="form-input form-textarea" id="cf-message" rows="4" placeholder="Ваш вопрос..."></textarea>
          </div>
          <button class="btn-primary w-full" id="cf-submit" type="button">
            Отправить сообщение
          </button>
          <div id="cf-result" class="contact-form-result hidden"></div>
        </div>
      </div>`;
  }

  function renderFAQ() {
    return `
      <section class="faq-section section-padding">
        <div class="faq-inner max-w-2xl mx-auto" data-anim="up" style="--reveal-distance:24px;--reveal-duration:.65s;--reveal-delay:20ms">
          <p class="section-label">ВОПРОСЫ И ОТВЕТЫ</p>
          <h2 class="section-title">Часто спрашивают</h2>
          <div class="faq-list">
            ${FAQ_ITEMS.map((item, i) => `
              <div class="faq-item" id="faq-${i}">
                <button class="faq-question" aria-expanded="false" aria-controls="faq-answer-${i}" type="button">
                  <span>${CHRONOS.safeText(item.q)}</span>
                  <span class="faq-icon">+</span>
                </button>
                <div class="faq-answer" id="faq-answer-${i}" hidden>
                  <p>${withBrandMark(item.a)}</p>
                </div>
              </div>
            `).join('')}
            <div class="faq-item faq-item--contact" id="faq-contact">
              <button class="faq-question" aria-expanded="false" aria-controls="faq-answer-contact" type="button">
                <span>Есть вопрос?</span>
                <span class="faq-icon">+</span>
              </button>
              <div class="faq-answer faq-answer--contact" id="faq-answer-contact" hidden>
                ${renderContactForm()}
              </div>
            </div>
          </div>
        </div>
      </section>`;
  }

  function bindContactForm() {
    const cfSubmit = document.getElementById('cf-submit');
    const cfResult = document.getElementById('cf-result');

    if (!cfSubmit) return;

    cfSubmit.addEventListener('click', () => {
      const nameInput = document.getElementById('cf-name');
      const emailInput = document.getElementById('cf-email');
      const messageInput = document.getElementById('cf-message');
      const name = nameInput?.value.trim();
      const email = emailInput?.value.trim();
      const message = messageInput?.value.trim();

      if (!name || !email || !message) {
        CHRONOS.showToast?.('Пожалуйста, заполните все поля', 'error');
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        CHRONOS.showToast?.('Укажите корректный email', 'error');
        return;
      }

      cfResult?.classList.add('hidden');
      cfSubmit.disabled = true;
      cfSubmit.textContent = 'Отправляем...';

      setTimeout(() => {
        if (cfResult) {
          cfResult.classList.remove('hidden');
          cfResult.textContent = '✓ Сообщение отправлено! Мы ответим в ближайшее время.';
        }

        cfSubmit.textContent = 'Отправить сообщение';
        cfSubmit.disabled = false;

        if (nameInput) nameInput.value = '';
        if (emailInput) emailInput.value = '';
        if (messageInput) messageInput.value = '';
      }, 1200);
    });
  }

  function bindFAQ() {
    document.querySelectorAll('.faq-question').forEach((btn) => {
      btn.addEventListener('click', () => {
        const expanded = btn.getAttribute('aria-expanded') === 'true';
        const answer = document.getElementById(btn.getAttribute('aria-controls'));

        document.querySelectorAll('.faq-question').forEach((item) => {
          item.setAttribute('aria-expanded', 'false');
          item.querySelector('.faq-icon').textContent = '+';
        });

        document.querySelectorAll('.faq-answer').forEach((item) => {
          item.hidden = true;
        });

        if (!expanded && answer) {
          btn.setAttribute('aria-expanded', 'true');
          btn.querySelector('.faq-icon').textContent = '−';
          answer.hidden = false;
        }
      });
    });
  }

  function reorderHomeSections() {
    const testimonialsSection = document.querySelector('.home-testimonials-section');
    const faqSection = document.querySelector('.faq-section');
    const showroomSection = document.querySelector('.home-showroom-section');

    if (!showroomSection) return;

    let anchor = showroomSection;

    if (testimonialsSection) {
      anchor.after(testimonialsSection);
      anchor = testimonialsSection;
    }

    if (faqSection) {
      anchor.after(faqSection);
      anchor = faqSection;
    }
  }

  function animateCounters(){
    if (typeof CHRONOS.initCounters === 'function') {
      CHRONOS.initCounters(document);
      return;
    }

    document.querySelectorAll('[data-counter]').forEach((el) => {
      const target = parseInt(el.dataset.counter || '', 10);
      const suffix = el.dataset.suffix || '';
      if (!Number.isNaN(target)) el.textContent = `${target}${suffix}`;
    });
  }

  function renderProductCard(product){
    const productId = product.slug || product.id;
    return `<article class="block bg-background group cursor-pointer product-card" data-product-slug="${CHRONOS.escapeAttr(productId || '')}">
      <a href="product.html?id=${encodeURIComponent(productId)}" class="product-card__link" aria-label="Открыть ${CHRONOS.escapeAttr(product.name)}">
        <div class="product-card__image"><img src="${CHRONOS.productImage(product)}" alt="${CHRONOS.escapeAttr(product.name)}" class="product-card__img" loading="lazy" onerror="this.onerror=null;this.src='${CHRONOS.resolveAsset('assets/icons/placeholder.svg')}'"><span class="product-card__overlay" aria-hidden="true"><span class="product-card__overlay-btn">Смотреть</span></span></div>
        <div class="product-card__body"><h3 class="font-display text-xl text-foreground">${CHRONOS.safeText(product.name)}</h3><p class="text-sm text-muted-foreground font-body">${CHRONOS.safeText(product.subtitle || '')}</p></div>
      </a>
      <div class="product-card__foot">
        <p class="product-card__price numeric-ui text-foreground font-body tracking-wide">${CHRONOS.safeText(product.price)}</p>
        <button type="button" class="product-card__cart-btn profile-logout-btn add-to-cart-btn" data-id="${CHRONOS.escapeAttr(productId)}" aria-label="Добавить ${CHRONOS.escapeAttr(product.name)} в корзину">${CHRONOS.icon('bag',16)}<span>В корзину</span></button>
      </div>
    </article>`;
  }

  function bindAddToCart(root=document){
    $$('.add-to-cart-btn', root).forEach((button) => {
      if (button.dataset.cartBound === 'true') return;
      button.dataset.cartBound = 'true';
      button.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        const product = CHRONOS.findProduct?.(button.dataset.id);
        if (!product) return;
        CHRONOS.addToCart(product);
        button.classList.add('is-added');
        button.innerHTML = `${CHRONOS.icon('check',16)}<span>Добавлено</span>`;
        clearTimeout(button._restoreTimer);
        button._restoreTimer = setTimeout(() => {
          button.classList.remove('is-added');
          button.innerHTML = `${CHRONOS.icon('bag',16)}<span>В корзину</span>`;
        }, 1400);
      });
    });
  }

  function initHomeCollectionControls(){
    const state = getState();
    const grid = $('#home-featured-grid');
    const prevBtn = $('#home-collection-prev');
    const nextBtn = $('#home-collection-next');
    const products = state.products.slice();
    if (!grid || !prevBtn || !nextBtn || !products.length) return;

    let startIndex = 0;

    const renderWindow = () => {
      const visible = Array.from({ length: Math.min(3, products.length) }, (_, index) => {
        return products[(startIndex + index) % products.length];
      });
      grid.innerHTML = visible.map((product, index) => renderProductCard(product).replace('class="block bg-background group cursor-pointer product-card"', `class="block bg-background group cursor-pointer product-card"${products.length > 1 ? ` data-shift="${index}"` : ''}`)).join('');
      bindAddToCart(grid);
    };

    const updateButtons = () => {
      const disabled = products.length <= 1;
      prevBtn.disabled = disabled;
      nextBtn.disabled = disabled;
    };

    prevBtn.addEventListener('click', () => {
      startIndex = (startIndex - 1 + products.length) % products.length;
      renderWindow();
    });

    nextBtn.addEventListener('click', () => {
      startIndex = (startIndex + 1) % products.length;
      renderWindow();
    });

    updateButtons();
  }

  function destroyHomeAboutParallax(){
    if (typeof CHRONOS.homeAboutParallaxCleanup === 'function') {
      CHRONOS.homeAboutParallaxCleanup();
      CHRONOS.homeAboutParallaxCleanup = null;
    }
  }

  function initHomeAboutParallax(){
    destroyHomeAboutParallax();

    const section = document.querySelector('.home-about-section');
    if (!section) return;

    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const coarsePointer = window.matchMedia?.('(pointer: coarse)');
    let frameId = 0;
    let scheduled = false;

    const sync = () => {
      scheduled = false;

      if (!document.body.contains(section)) return;

      const shouldDisable = window.innerWidth <= 900 || prefersReducedMotion?.matches || coarsePointer?.matches;
      if (shouldDisable) {
        section.style.setProperty('--about-parallax-shift', '0px');
        return;
      }

      const rect = section.getBoundingClientRect();
      const viewportHeight = window.innerHeight || 1;
      const distanceFromCenter = rect.top + (rect.height / 2) - (viewportHeight / 2);
      const maxDistance = Math.max((viewportHeight + rect.height) / 2, 1);
      const progress = Math.max(-1, Math.min(1, distanceFromCenter / maxDistance));
      const shift = progress * -150;

      section.style.setProperty('--about-parallax-shift', `${shift.toFixed(1)}px`);
    };

    const schedule = () => {
      if (scheduled) return;
      scheduled = true;
      frameId = requestAnimationFrame(sync);
    };

    const bindMediaQuery = (queryList) => {
      if (!queryList) return;
      if (typeof queryList.addEventListener === 'function') {
        queryList.addEventListener('change', schedule);
        return;
      }
      if (typeof queryList.addListener === 'function') {
        queryList.addListener(schedule);
      }
    };

    const unbindMediaQuery = (queryList) => {
      if (!queryList) return;
      if (typeof queryList.removeEventListener === 'function') {
        queryList.removeEventListener('change', schedule);
        return;
      }
      if (typeof queryList.removeListener === 'function') {
        queryList.removeListener(schedule);
      }
    };

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    bindMediaQuery(prefersReducedMotion);
    bindMediaQuery(coarsePointer);
    schedule();

    CHRONOS.homeAboutParallaxCleanup = () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      unbindMediaQuery(prefersReducedMotion);
      unbindMediaQuery(coarsePointer);
      if (frameId) cancelAnimationFrame(frameId);
      scheduled = false;
      section.style.setProperty('--about-parallax-shift', '0px');
    };
  }

  function renderHomePage(){
    const state = getState();
    const content = state.content || {};
    const aboutStats = [
      { value: '12', label: 'брендов в каталоге', counter: 12, suffix: '+' },
      { value: '5000', label: 'довольных клиентов', counter: 5000, suffix: '+' },
      { value: '100', label: 'оригинальная продукция', counter: 100, suffix: '%' },
      { value: '2', label: 'года гарантии', counter: 2, suffix: '' },
      { value: '15', label: 'городов доставки', counter: 15, suffix: '+' },
    ];
    const showroom = {
      eyebrow: 'Бутик',
      title: `Приезжайте примерить часы в бутике ${BRAND_NAME}`,
      cardEyebrow: `Бутик ${BRAND_NAME}`,
      cardTitle: 'Салон на Тверской',
      addressLabel: 'Адрес',
      address: 'Москва, ул. Тверская, 12',
      phoneLabel: 'Телефон',
      phone: '+7 (495) 123-45-67',
      hoursLabel: 'Часы работы',
      hours: 'Пн-Сб: 11:00-21:00',
      emailLabel: 'Email',
      email: 'chronos@yandex.ru',
      mapLinkLabel: 'Открыть карту',
      note: 'Перед визитом можно позвонить: подготовим модели для примерки и поможем с выбором.',
      embed: 'https://yandex.ru/map-widget/v1/?ll=37.609371%2C55.763305&z=16&pt=37.609371,55.763305,pm2rdm',
      mapLink: 'https://yandex.ru/maps/213/moscow/house/tverskaya_ulitsa_12s17/Z04YcAdpSkIGQFtvfXt3cn9jYQ==/?ll=37.609370%2C55.763306&z=16'
    };
    $('#app').innerHTML = `
      <div class="min-h-screen bg-background">
        <section class="min-h-screen flex items-center section-padding pt-20 home-hero-section hero-section">
          <div class="w-full grid lg:grid-cols-2 gap-12 items-center">
            <div class="hero-copy flex flex-col gap-8" data-anim="up" style="--reveal-distance:40px;--reveal-duration:.8s;--reveal-delay:0ms">
              <div class="hero-heading-group flex flex-col gap-4">
                <p class="text-sm tracking-[0.3em] uppercase text-muted-foreground font-body">${CHRONOS.safeText(String(content.hero?.subtitle || 'Бутик часов').replace(/бутик\s+оригинальных\s+часов/iu, 'Бутик часов'))}</p>
                <h1 class="hero-title text-foreground font-display font-medium leading-[0.95]">${(content.hero?.title || 'Оригинальные часы<br><span class="italic">мировых марок</span>').replace(/\n/g, '<br>')}</h1>
                <div class="hero-divider"></div>
              </div>
              <p class="hero-description text-muted-foreground font-body text-lg max-w-md leading-relaxed">${CHRONOS.safeText(content.hero?.body || 'Подбираем мужские, женские и универсальные модели от известных брендов — от повседневной классики до премиальных решений.')}</p>
              <div class="hero-cta"><a href="#коллекция" class="hero-collection-btn inline-flex items-center justify-center border border-foreground px-10 py-4 text-sm tracking-[0.2em] uppercase text-foreground transition-all font-body">Смотреть каталог</a></div>
            </div>
            <div class="flex justify-center relative" data-anim="scale" style="--reveal-duration:1.2s;--reveal-delay:300ms">
              <div class="absolute inset-0 bg-gradient-to-b from-transparent via-accent-soft to-transparent rounded-full blur-3xl scale-75"></div><div class="hero-visual react-hero-shell"><img src="assets/images/hero/watch-hero.png" alt="Оригинальные часы мировых марок" class="w-full max-w-2xl object-contain relative z-10 react-hero-image"></div>
            </div>
          </div>
        </section>
        <section id="about" class="py-24 section-padding home-about-section">
          <div class="divider-line mb-24"></div>
          <div class="grid lg:grid-cols-2 gap-16 items-center">
            <div data-anim="left" style="--reveal-distance:30px;--reveal-duration:.7s;--reveal-delay:0ms">
              <p class="text-sm tracking-[0.3em] uppercase text-muted-foreground font-body mb-4">${CHRONOS.safeText(content.about?.subtitle || 'О магазине')}</p>
              <h2 class="text-4xl md:text-5xl font-display text-foreground mb-8">${(content.about?.title || 'Меньше случайного<br><span class="italic">больше точности</span>').replace(/\n/g, '<br>')}</h2>
              <p class="text-muted-foreground font-body text-lg leading-relaxed max-w-lg">${CHRONOS.safeText(content.about?.body || 'Мы собираем ассортимент часов так, чтобы в нём были только модели, которые действительно стоят внимания: проверенные бренды, качественные материалы и актуальный дизайн. Наша цель — помочь выбрать часы, которые будут уместны каждый день и надолго останутся актуальными.')}</p>
            </div>
            <div class="grid md:grid-cols-2 gap-8" data-anim="right" style="--reveal-distance:30px;--reveal-duration:.7s;--reveal-delay:200ms">
              ${aboutStats.map((item) => `<div class="flex flex-col gap-1"><span class="stat-number numeric-ui text-3xl md:text-4xl font-display text-foreground" data-counter="${item.counter}" data-suffix="${CHRONOS.escapeAttr(item.suffix)}">${item.value}${item.suffix}</span><span class="text-sm text-muted-foreground font-body">${item.label}</span></div>`).join('')}
            </div>
          </div>
        </section>
        <section class="py-24 section-padding bg-secondary home-features-section features-section">
          <div class="text-center mb-16" data-anim="up" style="--reveal-duration:.6s;--reveal-delay:0ms">
            <p class="text-sm tracking-[0.3em] uppercase text-muted-foreground font-body mb-4">Преимущества</p>
            <h2 class="text-4xl md:text-5xl font-display text-foreground">Почему выбирают ${brandMarkInline()}</h2>
          </div>
          <div class="feature-grid grid sm:grid-cols-2 lg:grid-cols-4 gap-12">
            ${[
              ['shield','Только оригинальные модели','Работаем с проверенными поставщиками и официальными брендами.'],
              ['star','Подборка лучших марок','В каталоге представлены Seiko, Tissot, Citizen, Orient и другие проверенные бренды.'],
              ['package','Официальная гарантия','На все модели действует гарантия и поддержка после покупки.'],
              ['user','Помощь с выбором','Подберём часы под стиль, бюджет, образ жизни и повод.']
            ].map((feature, index) => `<div class="feature-card" data-anim="up" style="--reveal-distance:30px;--reveal-duration:.5s;--reveal-delay:${index * 100}ms"><div class="feature-icon-wrap" aria-hidden="true">${CHRONOS.icon(feature[0],24,'thin')}</div><h3 class="feature-title">${feature[1]}</h3><p class="feature-text">${feature[2]}</p></div>`).join('')}
          </div>
        </section>
        <section id="коллекция" class="py-24 section-padding home-collection-section">
          <div class="text-center mb-16" data-anim="up" style="--reveal-duration:.6s;--reveal-delay:0ms">
            <p class="text-sm tracking-[0.3em] uppercase text-muted-foreground font-body mb-4">Избранное</p>
            <h2 class="text-4xl md:text-5xl font-display text-foreground">${CHRONOS.safeText(content.collection?.title || 'Подборка моделей')}</h2>
          </div>
          <div class="home-collection-shell">
            <div id="home-featured-grid" class="product-grid cols-3 home-featured-grid">${state.products.slice(0, 3).map((product, index) => renderProductCard(product).replace('class="block bg-background group cursor-pointer product-card"', `class="block bg-background group cursor-pointer product-card" data-anim="up" style="--reveal-distance:30px;--reveal-duration:.6s;--reveal-delay:${index * 150}ms"`)).join('')}</div>
            <div class="home-collection-controls" data-anim="up" style="--reveal-duration:.45s;--reveal-delay:180ms">
              <button type="button" id="home-collection-prev" class="home-collection-arrow" aria-label="Предыдущие товары">${CHRONOS.icon('left',18)}</button>
              <button type="button" id="home-collection-next" class="home-collection-arrow" aria-label="Следующие товары">${CHRONOS.icon('right',18)}</button>
            </div>
          </div>
          <div class="text-center mt-12" data-anim="up" style="--reveal-duration:.6s;--reveal-delay:300ms"><a href="catalog.html" class="inline-flex items-center gap-2 text-sm tracking-[0.15em] uppercase text-muted-foreground hover:text-foreground transition-colors font-body">Смотреть весь каталог ${CHRONOS.icon('right',16)}</a></div>
        </section>
        <section class="py-24 section-padding home-testimonials-section">
          <div class="text-center mb-16 home-testimonials-heading" data-anim="up" style="--reveal-duration:.6s;--reveal-delay:0ms"><p class="home-section-eyebrow">Отзывы</p><h2 class="home-section-title">Что говорят <span class="italic">клиенты</span></h2></div>
          <div class="grid md:grid-cols-3 gap-px bg-border">${homeTestimonialsMarkup()}</div>
        </section>
        <section id="showroom" class="py-24 section-padding home-showroom-section">
          <div class="text-center mb-16" data-anim="up" style="--reveal-distance:24px;--reveal-duration:.6s;--reveal-delay:0ms">
            <p class="text-sm tracking-[0.3em] uppercase text-muted-foreground font-body mb-4">${showroom.eyebrow}</p>
            <h2 class="text-4xl md:text-5xl font-display text-foreground mb-4">${withBrandMark(showroom.title)}</h2>
          </div>
          <div class="home-showroom-layout">
            <div class="home-showroom-map" data-anim="left" style="--reveal-distance:88px;--reveal-duration:1.15s;--reveal-delay:80ms">
              <iframe src="${showroom.embed}" title="${CHRONOS.escapeAttr(showroom.cardTitle)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
            </div>
            <article class="home-showroom-card" data-anim="right" style="--reveal-distance:88px;--reveal-duration:1.15s;--reveal-delay:80ms">
              <div class="home-showroom-card__body">
                <h3 class="home-showroom-card__title">${showroom.cardTitle}</h3>
                <div class="home-showroom-card__list">
                  <div class="home-showroom-card__item">
                    <span class="home-showroom-card__icon" aria-hidden="true">${CHRONOS.icon('pin', 18)}</span>
                    <div class="home-showroom-card__copy">
                      <strong>${showroom.addressLabel}</strong>
                      <span>${showroom.address}</span>
                    </div>
                  </div>
                  <div class="home-showroom-card__item">
                    <span class="home-showroom-card__icon" aria-hidden="true">${CHRONOS.icon('phone', 18)}</span>
                    <div class="home-showroom-card__copy">
                      <strong>${showroom.phoneLabel}</strong>
                      <a href="tel:+74951234567">${showroom.phone}</a>
                    </div>
                  </div>
                  <div class="home-showroom-card__item">
                    <span class="home-showroom-card__icon" aria-hidden="true">${CHRONOS.icon('clock', 18)}</span>
                    <div class="home-showroom-card__copy">
                      <strong>${showroom.hoursLabel}</strong>
                      <span>${showroom.hours}</span>
                    </div>
                  </div>
                  <div class="home-showroom-card__item">
                    <span class="home-showroom-card__icon" aria-hidden="true">${CHRONOS.icon('mail', 18)}</span>
                    <div class="home-showroom-card__copy">
                      <strong>${showroom.emailLabel}</strong>
                      <span>${showroom.email}</span>
                    </div>
                  </div>
                </div>
                <p class="home-showroom-card__note">${showroom.note}</p>
                <div class="home-showroom-card__actions">
                  <a href="${showroom.mapLink}" target="_blank" rel="noreferrer" class="home-showroom-card__button">${showroom.mapLinkLabel} ${CHRONOS.icon('right', 16)}</a>
                </div>
              </div>
            </article>
          </div>
        </section>
        ${renderFAQ()}
      </div>`;
    bindAddToCart();
    bindContactForm();
    bindFAQ();
    reorderHomeSections();
    initHomeCollectionControls();
    initHomeAboutParallax();
  }

  function catalogSkeletonMarkup(){
    return `
      <div class="min-h-screen bg-background catalog-page">
        <div class="catalog-shell">
          <section class="catalog-section section-padding">
            <div class="product-grid cols-3 catalog-grid catalog-grid--skeleton">
              ${Array(6).fill('<div class="product-card skeleton" aria-hidden="true"></div>').join('')}
            </div>
          </section>
        </div>
      </div>`;
  }

  async function renderCatalogPage(){
    const state = getState();
    const app = $('#app');
    if (!app) return;
    CHRONOS.setPageMeta?.(`Каталог часов — ${BRAND_NAME}`);
    app.innerHTML = catalogSkeletonMarkup();
    await CHRONOS.loadProducts();
    const products = state.products.slice();
    const sortOptions = [
      { label: 'По умолчанию', value: 'default' },
      { label: 'Цена: по возрастанию', value: 'price-asc' },
      { label: 'Цена: по убыванию', value: 'price-desc' },
      { label: 'По названию', value: 'name' },
    ];
    const materials = ['Кожа', 'Сталь', 'Золото'];
    const mechanisms = ['Автоматический', 'Кварцевый'];
    const waters = ['3 ATM', '5 ATM', '10 ATM'];
    app.innerHTML = `
      <div class="min-h-screen bg-background catalog-page">
        <div class="catalog-shell">
          <div class="catalog-back"><a href="index.html" class="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground font-body">${CHRONOS.icon('left',16)} <span>На главную</span></a></div>
          <div class="catalog-hero text-center">
            <p class="text-sm tracking-[0.3em] uppercase text-muted-foreground font-body mb-4">Избранное</p>
            <h1 class="catalog-title premium-text">Каталог</h1>
          </div>
          <div class="catalog-controls">
            <div class="catalog-search relative">
              <span class="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">${CHRONOS.icon('search',16)}</span>
              <input id="search-input" class="catalog-input catalog-search-input" placeholder="Поиск по названию...">
              <button id="clear-search" class="catalog-clear-search hidden" type="button" aria-label="Очистить поиск">${CHRONOS.icon('close',14)}</button>
            </div>
            <select id="sort-select" class="catalog-select">${sortOptions.map((option) => `<option value="${option.value}">${option.label}</option>`).join('')}</select>
            <button id="toggle-filters" class="catalog-filter-btn">${CHRONOS.icon('filter',14)} <span>Фильтры</span><span id="filters-dot" class="catalog-filter-dot hidden"></span></button>
          </div>
          <div id="filters-panel" class="catalog-filters-panel hidden">
            <div class="catalog-filters-panel__inner">
            <div class="catalog-filters-grid">
              <div class="catalog-filter-block">
                <h4 class="catalog-filter-title">Цена</h4>
                <div class="catalog-price-row">
                  <input id="price-min" type="number" class="catalog-input catalog-price-input" placeholder="От">
                  <span class="text-muted-foreground">—</span>
                  <input id="price-max" type="number" class="catalog-input catalog-price-input" placeholder="До">
                  <span class="text-xs text-muted-foreground font-body">₽</span>
                </div>
              </div>
              <div class="catalog-filter-block">
                <h4 class="catalog-filter-title">Материал</h4>
                <div class="catalog-chip-row">${materials.map((value) => `<button type="button" class="catalog-chip" data-filter-group="material" data-value="${CHRONOS.escapeAttr(value)}">${CHRONOS.safeText(value)}</button>`).join('')}</div>
              </div>
              <div class="catalog-filter-block">
                <h4 class="catalog-filter-title">Механизм</h4>
                <div class="catalog-chip-row">${mechanisms.map((value) => `<button type="button" class="catalog-chip" data-filter-group="mechanism" data-value="${CHRONOS.escapeAttr(value)}">${CHRONOS.safeText(value)}</button>`).join('')}</div>
              </div>
              <div class="catalog-filter-block">
                <h4 class="catalog-filter-title">Водозащита</h4>
                <div class="catalog-chip-row">${waters.map((value) => `<button type="button" class="catalog-chip" data-filter-group="water" data-value="${CHRONOS.escapeAttr(value)}">${CHRONOS.safeText(value)}</button>`).join('')}</div>
              </div>
              <div id="clear-filters-wrap" class="catalog-clear-wrap hidden">
                <button id="clear-filters" type="button" class="catalog-clear-filters">Сбросить фильтры</button>
              </div>
            </div>
            </div>
          </div>
          <div class="catalog-meta">Найдено: <span id="catalog-count">0</span></div>
          <div id="catalog-grid" class="product-grid cols-3 catalog-grid"></div>
        </div>
      </div>`;
    const grid = $('#catalog-grid');
    const filtersState = { material: [], mechanism: [], water: [] };
    const matchesList = (selected, text) => !selected.length || selected.some((value) => String(text || '').toLowerCase().includes(value.toLowerCase()));
    const hasActiveFilters = () => !!($('#search-input').value || '').trim() || Number($('#price-min').value || 0) > 0 || !!($('#price-max').value || '').trim() || Object.values(filtersState).some((arr) => arr.length);
    const syncControls = () => {
      $('#clear-search')?.classList.toggle('hidden', !$('#search-input').value);
      $('#filters-dot')?.classList.toggle('hidden', !hasActiveFilters());
      $('#clear-filters-wrap')?.classList.toggle('hidden', !hasActiveFilters());
      $('#toggle-filters')?.classList.toggle('is-active', !$('#filters-dot')?.classList.contains('hidden') || $('#filters-panel')?.classList.contains('open'));
    };
    const apply = () => {
      const query = ($('#search-input').value || '').toLowerCase().trim();
      const min = Number($('#price-min').value || 0);
      const max = Number($('#price-max').value || 999999999);
      const sortBy = $('#sort-select').value;
      let list = products.filter((product) => {
        const haystack = `${String(product.name || '').toLowerCase()} ${String(product.subtitle || '').toLowerCase()}`;
        const materialText = [product.material, product.subtitle, JSON.stringify(product.specs || [])].join(' ');
        const mechanismText = String((product.specs || []).find((spec) => String(spec.label || '').toLowerCase().includes('механ'))?.value || product.mechanism || '');
        const waterText = String((product.specs || []).find((spec) => String(spec.label || '').toLowerCase().includes('водо'))?.value || product.waterResistance || '');
        return (!query || haystack.includes(query))
          && product.priceNum >= min && product.priceNum <= max
          && matchesList(filtersState.material, materialText)
          && matchesList(filtersState.mechanism, mechanismText)
          && (!filtersState.water.length || filtersState.water.includes(waterText));
      });
      if (sortBy === 'price-asc') list = [...list].sort((a, b) => a.priceNum - b.priceNum);
      else if (sortBy === 'price-desc') list = [...list].sort((a, b) => b.priceNum - a.priceNum);
      else if (sortBy === 'name') list = [...list].sort((a, b) => String(a.name).localeCompare(String(b.name), 'ru'));
      $('#catalog-count').textContent = list.length;
      grid.innerHTML = list.length ? list.map(renderProductCard).join('') : `<div class="bg-background p-12 text-center reveal is-visible" style="grid-column:1/-1"><p class="text-xl font-display mb-2">Ничего не найдено</p><p class="text-sm text-muted-foreground">Попробуйте изменить фильтры</p></div>`;
      bindAddToCart(grid);
      CHRONOS.initAnimations(grid);
      syncControls();
    };
    ['search-input','price-min','price-max','sort-select'].forEach((id) => $('#'+id).addEventListener('input', apply));
    $('#sort-select').addEventListener('change', apply);
    $('#toggle-filters').addEventListener('click', () => {
      const panel = $('#filters-panel');
      panel.classList.contains('open') ? CHRONOS.hideAnimatedPanel(panel) : CHRONOS.showAnimatedPanel(panel);
      setTimeout(syncControls, 20);
    });
    $('#clear-search')?.addEventListener('click', () => {
      $('#search-input').value = '';
      apply();
      $('#search-input').focus();
    });
    $('#clear-filters')?.addEventListener('click', () => {
      filtersState.material.length = 0;
      filtersState.mechanism.length = 0;
      filtersState.water.length = 0;
      $('#price-min').value = '';
      $('#price-max').value = '';
      $$('.catalog-chip').forEach((button) => button.classList.remove('active'));
      apply();
    });
    $$('.catalog-chip').forEach((button) => button.addEventListener('click', () => {
      const group = button.dataset.filterGroup;
      const value = button.dataset.value;
      const list = filtersState[group];
      const index = list.indexOf(value);
      if (index >= 0) list.splice(index, 1);
      else list.push(value);
      button.classList.toggle('active');
      apply();
    }));
    apply();
    CHRONOS.initAnimations(app);
  }

  Object.assign(CHRONOS, {
    animateCounters,
    destroyHomeAboutParallax,
    initHomeAboutParallax,
    renderHomePage,
    renderCatalogPage,
    renderProductCard,
  });
})();

