/* app.js — Simple SPA + Cart (localStorage). Mobile-first. */

/* -------------------------
   Helpers / DOM shortcuts
   ------------------------- */
const $    = sel => document.querySelector(sel);
const $$   = sel => Array.from(document.querySelectorAll(sel));

/* -------------------------
   Cart storage + helpers
   ------------------------- */
const CART_KEY = 'nessafit_cart_v1';

function getCart(){
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; }
  catch(e) { return []; }
}
function saveCart(cart){
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartUI();
}
function makeItemKey(productId, options){
  try{ return productId + '::' + JSON.stringify(options || {}); } catch(e){ return productId; }
}

function addToCart(productId, qty=1, options={}){
  const cart = getCart();
    const key = makeItemKey(productId, options);
    const item = cart.find(i => i.key === key);
  if(item) item.qty += qty;
    else cart.push({ id: productId, qty, options, key });
  saveCart(cart);
}

function removeFromCart(key){
  let cart = getCart().filter(i => i.key !== key);
  saveCart(cart);
}
function setQty(key, qty){
  let cart = getCart();
  const item = cart.find(i => i.key === key);
  if(!item) return;
  item.qty = Number(qty);
  if(item.qty <= 0) cart = cart.filter(i => i.key !== key);
  saveCart(cart);
}
function cartCount(){ return getCart().reduce((s,i) => s + i.qty, 0); }
function cartTotal(){
  return getCart().reduce((sum, ci) => {
    const p = PRODUCTS.find(x => x.id === ci.id);
    return sum + (p ? p.price * ci.qty : 0);
  }, 0);
}

/* -------------------------
   UI Updates for cart
   ------------------------- */
function updateCartUI(){
  const countEl = $('#cartCount');
  const totalEl = $('#cartTotal');
  if(countEl) countEl.textContent = cartCount();
  if(totalEl) totalEl.textContent = formatCurrency(cartTotal(), currentCurrency || BASE_CURRENCY);

  const container = $('#cartItems');
  if(!container) return;
  const cart = getCart();
  container.innerHTML = '';
  if(cart.length === 0){
    container.innerHTML = '<p class="small">Your cart is empty.</p>';
    return;
  }

  cart.forEach(ci => {
    const p = PRODUCTS.find(x => x.id === ci.id);
    if(!p) return;
    const el = document.createElement('div');
    el.className = 'cart-item';
    // ensure key exists for older entries
    if(!ci.key) ci.key = makeItemKey(ci.id, ci.options || {});
    const displayPriceNum = (p.price * ci.qty);
    el.innerHTML = `
      <img src="${p.img}" alt="${p.alt}">
      <div class="cart-item-body">
        <div class="cart-item-row">
          <strong>${p.title}${ci.options && ci.options.size ? ' — ' + ci.options.size : ''}</strong>
          <span class="small price-display" data-base-price="${p.price}" data-qty="${ci.qty}">${formatCurrency(displayPriceNum, currentCurrency || BASE_CURRENCY)}</span>
        </div>
        <div class="cart-item-controls">
          <input class="qty-input" type="number" min="0" value="${ci.qty}" data-key="${ci.key}">
          <button class="btn remove" data-key="${ci.key}">Remove</button>
        </div>
      </div>
    `;
    container.appendChild(el);
  });

  // persist generated keys for older cart items so future ops can reference them
  try{
    const needSave = cart.some(i => !i._savedKey && i.key);
    if(needSave){
      // mark them saved to avoid repeated writes
      cart.forEach(i => { if(i.key) i._savedKey = true; });
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    }
  }catch(e){}

  // attach listeners for qty changes and remove
  $$('.qty-input').forEach(inp => {
    inp.addEventListener('change', (e) => {
      const key = e.target.dataset.key;
      const val = Number(e.target.value) || 0;
      setQty(key, val);
    });
  });
  $$('.remove').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const key = e.target.dataset.key;
      removeFromCart(key);
    });
  });
}

/* -------------------------
   Cart drawer open/close
   ------------------------- */
function openCart(){
  $('#cartDrawer').classList.add('open');
  $('#overlay').hidden = false;
  $('#overlay').style.display = 'block';
  $('#cartDrawer').setAttribute('aria-hidden', 'false');
  updateCartUI();
}
function closeCart(){
  $('#cartDrawer').classList.remove('open');
  $('#overlay').hidden = true;
  $('#overlay').style.display = 'none';
  $('#cartDrawer').setAttribute('aria-hidden', 'true');
}

