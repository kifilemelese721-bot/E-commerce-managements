(() => {
  // Read CSRF token injected by PHP for authenticated/state-changing API calls
  const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content || '';

  // Sample products used for interactive UI preview; swap with /api/products.php in production
  const SAMPLE_PRODUCTS = [
    {
      id: 1,
      name: 'ProBook Ultra 14 Laptop (16GB / 512GB NVMe)',
      category: 'Computers',
      price: 78500,
      discountPrice: 72900,
      rating: 4.8,
      reviews: 24,
      stock: 14,
      popularity: 95,
      image: 'uploads/products/laptop-1.jpg'
    },
    {
      id: 2,
      name: 'Studio ANC Wireless Headphones',
      category: 'Electronics',
      price: 9400,
      discountPrice: 7950,
      rating: 4.7,
      reviews: 41,
      stock: 4,
      popularity: 90,
      image: 'uploads/products/headphones-1.jpg'
    },
    {
      id: 3,
      name: 'Nova X20 5G Smartphone (256GB)',
      category: 'Smartphones',
      price: 42000,
      discountPrice: null,
      rating: 4.9,
      reviews: 33,
      stock: 22,
      popularity: 98,
      image: 'uploads/products/phone-1.jpg'
    },
    {
      id: 4,
      name: 'Navy Tailored Overshirt Jacket',
      category: 'Fashion',
      price: 4600,
      discountPrice: 3850,
      rating: 4.5,
      reviews: 18,
      stock: 19,
      popularity: 76,
      image: 'uploads/products/jacket-1.jpg'
    }
  ];

  let cartCount = 0;
  const wishlistSet = new Set();
  let chartsInitialized = false;

  // Show temporary toast notification in bottom-right corner
  function showToast(message) {
    let stack = document.querySelector('.toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'toast-stack';
      stack.setAttribute('aria-live', 'polite');
      document.body.appendChild(stack);
    }

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    stack.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.25s ease';
      setTimeout(() => toast.remove(), 260);
    }, 3000);
  }

  // Format numeric values as Ethiopian Birr (ETB)
  function formatETB(amount) {
    return Number(amount).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }) + ' ETB';
  }

  // Render filtered and sorted product cards
  function renderProducts() {
    const grid = document.querySelector('[data-product-grid]');
    if (!grid) return;

    const categoryVal = document.getElementById('filter-category')?.value || 'all';
    const availVal = document.getElementById('filter-availability')?.value || 'all';
    const maxPriceVal = parseFloat(document.getElementById('filter-max-price')?.value || '');
    const sortVal = document.getElementById('sort-products')?.value || 'popularity';

    const filtered = SAMPLE_PRODUCTS
      .filter((product) => {
        const effectivePrice = product.discountPrice ?? product.price;
        if (categoryVal !== 'all' && product.category !== categoryVal) return false;
        if (availVal === 'in_stock' && product.stock <= 0) return false;
        if (availVal === 'low_stock' && (product.stock <= 0 || product.stock > 5)) return false;
        if (!Number.isNaN(maxPriceVal) && maxPriceVal > 0 && effectivePrice > maxPriceVal) return false;
        return true;
      })
      .sort((a, b) => {
        const priceA = a.discountPrice ?? a.price;
        const priceB = b.discountPrice ?? b.price;
        if (sortVal === 'price_asc') return priceA - priceB;
        if (sortVal === 'price_desc') return priceB - priceA;
        if (sortVal === 'rating') return b.rating - a.rating;
        return b.popularity - a.popularity;
      });

    if (!filtered.length) {
      grid.innerHTML = '<p>No products match the current filter criteria.</p>';
      return;
    }

    grid.innerHTML = filtered.map((product) => {
      const hasDiscount = product.discountPrice && product.discountPrice < product.price;
      const discountPct = hasDiscount
        ? Math.round(((product.price - product.discountPrice) / product.price) * 100)
        : 0;
      const isWished = wishlistSet.has(product.id);

      return `
        <article class="product-card">
          <div class="product-media">
            ${hasDiscount ? `<span class="discount-badge">-${discountPct}%</span>` : ''}
            <button type="button" class="wishlist-btn ${isWished ? 'active' : ''}"
                    aria-label="Toggle wishlist" data-wishlist-id="${product.id}">
              <i class="${isWished ? 'fa-solid' : 'fa-regular'} fa-heart"></i>
            </button>
            <a href="product.php?id=${product.id}">
              <img src="${product.image}" alt="${product.name}">
            </a>
          </div>
          <div>
            <span class="product-cat">${product.category}</span>
            <h3 class="product-title"><a href="product.php?id=${product.id}">${product.name}</a></h3>
            <div class="product-rating">
              <i class="fa-solid fa-star"></i>
              <span>${product.rating.toFixed(1)}</span>
              <small>(${product.reviews}) • Stock: ${product.stock}</small>
            </div>
            <div class="product-price">
              <strong>${formatETB(hasDiscount ? product.discountPrice : product.price)}</strong>
              ${hasDiscount ? `<del>${formatETB(product.price)}</del>` : ''}
            </div>
          </div>
          <div class="product-actions">
            <button type="button" class="btn btn-primary btn-block" data-add-cart="${product.id}">
              <i class="fa-solid fa-cart-plus"></i> Add to Cart
            </button>
            <a href="product.php?id=${product.id}" class="btn btn-navy">Details</a>
          </div>
        </article>
      `;
    }).join('');
  }

  // Initialize Chart.js charts when opening the Admin view
  function initAdminCharts() {
    if (chartsInitialized || typeof Chart === 'undefined') return;
    chartsInitialized = true;

    const salesCtx = document.getElementById('salesChart')?.getContext('2d');
    if (salesCtx) {
      new Chart(salesCtx, {
        type: 'line',
        data: {
          labels: ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'],
          datasets: [{
            label: 'Sales (ETB)',
            data: [54000, 68500, 72000, 81200, 96400, 110550],
            borderColor: '#d49b27',
            backgroundColor: 'rgba(212, 155, 39, 0.16)',
            fill: true,
            tension: 0.35
          }]
        },
        options: { responsive: true }
      });
    }

    const prodCtx = document.getElementById('productChart')?.getContext('2d');
    if (prodCtx) {
      new Chart(prodCtx, {
        type: 'bar',
        data: {
          labels: ['Studio ANC', 'Nova X20', 'Strider Shoes', 'ProBook 14'],
          datasets: [{
            label: 'Units Sold',
            data: [89, 65, 54, 42],
            backgroundColor: '#0f203d'
          }]
        },
        options: { responsive: true }
      });
    }
  }

  // Switch between Storefront and Admin tabs
  document.querySelectorAll('[data-view-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.viewTab;
      document.querySelectorAll('[data-view-tab]').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');

      document.getElementById('view-storefront').hidden = target !== 'storefront';
      document.getElementById('view-admin').hidden = target !== 'admin';

      if (target === 'admin') {
        initAdminCharts();
      }
    });
  });

  // Mobile navigation drawer toggle
  const menuBtn = document.querySelector('[data-menu-toggle]');
  const navDrawer = document.querySelector('[data-nav-drawer]');
  menuBtn?.addEventListener('click', () => {
    const expanded = navDrawer.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(expanded));
  });

  // Listen to filter and sort changes
  ['filter-category', 'filter-availability', 'filter-max-price', 'sort-products'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', renderProducts);
    document.getElementById(id)?.addEventListener('change', renderProducts);
  });

  // Handle Add to Cart and Wishlist toggles
  document.addEventListener('click', (event) => {
    const cartBtn = event.target.closest('[data-add-cart]');
    if (cartBtn) {
      cartCount += 1;
      document.querySelectorAll('[data-cart-count]').forEach((badge) => {
        badge.textContent = String(cartCount);
      });
      showToast('Added item to cart');
    }

    const wishBtn = event.target.closest('[data-wishlist-id]');
    if (wishBtn) {
      const productId = Number(wishBtn.dataset.wishlistId);
      if (wishlistSet.has(productId)) {
        wishlistSet.delete(productId);
        showToast('Removed from wishlist');
      } else {
        wishlistSet.add(productId);
        showToast('Saved to wishlist');
      }
      renderProducts();
    }
  });

  // Handle newsletter submission
  document.querySelector('[data-newsletter-form]')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const email = event.target.querySelector('input[type="email"]')?.value || '';
    showToast(`Subscribed ${email} for weekly ETB offers`);
    event.target.reset();
  });

  // Initial render
  renderProducts();
  if (csrfToken && csrfToken !== 'REPLACE_WITH_SERVER_CSRF_TOKEN') {
    console.debug('CSRF token initialized');
  }
})();
