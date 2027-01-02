'use strict';

(function initStore() {
  const state = {
    products: [],
    categories: [],
    activeCategory: 'All',
    search: '',
    sort: 'default',
    minPrice: '',
    maxPrice: '',
    cart: JSON.parse(localStorage.getItem('nutech_cart') || '[]'),
    token: localStorage.getItem('nutech_token') || '',
    user: JSON.parse(localStorage.getItem('nutech_user') || 'null'),
    isRegisterMode: false,
  };

  const els = {
    envBadge: document.getElementById('env-badge'),
    healthCard: document.getElementById('health-card'),
    healthText: document.getElementById('health-text'),
    categories: document.getElementById('category-filters'),
    resultMeta: document.getElementById('result-meta'),
    grid: document.getElementById('product-grid'),
    searchInput: document.getElementById('search-input'),
    sortSelect: document.getElementById('sort-select'),
    minPriceInput: document.getElementById('min-price'),
    maxPriceInput: document.getElementById('max-price'),
    cartBtn: document.getElementById('cart-btn'),
    cartCount: document.getElementById('cart-count'),
    cartDrawer: document.getElementById('cart-drawer'),
    closeCartBtn: document.getElementById('close-cart-btn'),
    cartItems: document.getElementById('cart-items'),
    cartTotal: document.getElementById('cart-total'),
    shippingAddress: document.getElementById('shipping-address'),
    shippingError: document.getElementById('shipping-error'),
    checkoutBtn: document.getElementById('checkout-btn'),
    productModal: document.getElementById('product-modal'),
    productModalTitle: document.getElementById('product-modal-title'),
    productModalBody: document.getElementById('product-modal-body'),
    closeProductBtn: document.getElementById('close-product-btn'),
    authBtn: document.getElementById('auth-btn'),
    authModal: document.getElementById('auth-modal'),
    closeAuthBtn: document.getElementById('close-auth-btn'),
    authTitle: document.getElementById('auth-title'),
    authForm: document.getElementById('auth-form'),
    nameField: document.getElementById('name-field'),
    authName: document.getElementById('auth-name'),
    authEmail: document.getElementById('auth-email'),
    authPassword: document.getElementById('auth-password'),
    authSubmitBtn: document.getElementById('auth-submit-btn'),
    authToggleBtn: document.getElementById('auth-toggle-btn'),
    ordersBtn: document.getElementById('orders-btn'),
    ordersModal: document.getElementById('orders-modal'),
    closeOrdersBtn: document.getElementById('close-orders-btn'),
    ordersList: document.getElementById('orders-list'),
    backdrop: document.getElementById('backdrop'),
    toast: document.getElementById('toast'),
  };

  function escapeHtml(value) {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function formatIdr(amount) {
    return `Rp ${Number(amount || 0).toLocaleString('id-ID')}`;
  }

  function getStockBadge(stock) {
    const qty = Number(stock || 0);
    if (qty <= 0) {
      return { label: 'Habis', cls: 'stock-badge out' };
    }
    if (qty <= 5) {
      return { label: `Menipis (${qty})`, cls: 'stock-badge low' };
    }
    return { label: `Tersedia (${qty})`, cls: 'stock-badge available' };
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.remove('hidden');
    window.clearTimeout(showToast._timer);
    showToast._timer = window.setTimeout(() => els.toast.classList.add('hidden'), 3000);
  }

  function syncOverlay() {
    const anyOpen = !els.cartDrawer.classList.contains('hidden')
      || !els.productModal.classList.contains('hidden')
      || !els.authModal.classList.contains('hidden')
      || !els.ordersModal.classList.contains('hidden');
    els.backdrop.classList.toggle('hidden', !anyOpen);
  }

  function closeAllOverlays() {
    els.cartDrawer.classList.add('hidden');
    els.productModal.classList.add('hidden');
    els.authModal.classList.add('hidden');
    els.ordersModal.classList.add('hidden');
    syncOverlay();
  }

  function openProductModal(productId) {
    const product = state.products.find((p) => p.id === productId);
    if (!product) return;
    const badge = getStockBadge(product.stock);
    els.productModalTitle.textContent = product.name;
    els.productModalBody.innerHTML = `
      <div class="detail-media">
        <img src="${escapeHtml(product.image_url || '/images/hub.svg')}" alt="${escapeHtml(product.name)}" />
      </div>
      <div class="detail-info">
        <div class="detail-top-meta">
          <span class="card-cat">${escapeHtml(product.category)}</span>
          <span class="${escapeHtml(badge.cls)}">${escapeHtml(badge.label)}</span>
        </div>
        <div class="detail-sku">SKU: ${escapeHtml(product.sku || `NT-${product.id}`)}</div>
        <p class="detail-desc">${escapeHtml(product.description)}</p>
        <div class="detail-price">${escapeHtml(formatIdr(product.price_idr))}</div>
        <button class="btn btn-primary btn-block" data-modal-add-id="${escapeHtml(product.id)}" type="button" ${product.stock === 0 ? 'disabled' : ''}>
          ${product.stock === 0 ? 'Stok Habis' : 'Tambah ke Keranjang'}
        </button>
      </div>
    `;
    els.productModal.classList.remove('hidden');
    syncOverlay();
  }

  function renderLoadingSkeleton(count = 6) {
    els.resultMeta.textContent = 'Memuat katalog...';
    els.grid.innerHTML = Array.from({ length: count }).map(() => `
      <article class="card skeleton-card" aria-hidden="true">
        <div class="skeleton skeleton-media"></div>
        <div class="card-body">
          <div class="skeleton skeleton-line short"></div>
          <div class="skeleton skeleton-line title"></div>
          <div class="skeleton skeleton-line"></div>
          <div class="skeleton skeleton-line medium"></div>
          <div class="skeleton skeleton-btn"></div>
        </div>
      </article>
    `).join('');
  }

  function renderLoadError(message) {
    els.resultMeta.textContent = 'Gagal memuat katalog';
    els.grid.innerHTML = `
      <div class="empty error-state">
        <p>Gagal memuat produk: ${escapeHtml(message)}</p>
        <button id="retry-products-btn" class="btn btn-primary" type="button">Coba Lagi</button>
      </div>
    `;
    const retryBtn = document.getElementById('retry-products-btn');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        loadProducts().catch(() => {});
      });
    }
  }

  async function apiFetch(url, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (state.token) {
      headers.Authorization = `Bearer ${state.token}`;
    }
    const res = await fetch(url, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  function updateAuthUI() {
    if (state.user) {
      els.authBtn.textContent = `Keluar (${state.user.name.split(' ')[0]})`;
      els.ordersBtn.classList.remove('hidden');
    } else {
      els.authBtn.textContent = 'Masuk';
      els.ordersBtn.classList.add('hidden');
    }
  }

  function saveCart() {
    localStorage.setItem('nutech_cart', JSON.stringify(state.cart));
    const totalQty = state.cart.reduce((sum, item) => sum + item.quantity, 0);
    els.cartCount.textContent = String(totalQty);
  }

  function addToCart(productId) {
    const product = state.products.find((p) => p.id === productId);
    if (!product) return;
    const existing = state.cart.find((item) => item.product_id === productId);
    if (existing) {
      if (existing.quantity >= product.stock) {
        showToast('Stok produk sudah mencapai batas maksimal');
        return;
      }
      existing.quantity += 1;
    } else {
      state.cart.push({
        product_id: product.id,
        name: product.name,
        price_idr: product.price_idr,
        quantity: 1,
      });
    }
    saveCart();
    renderCart();
    showToast(`${product.name} ditambahkan ke keranjang`);
  }

  function changeCartQty(productId, delta) {
    const idx = state.cart.findIndex((item) => item.product_id === productId);
    if (idx === -1) return;
    state.cart[idx].quantity += delta;
    if (state.cart[idx].quantity <= 0) {
      state.cart.splice(idx, 1);
    }
    saveCart();
    renderCart();
  }

  function renderCart() {
    if (state.cart.length === 0) {
      els.cartItems.innerHTML = '<div class="empty">Keranjang masih kosong.</div>';
      els.cartTotal.textContent = formatIdr(0);
      return;
    }
    const total = state.cart.reduce((sum, item) => sum + item.price_idr * item.quantity, 0);
    els.cartItems.innerHTML = state.cart.map((item) => `
      <div class="cart-item">
        <div>
          <div class="cart-item-title">${escapeHtml(item.name)}</div>
          <div class="cart-item-sub">${escapeHtml(formatIdr(item.price_idr))} × ${escapeHtml(item.quantity)}</div>
        </div>
        <div class="qty-controls">
          <button class="qty-btn" data-qty-id="${escapeHtml(item.product_id)}" data-delta="-1" type="button">-</button>
          <span>${escapeHtml(item.quantity)}</span>
          <button class="qty-btn" data-qty-id="${escapeHtml(item.product_id)}" data-delta="1" type="button">+</button>
        </div>
      </div>
    `).join('');
    els.cartTotal.textContent = formatIdr(total);
  }

  function renderCategories() {
    const list = ['All', ...state.categories];
    els.categories.innerHTML = list.map((cat) => `
      <button class="chip ${state.activeCategory === cat ? 'active' : ''}" data-category="${escapeHtml(cat)}" type="button">
        ${escapeHtml(cat)}
      </button>
    `).join('');
  }

  function renderProducts() {
    els.resultMeta.textContent = `${state.products.length} produk tersedia`;
    if (state.products.length === 0) {
      els.grid.innerHTML = '<div class="empty">Tidak ada produk yang cocok dengan pencarian Anda.</div>';
      return;
    }
    els.grid.innerHTML = state.products.map((p) => {
      const badge = getStockBadge(p.stock);
      return `
        <article class="card">
          <div class="card-media card-trigger" data-detail-id="${escapeHtml(p.id)}">
            <img src="${escapeHtml(p.image_url || '/images/hub.svg')}" alt="${escapeHtml(p.name)}" />
          </div>
          <div class="card-body">
            <div class="card-cat">${escapeHtml(p.category)}</div>
            <h3 class="card-title card-trigger" data-detail-id="${escapeHtml(p.id)}">${escapeHtml(p.name)}</h3>
            <p class="card-desc">${escapeHtml(p.description)}</p>
            <div class="card-meta">
              <span class="price">${escapeHtml(formatIdr(p.price_idr))}</span>
              <span class="${escapeHtml(badge.cls)}">${escapeHtml(badge.label)}</span>
            </div>
            <button class="btn btn-primary btn-block" data-add-id="${escapeHtml(p.id)}" type="button" ${p.stock === 0 ? 'disabled' : ''}>
              ${p.stock === 0 ? 'Stok Habis' : 'Tambah ke Keranjang'}
            </button>
          </div>
        </article>
      `;
    }).join('');
  }

  async function loadHealth() {
    try {
      const data = await apiFetch('/health');
      els.healthCard.classList.remove('unhealthy');
      els.healthText.textContent = `Healthy · DB ${data.database} · v${data.version}`;
      els.envBadge.textContent = `Env: ${data.environment} · v${data.version}`;
    } catch {
      els.healthCard.classList.add('unhealthy');
      els.healthText.textContent = 'Unavailable';
    }
  }

  async function loadProducts() {
    renderLoadingSkeleton(6);
    try {
      const params = new URLSearchParams();
      if (state.search) params.set('search', state.search);
      if (state.activeCategory && state.activeCategory !== 'All') params.set('category', state.activeCategory);
      if (state.sort && state.sort !== 'default') params.set('sort', state.sort);
      if (state.minPrice !== '') params.set('minPrice', state.minPrice);
      if (state.maxPrice !== '') params.set('maxPrice', state.maxPrice);
      const data = await apiFetch(`/api/products?${params.toString()}`);
      state.products = data.items || [];
      renderProducts();
    } catch (err) {
      renderLoadError(err.message);
      throw err;
    }
  }

  async function loadCategories() {
    const data = await apiFetch('/api/products/categories');
    state.categories = data.items || [];
    renderCategories();
  }

  async function loadOrders() {
    if (!state.token) return;
    try {
      const data = await apiFetch('/api/orders');
      const orders = data.items || [];
      if (orders.length === 0) {
        els.ordersList.innerHTML = '<div class="empty">Belum ada pesanan.</div>';
      } else {
        els.ordersList.innerHTML = orders.map((order) => `
          <div class="order-card">
            <div class="order-head">
              <span>Order #${escapeHtml(order.id)} (${escapeHtml(order.status)})</span>
              <span>${escapeHtml(formatIdr(order.total_idr))}</span>
            </div>
            <div class="cart-item-sub">${escapeHtml(order.shipping_address)}</div>
            <ul class="order-items">
              ${(order.items || []).map((i) => `<li>${escapeHtml(i.product_name)} × ${escapeHtml(i.quantity)} (${escapeHtml(formatIdr(i.subtotal_idr))})</li>`).join('')}
            </ul>
          </div>
        `).join('');
      }
      els.ordersModal.classList.remove('hidden');
      syncOverlay();
    } catch (err) {
      showToast(err.message);
    }
  }

  function setAuthMode(registerMode) {
    state.isRegisterMode = registerMode;
    els.authTitle.textContent = registerMode ? 'Daftar Akun Baru' : 'Masuk ke NuTech Store';
    els.authSubmitBtn.textContent = registerMode ? 'Daftar' : 'Masuk';
    els.authToggleBtn.textContent = registerMode ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar';
    els.nameField.classList.toggle('hidden', !registerMode);
  }

  // Event bindings
  let searchTimer;
  els.searchInput.addEventListener('input', (e) => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => {
      state.search = e.target.value.trim();
      loadProducts().catch((err) => showToast(err.message));
    }, 250);
  });

  els.sortSelect.addEventListener('change', (e) => {
    state.sort = e.target.value;
    loadProducts().catch((err) => showToast(err.message));
  });

  let priceTimer;
  function handlePriceFilter() {
    window.clearTimeout(priceTimer);
    priceTimer = window.setTimeout(() => {
      state.minPrice = els.minPriceInput.value.trim();
      state.maxPrice = els.maxPriceInput.value.trim();
      loadProducts().catch((err) => showToast(err.message));
    }, 300);
  }
  els.minPriceInput.addEventListener('input', handlePriceFilter);
  els.maxPriceInput.addEventListener('input', handlePriceFilter);

  els.categories.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-category]');
    if (!btn) return;
    state.activeCategory = btn.dataset.category;
    renderCategories();
    loadProducts().catch((err) => showToast(err.message));
  });

  els.grid.addEventListener('click', (e) => {
    const addBtn = e.target.closest('[data-add-id]');
    if (addBtn) {
      addToCart(Number(addBtn.dataset.addId));
      return;
    }
    const detailTrigger = e.target.closest('[data-detail-id]');
    if (detailTrigger) {
      openProductModal(Number(detailTrigger.dataset.detailId));
    }
  });

  els.productModalBody.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-modal-add-id]');
    if (!btn) return;
    addToCart(Number(btn.dataset.modalAddId));
  });

  els.cartItems.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-qty-id]');
    if (!btn) return;
    changeCartQty(Number(btn.dataset.qtyId), Number(btn.dataset.delta));
  });

  els.cartBtn.addEventListener('click', () => {
    renderCart();
    els.cartDrawer.classList.remove('hidden');
    syncOverlay();
  });
  els.closeCartBtn.addEventListener('click', closeAllOverlays);
  els.closeProductBtn.addEventListener('click', closeAllOverlays);
  els.closeAuthBtn.addEventListener('click', closeAllOverlays);
  els.closeOrdersBtn.addEventListener('click', closeAllOverlays);
  els.backdrop.addEventListener('click', closeAllOverlays);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllOverlays();
  });

  els.authBtn.addEventListener('click', () => {
    if (state.user) {
      state.token = '';
      state.user = null;
      localStorage.removeItem('nutech_token');
      localStorage.removeItem('nutech_user');
      updateAuthUI();
      showToast('Berhasil keluar');
      return;
    }
    setAuthMode(false);
    els.authModal.classList.remove('hidden');
    syncOverlay();
  });

  els.authToggleBtn.addEventListener('click', () => setAuthMode(!state.isRegisterMode));
  els.ordersBtn.addEventListener('click', loadOrders);

  els.authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const endpoint = state.isRegisterMode ? '/api/auth/register' : '/api/auth/login';
      const body = state.isRegisterMode
        ? { name: els.authName.value.trim(), email: els.authEmail.value.trim(), password: els.authPassword.value }
        : { email: els.authEmail.value.trim(), password: els.authPassword.value };
      const data = await apiFetch(endpoint, { method: 'POST', body: JSON.stringify(body) });
      state.token = data.token;
      state.user = data.user;
      localStorage.setItem('nutech_token', state.token);
      localStorage.setItem('nutech_user', JSON.stringify(state.user));
      updateAuthUI();
      closeAllOverlays();
      els.authForm.reset();
      showToast(`Selamat datang, ${state.user.name}!`);
    } catch (err) {
      showToast(err.message);
    }
  });

  els.shippingAddress.addEventListener('input', () => {
    if (els.shippingAddress.value.trim().length >= 10) {
      els.shippingError.classList.add('hidden');
    }
  });

  els.checkoutBtn.addEventListener('click', async () => {
    if (state.cart.length === 0) {
      showToast('Keranjang masih kosong');
      return;
    }
    if (!state.token) {
      closeAllOverlays();
      setAuthMode(false);
      els.authModal.classList.remove('hidden');
      syncOverlay();
      showToast('Silakan masuk terlebih dahulu untuk checkout');
      return;
    }
    const address = els.shippingAddress.value.trim();
    if (address.length < 10) {
      els.shippingError.textContent = 'Alamat pengiriman minimal 10 karakter.';
      els.shippingError.classList.remove('hidden');
      els.shippingAddress.focus();
      return;
    }
    els.shippingError.classList.add('hidden');

    try {
      const order = await apiFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          shipping_address: address,
          items: state.cart.map((item) => ({ product_id: item.product_id, quantity: item.quantity })),
        }),
      });
      state.cart = [];
      saveCart();
      renderCart();
      els.shippingAddress.value = '';
      closeAllOverlays();
      await loadProducts();
      showToast(`Order #${order.id} berhasil dibuat!`);
    } catch (err) {
      showToast(err.message);
    }
  });

  updateAuthUI();
  saveCart();
  loadHealth();
  loadCategories().catch(() => {});
  loadProducts().catch(() => {});
})();