/* -------------------------
   Simple router / Views
   ------------------------- */
function navigateTo(hash){
  if(!hash || hash === '#/' || hash === '') renderHome();
  else if(hash.startsWith('#/shop')) renderShop();
  else if(hash.startsWith('#/product/')) {
    const id = hash.split('/product/')[1];
    renderProduct(id);
  }
  else if(hash.startsWith('#/about')) renderAbout();
  else if(hash.startsWith('#/contact')) renderContact();
  else renderNotFound();
}

/* ---------- Ratings storage helpers ---------- */
const RATINGS_KEY = 'nessafit_ratings_v1';
function getStoredRatings(){
  try{ return JSON.parse(localStorage.getItem(RATINGS_KEY)) || {}; }catch(e){ return {}; }
}
function saveStoredRatings(obj){
  try{ localStorage.setItem(RATINGS_KEY, JSON.stringify(obj)); }catch(e){}
}
function addRating(productId, rating){
  const map = getStoredRatings();
  if(!map[productId]) map[productId] = { sum:0, count:0 };
  map[productId].sum += rating;
  map[productId].count += 1;
  saveStoredRatings(map);
  return map[productId];
}
function getRatingAggregate(productId){
  const map = getStoredRatings();
  return map[productId] || null;
}

function getEffectiveRating(product){
  // combine initial product rating with stored ratings
  const stored = getRatingAggregate(product.id);
  if(!product.rating && !stored) return null;
  let baseSum = 0, baseCount = 0;
  if(product.rating){ baseSum = product.rating.avg * product.rating.count; baseCount = product.rating.count; }
  if(stored){ baseSum += stored.sum; baseCount += stored.count; }
  return baseCount ? { avg: baseSum / baseCount, count: baseCount } : null;
}

function starHtml(avg){
  if(typeof avg !== 'number') return '';
  const full = Math.floor(avg);
  const half = avg - full >= 0.5;
  let out = '<span class="stars">';
  for(let i=0;i<full;i++) out += '<span class="star filled">★</span>';
  if(half) { out += '<span class="star filled">★</span>'; }
  const filledCount = full + (half?1:0);
  for(let i=filledCount;i<5;i++) out += '<span class="star">★</span>';
  out += '</span>';
  return out;
}


