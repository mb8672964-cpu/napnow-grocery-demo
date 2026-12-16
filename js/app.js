/**
 * NapNow Flipkart App UI Storefront Controller (index.html)
 * Matches Flipkart mobile app layout + Live GPS + 3-Step Checkout + Printable Order Sheet + Hidden Admin
 */
(function () {
  'use strict';

  const DATA = window.NapNowData;
  const ICONS = window.NapNowIcons;
  const S = window.NapNowStore;
  const FB = window.NapNowFirebase || { isConfigured: function () { return false; } };

  let persisted = S.loadPersistedState();
  S.syncTierFees(persisted.settings);

  const state = {
    products: persisted.products,
    orders: persisted.orders,
    settings: persisted.settings,
    adminPassword: persisted.adminPassword,
    adminUnlocked: S.safeReadSession(S.ADMIN_SESSION_KEY),
    adminTab: 'products',
    editingProductId: null,
    adminDraftImage: '',
    cart: persisted.cart,
    wishlist: [],
    category: 'all',
    filterTag: 'all',
    priceMax: 'all',
    sortBy: 'featured',
    search: '',
    selectedTier: persisted.selectedTier,
    selectedLandmark: persisted.selectedLandmark,
    liveGpsInfo: null,
    customer: persisted.customer,
    authUser: persisted.authUser || null,
    savedLocation: persisted.savedLocation || null,
    loginTab: 'phone',
    emailMode: 'signin',
    pendingOrderAction: null,
    loginPendingName: '',
    loginPendingPhone: '',
    loginPendingUid: '',
    loginExpectedOtp: '',
    loginUsingFirebaseOtp: false,
    lastOrderSignature: '',
    lastOrderTimestamp: 0,
    fkStep: 1,
    carouselIdx: 0,
    activeProductId: null,
    activeOrder: null,
    trackerStage: 0,
    lastWaMessage: ''
  };

  let productMap = Object.create(null);

  function rebuildProductMap() {
    productMap = Object.create(null);
    state.products.forEach(function (p) {
      productMap[p.id] = p;
    });
  }
  rebuildProductMap();

  function persistState(warnOnFail) {
    const ok = S.savePersistedState(state);
    if (!ok && warnOnFail) {
      showToast('Storage nearly full — try using smaller uploaded images.');
    }
  }

  // DOM References
  const el = {
    headerLogo: document.getElementById('headerLogo'),
    headerLocationText: document.getElementById('headerLocationText'),
    locationTrigger: document.getElementById('locationTrigger'),
    offerPillLabel: document.getElementById('offerPillLabel'),
    headerLiveGpsBtn: document.getElementById('headerLiveGpsBtn'),
    modalLiveGpsBtn: document.getElementById('modalLiveGpsBtn'),
    checkoutLiveGpsBtn: document.getElementById('checkoutLiveGpsBtn'),
    modalGpsStatus: document.getElementById('modalGpsStatus'),
    checkoutGpsStatus: document.getElementById('checkoutGpsStatus'),
    searchInput: document.getElementById('searchInput'),
    searchClear: document.getElementById('searchClear'),
    voiceHintBtn: document.getElementById('voiceHintBtn'),
    myOrdersTrigger: document.getElementById('myOrdersTrigger'),
    headerAuthLabel: document.getElementById('headerAuthLabel'),
    myOrdersCount: document.getElementById('myOrdersCount'),
    dockAccountLabel: document.getElementById('dockAccountLabel'),
    deliveryProgressStrip: document.getElementById('deliveryProgressStrip'),
    progressMessage: document.getElementById('progressMessage'),
    toggleOfferModeBtn: document.getElementById('toggleOfferModeBtn'),
    headerProgressFill: document.getElementById('headerProgressFill'),
    loadSampleCartBtn: document.getElementById('loadSampleCartBtn'),
    fkTopCategories: document.getElementById('fkTopCategories'),
    fkSlides: document.getElementById('fkSlides'),
    fkCarouselDots: document.getElementById('fkCarouselDots'),
    dealsShelfRow: document.getElementById('dealsShelfRow'),
    freshShelfRow: document.getElementById('freshShelfRow'),
    viewAllDealsBtn: document.getElementById('viewAllDealsBtn'),
    categoryPills: document.getElementById('categoryPills'),
    filterChips: document.getElementById('filterChips'),
    priceRangeGroup: document.getElementById('priceRangeGroup'),
    fkSortTabs: document.getElementById('fkSortTabs'),
    sortSelect: document.getElementById('sortSelect'),
    catalogTitle: document.getElementById('catalogTitle'),
    catalogCount: document.getElementById('catalogCount'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),
    productGrid: document.getElementById('productGrid'),
    emptyCatalog: document.getElementById('emptyCatalog'),
    emptyResetBtn: document.getElementById('emptyResetBtn'),
    floatingLiveCard: document.getElementById('floatingLiveCard'),
    closeLiveFloatBtn: document.getElementById('closeLiveFloatBtn'),
    openLiveDealBtn: document.getElementById('openLiveDealBtn'),
    fkBottomNav: document.getElementById('fkBottomNav'),
    dockCartBadge: document.getElementById('dockCartBadge'),
    fabQuickGpsBtn: document.getElementById('fabQuickGpsBtn'),
    backdrop: document.getElementById('backdrop'),
    cartDrawer: document.getElementById('cartDrawer'),
    closeCartBtn: document.getElementById('closeCartBtn'),
    drawerProgressBox: document.getElementById('drawerProgressBox'),
    drawerProgressText: document.getElementById('drawerProgressText'),
    drawerProgressFill: document.getElementById('drawerProgressFill'),
    cartEmptyState: document.getElementById('cartEmptyState'),
    cartPopulatedState: document.getElementById('cartPopulatedState'),
    emptyShopBtn: document.getElementById('emptyShopBtn'),
    emptySampleBtn: document.getElementById('emptySampleBtn'),
    cartItemsList: document.getElementById('cartItemsList'),
    upsellBox: document.getElementById('upsellBox'),
    upsellTitle: document.getElementById('upsellTitle'),
    upsellList: document.getElementById('upsellList'),
    cartTierGroup: document.getElementById('cartTierGroup'),
    billItemCount: document.getElementById('billItemCount'),
    billSubtotal: document.getElementById('billSubtotal'),
    billSavings: document.getElementById('billSavings'),
    billZoneNote: document.getElementById('billZoneNote'),
    billDelivery: document.getElementById('billDelivery'),
    billTotal: document.getElementById('billTotal'),
    drawerFoot: document.getElementById('drawerFoot'),
    footTotalAmt: document.getElementById('footTotalAmt'),
    proceedCheckoutBtn: document.getElementById('proceedCheckoutBtn'),

    // Flipkart 3-Step Checkout Modal
    flipkartCheckoutModal: document.getElementById('flipkartCheckoutModal'),
    fkStepper: document.getElementById('fkStepper'),
    fkStep1: document.getElementById('fkStep1'),
    fkStep2: document.getElementById('fkStep2'),
    fkStep3: document.getElementById('fkStep3'),
    checkoutAccountBar: document.getElementById('checkoutAccountBar'),
    checkoutAuthUserName: document.getElementById('checkoutAuthUserName'),
    checkoutAuthUserPhone: document.getElementById('checkoutAuthUserPhone'),
    checkoutSwitchAccountBtn: document.getElementById('checkoutSwitchAccountBtn'),
    savedPermLocCard: document.getElementById('savedPermLocCard'),
    savedPermLocText: document.getElementById('savedPermLocText'),
    editPermLocBtn: document.getElementById('editPermLocBtn'),
    savePermLocCheck: document.getElementById('savePermLocCheck'),
    custName: document.getElementById('custName'),
    custPhone: document.getElementById('custPhone'),
    custLandmark: document.getElementById('custLandmark'),
    custAddress: document.getElementById('custAddress'),
    addrTypeGroup: document.getElementById('addrTypeGroup'),
    custSlot: document.getElementById('custSlot'),
    errName: document.getElementById('errName'),
    errPhone: document.getElementById('errPhone'),
    errAddress: document.getElementById('errAddress'),
    fkNextToSummaryBtn: document.getElementById('fkNextToSummaryBtn'),
    fkSumName: document.getElementById('fkSumName'),
    fkSumType: document.getElementById('fkSumType'),
    fkSumAddrText: document.getElementById('fkSumAddrText'),
    fkSumPhoneText: document.getElementById('fkSumPhoneText'),
    fkSumSlot: document.getElementById('fkSumSlot'),
    fkSummaryItems: document.getElementById('fkSummaryItems'),
    fkPriceCount: document.getElementById('fkPriceCount'),
    fkPriceMrp: document.getElementById('fkPriceMrp'),
    fkPriceDiscount: document.getElementById('fkPriceDiscount'),
    fkPriceDelivery: document.getElementById('fkPriceDelivery'),
    fkPriceTotal: document.getElementById('fkPriceTotal'),
    fkSavingsBanner: document.getElementById('fkSavingsBanner'),
    fkNextToPaymentBtn: document.getElementById('fkNextToPaymentBtn'),
    fkPaymentGroup: document.getElementById('fkPaymentGroup'),
    fkStep3Total: document.getElementById('fkStep3Total'),
    confirmPlaceOrderBtn: document.getElementById('confirmPlaceOrderBtn'),

    // Location, Product, Wishlist, Customer Login & My Orders Modals
    locationModal: document.getElementById('locationModal'),
    modalSavedLocBox: document.getElementById('modalSavedLocBox'),
    modalSavedLocText: document.getElementById('modalSavedLocText'),
    landmarkGrid: document.getElementById('landmarkGrid'),
    modalTierGroup: document.getElementById('modalTierGroup'),
    productModal: document.getElementById('productModal'),
    pmArt: document.getElementById('pmArt'),
    pmBreadcrumb: document.getElementById('pmBreadcrumb'),
    pmBadges: document.getElementById('pmBadges'),
    pmTitle: document.getElementById('pmTitle'),
    pmUnit: document.getElementById('pmUnit'),
    pmDesc: document.getElementById('pmDesc'),
    pmPrice: document.getElementById('pmPrice'),
    pmMrp: document.getElementById('pmMrp'),
    pmDiscountText: document.getElementById('pmDiscountText'),
    pmLocationLabel: document.getElementById('pmLocationLabel'),
    pmChangeLocBtn: document.getElementById('pmChangeLocBtn'),
    pmActionWrap: document.getElementById('pmActionWrap'),
    pmBuyNowBtn: document.getElementById('pmBuyNowBtn'),
    wishlistModal: document.getElementById('wishlistModal'),
    wishlistBody: document.getElementById('wishlistBody'),
    myOrdersModal: document.getElementById('myOrdersModal'),
    accountProfileCard: document.getElementById('accountProfileCard'),
    openWishlistFromOrders: document.getElementById('openWishlistFromOrders'),
    openLocFromOrders: document.getElementById('openLocFromOrders'),
    myOrdersList: document.getElementById('myOrdersList'),
    customerLoginModal: document.getElementById('customerLoginModal'),
    custLoginModePill: document.getElementById('custLoginModePill'),
    loginMethodTabs: document.getElementById('loginMethodTabs'),
    custLoginPhonePanel: document.getElementById('custLoginPhonePanel'),
    custLoginEmailPanel: document.getElementById('custLoginEmailPanel'),
    custLoginStep1: document.getElementById('custLoginStep1'),
    custLoginStep2: document.getElementById('custLoginStep2'),
    loginNameInput: document.getElementById('loginNameInput'),
    loginPhoneInput: document.getElementById('loginPhoneInput'),
    errLoginName: document.getElementById('errLoginName'),
    errLoginPhone: document.getElementById('errLoginPhone'),
    loginSendOtpBtn: document.getElementById('loginSendOtpBtn'),
    loginGoogleBtn: document.getElementById('loginGoogleBtn'),
    loginPhonePreview: document.getElementById('loginPhonePreview'),
    loginEditPhoneBtn: document.getElementById('loginEditPhoneBtn'),
    loginOtpBanner: document.getElementById('loginOtpBanner'),
    loginOtpInput: document.getElementById('loginOtpInput'),
    errLoginOtp: document.getElementById('errLoginOtp'),
    loginVerifyOtpBtn: document.getElementById('loginVerifyOtpBtn'),
    loginResendOtpBtn: document.getElementById('loginResendOtpBtn'),
    loginEmailNameRow: document.getElementById('loginEmailNameRow'),
    loginEmailNameInput: document.getElementById('loginEmailNameInput'),
    loginEmailInput: document.getElementById('loginEmailInput'),
    loginEmailPassInput: document.getElementById('loginEmailPassInput'),
    errLoginEmailName: document.getElementById('errLoginEmailName'),
    errLoginEmail: document.getElementById('errLoginEmail'),
    errLoginEmailPass: document.getElementById('errLoginEmailPass'),
    loginEmailSubmitBtn: document.getElementById('loginEmailSubmitBtn'),
    loginForgotPassBtn: document.getElementById('loginForgotPassBtn'),

    // Order Confirmation & Printable Sheet Modal
    orderModal: document.getElementById('orderModal'),
    orderIdPill: document.getElementById('orderIdPill'),
    trackerStatusTitle: document.getElementById('trackerStatusTitle'),
    trackerStatusSub: document.getElementById('trackerStatusSub'),
    trackerSteps: document.getElementById('trackerSteps'),
    advanceTrackerBtn: document.getElementById('advanceTrackerBtn'),
    invOrderId: document.getElementById('invOrderId'),
    invDate: document.getElementById('invDate'),
    invCustName: document.getElementById('invCustName'),
    invCustPhone: document.getElementById('invCustPhone'),
    invCustAddr: document.getElementById('invCustAddr'),
    invArea: document.getElementById('invArea'),
    invSlot: document.getElementById('invSlot'),
    invPayment: document.getElementById('invPayment'),
    invTableBody: document.getElementById('invTableBody'),
    invSubtotal: document.getElementById('invSubtotal'),
    invSavings: document.getElementById('invSavings'),
    invTierNote: document.getElementById('invTierNote'),
    invDelivery: document.getElementById('invDelivery'),
    invGrandTotal: document.getElementById('invGrandTotal'),
    printSheetBtn: document.getElementById('printSheetBtn'),
    downloadSheetBtn: document.getElementById('downloadSheetBtn'),
    waTargetDisplay: document.getElementById('waTargetDisplay'),
    copyWaBtn: document.getElementById('copyWaBtn'),
    waMessagePreview: document.getElementById('waMessagePreview'),
    openWaLink: document.getElementById('openWaLink'),
    startNewOrderBtn: document.getElementById('startNewOrderBtn'),

    // Hidden Admin Login & Studio Modals
    adminLoginModal: document.getElementById('adminLoginModal'),
    adminLoginForm: document.getElementById('adminLoginForm'),
    adminPassInput: document.getElementById('adminPassInput'),
    togglePassVisBtn: document.getElementById('togglePassVisBtn'),
    adminLoginErr: document.getElementById('adminLoginErr'),
    adminPanelModal: document.getElementById('adminPanelModal'),
    adminTabs: document.getElementById('adminTabs'),
    adminOrderCount: document.getElementById('adminOrderCount'),
    adminTabProducts: document.getElementById('adminTabProducts'),
    adminTabOrders: document.getElementById('adminTabOrders'),
    adminTabSettings: document.getElementById('adminTabSettings'),
    adminProductForm: document.getElementById('adminProductForm'),
    adminFormTitle: document.getElementById('adminFormTitle'),
    cancelEditProductBtn: document.getElementById('cancelEditProductBtn'),
    adminPhotoPreview: document.getElementById('adminPhotoPreview'),
    adminImageFile: document.getElementById('adminImageFile'),
    adminImageUrl: document.getElementById('adminImageUrl'),
    adminProdName: document.getElementById('adminProdName'),
    adminProdCat: document.getElementById('adminProdCat'),
    adminProdUnit: document.getElementById('adminProdUnit'),
    adminProdStatus: document.getElementById('adminProdStatus'),
    adminProdPrice: document.getElementById('adminProdPrice'),
    adminProdMrp: document.getElementById('adminProdMrp'),
    adminProdFit: document.getElementById('adminProdFit'),
    adminProdBadge: document.getElementById('adminProdBadge'),
    adminProdDesc: document.getElementById('adminProdDesc'),
    adminInvCount: document.getElementById('adminInvCount'),
    adminInvSearch: document.getElementById('adminInvSearch'),
    resetDefaultCatalogBtn: document.getElementById('resetDefaultCatalogBtn'),
    adminInvList: document.getElementById('adminInvList'),
    adminOrdersBody: document.getElementById('adminOrdersBody'),
    exportOrdersCsvBtn: document.getElementById('exportOrdersCsvBtn'),
    adminSettingsForm: document.getElementById('adminSettingsForm'),
    setWaNumber: document.getElementById('setWaNumber'),
    setFreeMin: document.getElementById('setFreeMin'),
    setFee24: document.getElementById('setFee24'),
    setFee46: document.getElementById('setFee46'),
    setNewPassword: document.getElementById('setNewPassword'),
    toastContainer: document.getElementById('toastContainer')
  };

  function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    el.toastContainer.appendChild(toast);
    setTimeout(function () { toast.remove(); }, 2600);
  }

  function setCarouselSlide(idx) {
    const total = 3;
    state.carouselIdx = (idx + total) % total;
    el.fkSlides.style.transform = 'translateX(-' + (state.carouselIdx * 100) + '%)';
    Array.prototype.forEach.call(el.fkCarouselDots.querySelectorAll('button'), function (dot, i) {
      dot.classList.toggle('active', i === state.carouselIdx);
    });
  }

  // Live GPS Detection
  function setGpsButtonsLoading(loading) {
    [el.modalLiveGpsBtn, el.checkoutLiveGpsBtn].forEach(function (btn) {
      if (!btn) return;
      if (loading) {
        btn.setAttribute('data-prev-text', btn.textContent);
        btn.textContent = '📡 Detecting GPS...';
        btn.disabled = true;
      } else {
        const prev = btn.getAttribute('data-prev-text');
        if (prev) btn.textContent = prev;
        btn.disabled = false;
      }
    });
    if (el.headerLiveGpsBtn) {
      el.headerLiveGpsBtn.style.opacity = loading ? '0.6' : '1';
      el.headerLiveGpsBtn.disabled = loading;
    }
  }

  function renderGpsStatusBanner(msg, isError) {
    [el.modalGpsStatus, el.checkoutGpsStatus].forEach(function (box) {
      if (!box) return;
      if (!msg) {
        box.hidden = true;
        return;
      }
      box.hidden = false;
      box.classList.toggle('error', Boolean(isError));
      box.textContent = msg;
    });
  }

  function savePermanentLocation(locPayload) {
    if (!locPayload || !locPayload.fullAddress) return;
    state.savedLocation = {
      areaLabel: locPayload.areaLabel || state.selectedLandmark,
      city: locPayload.city || '',
      stateName: locPayload.stateName || '',
      pincode: locPayload.pincode || '',
      fullAddress: locPayload.fullAddress,
      landmark: locPayload.landmark || locPayload.areaLabel || state.selectedLandmark,
      lat: locPayload.lat != null ? locPayload.lat : null,
      lon: locPayload.lon != null ? locPayload.lon : null,
      distanceKm: locPayload.distanceKm != null ? locPayload.distanceKm : null,
      isLocalZone: locPayload.isLocalZone !== false,
      addressType: state.customer.addressType || 'Home',
      isPermanent: true,
      updatedAt: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    };
    state.customer.address = state.savedLocation.fullAddress;
    if (state.savedLocation.landmark) {
      state.selectedLandmark = state.savedLocation.landmark;
    }
    if (state.authUser && state.authUser.uid && FB.isConfigured()) {
      FB.saveUserProfile(state.authUser.uid, { savedLocation: state.savedLocation });
    }
  }

  function formatPermanentLocationText(loc) {
    if (!loc) return '';
    const bits = [loc.fullAddress];
    if (loc.areaLabel && loc.fullAddress.indexOf(loc.areaLabel) === -1) {
      bits.push('(' + loc.areaLabel + ')');
    }
    return bits.join(' ');
  }

  function triggerLiveLocation(fromCheckout) {
    setGpsButtonsLoading(true);
    renderGpsStatusBanner('Requesting current GPS location from your device...', false);
    showToast('📡 Detecting your current location...');

    S.detectLiveLocation(
      function (res) {
        setGpsButtonsLoading(false);
        state.liveGpsInfo = res;
        const areaDisplay = res.city && res.city !== res.areaLabel
          ? res.areaLabel + ', ' + res.city
          : res.areaLabel;
        const landmarkValue = res.distanceKm <= 15
          ? areaDisplay + ' (' + res.distanceKm + ' km)'
          : areaDisplay + (res.pincode ? ' - ' + res.pincode : '');

        if (state.selectedTier !== 'launch' && res.isLocalZone) {
          state.selectedTier = res.suggestedTier;
        }

        savePermanentLocation({
          areaLabel: res.areaLabel,
          city: res.city,
          stateName: res.stateName,
          pincode: res.pincode,
          fullAddress: res.fullAddress,
          landmark: landmarkValue,
          lat: res.lat,
          lon: res.lon,
          distanceKm: res.distanceKm,
          isLocalZone: res.isLocalZone
        });

        el.custAddress.value = res.fullAddress;
        if (el.savePermLocCheck) el.savePermLocCheck.checked = true;
        persistState(false);
        renderAllInteractive();

        const rangeNote = res.isLocalZone
          ? 'Campierganj Express Zone (' + res.distanceKm + ' km • ' + (res.distanceKm <= 4 ? '2–4 KM' : '4–6 KM') + ').'
          : 'Detected ~' + res.distanceKm + ' km from Campierganj Hub • Permanent address filled!';

        renderGpsStatusBanner('📍 Permanent Location Updated: ' + areaDisplay + ' • ' + rangeNote, false);
        showToast('📍 Saved permanent location: ' + areaDisplay);
        if (fromCheckout && el.custAddress) {
          el.custAddress.focus();
        }
      },
      function (errMsg) {
        setGpsButtonsLoading(false);
        renderGpsStatusBanner(errMsg, true);
        showToast(errMsg);
      }
    );
  }

  function toggleWishlist(productId) {
    const idx = state.wishlist.indexOf(productId);
    const p = productMap[productId];
    if (!p) return;
    if (idx === -1) {
      state.wishlist.push(productId);
      showToast('Saved "' + p.name + '" to Wishlist ❤️');
    } else {
      state.wishlist.splice(idx, 1);
      showToast('Removed from Wishlist');
    }
    renderAllInteractive();
  }

  function updateCartQty(productId, delta) {
    const product = productMap[productId];
    if (!product) return;
    if (delta > 0 && product.status !== 'live') {
      showToast(product.name + ' is currently Sold Out!');
      return;
    }

    const current = state.cart[productId] || 0;
    const next = current + delta;

    if (next <= 0) {
      delete state.cart[productId];
      showToast('Removed ' + product.name + ' from cart');
    } else {
      state.cart[productId] = next;
      if (current === 0) {
        showToast('Added ' + product.name + ' to cart');
      }
    }
    persistState(false);
    renderAllInteractive();
  }

  function renderStepperHtml(product, qty) {
    if (product.status !== 'live') {
      return '<button type="button" class="add-btn disabled" disabled>SOLD OUT</button>';
    }
    if (!qty || qty <= 0) {
      return '<button type="button" class="add-btn" data-action="add" data-id="' + S.escapeHtml(product.id) + '">ADD</button>';
    }
    return (
      '<div class="qty-stepper" aria-label="Quantity controls">' +
        '<button type="button" data-action="dec" data-id="' + S.escapeHtml(product.id) + '" aria-label="Decrease quantity">−</button>' +
        '<span>' + qty + '</span>' +
        '<button type="button" data-action="inc" data-id="' + S.escapeHtml(product.id) + '" aria-label="Increase quantity">+</button>' +
      '</div>'
    );
  }

  function renderProductCardHtml(p) {
    const qty = state.cart[p.id] || 0;
    const mrp = p.mrp || p.price;
    const discountPct = mrp > p.price ? Math.round(((mrp - p.price) / mrp) * 100) : 0;
    const soldOut = p.status === 'sold_out';
    const wished = state.wishlist.indexOf(p.id) !== -1;

    return (
      '<article class="product-card fk-card-wrap' + (soldOut ? ' is-sold-out' : '') + '" data-product-card="' + S.escapeHtml(p.id) + '">' +
        '<button type="button" class="wish-heart-btn' + (wished ? ' active' : '') + '" data-wish="' + S.escapeHtml(p.id) + '" aria-label="Save to wishlist">' +
          (wished ? '♥' : '♡') +
        '</button>' +
        '<button type="button" class="product-art-btn" data-action="inspect" data-id="' + S.escapeHtml(p.id) + '" aria-label="View ' + S.escapeHtml(p.name) + '">' +
          S.renderProductImgHtml(p, 'product-photo') +
          (!soldOut ? '<span class="eta-tag">⚡ 30–60m</span>' : '') +
          (soldOut ? '<div class="sold-out-overlay"><span class="sold-out-stamp">SOLD OUT</span></div>' : '') +
        '</button>' +
        '<div class="product-meta">' +
          '<span class="fk-assured-chip">✓ Assured</span>' +
          '<span class="rating-pill">' + S.escapeHtml(p.rating || '4.5') + ' ★</span>' +
        '</div>' +
        '<button type="button" class="product-title-btn" data-action="inspect" data-id="' + S.escapeHtml(p.id) + '">' +
          S.escapeHtml(p.name) +
        '</button>' +
        '<div class="product-unit">' + S.escapeHtml(p.unit) + ' • <span class="rating-count">(' + S.escapeHtml(p.reviews || 84) + ')</span></div>' +
        '<div class="product-bottom">' +
          '<div class="price-wrap">' +
            '<div class="price-inline-row">' +
              '<span class="price-now">' + S.formatINR(p.price) + '</span>' +
              (discountPct > 0 ? '<span class="price-off-green">' + discountPct + '% off</span>' : '') +
            '</div>' +
            (mrp > p.price ? '<span class="price-mrp">' + S.formatINR(mrp) + '</span>' : '') +
          '</div>' +
          renderStepperHtml(p, qty) +
        '</div>' +
      '</article>'
    );
  }

  function getVisibleProducts() {
    return state.products.filter(function (p) {
      return p.status !== 'hidden';
    });
  }

  function getFilteredProducts() {
    const q = state.search.trim().toLowerCase();
    const maxP = state.priceMax === 'all' ? Infinity : Number(state.priceMax);

    let list = getVisibleProducts().filter(function (p) {
      if (state.category !== 'all' && p.category !== state.category) return false;
      if (state.filterTag !== 'all' && (!Array.isArray(p.tags) || p.tags.indexOf(state.filterTag) === -1)) return false;
      if (p.price > maxP) return false;
      if (q) {
        const hay = (p.name + ' ' + p.category + ' ' + p.unit + ' ' + (p.desc || '')).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    if (state.sortBy === 'price-asc') {
      list = list.slice().sort(function (a, b) { return a.price - b.price; });
    } else if (state.sortBy === 'price-desc') {
      list = list.slice().sort(function (a, b) { return b.price - a.price; });
    } else if (state.sortBy === 'savings') {
      list = list.slice().sort(function (a, b) {
        const pctA = ((a.mrp || a.price) - a.price) / (a.mrp || a.price || 1);
        const pctB = ((b.mrp || b.price) - b.price) / (b.mrp || b.price || 1);
        return pctB - pctA;
      });
    }
    return list;
  }

  // White outline SVG icons inside the royal blue Flipkart header
  const HEADER_TAB_SVGS = {
    all: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
    grocery: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>',
    fruits: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20c4.4 0 7-3.6 7-8 0-3.5-2-6-5-6-1 0-1.6.5-2 .5S11 6 10 6c-3 0-5 2.5-5 6 0 4.4 2.6 8 7 8z"/><path d="M12 6c0-2 1.5-4 3.5-4"/></svg>',
    vegetables: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22V12"/><path d="M12 12c4-4 8-3 8 1 0 4-4 5-8 3"/><path d="M12 12C8 8 4 9 4 13c0 4 4 5 8 3"/><path d="M12 12c0-5 2-9 0-9s0 4 0 9"/></svg>',
    dairy: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 2h8l2 5v13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7l2-5z"/><line x1="6" y1="8" x2="18" y2="8"/></svg>',
    bakery: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 15c0-5 3.6-9 8-9s8 4 8 9v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-3z"/><line x1="9" y1="10" x2="9" y2="14"/><line x1="15" y1="10" x2="15" y2="14"/></svg>',
    stationery: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/></svg>'
  };

  function renderTopCategoriesStrip() {
    el.fkTopCategories.innerHTML = DATA.CATEGORIES.map(function (cat) {
      const label = cat.id === 'all' ? 'For You' : cat.id === 'vegetables' ? 'Veggies' : cat.name;
      const active = state.category === cat.id ? ' active' : '';
      return (
        '<button type="button" role="tab" aria-selected="' + (state.category === cat.id ? 'true' : 'false') +
        '" class="fk-htab' + active + '" data-top-cat="' + cat.id + '">' +
          '<span class="fk-htab-icon">' + (HEADER_TAB_SVGS[cat.id] || HEADER_TAB_SVGS.all) + '</span>' +
          '<span class="fk-htab-label">' + S.escapeHtml(label) + '</span>' +
        '</button>'
      );
    }).join('');
  }

  function renderShelves() {
    const visible = getVisibleProducts();
    const deals = visible.filter(function (p) {
      return p.status === 'live' && Array.isArray(p.tags) && p.tags.indexOf('bestseller') !== -1;
    }).slice(0, 8);

    // Exact "Still looking for these?" white rounded mini-deal cards inside crimson swirl container
    el.dealsShelfRow.innerHTML = deals.map(function (p) {
      const mrp = p.mrp || p.price;
      const pct = mrp > p.price ? Math.round(((mrp - p.price) / mrp) * 100) : 10;
      return (
        '<button type="button" class="fk-mini-deal-card" data-action="inspect" data-id="' + S.escapeHtml(p.id) + '">' +
          '<div class="fk-mini-deal-img">' +
            '<span class="fk-blue-pct-badge">↓' + pct + '%</span>' +
            S.renderProductImgHtml(p, '') +
          '</div>' +
          '<span class="fk-mini-deal-name">' + S.escapeHtml(p.name) + '</span>' +
          '<span class="fk-mini-deal-sub">Deals for you • ' + S.formatINR(p.price) + '</span>' +
        '</button>'
      );
    }).join('');

    const fresh = visible.filter(function (p) {
      return p.status === 'live' && (p.category === 'vegetables' || p.category === 'fruits' || p.category === 'dairy' || p.category === 'bakery');
    }).slice(0, 8);

    el.freshShelfRow.innerHTML = fresh.map(function (p) {
      return (
        '<button type="button" class="fk-sugg-card" data-action="inspect" data-id="' + S.escapeHtml(p.id) + '">' +
          '<div class="fk-sugg-img">' + S.renderProductImgHtml(p, '') + '</div>' +
          '<span class="fk-sugg-name">' + S.escapeHtml(p.name) + '</span>' +
          '<span class="fk-sugg-price">' + S.formatINR(p.price) + ' <small style="color:#6b7280;font-weight:500">' + S.escapeHtml(p.unit) + '</small></span>' +
        '</button>'
      );
    }).join('');
  }

  function renderCategories() {
    const visible = getVisibleProducts();
    el.categoryPills.innerHTML = DATA.CATEGORIES.map(function (cat) {
      const count = cat.id === 'all'
        ? visible.length
        : visible.filter(function (p) { return p.category === cat.id; }).length;
      const activeClass = state.category === cat.id ? ' active' : '';
      return (
        '<button type="button" role="tab" aria-selected="' + (state.category === cat.id ? 'true' : 'false') +
        '" class="cat-pill' + activeClass + '" data-cat="' + cat.id + '">' +
          '<span>' + cat.icon + ' ' + S.escapeHtml(cat.name) + '</span>' +
          '<span class="cat-pill-count">' + count + '</span>' +
        '</button>'
      );
    }).join('');
  }

  function renderCatalog() {
    const list = getFilteredProducts();
    const activeCat = DATA.CATEGORIES.find(function (c) { return c.id === state.category; }) || DATA.CATEGORIES[0];
    const hasCustomFilter = state.category !== 'all' || state.filterTag !== 'all' || state.priceMax !== 'all' || state.search.trim() !== '' || state.sortBy !== 'featured';

    el.catalogTitle.textContent = state.search.trim()
      ? 'Results for "' + state.search.trim() + '"'
      : activeCat.name;
    el.catalogCount.textContent = 'Showing ' + list.length + (list.length === 1 ? ' product' : ' products') + ' • 30–60 min delivery in Campierganj';
    el.resetFiltersBtn.hidden = !hasCustomFilter;

    if (list.length === 0) {
      el.productGrid.innerHTML = '';
      el.emptyCatalog.hidden = false;
      return;
    }

    el.emptyCatalog.hidden = true;
    el.productGrid.innerHTML = list.map(renderProductCardHtml).join('');
  }

  function isCustomerLoggedIn() {
    return Boolean(state.authUser && (S.isValidIndianMobile(state.authUser.phone) || state.authUser.email));
  }

  function renderProgressAndHeader(totals) {
    el.headerLocationText.textContent = (state.savedLocation && state.savedLocation.areaLabel)
      ? state.savedLocation.areaLabel
      : state.selectedLandmark;
    el.myOrdersCount.textContent = state.orders.length;

    const loggedIn = isCustomerLoggedIn();
    const firstName = loggedIn ? String(state.authUser.name || 'User').trim().split(/\s+/)[0].slice(0, 10) : '';
    if (el.headerAuthLabel) {
      el.headerAuthLabel.textContent = loggedIn ? firstName + ' ✓' : 'Login';
    }
    if (el.dockAccountLabel) {
      el.dockAccountLabel.textContent = loggedIn ? firstName : 'Account';
    }

    if (totals.itemCount > 0) {
      el.dockCartBadge.hidden = false;
      el.dockCartBadge.textContent = totals.itemCount;
    } else {
      el.dockCartBadge.hidden = true;
    }

    const minFree = Number(state.settings.freeDeliveryThreshold) || 599;
    let pct = minFree > 0 ? Math.min(100, Math.round((totals.subtotal / minFree) * 100)) : 100;
    let htmlMsg = '';
    let unlocked = false;

    if (totals.tier.id === 'launch') {
      pct = 100;
      unlocked = true;
      el.offerPillLabel.textContent = 'Free';
      htmlMsg = '🎉 Launch Offer: FREE Delivery active on First 5 Orders!';
    } else if (totals.unlockedByAmount) {
      pct = 100;
      unlocked = true;
      el.offerPillLabel.textContent = 'Free';
      htmlMsg = '🎁 FREE Delivery Unlocked (' + S.formatINR(minFree) + '+ within 6 KM)';
    } else if (totals.itemCount === 0) {
      pct = 0;
      el.offerPillLabel.textContent = S.formatINR(totals.tier.fee);
      htmlMsg = '🚚 FREE Delivery on ' + S.formatINR(minFree) + '+ • 2–4km ' + S.formatINR(state.settings.fee24) + ' • 4–6km ' + S.formatINR(state.settings.fee46);
    } else {
      el.offerPillLabel.textContent = S.formatINR(totals.tier.fee);
      htmlMsg = 'Add ' + S.formatINR(totals.amountRemaining) + ' more for FREE Delivery!';
    }

    el.progressMessage.textContent = htmlMsg;
    el.headerProgressFill.style.width = pct + '%';
    el.deliveryProgressStrip.classList.toggle('unlocked', unlocked);

    el.drawerProgressText.textContent = htmlMsg;
    el.drawerProgressFill.style.width = pct + '%';
    el.drawerProgressBox.classList.toggle('unlocked', unlocked);
  }

  function renderTierGroup(container, totals) {
    container.innerHTML = DATA.DELIVERY_TIERS.map(function (tier) {
      const selected = state.selectedTier === tier.id;
      let feeLabel = tier.badge;
      if (tier.id !== 'launch' && totals.unlockedByAmount && totals.itemCount > 0) {
        feeLabel = '<span style="color:#0c831f">FREE (' + S.formatINR(state.settings.freeDeliveryThreshold) + '+)</span>';
      }
      return (
        '<label class="tier-option' + (selected ? ' selected' : '') + '">' +
          '<span class="tier-option-left">' +
            '<input type="radio" name="' + container.id + '_tier" value="' + tier.id + '"' + (selected ? ' checked' : '') + ' />' +
            '<span>' +
              '<div class="tier-option-title">' + S.escapeHtml(tier.label) + '</div>' +
              '<div class="tier-option-sub">' + S.escapeHtml(tier.distance) + '</div>' +
            '</span>' +
          '</span>' +
          '<span class="tier-option-fee">' + feeLabel + '</span>' +
        '</label>'
      );
    }).join('');
  }

  function renderCartDrawer(totals) {
    renderTierGroup(el.cartTierGroup, totals);
    renderTierGroup(el.modalTierGroup, totals);

    if (totals.itemCount === 0) {
      el.cartEmptyState.hidden = false;
      el.cartPopulatedState.hidden = true;
      el.drawerFoot.hidden = true;
      return;
    }

    el.cartEmptyState.hidden = true;
    el.cartPopulatedState.hidden = false;
    el.drawerFoot.hidden = false;

    el.cartItemsList.innerHTML = totals.items.map(function (entry) {
      const p = entry.product;
      return (
        '<div class="cart-item-row">' +
          '<div class="cart-item-thumb">' + S.renderProductImgHtml(p, '') + '</div>' +
          '<div class="cart-item-info">' +
            '<div class="cart-item-name">' + S.escapeHtml(p.name) + '</div>' +
            '<div class="cart-item-unit">' + S.escapeHtml(p.unit) + ' • ' + S.formatINR(p.price) + ' each</div>' +
            '<div class="cart-item-price">' + S.formatINR(entry.lineTotal) + '</div>' +
          '</div>' +
          '<div class="cart-item-actions">' +
            renderStepperHtml(p, entry.qty) +
          '</div>' +
        '</div>'
      );
    }).join('');

    if (totals.tier.id !== 'launch' && !totals.unlockedByAmount) {
      const suggestions = state.products.filter(function (p) {
        return p.status === 'live' && !state.cart[p.id];
      }).sort(function (a, b) { return a.price - b.price; }).slice(0, 4);

      if (suggestions.length > 0) {
        el.upsellBox.hidden = false;
        el.upsellTitle.textContent = 'Add ' + S.formatINR(totals.amountRemaining) + ' more to unlock FREE delivery:';
        el.upsellList.innerHTML = suggestions.map(function (p) {
          return (
            '<div class="upsell-item">' +
              '<div class="upsell-item-info">' +
                '<div class="upsell-item-title">' + S.escapeHtml(p.name) + '</div>' +
                '<div class="upsell-item-price">' + S.formatINR(p.price) + '</div>' +
              '</div>' +
              '<button type="button" class="upsell-add-btn" data-action="add" data-id="' + S.escapeHtml(p.id) + '">+ Add</button>' +
            '</div>'
          );
        }).join('');
      } else {
        el.upsellBox.hidden = true;
      }
    } else {
      el.upsellBox.hidden = true;
    }

    el.billItemCount.textContent = totals.itemCount;
    el.billSubtotal.textContent = S.formatINR(totals.subtotal);
    el.billSavings.textContent = '-' + S.formatINR(totals.savings);
    el.billZoneNote.textContent = '(' + totals.tier.distance + ')';
    el.billDelivery.innerHTML = totals.deliveryFee === 0
      ? '<span style="color:#0c831f;font-weight:800">FREE</span>'
      : S.formatINR(totals.deliveryFee);
    el.billTotal.textContent = S.formatINR(totals.grandTotal);
    el.footTotalAmt.textContent = S.formatINR(totals.grandTotal);
  }

  function renderLandmarkSelectors() {
    el.landmarkGrid.innerHTML = DATA.LANDMARKS.map(function (lm) {
      const active = state.selectedLandmark === lm.name ? ' active' : '';
      return (
        '<button type="button" class="landmark-btn' + active + '" data-landmark="' + S.escapeHtml(lm.name) + '" data-default-tier="' + lm.defaultTier + '">' +
          '📍 ' + S.escapeHtml(lm.name) +
        '</button>'
      );
    }).join('');

    const landmarkNames = DATA.LANDMARKS.map(function (lm) { return lm.name; });
    const options = landmarkNames.slice();
    if (state.selectedLandmark && options.indexOf(state.selectedLandmark) === -1) {
      options.unshift(state.selectedLandmark);
    }

    el.custLandmark.innerHTML = options.map(function (name) {
      const selected = state.selectedLandmark === name ? ' selected' : '';
      return '<option value="' + S.escapeHtml(name) + '"' + selected + '>' + S.escapeHtml(name) + '</option>';
    }).join('');
  }

  function renderProductModal() {
    if (!state.activeProductId) return;
    const p = productMap[state.activeProductId];
    if (!p) return;
    const qty = state.cart[p.id] || 0;
    const mrp = p.mrp || p.price;
    const discountPct = mrp > p.price ? Math.round(((mrp - p.price) / mrp) * 100) : 0;
    const soldOut = p.status !== 'live';

    el.pmArt.innerHTML = S.renderProductImgHtml(p, '');
    el.pmBreadcrumb.textContent = 'Home › ' + p.category.charAt(0).toUpperCase() + p.category.slice(1) + ' › ' + p.name;
    el.pmBadges.innerHTML =
      '<span class="rating-pill">' + S.escapeHtml(p.rating || '4.5') + ' ★</span>' +
      '<span class="rating-count">' + (p.reviews || 84) + ' Ratings & Reviews</span>' +
      '<span class="fk-assured-chip">✓ NapNow Assured</span>' +
      (soldOut ? '<span class="product-badge" style="background:#fef2f2;color:#dc2626">SOLD OUT</span>' : '');
    el.pmTitle.textContent = p.name;
    el.pmUnit.textContent = 'Pack Size: ' + p.unit;
    el.pmDesc.textContent = p.desc || '';
    el.pmPrice.textContent = S.formatINR(p.price);
    el.pmMrp.textContent = mrp > p.price ? S.formatINR(mrp) : '';
    el.pmDiscountText.textContent = discountPct > 0 ? discountPct + '% off' : '';
    el.pmLocationLabel.textContent = state.selectedLandmark;
    el.pmActionWrap.innerHTML = renderStepperHtml(p, qty);
    el.pmBuyNowBtn.hidden = soldOut;
  }

  function renderWishlistModal() {
    const items = state.wishlist.map(function (id) { return productMap[id]; }).filter(Boolean);
    if (items.length === 0) {
      el.wishlistBody.innerHTML = '<div style="text-align:center;padding:28px;color:#6b7280">Your Wishlist is empty. Tap ♡ on any product to save it!</div>';
      return;
    }
    el.wishlistBody.innerHTML = '<div class="product-grid">' + items.map(renderProductCardHtml).join('') + '</div>';
  }

  function renderAccountProfileCard() {
    if (!el.accountProfileCard) return;
    const permText = state.savedLocation ? formatPermanentLocationText(state.savedLocation) : '';

    if (!isCustomerLoggedIn()) {
      el.accountProfileCard.innerHTML =
        '<div class="fk-acc-guest">' +
          '<div>' +
            '<strong>Welcome to NapNow</strong>' +
            '<p>Browse products freely. Sign in to place &amp; track verified orders.</p>' +
          '</div>' +
          '<button type="button" class="btn btn-flipkart btn-sm" id="accountLoginBtn">🔑 Login / Sign Up</button>' +
        '</div>' +
        (permText
          ? '<div class="fk-acc-loc-line"><span>📍 <strong>Saved Location:</strong> ' + S.escapeHtml(permText) + '</span>' +
              '<button type="button" class="fk-change-btn" id="accountUpdateGpsBtn">Use Current GPS</button></div>'
          : '');
      return;
    }

    const cleanPhone = S.isValidIndianMobile(state.authUser.phone)
      ? '+91 ' + S.normalizeIndianPhone(state.authUser.phone)
      : '';
    const subParts = [cleanPhone, state.authUser.email].filter(Boolean).join(' • ');

    el.accountProfileCard.innerHTML =
      '<div class="fk-acc-verified">' +
        '<div>' +
          '<span class="fk-perm-badge">✓ Verified Account</span>' +
          '<strong>' + S.escapeHtml(state.authUser.name) + '</strong>' +
          '<p>' + S.escapeHtml(subParts || 'Signed in') + '</p>' +
        '</div>' +
        '<button type="button" class="btn btn-outline-dark btn-sm" id="accountLogoutBtn">Logout</button>' +
      '</div>' +
      '<div class="fk-acc-loc-line">' +
        '<span>📍 <strong>Permanent Address:</strong> ' +
        (permText ? S.escapeHtml(permText) : 'Not saved yet — detect GPS or add at checkout.') +
        '</span>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button type="button" class="fk-change-btn" id="accountUpdateGpsBtn">📍 Use Current Location</button>' +
        '</div>' +
      '</div>';
  }

  function renderSavedLocationUI() {
    const loc = state.savedLocation;
    if (el.savedPermLocCard && el.savedPermLocText) {
      if (loc && loc.fullAddress) {
        el.savedPermLocCard.hidden = false;
        el.savedPermLocText.textContent = formatPermanentLocationText(loc);
      } else {
        el.savedPermLocCard.hidden = true;
      }
    }
    if (el.modalSavedLocBox && el.modalSavedLocText) {
      if (loc && loc.fullAddress) {
        el.modalSavedLocBox.hidden = false;
        el.modalSavedLocText.textContent = formatPermanentLocationText(loc);
      } else {
        el.modalSavedLocBox.hidden = true;
      }
    }
    if (el.checkoutAccountBar && el.checkoutAuthUserName && el.checkoutAuthUserPhone) {
      if (isCustomerLoggedIn()) {
        el.checkoutAccountBar.hidden = false;
        el.checkoutAuthUserName.textContent = '✓ ' + state.authUser.name;
        el.checkoutAuthUserPhone.textContent = S.isValidIndianMobile(state.authUser.phone)
          ? '+91 ' + S.normalizeIndianPhone(state.authUser.phone)
          : (state.authUser.email || 'Verified');
      } else {
        el.checkoutAccountBar.hidden = true;
      }
    }
  }

  function renderMyOrdersModal() {
    renderAccountProfileCard();
    if (state.orders.length === 0) {
      el.myOrdersList.innerHTML = '<div style="text-align:center;padding:28px;color:#6b7280">You haven’t placed any orders yet.</div>';
      return;
    }
    el.myOrdersList.innerHTML = '<div class="my-orders-stack">' + state.orders.map(function (o) {
      const itemsText = o.items.map(function (it) { return it.name + ' ×' + it.qty; }).join(', ');
      return (
        '<div class="my-order-card">' +
          '<div class="my-order-top">' +
            '<div><strong>Order #' + S.escapeHtml(o.orderId) + '</strong> <small style="color:#6b7280">• ' + S.escapeHtml(o.createdAt) + '</small></div>' +
            '<span class="order-status-pill ' + S.escapeHtml(o.status) + '">' + S.escapeHtml(o.status) + '</span>' +
          '</div>' +
          '<div class="my-order-items">' + S.escapeHtml(itemsText) + '</div>' +
          '<div class="my-order-actions">' +
            '<strong>Total: ' + S.formatINR(o.grandTotal) + '</strong>' +
            '<div style="display:flex;gap:6px">' +
              '<button type="button" class="btn btn-outline-dark btn-sm" data-reorder="' + S.escapeHtml(o.orderId) + '">↻ Reorder</button>' +
              '<button type="button" class="btn btn-fk-blue btn-sm" data-view-sheet="' + S.escapeHtml(o.orderId) + '">📄 Track &amp; Sheet</button>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('') + '</div>';
  }

  function renderAllInteractive() {
    const totals = S.computeCartTotals(state.cart, productMap, state.selectedTier, state.settings);
    renderTopCategoriesStrip();
    renderShelves();
    renderCategories();
    renderCatalog();
    renderProgressAndHeader(totals);
    renderCartDrawer(totals);
    renderLandmarkSelectors();
    renderSavedLocationUI();
    if (!el.productModal.hidden) renderProductModal();
    if (!el.wishlistModal.hidden) renderWishlistModal();
    if (!el.myOrdersModal.hidden) renderMyOrdersModal();
    if (!el.flipkartCheckoutModal.hidden && state.fkStep === 2) renderFlipkartSummary(totals);
    if (!el.flipkartCheckoutModal.hidden && state.fkStep === 3) el.fkStep3Total.textContent = S.formatINR(totals.grandTotal);
    if (!el.adminPanelModal.hidden) {
      renderAdminInventory();
      renderAdminOrdersSheet();
    }
  }

  function closeAllOverlays() {
    el.cartDrawer.hidden = true;
    el.flipkartCheckoutModal.hidden = true;
    el.locationModal.hidden = true;
    el.productModal.hidden = true;
    el.wishlistModal.hidden = true;
    el.myOrdersModal.hidden = true;
    if (el.customerLoginModal) el.customerLoginModal.hidden = true;
    el.orderModal.hidden = true;
    el.adminLoginModal.hidden = true;
    el.adminPanelModal.hidden = true;
    el.backdrop.hidden = true;
    document.body.style.overflow = '';
  }

  function openCartDrawer() {
    closeAllOverlays();
    el.backdrop.hidden = false;
    el.cartDrawer.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function openModal(modalEl) {
    closeAllOverlays();
    el.backdrop.hidden = false;
    modalEl.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function populateFormFromState() {
    el.custName.value = (state.authUser && state.authUser.name) || state.customer.name || '';
    el.custPhone.value = (state.authUser && state.authUser.phone) || state.customer.phone || '';
    el.custAddress.value = (state.savedLocation && state.savedLocation.fullAddress) || state.customer.address || '';
    if (state.customer.slot) el.custSlot.value = state.customer.slot;
    Array.prototype.forEach.call(el.addrTypeGroup.querySelectorAll('.addr-pill'), function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-addr-type') === (state.customer.addressType || 'Home'));
    });
    renderSavedLocationUI();
  }

  function loadSampleCart() {
    state.cart = {};
    ['gr-atta', 'dy-milk', 'vg-tomato', 'bk-bread', 'st-notebook'].forEach(function (id) {
      if (productMap[id] && productMap[id].status === 'live') {
        state.cart[id] = id === 'dy-milk' ? 2 : 1;
      }
    });
    populateFormFromState();
    persistState(false);
    renderAllInteractive();
    openCartDrawer();
    showToast('Loaded sample basket! Login at checkout to place order.');
  }

  function clearValidationErrors() {
    [el.custName, el.custPhone, el.custAddress].forEach(function (input) {
      input.closest('.form-row').classList.remove('invalid');
    });
    el.errName.textContent = '';
    el.errPhone.textContent = '';
    el.errAddress.textContent = '';
  }

  function validateStep1Address() {
    clearValidationErrors();
    let valid = true;
    const name = el.custName.value.trim();
    const rawPhone = el.custPhone.value.trim();
    const cleanPhone = S.normalizeIndianPhone(rawPhone);
    const address = el.custAddress.value.trim();

    if (name.length < 2) {
      el.custName.closest('.form-row').classList.add('invalid');
      el.errName.textContent = 'Please enter full name (at least 2 letters).';
      valid = false;
    }
    if (!S.isValidIndianMobile(rawPhone)) {
      el.custPhone.closest('.form-row').classList.add('invalid');
      el.errPhone.textContent = 'Enter a valid 10-digit Indian mobile number (starts with 6–9).';
      valid = false;
    }
    if (address.length < 8) {
      el.custAddress.closest('.form-row').classList.add('invalid');
      el.errAddress.textContent = 'Tap "Use My Current Location" or enter complete house, road & city address.';
      valid = false;
    }

    if (valid) {
      state.customer.name = name;
      state.customer.phone = cleanPhone;
      state.customer.address = address;
      state.customer.slot = el.custSlot.value;
      state.selectedLandmark = el.custLandmark.value;
      if (state.authUser) {
        state.authUser.phone = cleanPhone;
        state.authUser.name = state.authUser.name || name;
        if (FB.isConfigured() && state.authUser.uid) {
          FB.saveUserProfile(state.authUser.uid, { name: state.authUser.name, phone: cleanPhone });
        }
      }
      if (!el.savePermLocCheck || el.savePermLocCheck.checked) {
        savePermanentLocation({
          areaLabel: (state.liveGpsInfo && state.liveGpsInfo.areaLabel) || el.custLandmark.value,
          city: state.liveGpsInfo ? state.liveGpsInfo.city : '',
          stateName: state.liveGpsInfo ? state.liveGpsInfo.stateName : '',
          pincode: state.liveGpsInfo ? state.liveGpsInfo.pincode : '',
          fullAddress: address,
          landmark: el.custLandmark.value,
          lat: state.liveGpsInfo ? state.liveGpsInfo.lat : (state.savedLocation && state.savedLocation.lat),
          lon: state.liveGpsInfo ? state.liveGpsInfo.lon : (state.savedLocation && state.savedLocation.lon),
          distanceKm: state.liveGpsInfo ? state.liveGpsInfo.distanceKm : (state.savedLocation && state.savedLocation.distanceKm),
          isLocalZone: state.liveGpsInfo ? state.liveGpsInfo.isLocalZone : true
        });
      }
      persistState(false);
      renderSavedLocationUI();
    }
    return valid;
  }

  function renderFlipkartSummary(totals) {
    el.fkSumName.textContent = state.customer.name || 'Customer';
    el.fkSumType.textContent = state.customer.addressType || 'Home';
    el.fkSumAddrText.textContent = state.customer.address + ', ' + state.selectedLandmark;
    el.fkSumPhoneText.textContent = 'Phone: ' + state.customer.phone;
    el.fkSumSlot.textContent = state.customer.slot;

    el.fkSummaryItems.innerHTML = totals.items.map(function (entry) {
      const p = entry.product;
      return (
        '<div class="fk-sum-item">' +
          '<div class="cart-item-thumb">' + S.renderProductImgHtml(p, '') + '</div>' +
          '<div class="cart-item-info">' +
            '<div class="cart-item-name">' + S.escapeHtml(p.name) + '</div>' +
            '<div class="cart-item-unit">' + S.escapeHtml(p.unit) + ' • ' + S.formatINR(p.price) + '</div>' +
            '<div class="cart-item-price">' + S.formatINR(entry.lineTotal) + '</div>' +
          '</div>' +
          '<div>' + renderStepperHtml(p, entry.qty) + '</div>' +
        '</div>'
      );
    }).join('');

    el.fkPriceCount.textContent = totals.itemCount;
    el.fkPriceMrp.textContent = S.formatINR(totals.mrpTotal);
    el.fkPriceDiscount.textContent = '-' + S.formatINR(totals.savings);
    el.fkPriceDelivery.innerHTML = totals.deliveryFee === 0
      ? '<span style="color:#0c831f;font-weight:800">FREE</span>'
      : S.formatINR(totals.deliveryFee);
    el.fkPriceTotal.textContent = S.formatINR(totals.grandTotal);
    el.fkSavingsBanner.textContent = totals.savings > 0
      ? 'You will save ' + S.formatINR(totals.savings) + ' on this order!'
      : 'Fast 30–60 min delivery guaranteed!';
    el.fkStep3Total.textContent = S.formatINR(totals.grandTotal);
  }

  function goToFkStep(stepNum) {
    const totals = S.computeCartTotals(state.cart, productMap, state.selectedTier, state.settings);
    if (totals.itemCount === 0) {
      closeAllOverlays();
      showToast('Your cart is empty!');
      return;
    }

    if (stepNum > 1 && !validateStep1Address()) {
      showToast('Please complete delivery address first.');
      stepNum = 1;
    }

    state.fkStep = stepNum;
    el.fkStep1.hidden = stepNum !== 1;
    el.fkStep2.hidden = stepNum !== 2;
    el.fkStep3.hidden = stepNum !== 3;

    Array.prototype.forEach.call(el.fkStepper.querySelectorAll('.fk-step'), function (btn) {
      const n = Number(btn.getAttribute('data-fk-goto'));
      btn.classList.toggle('active', n === stepNum);
      btn.classList.toggle('done', n < stepNum);
    });

    if (stepNum >= 2) renderFlipkartSummary(totals);
  }

  function clearLoginErrors() {
    [
      el.loginNameInput, el.loginPhoneInput, el.loginOtpInput,
      el.loginEmailNameInput, el.loginEmailInput, el.loginEmailPassInput
    ].forEach(function (inp) {
      if (inp && inp.closest('.form-row')) {
        inp.closest('.form-row').classList.remove('invalid');
      }
    });
    if (el.errLoginName) el.errLoginName.textContent = '';
    if (el.errLoginPhone) el.errLoginPhone.textContent = '';
    if (el.errLoginOtp) el.errLoginOtp.textContent = '';
    if (el.errLoginEmailName) el.errLoginEmailName.textContent = '';
    if (el.errLoginEmail) el.errLoginEmail.textContent = '';
    if (el.errLoginEmailPass) el.errLoginEmailPass.textContent = '';
  }

  function switchLoginTab(tab) {
    state.loginTab = tab === 'email' ? 'email' : 'phone';
    clearLoginErrors();
    if (el.loginMethodTabs) {
      Array.prototype.forEach.call(el.loginMethodTabs.querySelectorAll('.fk-login-tab'), function (b) {
        b.classList.toggle('active', b.getAttribute('data-login-tab') === state.loginTab);
      });
    }
    if (el.custLoginPhonePanel) el.custLoginPhonePanel.hidden = state.loginTab !== 'phone';
    if (el.custLoginEmailPanel) el.custLoginEmailPanel.hidden = state.loginTab !== 'email';
  }

  function switchEmailAuthMode(mode) {
    state.emailMode = mode === 'signup' ? 'signup' : 'signin';
    clearLoginErrors();
    if (el.custLoginEmailPanel) {
      Array.prototype.forEach.call(el.custLoginEmailPanel.querySelectorAll('.fk-email-mode-btn'), function (b) {
        b.classList.toggle('active', b.getAttribute('data-email-mode') === state.emailMode);
      });
    }
    const isSignup = state.emailMode === 'signup';
    if (el.loginEmailNameRow) el.loginEmailNameRow.hidden = !isSignup;
    if (el.loginEmailSubmitBtn) {
      el.loginEmailSubmitBtn.textContent = isSignup ? 'Create Account with Email' : 'Sign In with Email';
    }
    if (el.loginEmailPassInput) {
      el.loginEmailPassInput.setAttribute('autocomplete', isSignup ? 'new-password' : 'current-password');
    }
    if (el.loginForgotPassBtn) el.loginForgotPassBtn.hidden = isSignup;
  }

  function openCustomerLoginModal(pendingAction) {
    state.pendingOrderAction = pendingAction || null;
    clearLoginErrors();
    switchLoginTab('phone');
    switchEmailAuthMode('signin');
    el.custLoginStep1.hidden = false;
    el.custLoginStep2.hidden = true;
    el.loginOtpInput.value = '';
    el.loginNameInput.value = (state.authUser && state.authUser.name) || state.customer.name || '';
    el.loginPhoneInput.value = (state.authUser && state.authUser.phone) || state.customer.phone || '';
    el.custLoginModePill.textContent = FB.isConfigured()
      ? 'FIREBASE LIVE AUTH • VERIFIED SIGN IN'
      : 'NAPNOW ACCOUNT • SECURE SIGN IN';
    openModal(el.customerLoginModal);
    setTimeout(function () {
      if (el.loginNameInput.value.trim().length < 2) {
        el.loginNameInput.focus();
      } else {
        el.loginPhoneInput.focus();
      }
    }, 60);
  }

  function showLoginOtpStep(name, phone10, codeOrNull, viaFirebase) {
    state.loginPendingName = name;
    state.loginPendingPhone = phone10;
    state.loginUsingFirebaseOtp = Boolean(viaFirebase);
    state.loginExpectedOtp = codeOrNull || '';
    el.custLoginStep1.hidden = true;
    el.custLoginStep2.hidden = false;
    el.loginPhonePreview.textContent = '+91 ' + phone10;
    el.loginOtpInput.value = '';
    el.errLoginOtp.textContent = '';
    if (viaFirebase) {
      el.loginOtpBanner.innerHTML = '📩 <strong>Real SMS OTP sent</strong> via Firebase Phone Auth to +91 ' + S.escapeHtml(phone10) + '.';
    } else {
      el.loginOtpBanner.innerHTML =
        '🔐 <strong>Verification Code: <code class="fk-otp-chip">' + S.escapeHtml(codeOrNull) + '</code></strong>' +
        '<br><small>Preview Verification Mode (zero fake SMS). Connect Firebase Auth in <code>js/firebase-config.js</code> for live SMS OTP.</small>';
    }
    setTimeout(function () { el.loginOtpInput.focus(); }, 60);
  }

  function completeCustomerLogin(userObj) {
    const cleanPhone = S.isValidIndianMobile(userObj.phone)
      ? S.normalizeIndianPhone(userObj.phone)
      : (S.isValidIndianMobile(state.customer.phone) ? S.normalizeIndianPhone(state.customer.phone) : '');
    const fallbackName = userObj.name || (userObj.email ? userObj.email.split('@')[0] : 'Customer');
    state.authUser = {
      uid: userObj.uid || ('local-' + (cleanPhone || Date.now())),
      name: fallbackName,
      phone: cleanPhone,
      email: userObj.email || '',
      provider: userObj.provider || 'mobile',
      verifiedAt: new Date().toISOString(),
      isDemoVerified: !FB.isConfigured()
    };
    state.customer.name = state.authUser.name;
    if (cleanPhone) state.customer.phone = cleanPhone;
    if (state.savedLocation && state.savedLocation.fullAddress) {
      state.customer.address = state.savedLocation.fullAddress;
    }

    if (FB.isConfigured() && state.authUser.uid) {
      FB.saveUserProfile(state.authUser.uid, {
        name: state.authUser.name,
        phone: cleanPhone,
        email: state.authUser.email,
        savedLocation: state.savedLocation || null
      });
    }

    persistState(false);
    renderAllInteractive();
    closeAllOverlays();
    showToast('✓ Signed in as ' + state.authUser.name);

    const resume = state.pendingOrderAction;
    state.pendingOrderAction = null;
    if (resume === 'checkout') {
      openFlipkartCheckout();
    } else if (resume === 'account') {
      renderMyOrdersModal();
      openModal(el.myOrdersModal);
    }
  }

  function logoutCustomer() {
    state.authUser = null;
    state.pendingOrderAction = null;
    if (FB.isConfigured()) {
      FB.signOut();
    }
    persistState(false);
    renderAllInteractive();
    showToast('Logged out cleanly. Your saved location remains ready.');
  }

  function openFlipkartCheckout() {
    const totals = S.computeCartTotals(state.cart, productMap, state.selectedTier, state.settings);
    if (totals.itemCount === 0) {
      showToast('Add available products to your cart first!');
      return;
    }
    if (!isCustomerLoggedIn()) {
      openCustomerLoginModal('checkout');
      showToast('Please login once to place your order!');
      return;
    }
    populateFormFromState();
    openModal(el.flipkartCheckoutModal);
    goToFkStep(1);
  }

  const TRACKER_MESSAGES = [
    { title: 'Order Confirmed at NapNow Hub', sub: 'Your order is queued for packing in Campierganj (30–60 mins).' },
    { title: 'Packing Fresh Items', sub: 'Our team is handpicking produce, dairy & staples for your basket.' },
    { title: 'Rider Out for Delivery', sub: 'Delivery partner is on the way to ' },
    { title: 'Delivered Successfully!', sub: 'Thank you for ordering with NapNow — Your Daily Needs, In No Time!' }
  ];

  function renderTracker() {
    const stepNodes = el.trackerSteps.querySelectorAll('.t-step');
    stepNodes.forEach(function (node, idx) {
      node.classList.toggle('active', idx <= state.trackerStage);
    });
    const info = TRACKER_MESSAGES[state.trackerStage];
    el.trackerStatusTitle.textContent = info.title;
    el.trackerStatusSub.textContent = state.trackerStage === 2
      ? info.sub + (state.activeOrder ? state.activeOrder.landmark : state.selectedLandmark) + '!'
      : info.sub;
    el.advanceTrackerBtn.textContent = state.trackerStage >= 3 ? 'Reset Tracker ↺' : 'Simulate Next Step →';
  }

  function showOrderSheetModal(order, clearCartAfter) {
    state.activeOrder = order;
    state.trackerStage = order.status === 'Packing' ? 1 : order.status === 'Out for Delivery' ? 2 : order.status === 'Delivered' ? 3 : 0;

    el.orderIdPill.textContent = 'Order #' + order.orderId + ' • ' + order.status;
    el.invOrderId.textContent = '#' + order.orderId;
    el.invDate.textContent = order.createdAt;
    el.invCustName.textContent = order.customerName + ' (' + (order.addressType || 'Home') + ')';
    el.invCustPhone.textContent = 'Phone: ' + order.phone;
    el.invCustAddr.textContent = order.address;
    el.invArea.textContent = order.landmark;
    el.invSlot.textContent = order.slot;
    el.invPayment.textContent = order.payment;

    el.invTableBody.innerHTML = order.items.map(function (it, idx) {
      return (
        '<tr>' +
          '<td>' + (idx + 1) + '</td>' +
          '<td><strong>' + S.escapeHtml(it.name) + '</strong><br><small style="color:#6b7280">' + S.escapeHtml(it.unit) + '</small></td>' +
          '<td>' + it.qty + '</td>' +
          '<td>' + S.formatINR(it.price) + '</td>' +
          '<td>' + S.formatINR(it.price * it.qty) + '</td>' +
        '</tr>'
      );
    }).join('');

    el.invSubtotal.textContent = S.formatINR(order.subtotal);
    el.invSavings.textContent = '-' + S.formatINR(order.savings);
    el.invTierNote.textContent = order.tierLabel;
    el.invDelivery.textContent = order.deliveryFee === 0 ? 'FREE' : S.formatINR(order.deliveryFee);
    el.invGrandTotal.textContent = S.formatINR(order.grandTotal);

    const waText = S.buildWhatsAppMessage(order);
    state.lastWaMessage = waText;
    el.waTargetDisplay.textContent = '+' + state.settings.whatsappNumber;
    el.waMessagePreview.textContent = waText;
    el.openWaLink.href = 'https://wa.me/' + state.settings.whatsappNumber + '?text=' + encodeURIComponent(waText);

    renderTracker();

    if (clearCartAfter) {
      state.cart = {};
      persistState(false);
      renderAllInteractive();
    }

    openModal(el.orderModal);
  }

  function handleConfirmPlaceOrder() {
    if (!isCustomerLoggedIn()) {
      openCustomerLoginModal('checkout');
      showToast('Sign in required before confirming order.');
      return;
    }
    const totals = S.computeCartTotals(state.cart, productMap, state.selectedTier, state.settings);
    if (totals.itemCount === 0) {
      showToast('Your cart is empty!');
      return;
    }
    if (!validateStep1Address()) {
      goToFkStep(1);
      showToast('Please verify name, valid 10-digit mobile & delivery address.');
      return;
    }

    const itemsSig = totals.items.map(function (it) { return it.product.id + 'x' + it.qty; }).join(',');
    const orderSig = state.customer.phone + '|' + totals.grandTotal + '|' + itemsSig;
    const nowMs = Date.now();
    if (state.lastOrderSignature === orderSig && (nowMs - state.lastOrderTimestamp) < 8000) {
      showToast('Order already received just now — preventing duplicate!');
      return;
    }

    el.confirmPlaceOrderBtn.disabled = true;
    const selectedRadio = el.fkPaymentGroup.querySelector('input[type="radio"]:checked');
    const paymentMethod = selectedRadio ? selectedRadio.value : 'Cash on Delivery (COD)';
    state.customer.payment = paymentMethod;

    const newOrder = S.buildOrderObject({
      customerName: state.customer.name,
      phone: state.customer.phone,
      landmark: state.selectedLandmark,
      address: state.customer.address,
      addressType: state.customer.addressType || 'Home',
      slot: state.customer.slot || 'Express (30–60 Mins)',
      payment: paymentMethod,
      totals: totals,
      status: 'Confirmed',
      source: 'Storefront'
    });
    newOrder.uid = state.authUser.uid;
    newOrder.verifiedAccount = true;
    if (state.savedLocation && state.savedLocation.lat != null) {
      newOrder.coords = state.savedLocation.lat.toFixed(5) + ',' + state.savedLocation.lon.toFixed(5);
    }

    state.lastOrderSignature = orderSig;
    state.lastOrderTimestamp = nowMs;
    state.orders.unshift(newOrder);
    persistState(false);

    if (FB.isConfigured()) {
      FB.syncOrderToCloud(newOrder);
    }

    el.confirmPlaceOrderBtn.disabled = false;
    showOrderSheetModal(newOrder, true);
    showToast('Order #' + newOrder.orderId + ' placed cleanly!');
  }

  function copyWhatsAppText() {
    const text = state.lastWaMessage;
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast('WhatsApp order message copied!');
      }).catch(function () {
        fallbackCopy(text);
      });
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast('WhatsApp order message copied!');
    } catch (_) {
      showToast('Select and copy the message box above.');
    }
    ta.remove();
  }

  function openAdminGate() {
    if (state.adminUnlocked) {
      openAdminStudio();
      return;
    }
    el.adminPassInput.value = '';
    el.adminLoginErr.textContent = '';
    openModal(el.adminLoginModal);
    setTimeout(function () { el.adminPassInput.focus(); }, 60);
  }

  function openAdminStudio() {
    renderAdminInventory();
    renderAdminOrdersSheet();
    populateAdminSettings();
    switchAdminTab(state.adminTab);
    openModal(el.adminPanelModal);
  }

  function switchAdminTab(tab) {
    state.adminTab = tab;
    Array.prototype.forEach.call(el.adminTabs.querySelectorAll('.admin-tab'), function (b) {
      b.classList.toggle('active', b.getAttribute('data-admin-tab') === tab);
    });
    el.adminTabProducts.hidden = tab !== 'products';
    el.adminTabOrders.hidden = tab !== 'orders';
    el.adminTabSettings.hidden = tab !== 'settings';
  }

  function updateAdminPhotoPreview(src) {
    state.adminDraftImage = src || '';
    if (src) {
      el.adminPhotoPreview.innerHTML = '<img src="' + S.escapeHtml(src) + '" alt="Preview" />';
    } else {
      el.adminPhotoPreview.innerHTML = '<span>No photo selected</span>';
    }
  }

  function resetAdminProductForm() {
    state.editingProductId = null;
    el.adminFormTitle.textContent = '➕ Add / Upload New Product';
    el.cancelEditProductBtn.hidden = true;
    el.adminProductForm.reset();
    updateAdminPhotoPreview('');
  }

  function renderAdminInventory() {
    const q = (el.adminInvSearch.value || '').trim().toLowerCase();
    const list = state.products.filter(function (p) {
      return !q || (p.name + ' ' + p.category + ' ' + p.unit).toLowerCase().indexOf(q) !== -1;
    });
    el.adminInvCount.textContent = state.products.length;
    el.adminInvList.innerHTML = list.map(function (p) {
      return (
        '<div class="admin-inv-card">' +
          S.renderProductImgHtml(p, '') +
          '<div class="admin-inv-info">' +
            '<div class="admin-inv-name">' + S.escapeHtml(p.name) + '</div>' +
            '<div class="admin-inv-meta">' + S.escapeHtml(p.category) + ' • <strong>' + S.formatINR(p.price) + '</strong></div>' +
            '<div class="admin-inline-toggles">' +
              '<button type="button" class="' + (p.status === 'live' ? 'active-live' : '') + '" data-inline-status="' + S.escapeHtml(p.id) + '" data-val="live">Live</button>' +
              '<button type="button" class="' + (p.status === 'sold_out' ? 'active-sold_out' : '') + '" data-inline-status="' + S.escapeHtml(p.id) + '" data-val="sold_out">Sold Out</button>' +
              '<button type="button" class="' + (p.status === 'hidden' ? 'active-hidden' : '') + '" data-inline-status="' + S.escapeHtml(p.id) + '" data-val="hidden">Hide</button>' +
            '</div>' +
          '</div>' +
          '<div class="admin-inv-actions">' +
            '<button type="button" class="mini-btn" data-admin-edit="' + S.escapeHtml(p.id) + '">Edit</button>' +
            '<button type="button" class="mini-btn danger" data-admin-del="' + S.escapeHtml(p.id) + '">Delete</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  function renderAdminOrdersSheet() {
    el.adminOrderCount.textContent = state.orders.length;
    if (state.orders.length === 0) {
      el.adminOrdersBody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#6b7280;padding:20px">No orders placed yet.</td></tr>';
      return;
    }
    const statuses = ['Confirmed', 'Packing', 'Out for Delivery', 'Delivered', 'Cancelled'];
    el.adminOrdersBody.innerHTML = state.orders.map(function (o) {
      const itemsSummary = o.items.map(function (it) { return it.name + ' ×' + it.qty; }).join(', ');
      const optionsHtml = statuses.map(function (st) {
        return '<option value="' + st + '"' + (o.status === st ? ' selected' : '') + '>' + st + '</option>';
      }).join('');
      return (
        '<tr>' +
          '<td><strong>#' + S.escapeHtml(o.orderId) + '</strong><br><small style="color:#6b7280">' + S.escapeHtml(o.createdAt) + '</small></td>' +
          '<td><strong>' + S.escapeHtml(o.customerName) + '</strong><br><small>' + S.escapeHtml(o.phone) + '</small></td>' +
          '<td>' + S.escapeHtml(o.landmark) + '<br><small style="color:#6b7280">' + S.escapeHtml(o.address) + '</small></td>' +
          '<td style="max-width:190px">' + S.escapeHtml(itemsSummary) + '</td>' +
          '<td><strong>' + S.formatINR(o.grandTotal) + '</strong><br><small style="color:#6b7280">' + S.escapeHtml(o.payment) + '</small></td>' +
          '<td><select class="order-status-select" data-order-status="' + S.escapeHtml(o.orderId) + '">' + optionsHtml + '</select></td>' +
          '<td><button type="button" class="mini-btn" data-view-sheet="' + S.escapeHtml(o.orderId) + '">📄 Sheet</button></td>' +
        '</tr>'
      );
    }).join('');
  }

  function populateAdminSettings() {
    el.setWaNumber.value = state.settings.whatsappNumber;
    el.setFreeMin.value = state.settings.freeDeliveryThreshold;
    el.setFee24.value = state.settings.fee24;
    el.setFee46.value = state.settings.fee46;
    el.setNewPassword.value = '';
  }

  function syncSortUi(val) {
    state.sortBy = val;
    el.sortSelect.value = val;
    Array.prototype.forEach.call(el.fkSortTabs.querySelectorAll('.fk-sort-tab'), function (b) {
      b.classList.toggle('active', b.getAttribute('data-sort-val') === val);
    });
  }

  function resetAllFilters() {
    state.category = 'all';
    state.filterTag = 'all';
    state.priceMax = 'all';
    state.search = '';
    el.searchInput.value = '';
    el.searchClear.hidden = true;
    syncSortUi('featured');
    Array.prototype.forEach.call(el.filterChips.querySelectorAll('.chip'), function (chip) {
      chip.classList.toggle('active', chip.getAttribute('data-filter') === 'all');
    });
    Array.prototype.forEach.call(el.priceRangeGroup.querySelectorAll('.chip'), function (chip) {
      chip.classList.toggle('active', chip.getAttribute('data-price-max') === 'all');
    });
    renderAllInteractive();
  }

  let headerLogoTaps = 0;
  let headerLogoTimer = null;

  function bindEvents() {
    document.addEventListener('click', function (e) {
      const wishBtn = e.target.closest('[data-wish]');
      if (wishBtn) {
        toggleWishlist(wishBtn.getAttribute('data-wish'));
        return;
      }

      const actionBtn = e.target.closest('[data-action]');
      if (actionBtn) {
        const action = actionBtn.getAttribute('data-action');
        const id = actionBtn.getAttribute('data-id');
        if (action === 'add' || action === 'inc') {
          updateCartQty(id, 1);
        } else if (action === 'dec') {
          updateCartQty(id, -1);
        } else if (action === 'inspect') {
          state.activeProductId = id;
          renderProductModal();
          openModal(el.productModal);
        }
        return;
      }

      const closeModalBtn = e.target.closest('[data-close-modal]');
      if (closeModalBtn) {
        closeAllOverlays();
        return;
      }

      const fkGotoBtn = e.target.closest('[data-fk-goto]');
      if (fkGotoBtn) {
        goToFkStep(Number(fkGotoBtn.getAttribute('data-fk-goto')));
        return;
      }

      const addrTypeBtn = e.target.closest('[data-addr-type]');
      if (addrTypeBtn) {
        state.customer.addressType = addrTypeBtn.getAttribute('data-addr-type');
        Array.prototype.forEach.call(el.addrTypeGroup.querySelectorAll('.addr-pill'), function (b) {
          b.classList.toggle('active', b === addrTypeBtn);
        });
        persistState(false);
        return;
      }

      const jumpCatBtn = e.target.closest('[data-jump-cat]');
      if (jumpCatBtn) {
        state.category = jumpCatBtn.getAttribute('data-jump-cat');
        renderAllInteractive();
        document.getElementById('catalogSection').scrollIntoView({ behavior: 'smooth' });
        return;
      }

      const topCatBtn = e.target.closest('[data-top-cat]');
      if (topCatBtn) {
        state.category = topCatBtn.getAttribute('data-top-cat');
        renderAllInteractive();
        if (state.category !== 'all') {
          document.getElementById('catalogSection').scrollIntoView({ behavior: 'smooth' });
        }
        return;
      }

      const catBtn = e.target.closest('[data-cat]');
      if (catBtn) {
        state.category = catBtn.getAttribute('data-cat');
        renderAllInteractive();
        return;
      }

      const chipBtn = e.target.closest('[data-filter]');
      if (chipBtn) {
        state.filterTag = chipBtn.getAttribute('data-filter');
        Array.prototype.forEach.call(el.filterChips.querySelectorAll('.chip'), function (c) {
          c.classList.toggle('active', c === chipBtn);
        });
        renderAllInteractive();
        return;
      }

      const priceBtn = e.target.closest('[data-price-max]');
      if (priceBtn) {
        state.priceMax = priceBtn.getAttribute('data-price-max');
        Array.prototype.forEach.call(el.priceRangeGroup.querySelectorAll('.chip'), function (c) {
          c.classList.toggle('active', c === priceBtn);
        });
        renderAllInteractive();
        return;
      }

      const sortTabBtn = e.target.closest('[data-sort-val]');
      if (sortTabBtn) {
        syncSortUi(sortTabBtn.getAttribute('data-sort-val'));
        renderCatalog();
        return;
      }

      const slideDot = e.target.closest('[data-slide-to]');
      if (slideDot) {
        setCarouselSlide(Number(slideDot.getAttribute('data-slide-to')));
        return;
      }

      const lmBtn = e.target.closest('[data-landmark]');
      if (lmBtn) {
        state.selectedLandmark = lmBtn.getAttribute('data-landmark');
        const defTier = lmBtn.getAttribute('data-default-tier');
        if (state.selectedTier !== 'launch' && defTier) {
          state.selectedTier = defTier;
        }
        persistState(false);
        renderAllInteractive();
        showToast('Area set to ' + state.selectedLandmark);
        return;
      }

      const bnavBtn = e.target.closest('[data-bnav]');
      if (bnavBtn) {
        const dest = bnavBtn.getAttribute('data-bnav');
        Array.prototype.forEach.call(el.fkBottomNav.querySelectorAll('.fk-dock-btn'), function (b) {
          b.classList.toggle('active', b === bnavBtn);
        });
        if (dest === 'home') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (dest === 'deals') {
          document.querySelector('.fk-red-shelf-sec').scrollIntoView({ behavior: 'smooth' });
        } else if (dest === 'categories') {
          document.getElementById('catalogSection').scrollIntoView({ behavior: 'smooth' });
        } else if (dest === 'orders') {
          renderMyOrdersModal();
          openModal(el.myOrdersModal);
        } else if (dest === 'cart') {
          openCartDrawer();
        }
        return;
      }

      const reorderBtn = e.target.closest('[data-reorder]');
      if (reorderBtn) {
        const oid = reorderBtn.getAttribute('data-reorder');
        const found = state.orders.find(function (o) { return o.orderId === oid; });
        if (found) {
          found.items.forEach(function (it) {
            if (productMap[it.id] && productMap[it.id].status === 'live') {
              state.cart[it.id] = (state.cart[it.id] || 0) + it.qty;
            }
          });
          persistState(false);
          renderAllInteractive();
          openCartDrawer();
          showToast('Items added back to cart!');
        }
        return;
      }

      const adminTabBtn = e.target.closest('[data-admin-tab]');
      if (adminTabBtn) {
        switchAdminTab(adminTabBtn.getAttribute('data-admin-tab'));
        return;
      }

      const inlineStatusBtn = e.target.closest('[data-inline-status]');
      if (inlineStatusBtn) {
        const pid = inlineStatusBtn.getAttribute('data-inline-status');
        const val = inlineStatusBtn.getAttribute('data-val');
        const p = productMap[pid];
        if (p) {
          p.status = val;
          persistState(false);
          renderAllInteractive();
          showToast(p.name + ' marked ' + (val === 'live' ? 'Live' : val === 'sold_out' ? 'Sold Out' : 'Hidden'));
        }
        return;
      }

      const adminEditBtn = e.target.closest('[data-admin-edit]');
      if (adminEditBtn) {
        const p = productMap[adminEditBtn.getAttribute('data-admin-edit')];
        if (!p) return;
        state.editingProductId = p.id;
        el.adminFormTitle.textContent = '✏️ Editing: ' + p.name;
        el.cancelEditProductBtn.hidden = false;
        el.adminProdName.value = p.name;
        el.adminProdCat.value = p.category;
        el.adminProdUnit.value = p.unit;
        el.adminProdStatus.value = p.status || 'live';
        el.adminProdPrice.value = p.price;
        el.adminProdMrp.value = p.mrp || p.price;
        el.adminProdFit.value = p.fit || 'contain';
        el.adminProdBadge.value = p.badge || '';
        el.adminProdDesc.value = p.desc || '';
        el.adminImageUrl.value = (p.image && p.image.indexOf('data:') !== 0) ? p.image : '';
        updateAdminPhotoPreview(p.image || '');
        el.adminProductForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }

      const adminDelBtn = e.target.closest('[data-admin-del]');
      if (adminDelBtn) {
        const id = adminDelBtn.getAttribute('data-admin-del');
        state.products = state.products.filter(function (p) { return p.id !== id; });
        delete state.cart[id];
        rebuildProductMap();
        persistState(false);
        renderAllInteractive();
        showToast('Product removed from catalogue.');
        return;
      }

      const viewSheetBtn = e.target.closest('[data-view-sheet]');
      if (viewSheetBtn) {
        const oid = viewSheetBtn.getAttribute('data-view-sheet');
        const found = state.orders.find(function (o) { return o.orderId === oid; });
        if (found) showOrderSheetModal(found, false);
        return;
      }

      if (e.target.closest('#accountLoginBtn')) {
        openCustomerLoginModal('account');
        return;
      }
      if (e.target.closest('#accountLogoutBtn')) {
        logoutCustomer();
        renderMyOrdersModal();
        return;
      }
      if (e.target.closest('#accountUpdateGpsBtn')) {
        triggerLiveLocation(false);
      }
    });

    [el.cartTierGroup, el.modalTierGroup].forEach(function (group) {
      group.addEventListener('change', function (e) {
        if (e.target && e.target.type === 'radio') {
          state.selectedTier = e.target.value;
          persistState(false);
          renderAllInteractive();
        }
      });
    });

    el.fkPaymentGroup.addEventListener('change', function (e) {
      if (e.target && e.target.type === 'radio') {
        Array.prototype.forEach.call(el.fkPaymentGroup.querySelectorAll('.tier-option'), function (lbl) {
          lbl.classList.toggle('selected', lbl.contains(e.target));
        });
      }
    });

    el.adminOrdersBody.addEventListener('change', function (e) {
      if (e.target && e.target.hasAttribute('data-order-status')) {
        const oid = e.target.getAttribute('data-order-status');
        const order = state.orders.find(function (o) { return o.orderId === oid; });
        if (order) {
          order.status = e.target.value;
          persistState(false);
          renderAllInteractive();
          showToast('Order #' + oid + ' marked as ' + order.status);
        }
      }
    });

    el.searchInput.addEventListener('input', function () {
      state.search = el.searchInput.value;
      el.searchClear.hidden = state.search.length === 0;
      renderCatalog();
    });

    el.searchClear.addEventListener('click', function () {
      state.search = '';
      el.searchInput.value = '';
      el.searchClear.hidden = true;
      renderCatalog();
      el.searchInput.focus();
    });

    el.voiceHintBtn.addEventListener('click', function () {
      el.searchInput.focus();
      showToast('Type item name e.g. Atta, Milk, Tomatoes...');
    });

    el.sortSelect.addEventListener('change', function () {
      syncSortUi(el.sortSelect.value);
      renderCatalog();
    });

    el.resetFiltersBtn.addEventListener('click', resetAllFilters);
    el.emptyResetBtn.addEventListener('click', resetAllFilters);

    el.viewAllDealsBtn.addEventListener('click', function () {
      state.category = 'all';
      state.filterTag = 'bestseller';
      Array.prototype.forEach.call(el.filterChips.querySelectorAll('.chip'), function (c) {
        c.classList.toggle('active', c.getAttribute('data-filter') === 'bestseller');
      });
      renderAllInteractive();
      document.getElementById('catalogSection').scrollIntoView({ behavior: 'smooth' });
    });

    el.toggleOfferModeBtn.addEventListener('click', function () {
      state.selectedTier = state.selectedTier === 'launch' ? 'zone_2_4' : 'launch';
      persistState(false);
      renderAllInteractive();
      showToast(state.selectedTier === 'launch'
        ? 'Applied First 5 Orders FREE Delivery Offer!'
        : 'Switched to standard distance pricing');
    });

    el.closeLiveFloatBtn.addEventListener('click', function () {
      el.floatingLiveCard.hidden = true;
    });

    el.openLiveDealBtn.addEventListener('click', loadSampleCart);
    el.fabQuickGpsBtn.addEventListener('click', function () { openModal(el.locationModal); });

    // Live GPS Buttons
    el.headerLiveGpsBtn.addEventListener('click', function () { triggerLiveLocation(false); });
    el.modalLiveGpsBtn.addEventListener('click', function () { triggerLiveLocation(false); });
    el.checkoutLiveGpsBtn.addEventListener('click', function () { triggerLiveLocation(true); });

    el.locationTrigger.addEventListener('click', function () { openModal(el.locationModal); });
    el.pmChangeLocBtn.addEventListener('click', function () { openModal(el.locationModal); });

    el.myOrdersTrigger.addEventListener('click', function () {
      renderMyOrdersModal();
      openModal(el.myOrdersModal);
    });

    el.openWishlistFromOrders.addEventListener('click', function () {
      renderWishlistModal();
      openModal(el.wishlistModal);
    });

    el.openLocFromOrders.addEventListener('click', function () {
      openModal(el.locationModal);
    });

    el.closeCartBtn.addEventListener('click', closeAllOverlays);
    el.emptyShopBtn.addEventListener('click', closeAllOverlays);
    el.backdrop.addEventListener('click', closeAllOverlays);

    el.loadSampleCartBtn.addEventListener('click', loadSampleCart);
    el.emptySampleBtn.addEventListener('click', loadSampleCart);

    el.pmBuyNowBtn.addEventListener('click', function () {
      const p = productMap[state.activeProductId];
      if (!p || p.status !== 'live') return;
      if (!state.cart[p.id]) {
        state.cart[p.id] = 1;
        persistState(false);
        renderAllInteractive();
      }
      openFlipkartCheckout();
    });

    el.proceedCheckoutBtn.addEventListener('click', openFlipkartCheckout);
    el.fkNextToSummaryBtn.addEventListener('click', function () { goToFkStep(2); });
    el.fkNextToPaymentBtn.addEventListener('click', function () { goToFkStep(3); });
    el.confirmPlaceOrderBtn.addEventListener('click', handleConfirmPlaceOrder);

    if (el.editPermLocBtn) {
      el.editPermLocBtn.addEventListener('click', function () {
        el.custAddress.focus();
        el.custAddress.select();
        showToast('Edit your address below or tap "Use My Current Location".');
      });
    }

    if (el.checkoutSwitchAccountBtn) {
      el.checkoutSwitchAccountBtn.addEventListener('click', function () {
        openCustomerLoginModal('checkout');
      });
    }

    if (el.custLoginStep1) {
      el.custLoginStep1.addEventListener('submit', function (e) {
        e.preventDefault();
        clearLoginErrors();
        const name = el.loginNameInput.value.trim();
        const rawPhone = el.loginPhoneInput.value.trim();
        const phone10 = S.normalizeIndianPhone(rawPhone);
        let ok = true;

        if (name.length < 2) {
          el.loginNameInput.closest('.form-row').classList.add('invalid');
          el.errLoginName.textContent = 'Enter your full name.';
          ok = false;
        }
        if (!S.isValidIndianMobile(rawPhone)) {
          el.loginPhoneInput.closest('.form-row').classList.add('invalid');
          el.errLoginPhone.textContent = 'Enter a valid 10-digit Indian mobile number (6–9).';
          ok = false;
        }
        if (!ok) return;

        if (FB.isConfigured()) {
          el.loginSendOtpBtn.disabled = true;
          el.loginSendOtpBtn.textContent = 'Sending OTP...';
          FB.sendPhoneOtp(phone10, 'recaptcha-container')
            .then(function () {
              el.loginSendOtpBtn.disabled = false;
              el.loginSendOtpBtn.textContent = 'Continue → Verify Mobile';
              showLoginOtpStep(name, phone10, null, true);
            })
            .catch(function (err) {
              el.loginSendOtpBtn.disabled = false;
              el.loginSendOtpBtn.textContent = 'Continue → Verify Mobile';
              el.errLoginPhone.textContent = (err && err.message) || 'Could not send Firebase OTP.';
            });
          return;
        }

        const demoCode = String(1000 + Math.floor(Math.random() * 9000));
        showLoginOtpStep(name, phone10, demoCode, false);
      });
    }

    if (el.custLoginStep2) {
      el.custLoginStep2.addEventListener('submit', function (e) {
        e.preventDefault();
        clearLoginErrors();
        const code = el.loginOtpInput.value.trim();
        if (!code || code.length < 4) {
          el.loginOtpInput.closest('.form-row').classList.add('invalid');
          el.errLoginOtp.textContent = 'Enter the verification OTP.';
          return;
        }

        if (state.loginUsingFirebaseOtp && FB.isConfigured()) {
          el.loginVerifyOtpBtn.disabled = true;
          el.loginVerifyOtpBtn.textContent = 'Verifying...';
          FB.verifyPhoneOtp(code)
            .then(function (fbUser) {
              el.loginVerifyOtpBtn.disabled = false;
              el.loginVerifyOtpBtn.textContent = '✓ Verify & Continue to Order';
              completeCustomerLogin({
                uid: fbUser ? fbUser.uid : undefined,
                name: state.loginPendingName,
                phone: state.loginPendingPhone,
                provider: 'firebase-phone'
              });
            })
            .catch(function (err) {
              el.loginVerifyOtpBtn.disabled = false;
              el.loginVerifyOtpBtn.textContent = '✓ Verify & Continue to Order';
              el.loginOtpInput.closest('.form-row').classList.add('invalid');
              el.errLoginOtp.textContent = (err && err.message) || 'Invalid OTP. Please check and retry.';
            });
          return;
        }

        if (code !== state.loginExpectedOtp) {
          el.loginOtpInput.closest('.form-row').classList.add('invalid');
          el.errLoginOtp.textContent = 'Code did not match. Enter the 4-digit code shown above.';
          return;
        }

        completeCustomerLogin({
          uid: state.loginPendingUid || undefined,
          name: state.loginPendingName,
          phone: state.loginPendingPhone,
          provider: 'mobile'
        });
      });
    }

    if (el.loginEditPhoneBtn) {
      el.loginEditPhoneBtn.addEventListener('click', function () {
        el.custLoginStep2.hidden = true;
        el.custLoginStep1.hidden = false;
        el.loginPhoneInput.focus();
      });
    }

    if (el.loginResendOtpBtn) {
      el.loginResendOtpBtn.addEventListener('click', function () {
        if (state.loginUsingFirebaseOtp && FB.isConfigured()) {
          FB.sendPhoneOtp(state.loginPendingPhone, 'recaptcha-container')
            .then(function () { showToast('SMS OTP resent via Firebase!'); })
            .catch(function (err) { el.errLoginOtp.textContent = (err && err.message) || 'Resend failed.'; });
          return;
        }
        const nextCode = String(1000 + Math.floor(Math.random() * 9000));
        showLoginOtpStep(state.loginPendingName, state.loginPendingPhone, nextCode, false);
        showToast('New verification code generated!');
      });
    }

    if (el.loginMethodTabs) {
      el.loginMethodTabs.addEventListener('click', function (e) {
        const tabBtn = e.target.closest('[data-login-tab]');
        if (tabBtn) switchLoginTab(tabBtn.getAttribute('data-login-tab'));
      });
    }

    if (el.custLoginEmailPanel) {
      el.custLoginEmailPanel.addEventListener('click', function (e) {
        const modeBtn = e.target.closest('[data-email-mode]');
        if (modeBtn) switchEmailAuthMode(modeBtn.getAttribute('data-email-mode'));
      });

      el.custLoginEmailPanel.addEventListener('submit', function (e) {
        e.preventDefault();
        clearLoginErrors();
        const isSignup = state.emailMode === 'signup';
        const fullName = el.loginEmailNameInput.value.trim();
        const email = el.loginEmailInput.value.trim();
        const pass = el.loginEmailPassInput.value;
        let ok = true;

        if (isSignup && fullName.length < 2) {
          el.loginEmailNameInput.closest('.form-row').classList.add('invalid');
          el.errLoginEmailName.textContent = 'Enter your full name.';
          ok = false;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          el.loginEmailInput.closest('.form-row').classList.add('invalid');
          el.errLoginEmail.textContent = 'Enter a valid email address.';
          ok = false;
        }
        if (!pass || pass.length < 6) {
          el.loginEmailPassInput.closest('.form-row').classList.add('invalid');
          el.errLoginEmailPass.textContent = 'Password must be at least 6 characters.';
          ok = false;
        }
        if (!ok) return;

        if (!FB.isConfigured()) {
          el.errLoginEmail.textContent = 'Add Firebase keys (napnow-c79fd) in js/firebase-config.js for Email/Password Auth, or use Mobile OTP tab.';
          showToast('Configure Firebase keys first for Email Sign-In.');
          return;
        }

        el.loginEmailSubmitBtn.disabled = true;
        el.loginEmailSubmitBtn.textContent = isSignup ? 'Creating Account...' : 'Signing In...';
        const req = isSignup ? FB.signUpWithEmail(email, pass, fullName) : FB.signInWithEmail(email, pass);
        req.then(function (fbUser) {
          return FB.loadUserProfile(fbUser.uid).then(function (profile) {
            el.loginEmailSubmitBtn.disabled = false;
            switchEmailAuthMode(state.emailMode);
            if (profile && profile.savedLocation && !state.savedLocation) {
              state.savedLocation = profile.savedLocation;
            }
            completeCustomerLogin({
              uid: fbUser.uid,
              name: fbUser.displayName || (profile && profile.name) || fullName || email.split('@')[0],
              phone: (profile && profile.phone) || '',
              email: fbUser.email || email,
              provider: 'email'
            });
          });
        }).catch(function (err) {
          el.loginEmailSubmitBtn.disabled = false;
          switchEmailAuthMode(state.emailMode);
          el.errLoginEmailPass.textContent = (err && err.message) || 'Email sign-in failed.';
        });
      });
    }

    if (el.loginForgotPassBtn) {
      el.loginForgotPassBtn.addEventListener('click', function () {
        const email = el.loginEmailInput.value.trim();
        if (!FB.isConfigured()) {
          showToast('Configure Firebase keys in js/firebase-config.js first.');
          return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          el.loginEmailInput.closest('.form-row').classList.add('invalid');
          el.errLoginEmail.textContent = 'Enter your email address above first.';
          return;
        }
        FB.sendPasswordReset(email)
          .then(function () { showToast('Password reset link sent to ' + email); })
          .catch(function (err) { el.errLoginEmail.textContent = (err && err.message) || 'Could not send reset email.'; });
      });
    }

    if (el.loginGoogleBtn) {
      el.loginGoogleBtn.addEventListener('click', function () {
        if (!FB.isConfigured()) {
          showToast('Add Firebase config (napnow-c79fd) in js/firebase-config.js for Google Sign-In — use Mobile OTP above!');
          el.loginPhoneInput.focus();
          return;
        }
        el.loginGoogleBtn.disabled = true;
        FB.signInWithGoogle()
          .then(function (fbUser) {
            if (!fbUser) {
              el.loginGoogleBtn.disabled = false;
              return;
            }
            return FB.loadUserProfile(fbUser.uid).then(function (profile) {
              el.loginGoogleBtn.disabled = false;
              const existingPhone = (profile && profile.phone) || fbUser.phoneNumber || '';
              if (profile && profile.savedLocation && !state.savedLocation) {
                state.savedLocation = profile.savedLocation;
              }
              completeCustomerLogin({
                uid: fbUser.uid,
                name: fbUser.displayName || (profile && profile.name) || 'Customer',
                phone: existingPhone,
                email: fbUser.email || '',
                provider: 'google'
              });
            });
          })
          .catch(function (err) {
            el.loginGoogleBtn.disabled = false;
            showToast((err && err.message) || 'Google Sign-In cancelled or blocked.');
          });
      });
    }

    el.custLandmark.addEventListener('change', function () {
      state.selectedLandmark = el.custLandmark.value;
      persistState(false);
      renderAllInteractive();
    });

    el.printSheetBtn.addEventListener('click', function () {
      try { window.print(); } catch (_) { showToast('Use Download Order Slip below to save this receipt.'); }
    });
    el.downloadSheetBtn.addEventListener('click', function () {
      if (!state.activeOrder) return;
      S.downloadFile('NapNow-Order-' + state.activeOrder.orderId + '.html', S.buildOrderSlipHtml(state.activeOrder), 'text/html;charset=utf-8');
      showToast('Downloaded Order Slip #' + state.activeOrder.orderId);
    });
    el.copyWaBtn.addEventListener('click', copyWhatsAppText);

    el.advanceTrackerBtn.addEventListener('click', function () {
      state.trackerStage = state.trackerStage >= 3 ? 0 : state.trackerStage + 1;
      renderTracker();
    });

    el.startNewOrderBtn.addEventListener('click', function () {
      closeAllOverlays();
      showToast('Ready for your next NapNow order!');
    });

    // Hidden Admin Triggers (5-tap header logo, Ctrl+Shift+A, #admin URL hash)
    el.headerLogo.addEventListener('click', function (e) {
      headerLogoTaps += 1;
      clearTimeout(headerLogoTimer);
      headerLogoTimer = setTimeout(function () { headerLogoTaps = 0; }, 2500);
      if (headerLogoTaps >= 5) {
        e.preventDefault();
        headerLogoTaps = 0;
        openAdminGate();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeAllOverlays();
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        openAdminGate();
      }
    });

    window.addEventListener('hashchange', function () {
      if (window.location.hash === '#admin') {
        openAdminGate();
      } else if (!el.adminLoginModal.hidden || !el.adminPanelModal.hidden) {
        closeAllOverlays();
      }
    });

    const fullDashLink = el.adminPanelModal && el.adminPanelModal.querySelector('a[href="admin.html"]');
    if (fullDashLink) {
      fullDashLink.addEventListener('click', function () {
        closeAllOverlays();
      });
    }

    window.addEventListener('pageshow', function (event) {
      if (!event.persisted) return;
      closeAllOverlays();
      document.body.style.overflow = '';
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
      const fresh = S.loadPersistedState();
      state.products = fresh.products;
      state.orders = fresh.orders;
      state.settings = fresh.settings;
      state.adminPassword = fresh.adminPassword;
      state.cart = fresh.cart;
      state.selectedTier = fresh.selectedTier;
      state.selectedLandmark = fresh.selectedLandmark;
      state.customer = fresh.customer;
      state.authUser = fresh.authUser || null;
      state.savedLocation = fresh.savedLocation || null;
      S.syncTierFees(state.settings);
      rebuildProductMap();
      renderAllInteractive();
    });

    el.togglePassVisBtn.addEventListener('click', function () {
      el.adminPassInput.type = el.adminPassInput.type === 'password' ? 'text' : 'password';
    });

    el.adminLoginForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (el.adminPassInput.value === state.adminPassword) {
        state.adminUnlocked = true;
        S.safeWriteSession(S.ADMIN_SESSION_KEY, true);
        el.adminLoginErr.textContent = '';
        openAdminStudio();
        showToast('Admin Studio unlocked!');
      } else {
        el.adminLoginErr.textContent = 'Incorrect password. Please try again.';
      }
    });

    el.adminImageFile.addEventListener('change', function () {
      const file = el.adminImageFile.files && el.adminImageFile.files[0];
      if (!file) return;
      S.compressImageFile(file, function (dataUrl) {
        el.adminImageUrl.value = '';
        updateAdminPhotoPreview(dataUrl);
        showToast('Photo compressed & ready!');
      });
    });

    el.adminImageUrl.addEventListener('input', function () {
      updateAdminPhotoPreview(el.adminImageUrl.value.trim());
    });

    el.cancelEditProductBtn.addEventListener('click', resetAdminProductForm);

    el.adminProductForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const name = el.adminProdName.value.trim();
      const unit = el.adminProdUnit.value.trim();
      const price = Number(el.adminProdPrice.value);
      const mrp = Number(el.adminProdMrp.value) || price;
      if (!name || !unit || !price || price <= 0) {
        showToast('Please enter product name, unit, and valid price.');
        return;
      }

      const imageSrc = state.adminDraftImage || el.adminImageUrl.value.trim() || ICONS.FALLBACK_PLACEHOLDER;
      if (state.editingProductId && productMap[state.editingProductId]) {
        const existing = productMap[state.editingProductId];
        existing.name = name;
        existing.category = el.adminProdCat.value;
        existing.unit = unit;
        existing.status = el.adminProdStatus.value;
        existing.price = price;
        existing.mrp = Math.max(price, mrp);
        existing.fit = el.adminProdFit.value;
        existing.badge = el.adminProdBadge.value.trim() || 'Fresh';
        existing.desc = el.adminProdDesc.value.trim() || existing.desc;
        existing.image = imageSrc;
        showToast('Updated "' + name + '"!');
      } else {
        const newProd = S.normalizeProduct({
          id: 'custom-' + Date.now(),
          category: el.adminProdCat.value,
          name: name,
          unit: unit,
          status: el.adminProdStatus.value,
          price: price,
          mrp: Math.max(price, mrp),
          image: imageSrc,
          fit: el.adminProdFit.value,
          badge: el.adminProdBadge.value.trim() || 'New Arrival',
          tags: price <= 50 ? ['under50', 'fresh'] : ['fresh'],
          desc: el.adminProdDesc.value.trim() || 'Freshly added item on NapNow Campierganj.'
        }, state.products.length);
        state.products.unshift(newProd);
        showToast('Added "' + name + '" to live storefront!');
      }

      rebuildProductMap();
      persistState(true);
      resetAdminProductForm();
      renderAllInteractive();
    });

    el.adminInvSearch.addEventListener('input', renderAdminInventory);

    el.resetDefaultCatalogBtn.addEventListener('click', function () {
      state.products = S.cloneDefaults(DATA.PRODUCTS).map(S.normalizeProduct);
      rebuildProductMap();
      persistState(false);
      renderAllInteractive();
      showToast('Restored default 28 real-photo products!');
    });

    el.exportOrdersCsvBtn.addEventListener('click', function () {
      S.exportOrdersCsv(state.orders);
      showToast('Exported Orders Sheet CSV!');
    });

    el.adminSettingsForm.addEventListener('submit', function (e) {
      e.preventDefault();
      state.settings.whatsappNumber = el.setWaNumber.value.replace(/\D/g, '') || DATA.STORE_CONFIG.whatsappNumber;
      state.settings.freeDeliveryThreshold = Math.max(0, Number(el.setFreeMin.value) || 0);
      state.settings.fee24 = Math.max(0, Number(el.setFee24.value) || 0);
      state.settings.fee46 = Math.max(0, Number(el.setFee46.value) || 0);

      const newPass = el.setNewPassword.value.trim();
      if (newPass.length >= 4) {
        state.adminPassword = newPass;
        el.setNewPassword.value = '';
        showToast('Settings & new admin password saved!');
      } else {
        showToast('Store settings saved!');
      }

      S.syncTierFees(state.settings);
      persistState(false);
      renderAllInteractive();
    });

    S.subscribeToSync(function (fresh) {
      state.products = fresh.products;
      state.orders = fresh.orders;
      state.settings = fresh.settings;
      state.adminPassword = fresh.adminPassword;
      S.syncTierFees(state.settings);
      rebuildProductMap();
      renderAllInteractive();
    });
  }

  function mergeCloudOrders(cloudOrders) {
    if (!Array.isArray(cloudOrders) || cloudOrders.length === 0) return;
    const seen = Object.create(null);
    state.orders.forEach(function (o) { seen[o.orderId] = true; });
    cloudOrders.forEach(function (o) {
      if (o && o.orderId && !seen[o.orderId]) {
        state.orders.unshift(o);
        seen[o.orderId] = true;
      }
    });
  }

  function syncFromFirebaseAuth() {
    if (!FB.isConfigured()) return;
    FB.onAuthChange(function (fbUser) {
      if (!fbUser) return;
      Promise.all([
        FB.loadUserProfile(fbUser.uid),
        FB.fetchOrdersForUser(fbUser.uid)
      ]).then(function (results) {
        const profile = results[0];
        const cloudOrders = results[1];
        const cleanPhone = (profile && S.isValidIndianMobile(profile.phone))
          ? S.normalizeIndianPhone(profile.phone)
          : (S.isValidIndianMobile(fbUser.phoneNumber) ? S.normalizeIndianPhone(fbUser.phoneNumber) : (state.authUser && state.authUser.phone) || '');
        state.authUser = {
          uid: fbUser.uid,
          name: fbUser.displayName || (profile && profile.name) || (state.authUser && state.authUser.name) || 'Customer',
          phone: cleanPhone,
          email: fbUser.email || (profile && profile.email) || '',
          provider: 'firebase',
          verifiedAt: new Date().toISOString(),
          isDemoVerified: false
        };
        if (profile && profile.savedLocation) {
          state.savedLocation = profile.savedLocation;
          state.customer.address = profile.savedLocation.fullAddress || state.customer.address;
          if (profile.savedLocation.landmark) state.selectedLandmark = profile.savedLocation.landmark;
        }
        mergeCloudOrders(cloudOrders);
        state.customer.name = state.authUser.name;
        if (cleanPhone) state.customer.phone = cleanPhone;
        persistState(false);
        renderAllInteractive();
      });
    });
  }

  function init() {
    el.headerLogo.innerHTML = ICONS.NAPNOW_LOGO_SVG;
    populateFormFromState();
    renderAllInteractive();
    bindEvents();
    syncFromFirebaseAuth();
    setInterval(function () {
      setCarouselSlide(state.carouselIdx + 1);
    }, 5000);
    if (window.location.hash === '#admin' || window.location.search.indexOf('admin=1') !== -1) {
      openAdminGate();
    }
  }

  init();
})();
