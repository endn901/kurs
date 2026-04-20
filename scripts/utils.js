(function(){
  const CHRONOS = window.CHRONOS = window.CHRONOS || {};

  const PHOSPHOR_ICONS = {
    close: 'x',
    bag: 'shopping-bag',
    user: 'user',
    shield: 'shield',
    clock: 'clock',
    gem: 'diamond',
    wrench: 'wrench',
    left: 'arrow-left',
    right: 'arrow-right',
    plus: 'plus',
    minus: 'minus',
    trash: 'trash',
    pencil: 'pencil-simple',
    save: 'floppy-disk',
    package: 'package',
    file: 'file-text',
    logout: 'sign-out',
    mail: 'envelope-simple',
    calendar: 'calendar-blank',
    check: 'check',
    dashboard: 'squares-four',
    search: 'magnifying-glass',
    filter: 'funnel-simple',
    star: 'star',
    eye: 'eye',
    eyeOff: 'eye-slash',
    pin: 'map-pin',
    phone: 'phone'
  };

  function isAdminPage(){
    if (typeof CHRONOS.IS_ADMIN_PAGE === 'boolean') return CHRONOS.IS_ADMIN_PAGE;
    const page = document.body?.dataset?.page || '';
    return page.startsWith('admin-');
  }

  function icon(name, size=20, weight='thin') {
    const iconName = PHOSPHOR_ICONS[name];
    if (!iconName) return '';
    const numericSize = Number(size) || 20;
    const weightClass = weight === 'fill' ? 'ph-fill' : 'ph-thin';
    return `<i class="${weightClass} ph-${iconName}" aria-hidden="true" style="font-size:${numericSize}px"></i>`;
  }

  function showToast(msg, type='success') {
    const wrap = document.querySelector('#toast-wrap');
    if (!wrap) return;
    const now = Date.now();
    const lastToast = CHRONOS.__lastToast || null;
    if (lastToast && lastToast.msg === msg && lastToast.type === type && now - lastToast.time < 1200) {
      return;
    }
    CHRONOS.__lastToast = { msg, type, time: now };
    const el = document.createElement('div');
    el.className = 'toast' + (type === 'error' ? ' error' : '');
    el.textContent = msg;
    wrap.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 220);
    }, 2600);
  }

  function formatPrice(value) {
    const n = Number(value || 0);
    return n.toLocaleString('ru-RU') + ' ₽';
  }

  function guessMaterial(product){
    const text = ((product?.subtitle || '') + ' ' + JSON.stringify(product?.specs || [])).toLowerCase();
    return text.includes('сталь') ? 'Сталь' : 'Кожа';
  }

  function guessMechanism(product){
    const text = ((product?.description || '') + ' ' + JSON.stringify(product?.specs || [])).toLowerCase();
    return text.includes('автомат') ? 'Автоматический' : 'Кварцевый';
  }

  function guessWater(product){
    const specs = Array.isArray(product?.specs) ? product.specs : [];
    const item = specs.find((spec) => String(spec.label || '').toLowerCase().includes('водо'));
    return item ? item.value : '3 ATM';
  }

  function safeText(value){
    return String(value ?? '').replace(/[&<>]/g, (char) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;' }[char]));
  }

  function escapeAttr(value){
    return String(value ?? '').replace(/[&<>"]/g, (char) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[char]));
  }

  function ensureProductImages(product){
    const finalList = Array.isArray(product?.images) ? product.images.filter(Boolean) : [];
    return finalList.length ? finalList : ['assets/icons/placeholder.svg'];
  }

  function resolveAsset(path){
    if (!path) return '';
    if (/^https?:/i.test(path) || /^data:/i.test(path)) return path;
    if (isAdminPage() && !path.startsWith('../')) return '../' + path.replace(/^\.?\//, '');
    return path.replace(/^\.?\//, '');
  }

  function productImage(product, index=0){
    const images = ensureProductImages(product);
    return resolveAsset(images[index] || images[0] || 'assets/icons/placeholder.svg');
  }

  function normalizeProduct(product) {
    if (!product) return null;
    const priceNum = Number(product.priceNum || product.price || 0);
    return {
      ...product,
      slug: product.slug || product.id,
      priceNum,
      price: product.price_display || product.price || formatPrice(priceNum),
      images: ensureProductImages(product),
      specs: Array.isArray(product.specs) ? product.specs : [],
      material: product.material || guessMaterial(product),
      mechanism: product.mechanism || guessMechanism(product),
      waterResistance: product.waterResistance || guessWater(product),
      is_active: product.is_active !== false,
    };
  }

  function normalizeReview(review){
    if (!review) return null;
    return {
      ...review,
      rating: Math.max(1, Math.min(5, Number(review.rating || 5))),
      is_featured: review.is_featured === true || review.is_featured === 1 || review.is_featured === '1',
      author_name: review.author_name || 'Клиент магазина',
      admin_reply: review.admin_reply || '',
      product_name: review.product_name || '',
    };
  }

  function reviewStars(rating=5, size=14){
    const safeRating = Math.max(1, Math.min(5, Number(rating || 5)));
    return `<div class="review-stars" aria-label="Рейтинг ${safeRating} из 5">${Array.from({ length: 5 }, (_, index) => `<span class="${index < safeRating ? 'is-filled' : 'is-empty'}">${icon('star', size, index < safeRating ? 'fill' : 'thin')}</span>`).join('')}</div>`;
  }

  function formatReviewDate(value){
    if (!value) return 'Недавно';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Недавно';
    return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  function plural(n, forms){
    const value = Math.abs(Number(n) || 0) % 100;
    const n1 = value % 10;
    if (value > 10 && value < 20) return forms[2];
    if (n1 > 1 && n1 < 5) return forms[1];
    if (n1 === 1) return forms[0];
    return forms[2];
  }

  function sameId(a, b){
    return String(a) === String(b);
  }

  Object.assign(CHRONOS, {
    icon,
    showToast,
    formatPrice,
    safeText,
    escapeAttr,
    formatReviewDate,
    reviewStars,
    normalizeProduct,
    normalizeReview,
    plural,
    sameId,
    resolveAsset,
    ensureProductImages,
    productImage,
  });
})();
