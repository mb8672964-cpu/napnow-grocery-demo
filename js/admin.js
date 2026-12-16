/**
 * NapNow Dedicated Partner Dashboard Controller (admin.html)
 */
(function () {
  'use strict';

  const DATA = window.NapNowData;
  const ICONS = window.NapNowIcons;
  const S = window.NapNowStore;

  let storeState = S.loadPersistedState();
  S.syncTierFees(storeState.settings);

  const ui = {
    activeTab: 'orders',
    orderFilter: 'all',
    orderSearch: '',
    prodFilter: 'all',
    prodSearch: '',
    editingProdId: null,
    draftImage: '',
    posCart: {},
    posSearch: '',
    activeInvoiceOrder: null
  };

  let productMap = Object.create(null);

  function rebuildProductMap() {
    productMap = Object.create(null);
    storeState.products.forEach(function (p) {
      productMap[p.id] = p;
    });
  }
  rebuildProductMap();

  const el = {
    adminGateScreen: document.getElementById('adminGateScreen'),
    gateLogo: document.getElementById('gateLogo'),
    gateLoginForm: document.getElementById('gateLoginForm'),
    gatePassInput: document.getElementById('gatePassInput'),
    gateTogglePass: document.getElementById('gateTogglePass'),
    gateLoginErr: document.getElementById('gateLoginErr'),
    dashShell: document.getElementById('dashShell'),
    dashLogo: document.getElementById('dashLogo'),
    lockDashBtn: document.getElementById('lockDashBtn'),
    dashNavTabs: document.getElementById('dashNavTabs'),
    kpiGrid: document.getElementById('kpiGrid'),
    dashTabOrders: document.getElementById('dashTabOrders'),
    dashTabProducts: document.getElementById('dashTabProducts'),
    dashTabPos: document.getElementById('dashTabPos'),
    dashTabSettings: document.getElementById('dashTabSettings'),
    jumpToPosBtn: document.getElementById('jumpToPosBtn'),
    dashExportCsvBtn: document.getElementById('dashExportCsvBtn'),
    orderStatusFilters: document.getElementById('orderStatusFilters'),
    orderSearchInput: document.getElementById('orderSearchInput'),
    dashOrdersBody: document.getElementById('dashOrdersBody'),
    dashProdFormTitle: document.getElementById('dashProdFormTitle'),
    dashCancelEditBtn: document.getElementById('dashCancelEditBtn'),
    dashProductForm: document.getElementById('dashProductForm'),
    dashPhotoPreview: document.getElementById('dashPhotoPreview'),
    dashImageFile: document.getElementById('dashImageFile'),
    dashImageUrl: document.getElementById('dashImageUrl'),
    dashProdName: document.getElementById('dashProdName'),
    dashProdCat: document.getElementById('dashProdCat'),
    dashProdUnit: document.getElementById('dashProdUnit'),
    dashProdStatus: document.getElementById('dashProdStatus'),
    dashProdPrice: document.getElementById('dashProdPrice'),
    dashProdMrp: document.getElementById('dashProdMrp'),
    dashProdFit: document.getElementById('dashProdFit'),
    dashProdBadge: document.getElementById('dashProdBadge'),
    dashProdDesc: document.getElementById('dashProdDesc'),
    dashInvTotal: document.getElementById('dashInvTotal'),
    dashRestoreDefaultsBtn: document.getElementById('dashRestoreDefaultsBtn'),
    dashProdStatusFilters: document.getElementById('dashProdStatusFilters'),
    dashInvSearch: document.getElementById('dashInvSearch'),
    dashInvGrid: document.getElementById('dashInvGrid'),
    posSearchInput: document.getElementById('posSearchInput'),
    posProductGrid: document.getElementById('posProductGrid'),
    posClearBtn: document.getElementById('posClearBtn'),
    posCartList: document.getElementById('posCartList'),
    posOrderForm: document.getElementById('posOrderForm'),
    posName: document.getElementById('posName'),
    posPhone: document.getElementById('posPhone'),
    posLandmark: document.getElementById('posLandmark'),
    posAddress: document.getElementById('posAddress'),
    posTier: document.getElementById('posTier'),
    posPayment: document.getElementById('posPayment'),
    posSubtotal: document.getElementById('posSubtotal'),
    posDelivery: document.getElementById('posDelivery'),
    posTotal: document.getElementById('posTotal'),
    dashSettingsForm: document.getElementById('dashSettingsForm'),
    dashSetWa: document.getElementById('dashSetWa'),
    dashSetFreeMin: document.getElementById('dashSetFreeMin'),
    dashSetFee24: document.getElementById('dashSetFee24'),
    dashSetFee46: document.getElementById('dashSetFee46'),
    dashSetNewPass: document.getElementById('dashSetNewPass'),
    dashBackdrop: document.getElementById('dashBackdrop'),
    dashInvoiceModal: document.getElementById('dashInvoiceModal'),
    dashInvBadge: document.getElementById('dashInvBadge'),
    closeDashInvBtn: document.getElementById('closeDashInvBtn'),
    dashInvoiceSheet: document.getElementById('dashInvoiceSheet'),
    dashPrintSheetBtn: document.getElementById('dashPrintSheetBtn'),
    dashDownloadSlipBtn: document.getElementById('dashDownloadSlipBtn'),
    dashCopyWaBtn: document.getElementById('dashCopyWaBtn'),
    dashToastContainer: document.getElementById('dashToastContainer')
  };

  function showToast(msg) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    el.dashToastContainer.appendChild(t);
    setTimeout(function () { t.remove(); }, 2600);
  }

  function saveAndSync(warnOnFail) {
    const ok = S.savePersistedState(storeState);
    if (!ok && warnOnFail) {
      showToast('Storage nearly full — try using smaller photos.');
    }
  }

  function unlockDashboard() {
    S.safeWriteSession(S.ADMIN_SESSION_KEY, true);
    el.adminGateScreen.hidden = true;
    el.dashShell.hidden = false;
    renderDashboard();
  }

  function lockDashboard() {
    S.safeWriteSession(S.ADMIN_SESSION_KEY, false);
    el.dashShell.hidden = true;
    el.adminGateScreen.hidden = false;
    el.gatePassInput.value = '';
    el.gateLoginErr.textContent = '';
  }

  function switchTab(tab) {
    ui.activeTab = tab;
    Array.prototype.forEach.call(el.dashNavTabs.querySelectorAll('.dash-tab'), function (b) {
      b.classList.toggle('active', b.getAttribute('data-dash-tab') === tab);
    });
    el.dashTabOrders.hidden = tab !== 'orders';
    el.dashTabProducts.hidden = tab !== 'products';
    el.dashTabPos.hidden = tab !== 'pos';
    el.dashTabSettings.hidden = tab !== 'settings';
  }

  function renderKpis() {
    const orders = storeState.orders;
    const pendingCount = orders.filter(function (o) {
      return o.status === 'Confirmed' || o.status === 'Packing' || o.status === 'Out for Delivery';
    }).length;
    const deliveredCount = orders.filter(function (o) { return o.status === 'Delivered'; }).length;
    const revenue = orders
      .filter(function (o) { return o.status !== 'Cancelled'; })
      .reduce(function (sum, o) { return sum + (Number(o.grandTotal) || 0); }, 0);

    const liveCount = storeState.products.filter(function (p) { return p.status === 'live'; }).length;
    const soldOutCount = storeState.products.filter(function (p) { return p.status === 'sold_out'; }).length;
    const hiddenCount = storeState.products.filter(function (p) { return p.status === 'hidden'; }).length;

    el.kpiGrid.innerHTML =
      '<div class="kpi-card"><div class="kpi-label">Total Orders</div><div class="kpi-value">' + orders.length + '</div><div class="kpi-sub">All time in hub</div></div>' +
      '<div class="kpi-card"><div class="kpi-label">Pending Orders</div><div class="kpi-value" style="color:#d97706">' + pendingCount + '</div><div class="kpi-sub">Needs action / dispatch</div></div>' +
      '<div class="kpi-card"><div class="kpi-label">Delivered</div><div class="kpi-value" style="color:#0c831f">' + deliveredCount + '</div><div class="kpi-sub">Completed orders</div></div>' +
      '<div class="kpi-card"><div class="kpi-label">Order Revenue</div><div class="kpi-value">' + S.formatINR(revenue) + '</div><div class="kpi-sub">Excluding cancelled</div></div>' +
      '<div class="kpi-card"><div class="kpi-label">Live Catalogue</div><div class="kpi-value">' + liveCount + ' / ' + storeState.products.length + '</div><div class="kpi-sub">' + soldOutCount + ' Sold Out • ' + hiddenCount + ' Hidden</div></div>';
  }

  function getNextOrderStep(status) {
    if (status === 'Confirmed') return { next: 'Packing', label: 'Start Packing →' };
    if (status === 'Packing') return { next: 'Out for Delivery', label: 'Dispatch Rider →' };
    if (status === 'Out for Delivery') return { next: 'Delivered', label: 'Mark Delivered ✓' };
    return null;
  }

  function renderOrders() {
    const q = ui.orderSearch.trim().toLowerCase();
    const list = storeState.orders.filter(function (o) {
      if (ui.orderFilter === 'pending') {
        if (o.status !== 'Confirmed' && o.status !== 'Packing' && o.status !== 'Out for Delivery') return false;
      } else if (ui.orderFilter !== 'all' && o.status !== ui.orderFilter) {
        return false;
      }
      if (q) {
        const hay = (o.orderId + ' ' + o.customerName + ' ' + o.phone + ' ' + o.landmark).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    if (list.length === 0) {
      el.dashOrdersBody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#6b7280;padding:24px">No matching orders found.</td></tr>';
      return;
    }

    const statuses = ['Confirmed', 'Packing', 'Out for Delivery', 'Delivered', 'Cancelled'];
    el.dashOrdersBody.innerHTML = list.map(function (o) {
      const itemsText = o.items.map(function (it) { return it.name + ' ×' + it.qty; }).join(', ');
      const step = getNextOrderStep(o.status);
      const opts = statuses.map(function (st) {
        return '<option value="' + st + '"' + (o.status === st ? ' selected' : '') + '>' + st + '</option>';
      }).join('');

      return (
        '<tr>' +
          '<td><strong>#' + S.escapeHtml(o.orderId) + '</strong><br><small style="color:#6b7280">' + S.escapeHtml(o.createdAt) + '</small><br><small style="color:#2563eb">' + S.escapeHtml(o.source || 'Storefront') + '</small></td>' +
          '<td><strong>' + S.escapeHtml(o.customerName) + '</strong><br><small>' + S.escapeHtml(o.phone) + '</small></td>' +
          '<td>' + S.escapeHtml(o.landmark) + '<br><small style="color:#6b7280">' + S.escapeHtml(o.address) + '</small></td>' +
          '<td style="max-width:200px">' + S.escapeHtml(itemsText) + '</td>' +
          '<td><strong>' + S.formatINR(o.grandTotal) + '</strong><br><small style="color:#6b7280">' + S.escapeHtml(o.payment) + '</small></td>' +
          '<td>' +
            '<select class="order-status-select" data-dash-order-status="' + S.escapeHtml(o.orderId) + '">' + opts + '</select>' +
            (step ? '<br><button type="button" class="quick-next-btn" data-dash-advance="' + S.escapeHtml(o.orderId) + '" data-next-status="' + step.next + '">' + step.label + '</button>' : '') +
          '</td>' +
          '<td><button type="button" class="mini-btn" data-dash-invoice="' + S.escapeHtml(o.orderId) + '">📄 Sheet</button></td>' +
        '</tr>'
      );
    }).join('');
  }

  function renderProducts() {
    const q = ui.prodSearch.trim().toLowerCase();
    const list = storeState.products.filter(function (p) {
      if (ui.prodFilter !== 'all' && p.status !== ui.prodFilter) return false;
      if (q && (p.name + ' ' + p.category + ' ' + p.unit).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });

    el.dashInvTotal.textContent = storeState.products.length;
    el.dashInvGrid.innerHTML = list.map(function (p) {
      return (
        '<div class="dash-inv-card state-' + S.escapeHtml(p.status) + '">' +
          '<div class="dash-inv-top">' +
            S.renderProductImgHtml(p, '') +
            '<div class="admin-inv-info">' +
              '<div class="admin-inv-name">' + S.escapeHtml(p.name) + '</div>' +
              '<div class="admin-inv-meta">' + S.escapeHtml(p.category) + ' • ' + S.escapeHtml(p.unit) + '</div>' +
              '<div class="admin-inv-meta"><strong>' + S.formatINR(p.price) + '</strong> <span style="text-decoration:line-through">' + S.formatINR(p.mrp || p.price) + '</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="dash-status-pills">' +
            '<button type="button" class="status-toggle-btn' + (p.status === 'live' ? ' active-live' : '') + '" data-set-status="' + S.escapeHtml(p.id) + '" data-val="live">🟢 Live</button>' +
            '<button type="button" class="status-toggle-btn' + (p.status === 'sold_out' ? ' active-sold_out' : '') + '" data-set-status="' + S.escapeHtml(p.id) + '" data-val="sold_out">🔴 Sold Out</button>' +
            '<button type="button" class="status-toggle-btn' + (p.status === 'hidden' ? ' active-hidden' : '') + '" data-set-status="' + S.escapeHtml(p.id) + '" data-val="hidden">⚫ Hidden</button>' +
          '</div>' +
          '<div class="dash-inv-bottom">' +
            '<button type="button" class="mini-btn" data-dash-edit="' + S.escapeHtml(p.id) + '">✏️ Edit Details</button>' +
            '<button type="button" class="mini-btn danger" data-dash-del="' + S.escapeHtml(p.id) + '">🗑️ Delete</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  function renderPos() {
    const q = ui.posSearch.trim().toLowerCase();
    const liveItems = storeState.products.filter(function (p) {
      if (p.status !== 'live') return false;
      if (q && (p.name + ' ' + p.category).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });

    el.posProductGrid.innerHTML = liveItems.map(function (p) {
      const qty = ui.posCart[p.id] || 0;
      return (
        '<div class="pos-item-card">' +
          S.renderProductImgHtml(p, '') +
          '<div class="pos-item-name">' + S.escapeHtml(p.name) + '</div>' +
          '<div class="pos-item-foot">' +
            '<strong>' + S.formatINR(p.price) + '</strong>' +
            (qty > 0
              ? '<div class="qty-stepper" style="height:28px;min-width:72px"><button type="button" data-pos-qty="' + S.escapeHtml(p.id) + '" data-delta="-1">−</button><span>' + qty + '</span><button type="button" data-pos-qty="' + S.escapeHtml(p.id) + '" data-delta="1">+</button></div>'
              : '<button type="button" class="add-btn" style="height:28px;min-width:56px;font-size:12px" data-pos-qty="' + S.escapeHtml(p.id) + '" data-delta="1">+ Add</button>'
            ) +
          '</div>' +
        '</div>'
      );
    }).join('');

    const totals = S.computeCartTotals(ui.posCart, productMap, el.posTier.value, storeState.settings);
    if (totals.itemCount === 0) {
      el.posCartList.innerHTML = '<div style="text-align:center;color:#6b7280;padding:16px;font-size:12.5px;background:#f8fafc;border-radius:8px">Tap live products on the left to add items.</div>';
    } else {
      el.posCartList.innerHTML = totals.items.map(function (entry) {
        return (
          '<div class="pos-cart-row">' +
            '<span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + S.escapeHtml(entry.product.name) + ' × ' + entry.qty + '</span>' +
            '<strong>' + S.formatINR(entry.lineTotal) + '</strong>' +
          '</div>'
        );
      }).join('');
    }
    el.posSubtotal.textContent = S.formatINR(totals.subtotal);
    el.posDelivery.textContent = totals.deliveryFee === 0 ? 'FREE' : S.formatINR(totals.deliveryFee);
    el.posTotal.textContent = S.formatINR(totals.grandTotal);
  }

  function populateSettingsForm() {
    el.dashSetWa.value = storeState.settings.whatsappNumber;
    el.dashSetFreeMin.value = storeState.settings.freeDeliveryThreshold;
    el.dashSetFee24.value = storeState.settings.fee24;
    el.dashSetFee46.value = storeState.settings.fee46;
    el.dashSetNewPass.value = '';

    el.posLandmark.innerHTML = DATA.LANDMARKS.map(function (lm) {
      return '<option value="' + S.escapeHtml(lm.name) + '">' + S.escapeHtml(lm.name) + '</option>';
    }).join('');
  }

  function openInvoiceModal(order) {
    ui.activeInvoiceOrder = order;
    el.dashInvBadge.textContent = 'Order #' + order.orderId + ' • ' + order.status;
    el.dashInvoiceSheet.innerHTML =
      '<div class="inv-head">' +
        '<div class="inv-brand"><strong>NapNow — Express Grocery</strong><span>Campierganj & Nearby Areas • Helpline: 9235065272</span></div>' +
        '<div class="inv-meta"><span class="inv-badge">ORDER SHEET / INVOICE</span><strong>#' + S.escapeHtml(order.orderId) + '</strong><span>' + S.escapeHtml(order.createdAt) + '</span></div>' +
      '</div>' +
      '<div class="inv-customer-grid">' +
        '<div><small>DELIVER TO</small><strong>' + S.escapeHtml(order.customerName) + '</strong><div>Phone: ' + S.escapeHtml(order.phone) + '</div><div>' + S.escapeHtml(order.address) + '</div></div>' +
        '<div><small>DISPATCH DETAILS</small><div><strong>Area:</strong> ' + S.escapeHtml(order.landmark) + '</div><div><strong>Slot:</strong> ' + S.escapeHtml(order.slot) + '</div><div><strong>Payment:</strong> ' + S.escapeHtml(order.payment) + '</div></div>' +
      '</div>' +
      '<table class="inv-table"><thead><tr><th>#</th><th>Product</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead><tbody>' +
      order.items.map(function (it, i) {
        return '<tr><td>' + (i + 1) + '</td><td><strong>' + S.escapeHtml(it.name) + '</strong><br><small style="color:#6b7280">' + S.escapeHtml(it.unit) + '</small></td><td>' + it.qty + '</td><td>' + S.formatINR(it.price) + '</td><td>' + S.formatINR(it.price * it.qty) + '</td></tr>';
      }).join('') +
      '</tbody></table>' +
      '<div class="inv-totals">' +
        '<div><span>Items Subtotal</span><strong>' + S.formatINR(order.subtotal) + '</strong></div>' +
        '<div class="inv-save"><span>You Saved (MRP)</span><strong>-' + S.formatINR(order.savings) + '</strong></div>' +
        '<div><span>Delivery (' + S.escapeHtml(order.tierLabel) + ')</span><strong>' + (order.deliveryFee === 0 ? 'FREE' : S.formatINR(order.deliveryFee)) + '</strong></div>' +
        '<div class="inv-grand"><span>GRAND TOTAL</span><strong>' + S.formatINR(order.grandTotal) + '</strong></div>' +
      '</div>';

    el.dashBackdrop.hidden = false;
    el.dashInvoiceModal.hidden = false;
  }

  function closeInvoiceModal() {
    el.dashBackdrop.hidden = true;
    el.dashInvoiceModal.hidden = true;
  }

  function updatePhotoPreview(src) {
    ui.draftImage = src || '';
    if (src) {
      el.dashPhotoPreview.innerHTML = '<img src="' + S.escapeHtml(src) + '" alt="Preview" />';
    } else {
      el.dashPhotoPreview.innerHTML = '<span>No photo selected</span>';
    }
  }

  function resetProductForm() {
    ui.editingProdId = null;
    el.dashProdFormTitle.textContent = '➕ Upload / Add New Product';
    el.dashCancelEditBtn.hidden = true;
    el.dashProductForm.reset();
    updatePhotoPreview('');
  }

  function renderDashboard() {
    renderKpis();
    renderOrders();
    renderProducts();
    renderPos();
    populateSettingsForm();
  }

  function bindEvents() {
    el.gateTogglePass.addEventListener('click', function () {
      el.gatePassInput.type = el.gatePassInput.type === 'password' ? 'text' : 'password';
    });

    el.gateLoginForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (el.gatePassInput.value === storeState.adminPassword) {
        el.gateLoginErr.textContent = '';
        unlockDashboard();
        showToast('Welcome to NapNow Partner Dashboard!');
      } else {
        el.gateLoginErr.textContent = 'Incorrect password. Please try again.';
      }
    });

    el.lockDashBtn.addEventListener('click', lockDashboard);

    document.addEventListener('click', function (e) {
      const tabBtn = e.target.closest('[data-dash-tab]');
      if (tabBtn) {
        switchTab(tabBtn.getAttribute('data-dash-tab'));
        return;
      }

      const ordFilterBtn = e.target.closest('[data-order-filter]');
      if (ordFilterBtn) {
        ui.orderFilter = ordFilterBtn.getAttribute('data-order-filter');
        Array.prototype.forEach.call(el.orderStatusFilters.querySelectorAll('.chip'), function (c) {
          c.classList.toggle('active', c === ordFilterBtn);
        });
        renderOrders();
        return;
      }

      const prodFilterBtn = e.target.closest('[data-prod-filter]');
      if (prodFilterBtn) {
        ui.prodFilter = prodFilterBtn.getAttribute('data-prod-filter');
        Array.prototype.forEach.call(el.dashProdStatusFilters.querySelectorAll('.chip'), function (c) {
          c.classList.toggle('active', c === prodFilterBtn);
        });
        renderProducts();
        return;
      }

      const setStatusBtn = e.target.closest('[data-set-status]');
      if (setStatusBtn) {
        const pid = setStatusBtn.getAttribute('data-set-status');
        const val = setStatusBtn.getAttribute('data-val');
        const p = productMap[pid];
        if (p) {
          p.status = val;
          saveAndSync(false);
          renderKpis();
          renderProducts();
          renderPos();
          showToast(p.name + ' marked as ' + (val === 'live' ? 'Live' : val === 'sold_out' ? 'Sold Out' : 'Hidden'));
        }
        return;
      }

      const editBtn = e.target.closest('[data-dash-edit]');
      if (editBtn) {
        const p = productMap[editBtn.getAttribute('data-dash-edit')];
        if (!p) return;
        ui.editingProdId = p.id;
        el.dashProdFormTitle.textContent = '✏️ Editing: ' + p.name;
        el.dashCancelEditBtn.hidden = false;
        el.dashProdName.value = p.name;
        el.dashProdCat.value = p.category;
        el.dashProdUnit.value = p.unit;
        el.dashProdStatus.value = p.status || 'live';
        el.dashProdPrice.value = p.price;
        el.dashProdMrp.value = p.mrp || p.price;
        el.dashProdFit.value = p.fit || 'contain';
        el.dashProdBadge.value = p.badge || '';
        el.dashProdDesc.value = p.desc || '';
        el.dashImageUrl.value = (p.image && p.image.indexOf('data:') !== 0) ? p.image : '';
        updatePhotoPreview(p.image || '');
        el.dashProductForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }

      const delBtn = e.target.closest('[data-dash-del]');
      if (delBtn) {
        const pid = delBtn.getAttribute('data-dash-del');
        storeState.products = storeState.products.filter(function (p) { return p.id !== pid; });
        delete storeState.cart[pid];
        delete ui.posCart[pid];
        rebuildProductMap();
        saveAndSync(false);
        renderKpis();
        renderProducts();
        renderPos();
        showToast('Product deleted from catalogue.');
        return;
      }

      const advBtn = e.target.closest('[data-dash-advance]');
      if (advBtn) {
        const oid = advBtn.getAttribute('data-dash-advance');
        const nextStatus = advBtn.getAttribute('data-next-status');
        const o = storeState.orders.find(function (ord) { return ord.orderId === oid; });
        if (o && nextStatus) {
          o.status = nextStatus;
          saveAndSync(false);
          renderKpis();
          renderOrders();
          showToast('Order #' + oid + ' moved to ' + nextStatus);
        }
        return;
      }

      const invBtn = e.target.closest('[data-dash-invoice]');
      if (invBtn) {
        const oid = invBtn.getAttribute('data-dash-invoice');
        const o = storeState.orders.find(function (ord) { return ord.orderId === oid; });
        if (o) openInvoiceModal(o);
        return;
      }

      const posBtn = e.target.closest('[data-pos-qty]');
      if (posBtn) {
        const pid = posBtn.getAttribute('data-pos-qty');
        const delta = Number(posBtn.getAttribute('data-delta'));
        const next = (ui.posCart[pid] || 0) + delta;
        if (next <= 0) {
          delete ui.posCart[pid];
        } else {
          ui.posCart[pid] = next;
        }
        renderPos();
      }
    });

    el.dashOrdersBody.addEventListener('change', function (e) {
      if (e.target && e.target.hasAttribute('data-dash-order-status')) {
        const oid = e.target.getAttribute('data-dash-order-status');
        const o = storeState.orders.find(function (ord) { return ord.orderId === oid; });
        if (o) {
          o.status = e.target.value;
          saveAndSync(false);
          renderKpis();
          renderOrders();
          showToast('Order #' + oid + ' set to ' + o.status);
        }
      }
    });

    el.orderSearchInput.addEventListener('input', function () {
      ui.orderSearch = el.orderSearchInput.value;
      renderOrders();
    });

    el.dashInvSearch.addEventListener('input', function () {
      ui.prodSearch = el.dashInvSearch.value;
      renderProducts();
    });

    el.posSearchInput.addEventListener('input', function () {
      ui.posSearch = el.posSearchInput.value;
      renderPos();
    });

    el.jumpToPosBtn.addEventListener('click', function () { switchTab('pos'); });
    el.dashExportCsvBtn.addEventListener('click', function () {
      S.exportOrdersCsv(storeState.orders);
      showToast('Exported Orders CSV Sheet!');
    });

    el.dashImageFile.addEventListener('change', function () {
      const file = el.dashImageFile.files && el.dashImageFile.files[0];
      if (!file) return;
      S.compressImageFile(file, function (dataUrl) {
        el.dashImageUrl.value = '';
        updatePhotoPreview(dataUrl);
        showToast('Photo compressed & ready!');
      });
    });

    el.dashImageUrl.addEventListener('input', function () {
      updatePhotoPreview(el.dashImageUrl.value.trim());
    });

    el.dashCancelEditBtn.addEventListener('click', resetProductForm);

    el.dashProductForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const name = el.dashProdName.value.trim();
      const unit = el.dashProdUnit.value.trim();
      const price = Number(el.dashProdPrice.value);
      const mrp = Number(el.dashProdMrp.value) || price;
      if (!name || !unit || !price || price <= 0) {
        showToast('Enter product name, pack unit, and valid price.');
        return;
      }

      const imageSrc = ui.draftImage || el.dashImageUrl.value.trim() || ICONS.FALLBACK_PLACEHOLDER;
      if (ui.editingProdId && productMap[ui.editingProdId]) {
        const p = productMap[ui.editingProdId];
        p.name = name;
        p.category = el.dashProdCat.value;
        p.unit = unit;
        p.status = el.dashProdStatus.value;
        p.price = price;
        p.mrp = Math.max(price, mrp);
        p.fit = el.dashProdFit.value;
        p.badge = el.dashProdBadge.value.trim() || 'Fresh';
        p.desc = el.dashProdDesc.value.trim() || p.desc;
        p.image = imageSrc;
        showToast('Updated "' + name + '"!');
      } else {
        const newProd = S.normalizeProduct({
          id: 'custom-' + Date.now(),
          category: el.dashProdCat.value,
          name: name,
          unit: unit,
          status: el.dashProdStatus.value,
          price: price,
          mrp: Math.max(price, mrp),
          image: imageSrc,
          fit: el.dashProdFit.value,
          badge: el.dashProdBadge.value.trim() || 'New Arrival',
          tags: price <= 50 ? ['under50', 'fresh'] : ['fresh'],
          desc: el.dashProdDesc.value.trim() || 'Freshly uploaded item on NapNow.'
        }, storeState.products.length);
        storeState.products.unshift(newProd);
        showToast('Added "' + name + '" to storefront!');
      }

      rebuildProductMap();
      saveAndSync(true);
      resetProductForm();
      renderKpis();
      renderProducts();
      renderPos();
    });

    el.dashRestoreDefaultsBtn.addEventListener('click', function () {
      storeState.products = S.cloneDefaults(DATA.PRODUCTS).map(S.normalizeProduct);
      rebuildProductMap();
      saveAndSync(false);
      renderKpis();
      renderProducts();
      renderPos();
      showToast('Restored default 28 products!');
    });

    el.posClearBtn.addEventListener('click', function () {
      ui.posCart = {};
      renderPos();
    });

    el.posTier.addEventListener('change', renderPos);

    el.posOrderForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const totals = S.computeCartTotals(ui.posCart, productMap, el.posTier.value, storeState.settings);
      if (totals.itemCount === 0) {
        showToast('Select at least one live product.');
        return;
      }
      const name = el.posName.value.trim();
      const phone = el.posPhone.value.trim();
      const address = el.posAddress.value.trim();
      if (name.length < 2 || phone.replace(/\D/g, '').length < 10 || address.length < 4) {
        showToast('Enter valid customer name, 10-digit phone & address.');
        return;
      }

      const order = S.buildOrderObject({
        customerName: name,
        phone: phone,
        landmark: el.posLandmark.value,
        address: address,
        addressType: 'Home',
        slot: 'Express (30–60 Mins)',
        payment: el.posPayment.value,
        totals: totals,
        status: 'Confirmed',
        source: 'Dashboard POS'
      });

      storeState.orders.unshift(order);
      ui.posCart = {};
      el.posOrderForm.reset();
      saveAndSync(false);
      renderKpis();
      renderOrders();
      renderPos();
      openInvoiceModal(order);
      showToast('Order #' + order.orderId + ' placed from Dashboard!');
    });

    el.dashSettingsForm.addEventListener('submit', function (e) {
      e.preventDefault();
      storeState.settings.whatsappNumber = el.dashSetWa.value.replace(/\D/g, '') || DATA.STORE_CONFIG.whatsappNumber;
      storeState.settings.freeDeliveryThreshold = Math.max(0, Number(el.dashSetFreeMin.value) || 0);
      storeState.settings.fee24 = Math.max(0, Number(el.dashSetFee24.value) || 0);
      storeState.settings.fee46 = Math.max(0, Number(el.dashSetFee46.value) || 0);

      const newPass = el.dashSetNewPass.value.trim();
      if (newPass.length >= 4) {
        storeState.adminPassword = newPass;
        el.dashSetNewPass.value = '';
        showToast('Settings & new password saved!');
      } else {
        showToast('Store settings saved!');
      }
      S.syncTierFees(storeState.settings);
      saveAndSync(false);
      renderPos();
    });

    el.closeDashInvBtn.addEventListener('click', closeInvoiceModal);
    el.dashBackdrop.addEventListener('click', closeInvoiceModal);
    el.dashPrintSheetBtn.addEventListener('click', function () {
      try { window.print(); } catch (_) { showToast('Use Download Slip button.'); }
    });
    el.dashDownloadSlipBtn.addEventListener('click', function () {
      if (!ui.activeInvoiceOrder) return;
      S.downloadFile('NapNow-Order-' + ui.activeInvoiceOrder.orderId + '.html', S.buildOrderSlipHtml(ui.activeInvoiceOrder), 'text/html;charset=utf-8');
      showToast('Downloaded Order Sheet #' + ui.activeInvoiceOrder.orderId);
    });
    el.dashCopyWaBtn.addEventListener('click', function () {
      if (!ui.activeInvoiceOrder) return;
      const msg = S.buildWhatsAppMessage(ui.activeInvoiceOrder);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(msg).then(function () { showToast('Copied WhatsApp order text!'); });
      }
    });

    // Cross-tab live sync
    S.subscribeToSync(function (fresh) {
      storeState = fresh;
      S.syncTierFees(storeState.settings);
      rebuildProductMap();
      if (!el.dashShell.hidden) {
        renderDashboard();
        showToast('Synced latest updates from storefront!');
      }
    });
  }

  function init() {
    el.gateLogo.innerHTML = ICONS.NAPNOW_LOGO_SVG;
    el.dashLogo.innerHTML = ICONS.NAPNOW_LOGO_SVG;
    bindEvents();
    if (S.safeReadSession(S.ADMIN_SESSION_KEY)) {
      unlockDashboard();
    }
  }

  init();
})();