window.addEventListener('hashchange', () => navigateTo(location.hash));
window.addEventListener('load', () => {
  // attach header cart button (guard elements exist on all pages)
  const cartBtn = $('#cartBtn'); if(cartBtn) cartBtn.addEventListener('click', openCart);
  const closeBtn = $('#closeCart'); if(closeBtn) closeBtn.addEventListener('click', closeCart);
  const overlay = $('#overlay'); if(overlay) overlay.addEventListener('click', closeCart);
  const checkoutBtn = $('#checkoutBtn');
  if(checkoutBtn) checkoutBtn.addEventListener('click', () => {
    // require an account before placing an order (demo)
    const getUser = (window.Store && typeof window.Store.getCurrentUser === 'function') ? window.Store.getCurrentUser : null;
    const user = getUser ? getUser() : null;
    if(!user){
      // prompt to create account or cancel
      const go = window.confirm('You must have an account to place an order. Create an account now?');
      if(go) location.href = 'signup.html';
      return;
    }
    // placeholder behaviour for demo: create an order and clear cart
    try { window.alert('Checkout placeholder — integrate payment gateway for production.'); } catch(e){}
    try{
      const order = window.Store.createOrder({ userId: user.id, email: user.email, items: getCart(), shippingAddress: null });
      try{ window.alert('Order placed: ' + (order && order.number ? order.number : order.id)); }catch(e){}
    }catch(e){ console.error('Could not create order:', e); }
    // For demo: clear cart
    saveCart([]);
    closeCart();
  });

  // mobile menu toggle
  const menuBtn = $('#menuBtn');
  const mainNav = document.querySelector('.main-nav');
  if(menuBtn && mainNav){
    menuBtn.addEventListener('click', () => {
      const open = mainNav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    // close menu when a nav link is clicked (helpful on mobile)
    mainNav.addEventListener('click', (e) => {
      if(e.target.matches('.nav-link')){
        mainNav.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // initial render
  updateCartUI();
  navigateTo(location.hash || '#/');
  // setup currency converter controls
  setupCurrencyConverter();
});

/* -------------------------
   View renderers
   ------------------------- */

function renderHome(){
  const app = $('#app');
  app.innerHTML = `
    <section class="hero">
      <div>
        <div class="eyebrow">Nessa Fit</div>
        <h1>Black & White — Bold Streetwear</h1>
        <p>Shop tees, stylish joggers and jorts — all in black & white.</p>
        <a href="#/shop" class="cta">Shop Collection</a>
      </div>
      <div>
        <img class="hero-img" src="https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1200&q=80" alt="Fashion model">
      </div>
    </section>

    <section class="section-spaced">
      <h2>Featured</h2>
      <div class="grid" id="featuredGrid"></div>
    </section>

    <section class="testimonials section-spaced">
      <h2>Loved By Many</h2>
      <blockquote>“High-quality materials and very stylish. I love Nessa Fit!” — Sarah</blockquote>
    </section>

    <footer class="site-footer site-footer--spaced">
      <p>© ${new Date().getFullYear()} Nessa Fit — All rights reserved</p>
    </footer>
  `;

  const grid = $('#featuredGrid');
  // Prefer streetwear items for the Featured section when available
  const featuredCandidates = PRODUCTS.filter(p => p.category === 'streetwear');
  const featured = (featuredCandidates.length ? featuredCandidates : PRODUCTS).slice(0,4);
  featured.forEach(p => {
    const card = document.createElement('article');
    card.className = 'product-card';
    const eff = getEffectiveRating(p);
    const ratingHtml = eff ? (starHtml(eff.avg) + `<span class="rating-count">(${eff.count})</span>`) : '';

    card.innerHTML = `
      <a href="#/product/${p.id}" class="product-link">
        <img src="${p.img}" alt="${p.alt}">
        <h3>${p.title}</h3>
      </a>
      <div class="meta">
        <span class="small price-display" data-base-price="${p.price}">${formatCurrency(p.price, currentCurrency || BASE_CURRENCY)}</span>
        <div>${ratingHtml}</div>
        <div class="small">Colors: ${ (p.colors || []).join(', ') }</div>
        <button class="btn add" data-id="${p.id}">Add</button>
      </div>
    `;
    grid.appendChild(card);
  });

  // attach add buttons
  $$('.add').forEach(b => b.addEventListener('click', e => {
    const id = e.target.dataset.id;
    const prod = PRODUCTS.find(x => x.id === id);
    if(prod && prod.sizes && prod.sizes.length){
      // product has variants — send user to product page to choose options
      navigateTo('#/product/' + id);
    } else {
      addToCart(id, 1);
      openCart();
    }
  }));
}

function renderShop(){
  const app = $('#app');
  app.innerHTML = `
    <section>
      <h2>Shop — All Products</h2>
      <div class="grid" id="shopGrid"></div>
    </section>
  `;
  const grid = $('#shopGrid');
  PRODUCTS.forEach(p => {
    const card = document.createElement('article');
    card.className = 'product-card';
    const eff = getEffectiveRating(p);
    const ratingHtml = eff ? (starHtml(eff.avg) + `<span class="rating-count">(${eff.count})</span>`) : '';

    card.innerHTML = `
      <a href="#/product/${p.id}" class="product-link">
        <img src="${p.img}" alt="${p.alt}">
        <h3>${p.title}</h3>
      </a>
      <div class="meta">
        <span class="small price-display" data-base-price="${p.price}">${formatCurrency(p.price, currentCurrency || BASE_CURRENCY)}</span>
        <div>${ratingHtml}</div>
        <div class="small">Colors: ${ (p.colors || []).join(', ') }</div>
        <div>
          <button class="btn add" data-id="${p.id}">Add</button>
        </div>
      </div>
    `;
    grid.appendChild(card);
  });

  $$('.add').forEach(b => b.addEventListener('click', e => {
    const id = e.target.dataset.id;
    const prod = PRODUCTS.find(x => x.id === id);
    if(prod && prod.sizes && prod.sizes.length){
      navigateTo('#/product/' + id);
    } else {
      addToCart(id, 1);
      openCart();
    }
  }));
}

function renderProduct(id){
  const p = PRODUCTS.find(x => x.id === id);
  const app = $('#app');
  if(!p){ app.innerHTML = '<p>Product not found</p>'; return; }

  // thumbnails: use the same image and small crops (for demo)
  const sizeSelectHtml = p.sizes ? `
    <div style="margin-top:12px">
      <label class="small">Size</label>
      <select id="productSize">
        ${p.sizes.map(s => `<option value="${s}">${s}</option>`).join('')}
      </select>
    </div>
  ` : '';

  const colorSelectHtml = p.colors ? `
    <div style="margin-top:12px">
      <label class="small">Color</label>
      <select id="productColor">
        ${p.colors.map(c => `<option value="${c}">${c}</option>`).join('')}
      </select>
    </div>
  ` : '';

  app.innerHTML = `
    <section>
      <a href="#/shop" class="small">← Back to shop</a>
      <div class="product-grid section-spaced">
        <div class="product-grid single-col">
          <img src="${p.img}" alt="${p.alt}" class="product-main-img">
          <div class="thumb-row">
            <img src="${p.img}" alt="${p.alt}">
            <img src="${p.img}" alt="${p.alt}">
            <img src="${p.img}" alt="${p.alt}">
          </div>
        </div>

        <div>
          <h1 class="product-title">${p.title}</h1>
          <p class="small">${p.type} • SKU: ${p.sku}</p>
          <p class="product-price price-display" data-base-price="${p.price}">${formatCurrency(p.price, currentCurrency || BASE_CURRENCY)}</p>
          <div id="productRating">${(getEffectiveRating(p) ? (starHtml(getEffectiveRating(p).avg) + `<span class="rating-count">(${getEffectiveRating(p).count})</span>`) : '')}</div>
          <p class="product-desc">${p.description}</p>

          <div class="product-actions">
            <label class="small">Qty</label>
            <input id="productQty" class="qty-input product-qty" type="number" min="1" value="1">
            ${sizeSelectHtml}
            ${colorSelectHtml}
            <button id="addToCartBtn" class="btn">Add to Cart</button>
            <a href="#/checkout" class="small buy-now">Buy now</a>
          </div>
        </div>
      </div>
    </section>
  `;

  $('#addToCartBtn').addEventListener('click', () => {
    const qty = Number($('#productQty').value) || 1;
    const sizeEl = $('#productSize');
    const colorEl = $('#productColor');
    const options = {};
    if(sizeEl) options.size = sizeEl.value;
    if(colorEl) options.color = colorEl.value;
    addToCart(p.id, qty, options);
    openCart();
  });

  // rating submit handler on product page
  const ratingArea = document.getElementById('productRating');
  if(ratingArea){
    const submitHtml = `
      <div class="rating-submit">
        <select id="ratingSelect">
          <option value="5">5</option>
          <option value="4">4</option>
          <option value="3">3</option>
          <option value="2">2</option>
          <option value="1">1</option>
        </select>
        <button id="submitRatingBtn" class="btn">Submit Rating</button>
      </div>
    `;
    ratingArea.insertAdjacentHTML('beforeend', submitHtml);
    const submitBtn = document.getElementById('submitRatingBtn');
    if(submitBtn){
      submitBtn.addEventListener('click', () => {
        const sel = document.getElementById('ratingSelect');
        const val = Number(sel.value) || 5;
        const agg = addRating(p.id, val);
        // update display
        const eff = getEffectiveRating(p);
        if(eff){
          ratingArea.innerHTML = starHtml(eff.avg) + `<span class="rating-count">(${eff.count})</span>` + `<div class="small" style="margin-top:6px">Thanks for rating!</div>`;
        }
      });
    }
  }
}

/* -------------------------
   Currency converter
   ------------------------- */

const currencySymbols = { USD: '$', NGN: '₦', EUR: '€', GBP: '£', CAD: '$', AUD: '$', JPY: '¥' };
const BASE_CURRENCY = 'USD';
let currentCurrency = BASE_CURRENCY;
const rateCache = {}; // simple in-memory cache { CUR: { rate, ts } }

async function fetchRate(toCurrency){
  if(!toCurrency) return null;
  if(toCurrency === BASE_CURRENCY) return 1;
  const now = Date.now();
  const cached = rateCache[toCurrency];
  if(cached && (now - cached.ts) < 1000 * 60 * 60) { // 1 hour
    return cached.rate;
  }
  try{
    const res = await fetch(`https://api.exchangerate.host/latest?base=${BASE_CURRENCY}&symbols=${toCurrency}`);
    const data = await res.json();
    const rate = data && data.rates && data.rates[toCurrency] ? Number(data.rates[toCurrency]) : null;
    if(rate) rateCache[toCurrency] = { rate, ts: now };
    return rate;
  }catch(e){ return null; }
}

function formatCurrency(value, currency){
  try{
    // prefer Intl for proper currency formatting when available
    if(typeof Intl !== 'undefined' && currency){
      // Some currencies (like NGN) require a currency code; Intl will handle symbol.
      return new Intl.NumberFormat(undefined, { style: 'currency', currency: currency }).format(Number(value));
    }
  }catch(e){ }
  const symbol = currencySymbols[currency] || '';
  return symbol + Number(value).toFixed(2);
}

async function updatePricesTo(currency){
  if(!currency) currency = BASE_CURRENCY;
  currentCurrency = currency;
  const rate = await fetchRate(currency);
  const info = $('#rateInfo');
  if(info){
    info.textContent = rate ? `1 ${BASE_CURRENCY} = ${rate.toFixed(6)} ${currency}` : 'Rate unavailable';
  }
  const multiplier = (rate || (currency === BASE_CURRENCY ? 1 : 1));
  // update all displayed price elements
  document.querySelectorAll('.price-display').forEach(el => {
    const base = Number(el.dataset.basePrice) || 0;
    const qty = Number(el.dataset.qty) || 1;
    const val = base * qty * multiplier;
    el.textContent = formatCurrency(val, currency);
  });
  // update cart total if present
  const totalEl = $('#cartTotal');
  if(totalEl){
    const baseTotal = cartTotal();
    totalEl.textContent = formatCurrency(baseTotal * multiplier, currency);
  }
}

// attach converter controls
function setupCurrencyConverter(){
  const btn = $('#convertBtn');
  const sel = $('#currencySelect');
  if(!btn || !sel) return;
  // initialize selector to current currency when possible
  if(sel.querySelector(`option[value="${currentCurrency}"]`)) sel.value = currentCurrency;
  btn.addEventListener('click', () => updatePricesTo(sel.value));
  sel.addEventListener('change', () => updatePricesTo(sel.value));
  // apply current currency formatting on load
  updatePricesTo(sel.value || currentCurrency);
}

function renderAbout(){
  const app = $('#app');
  app.innerHTML = `
    <section>
      <h2>About Nessa Fit</h2>
      <div class="panel">
        <p><strong>Nessa Fit</strong> is a  streetwear label focused on bold minimal design. We craft tees, stylish joggers and jorts with comfort and fit in mind. Our pieces are designed to be worn everywhere — from the street to the studio.</p>
 
      </div>
    </section>
  `;
}

function renderContact(){
  const app = $('#app');
  app.innerHTML = `
    <section>
      <h2>Contact Us</h2>
      <div class="panel">
        <form id="contactForm">
          <div class="form-group">
            <label class="small">Name</label>
            <input name="name" class="input" required />
          </div>
          <div class="form-group">
            <label class="small">Email</label>
            <input name="email" class="input" type="email" required />
          </div>
          <div class="form-group">
            <label class="small">Message</label>
            <textarea name="message" rows="4" class="input" required></textarea>
          </div>
          <button class="btn" type="submit">Send Message</button>
        </form>
  <div id="contactResult" class="small result-note"></div>
      </div>
    </section>
  `;

  $('#contactForm').addEventListener('submit', (e) => {
    e.preventDefault();
    $('#contactResult').textContent = 'Thanks! Message received (demo).';
    e.target.reset();
  });
}

function renderNotFound(){
  $('#app').innerHTML = '<p>Page not found. <a href="#/">Return home</a></p>';
}

/* -------------------------
   Bind global event listeners (delegation as needed)
   ------------------------- */
document.addEventListener('click', (e) => {
  // handle clicks on product links (allow normal hash to change)
  if(e.target.matches('.open-cart')) { openCart(); }
});

/* -------------------------
   Initialize/update on load and hash changes
   ------------------------- */
updateCartUI();
navigateTo(location.hash || '#/');