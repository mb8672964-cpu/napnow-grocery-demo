/**
 * Shared NapNow Store Engine (used by both Storefront index.html & Dashboard admin.html)
 */
(function (global) {
  'use strict';

  const DATA = global.NapNowData;
  const ICONS = global.NapNowIcons;

  const STORAGE_KEY = 'napnow_demo_state_v2';
  const ADMIN_SESSION_KEY = 'napnow_admin_unlocked_session';
  const memoryStore = {};

  function safeReadStorage(key) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return memoryStore[key] || null;
    }
  }

  function safeWriteStorage(key, value) {
    memoryStore[key] = value;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (_) {
      return false;
    }
  }

  function safeReadSession(key) {
    try {
      return window.sessionStorage.getItem(key) === '1';
    } catch (_) {
      return Boolean(memoryStore[key]);
    }
  }

  function safeWriteSession(key, val) {
    memoryStore[key] = val;
    try {
      if (val) {
        window.sessionStorage.setItem(key, '1');
      } else {
        window.sessionStorage.removeItem(key);
      }
    } catch (_) {}
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeIndianPhone(raw) {
    let digits = String(raw || '').replace(/\D/g, '');
    if (digits.length === 12 && digits.indexOf('91') === 0) {
      digits = digits.slice(2);
    } else if (digits.length === 11 && digits.indexOf('0') === 0) {
      digits = digits.slice(1);
    }
    return digits;
  }

  function isValidIndianMobile(raw) {
    const digits = normalizeIndianPhone(raw);
    return /^[6-9]\d{9}$/.test(digits) && !/^(\d)\1{9}$/.test(digits);
  }

  function formatINR(amount) {
    return '₹' + Math.round(Number(amount) || 0).toLocaleString('en-IN');
  }

  function cloneDefaults(list) {
    return JSON.parse(JSON.stringify(list));
  }

  function normalizeProduct(p, idx) {
    const rating = p.rating || (4.3 + ((idx || 0) % 6) * 0.1).toFixed(1);
    const reviews = p.reviews || 45 + ((idx || 0) * 19) % 210;
    const status = (p.status === 'sold_out' || p.status === 'hidden' || p.status === 'live') ? p.status : 'live';
    return Object.assign({}, p, {
      status: status,
      rating: rating,
      reviews: reviews
    });
  }

  function loadPersistedState() {
    const saved = safeReadStorage(STORAGE_KEY) || {};
    const rawProducts = Array.isArray(saved.products) && saved.products.length > 0
      ? saved.products
      : cloneDefaults(DATA.PRODUCTS);
    const products = rawProducts.map(normalizeProduct);

    const orders = Array.isArray(saved.orders) && saved.orders.length > 0
      ? saved.orders
      : cloneDefaults(DATA.SEED_ORDERS);

    const settings = Object.assign({
      whatsappNumber: DATA.STORE_CONFIG.whatsappNumber,
      freeDeliveryThreshold: DATA.STORE_CONFIG.freeDeliveryThreshold,
      fee24: 15,
      fee46: 20
    }, saved.settings || {});

    return {
      products: products,
      orders: orders,
      settings: settings,
      adminPassword: saved.adminPassword || DATA.STORE_CONFIG.defaultAdminPassword,
      cart: saved.cart && typeof saved.cart === 'object' ? saved.cart : {},
      selectedTier: saved.selectedTier || 'zone_2_4',
      selectedLandmark: saved.selectedLandmark || DATA.LANDMARKS[0].name,
      customer: Object.assign({
        name: '',
        phone: '',
        address: '',
        addressType: 'Home',
        slot: 'Express (30–60 Mins)',
        payment: 'UPI on Delivery (GPay / PhonePe / Paytm)'
      }, saved.customer || {}),
      authUser: saved.authUser || null,
      savedLocation: saved.savedLocation || null
    };
  }

  function savePersistedState(stateObj) {
    const prev = safeReadStorage(STORAGE_KEY) || {};
    return safeWriteStorage(STORAGE_KEY, {
      products: stateObj.products,
      orders: stateObj.orders,
      settings: stateObj.settings,
      adminPassword: stateObj.adminPassword,
      cart: stateObj.cart,
      selectedTier: stateObj.selectedTier,
      selectedLandmark: stateObj.selectedLandmark,
      customer: stateObj.customer,
      authUser: stateObj.authUser !== undefined ? stateObj.authUser : (prev.authUser || null),
      savedLocation: stateObj.savedLocation !== undefined ? stateObj.savedLocation : (prev.savedLocation || null)
    });
  }

  function syncTierFees(settings) {
    DATA.DELIVERY_TIERS.forEach(function (t) {
      if (t.id === 'zone_2_4') {
        t.fee = Number(settings.fee24) || 0;
        t.shortLabel = '2 – 4 KM • ' + formatINR(t.fee);
        t.badge = formatINR(t.fee);
      } else if (t.id === 'zone_4_6') {
        t.fee = Number(settings.fee46) || 0;
        t.shortLabel = '4 – 6 KM • ' + formatINR(t.fee);
        t.badge = formatINR(t.fee);
      }
    });
  }

  function getTier(tierId) {
    return DATA.DELIVERY_TIERS.find(function (t) { return t.id === tierId; }) || DATA.DELIVERY_TIERS[1];
  }

  function computeCartTotals(cart, productMap, tierId, settings) {
    let subtotal = 0;
    let mrpTotal = 0;
    let itemCount = 0;
    const items = [];

    Object.keys(cart || {}).forEach(function (id) {
      const qty = cart[id];
      const product = productMap[id];
      if (!product || qty <= 0 || product.status !== 'live') return;
      const lineTotal = product.price * qty;
      const lineMrp = (product.mrp || product.price) * qty;
      subtotal += lineTotal;
      mrpTotal += lineMrp;
      itemCount += qty;
      items.push({ product: product, qty: qty, lineTotal: lineTotal });
    });

    const tier = getTier(tierId);
    const minFree = Number(settings.freeDeliveryThreshold) || 0;
    const unlockedByAmount = subtotal >= minFree;
    let deliveryFee = 0;

    if (itemCount > 0) {
      if (tier.id === 'launch' || unlockedByAmount) {
        deliveryFee = 0;
      } else {
        deliveryFee = tier.fee;
      }
    }

    return {
      items: items,
      itemCount: itemCount,
      subtotal: subtotal,
      mrpTotal: mrpTotal,
      savings: Math.max(0, mrpTotal - subtotal),
      deliveryFee: deliveryFee,
      grandTotal: subtotal + deliveryFee,
      tier: tier,
      unlockedByAmount: unlockedByAmount,
      amountRemaining: Math.max(0, minFree - subtotal)
    };
  }

  function buildOrderObject(params) {
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) +
      ', ' + now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

    const uniqueSuffix = Date.now().toString().slice(-4) + (10 + Math.floor(Math.random() * 89));

    return {
      orderId: 'NN-' + uniqueSuffix,
      createdAt: dateStr,
      customerName: params.customerName,
      phone: params.phone,
      landmark: params.landmark,
      address: params.address,
      addressType: params.addressType || 'Home',
      slot: params.slot || 'Express (30–60 Mins)',
      payment: params.payment || 'Cash on Delivery (COD)',
      tierLabel: params.totals.tier.shortLabel,
      items: params.totals.items.map(function (entry) {
        return {
          id: entry.product.id,
          name: entry.product.name,
          unit: entry.product.unit,
          qty: entry.qty,
          price: entry.product.price
        };
      }),
      subtotal: params.totals.subtotal,
      savings: params.totals.savings,
      deliveryFee: params.totals.deliveryFee,
      grandTotal: params.totals.grandTotal,
      status: params.status || 'Confirmed',
      source: params.source || 'Storefront'
    };
  }

  function buildWhatsAppMessage(order) {
    const lines = [];
    lines.push('🛒 *NEW NAPNOW ORDER* (#' + order.orderId + ')');
    lines.push('━━━━━━━━━━━━━━━━━━━━');
    lines.push('👤 *Name:* ' + order.customerName + ' (' + (order.addressType || 'Home') + ')');
    lines.push('📱 *Phone:* ' + order.phone);
    lines.push('📍 *Area:* ' + order.landmark);
    lines.push('🏠 *Delivery Location:* ' + order.address);
    lines.push('⏰ *Slot:* ' + order.slot);
    lines.push('💳 *Payment:* ' + order.payment);
    lines.push('');
    lines.push('📦 *Order Items:*');
    order.items.forEach(function (item, idx) {
      lines.push((idx + 1) + '. ' + item.name + ' (' + item.unit + ') × ' + item.qty + ' = ' + formatINR(item.price * item.qty));
    });
    lines.push('');
    lines.push('🧾 *Bill Summary:*');
    lines.push('• Items Total: ' + formatINR(order.subtotal));
    lines.push('• Product Savings: -' + formatINR(order.savings));
    lines.push('• Delivery (' + order.tierLabel + '): ' + (order.deliveryFee === 0 ? 'FREE' : formatINR(order.deliveryFee)));
    lines.push('*Total Payable: ' + formatINR(order.grandTotal) + '*');
    return lines.join('\n');
  }

  function buildOrderSlipHtml(order) {
    return '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>NapNow Order #' +
      escapeHtml(order.orderId) + '</title><style>body{font-family:Arial,sans-serif;padding:24px;max-width:680px;margin:auto;color:#111}' +
      'h1{margin:0 0 4px;font-size:20px}table{width:100%;border-collapse:collapse;margin:16px 0}th,td{border:1px solid #ddd;padding:8px;text-align:left;font-size:13px}' +
      'th{background:#f3f4f6}.right{text-align:right}.tot{font-size:16px;font-weight:700}.badge{display:inline-block;padding:3px 8px;background:#111214;color:#facc15;border-radius:4px;font-size:11px;font-weight:700}</style></head><body>' +
      '<span class="badge">NAPNOW ORDER SHEET / INVOICE</span>' +
      '<h1>Order #' + escapeHtml(order.orderId) + ' (' + escapeHtml(order.status) + ')</h1>' +
      '<p>Date: ' + escapeHtml(order.createdAt) + ' | Campierganj Hub • Helpline: 9235065272</p>' +
      '<p><strong>Customer:</strong> ' + escapeHtml(order.customerName) + ' (' + escapeHtml(order.phone) + ')<br>' +
      '<strong>Address:</strong> ' + escapeHtml(order.address) + ', ' + escapeHtml(order.landmark) + '<br>' +
      '<strong>Slot:</strong> ' + escapeHtml(order.slot) + ' | <strong>Payment:</strong> ' + escapeHtml(order.payment) + '</p>' +
      '<table><thead><tr><th>#</th><th>Item</th><th class="right">Qty</th><th class="right">Rate</th><th class="right">Total</th></tr></thead><tbody>' +
      order.items.map(function (it, i) {
        return '<tr><td>' + (i + 1) + '</td><td>' + escapeHtml(it.name) + ' (' + escapeHtml(it.unit) + ')</td><td class="right">' +
          it.qty + '</td><td class="right">' + formatINR(it.price) + '</td><td class="right">' + formatINR(it.price * it.qty) + '</td></tr>';
      }).join('') +
      '</tbody></table>' +
      '<p class="right">Items Subtotal: ' + formatINR(order.subtotal) + '<br>Savings: -' + formatINR(order.savings) + '<br>Delivery (' + escapeHtml(order.tierLabel) + '): ' +
      (order.deliveryFee === 0 ? 'FREE' : formatINR(order.deliveryFee)) + '<br><span class="tot">Grand Total: ' + formatINR(order.grandTotal) + '</span></p>' +
      '</body></html>';
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function exportOrdersCsv(orders) {
    const header = ['Order ID', 'Date Time', 'Source', 'Customer Name', 'Phone', 'Area', 'Address', 'Slot', 'Payment', 'Items', 'Subtotal', 'Savings', 'Delivery Fee', 'Grand Total', 'Status'];
    const csvEscape = function (v) {
      return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    };
    const rows = [header.map(csvEscape).join(',')];
    orders.forEach(function (o) {
      const itemsText = o.items.map(function (it) { return it.name + ' (' + it.unit + ') x' + it.qty; }).join(' | ');
      rows.push([
        o.orderId, o.createdAt, o.source || 'Storefront', o.customerName, o.phone, o.landmark, o.address,
        o.slot, o.payment, itemsText, o.subtotal, o.savings, o.deliveryFee, o.grandTotal, o.status
      ].map(csvEscape).join(','));
    });
    downloadFile('NapNow-Orders-Sheet.csv', rows.join('\n'), 'text/csv;charset=utf-8');
  }

  function compressImageFile(file, callback) {
    const reader = new FileReader();
    reader.onload = function (ev) {
      const img = new Image();
      img.onload = function () {
        const maxW = 480;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        callback(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = function () {
        callback(ev.target.result);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function renderProductImgHtml(product, className) {
    const fitClass = product.fit === 'cover' ? 'fit-cover' : 'fit-contain';
    const src = product.image || ICONS.FALLBACK_PLACEHOLDER;
    return (
      '<img src="' + escapeHtml(src) + '" alt="' + escapeHtml(product.name) +
      '" class="' + className + ' ' + fitClass + '" loading="lazy" ' +
      'onerror="this.onerror=null;this.src=\'' + ICONS.FALLBACK_PLACEHOLDER + '\';" />'
    );
  }

  const HUB_COORDS = {
    lat: 26.9987251,
    lon: 83.2789658,
    label: 'Campierganj Hub'
  };

  function calcDistanceKm(lat1, lon1, lat2, lon2) {
    const toRad = function (d) { return (d * Math.PI) / 180; };
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  }

  function buildLocationPayload(lat, lon, distKm, areaLabel, city, stateName, pincode, fullAddress) {
    return {
      lat: lat,
      lon: lon,
      distanceKm: distKm,
      isLocalZone: distKm <= 6,
      suggestedTier: distKm <= 4 ? 'zone_2_4' : 'zone_4_6',
      areaLabel: areaLabel,
      city: city || '',
      stateName: stateName || '',
      pincode: pincode || '',
      fullAddress: fullAddress
    };
  }

  function reverseGeocodeFallback(lat, lon, distKm, fallbackLabel) {
    const bdcUrl = 'https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=' +
      encodeURIComponent(lat) + '&longitude=' + encodeURIComponent(lon) + '&localityLanguage=en';
    return fetch(bdcUrl)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data) {
          return buildLocationPayload(lat, lon, distKm, fallbackLabel, '', '', '', fallbackLabel);
        }
        const area = data.locality || data.city || data.principalSubdivision || fallbackLabel;
        const city = data.city || data.principalSubdivision || '';
        const stateName = data.principalSubdivision || '';
        const pincode = data.postcode || '';
        const fullParts = [data.locality, data.city, data.principalSubdivision, data.postcode, data.countryName]
          .filter(function (v, i, arr) { return v && arr.indexOf(v) === i; });
        return buildLocationPayload(
          lat,
          lon,
          distKm,
          area,
          city,
          stateName,
          pincode,
          fullParts.join(', ') || fallbackLabel
        );
      })
      .catch(function () {
        return buildLocationPayload(lat, lon, distKm, fallbackLabel, '', '', '', fallbackLabel);
      });
  }

  function resolveReverseGeocode(lat, lon, onSuccess) {
    const distKm = Math.round(calcDistanceKm(HUB_COORDS.lat, HUB_COORDS.lon, lat, lon) * 10) / 10;
    const fallbackLabel = 'Live GPS (' + lat.toFixed(4) + ', ' + lon.toFixed(4) + ')';

    if (typeof fetch !== 'function') {
      onSuccess(buildLocationPayload(lat, lon, distKm, fallbackLabel, '', '', '', fallbackLabel));
      return;
    }

    const url = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=' +
      encodeURIComponent(lat) + '&lon=' + encodeURIComponent(lon);

    fetch(url, { headers: { Accept: 'application/json' } })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        const addr = (data && data.address) || {};
        const locality = addr.neighbourhood || addr.suburb || addr.road || addr.village || addr.town || addr.city;
        const city = addr.city || addr.town || addr.state_district || addr.county || '';
        const stateName = addr.state || '';
        const pincode = addr.postcode || '';

        if (!locality && (!data || !data.display_name)) {
          return reverseGeocodeFallback(lat, lon, distKm, fallbackLabel);
        }

        const shortArea = locality || city || fallbackLabel;
        const conciseParts = [locality, city && city !== locality ? city : '', stateName, pincode]
          .filter(Boolean);
        const fullAddress = (data && data.display_name)
          ? data.display_name
          : conciseParts.join(', ') || fallbackLabel;

        return buildLocationPayload(lat, lon, distKm, shortArea, city, stateName, pincode, fullAddress);
      })
      .catch(function () {
        return reverseGeocodeFallback(lat, lon, distKm, fallbackLabel);
      })
      .then(onSuccess);
  }

  function detectLiveLocation(onSuccess, onError) {
    if (!navigator.geolocation) {
      onError('GPS location is not supported on this browser.');
      return;
    }

    function handleFailure(err) {
      if (err && err.code === 1) {
        onError('Location permission denied. Allow GPS in browser settings or enter address manually.');
      } else {
        onError('Could not fetch live GPS location. Turn on device Location / GPS and try again.');
      }
    }

    navigator.geolocation.getCurrentPosition(
      function (pos) {
        resolveReverseGeocode(pos.coords.latitude, pos.coords.longitude, onSuccess);
      },
      function (err) {
        if (err && err.code === 1) {
          handleFailure(err);
          return;
        }
        // Fallback to network/coarse location if high-accuracy GPS times out indoors
        navigator.geolocation.getCurrentPosition(
          function (pos2) {
            resolveReverseGeocode(pos2.coords.latitude, pos2.coords.longitude, onSuccess);
          },
          handleFailure,
          { enableHighAccuracy: false, timeout: 10000, maximumAge: 180000 }
        );
      },
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 }
    );
  }

  function subscribeToSync(callback) {
    window.addEventListener('storage', function (e) {
      if (e.key === STORAGE_KEY) {
        callback(loadPersistedState());
      }
    });
  }

  global.NapNowStore = {
    HUB_COORDS: HUB_COORDS,
    STORAGE_KEY: STORAGE_KEY,
    ADMIN_SESSION_KEY: ADMIN_SESSION_KEY,
    safeReadSession: safeReadSession,
    safeWriteSession: safeWriteSession,
    escapeHtml: escapeHtml,
    normalizeIndianPhone: normalizeIndianPhone,
    isValidIndianMobile: isValidIndianMobile,
    formatINR: formatINR,
    cloneDefaults: cloneDefaults,
    normalizeProduct: normalizeProduct,
    loadPersistedState: loadPersistedState,
    savePersistedState: savePersistedState,
    syncTierFees: syncTierFees,
    getTier: getTier,
    computeCartTotals: computeCartTotals,
    buildOrderObject: buildOrderObject,
    buildWhatsAppMessage: buildWhatsAppMessage,
    buildOrderSlipHtml: buildOrderSlipHtml,
    downloadFile: downloadFile,
    exportOrdersCsv: exportOrdersCsv,
    compressImageFile: compressImageFile,
    renderProductImgHtml: renderProductImgHtml,
    calcDistanceKm: calcDistanceKm,
    detectLiveLocation: detectLiveLocation,
    subscribeToSync: subscribeToSync
  };
})(window);
