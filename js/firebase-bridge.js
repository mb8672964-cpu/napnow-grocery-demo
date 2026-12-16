/**
 * Optional Firebase Auth + Firestore Bridge for NapNow
 * Supports Email/Password, Google Sign-In, Phone OTP & Firestore persistence.
 * Loads Firebase Web SDK only when js/firebase-config.js has a real apiKey & appId.
 */
(function (global) {
  'use strict';

  const SDK_VERSION = '10.12.2';
  const SCRIPT_URLS = [
    'https://www.gstatic.com/firebasejs/' + SDK_VERSION + '/firebase-app-compat.js',
    'https://www.gstatic.com/firebasejs/' + SDK_VERSION + '/firebase-auth-compat.js',
    'https://www.gstatic.com/firebasejs/' + SDK_VERSION + '/firebase-firestore-compat.js'
  ];

  let initPromise = null;
  let authInst = null;
  let dbInst = null;
  let recaptchaVerifier = null;
  let pendingConfirmation = null;
  let recaptchaCounter = 0;

  function getConfig() {
    return global.NAPNOW_FIREBASE_CONFIG || {};
  }

  function isConfigured() {
    const cfg = getConfig();
    return Boolean(
      cfg &&
      typeof cfg.apiKey === 'string' && cfg.apiKey.trim().length > 8 &&
      typeof cfg.projectId === 'string' && cfg.projectId.trim().length > 2 &&
      typeof cfg.appId === 'string' && cfg.appId.trim().length > 5
    );
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      const existing = document.querySelector('script[src="' + src + '"]');
      if (existing) {
        if (existing.getAttribute('data-loaded') === '1') {
          resolve();
        } else {
          existing.addEventListener('load', resolve);
          existing.addEventListener('error', reject);
        }
        return;
      }
      const s = document.createElement('script');
      s.src = src;
      s.async = false;
      s.onload = function () {
        s.setAttribute('data-loaded', '1');
        resolve();
      };
      s.onerror = function () {
        reject(new Error('Failed to load Firebase SDK: ' + src));
      };
      document.head.appendChild(s);
    });
  }

  function init() {
    if (!isConfigured()) {
      return Promise.resolve({ ready: false, mode: 'demo' });
    }
    if (initPromise) return initPromise;

    initPromise = SCRIPT_URLS.reduce(function (chain, url) {
      return chain.then(function () { return loadScript(url); });
    }, Promise.resolve()).then(function () {
      const fb = global.firebase;
      if (!fb) throw new Error('Firebase SDK unavailable.');
      if (!fb.apps || fb.apps.length === 0) {
        fb.initializeApp(getConfig());
      }
      authInst = fb.auth();
      dbInst = fb.firestore();
      return { ready: true, mode: 'firebase', auth: authInst, db: dbInst };
    });

    return initPromise;
  }

  function onAuthChange(callback) {
    return init().then(function (ctx) {
      if (!ctx.ready || !ctx.auth) return function () {};
      return ctx.auth.onAuthStateChanged(callback);
    }).catch(function () {
      return function () {};
    });
  }

  function normalizeE164(phoneDigits) {
    const d = String(phoneDigits || '').replace(/\D/g, '').slice(-10);
    return '+91' + d;
  }

  function mountFreshRecaptchaHost(containerId) {
    const parent = document.getElementById(containerId);
    if (!parent) return containerId;
    if (recaptchaVerifier) {
      try { recaptchaVerifier.clear(); } catch (_) {}
      recaptchaVerifier = null;
    }
    parent.innerHTML = '';
    recaptchaCounter += 1;
    const slotId = containerId + '-slot-' + recaptchaCounter;
    const child = document.createElement('div');
    child.id = slotId;
    parent.appendChild(child);
    return slotId;
  }

  function sendPhoneOtp(phoneDigits, recaptchaContainerId) {
    return init().then(function (ctx) {
      if (!ctx.ready) throw new Error('Firebase is not configured yet.');
      const fb = global.firebase;
      const slotId = mountFreshRecaptchaHost(recaptchaContainerId);
      recaptchaVerifier = new fb.auth.RecaptchaVerifier(slotId, {
        size: 'invisible'
      });
      return ctx.auth.signInWithPhoneNumber(normalizeE164(phoneDigits), recaptchaVerifier);
    }).then(function (confirmationResult) {
      pendingConfirmation = confirmationResult;
      return { sent: true };
    });
  }

  function verifyPhoneOtp(code) {
    if (!pendingConfirmation) {
      return Promise.reject(new Error('Please request an OTP first.'));
    }
    return pendingConfirmation.confirm(String(code || '').trim()).then(function (cred) {
      pendingConfirmation = null;
      return cred.user;
    });
  }

  function signUpWithEmail(email, password, displayName) {
    return init().then(function (ctx) {
      if (!ctx.ready) throw new Error('Firebase is not configured yet.');
      return ctx.auth.createUserWithEmailAndPassword(String(email || '').trim(), password)
        .then(function (cred) {
          if (cred.user && displayName) {
            return cred.user.updateProfile({ displayName: displayName }).then(function () {
              return cred.user;
            });
          }
          return cred.user;
        });
    });
  }

  function signInWithEmail(email, password) {
    return init().then(function (ctx) {
      if (!ctx.ready) throw new Error('Firebase is not configured yet.');
      return ctx.auth.signInWithEmailAndPassword(String(email || '').trim(), password)
        .then(function (cred) { return cred.user; });
    });
  }

  function sendPasswordReset(email) {
    return init().then(function (ctx) {
      if (!ctx.ready) throw new Error('Firebase is not configured yet.');
      return ctx.auth.sendPasswordResetEmail(String(email || '').trim());
    });
  }

  function signInWithGoogle() {
    return init().then(function (ctx) {
      if (!ctx.ready) throw new Error('Firebase is not configured yet.');
      const provider = new global.firebase.auth.GoogleAuthProvider();
      return ctx.auth.signInWithPopup(provider);
    }).then(function (cred) {
      return cred.user;
    });
  }

  function saveUserProfile(uid, profile) {
    if (!uid) return Promise.resolve(false);
    return init().then(function (ctx) {
      if (!ctx.ready || !ctx.db) return false;
      return ctx.db.collection('users').doc(uid).set(
        Object.assign({}, profile, {
          updatedAt: global.firebase.firestore.FieldValue.serverTimestamp()
        }),
        { merge: true }
      ).then(function () { return true; });
    }).catch(function () { return false; });
  }

  function loadUserProfile(uid) {
    if (!uid) return Promise.resolve(null);
    return init().then(function (ctx) {
      if (!ctx.ready || !ctx.db) return null;
      return ctx.db.collection('users').doc(uid).get().then(function (doc) {
        return doc.exists ? doc.data() : null;
      });
    }).catch(function () { return null; });
  }

  function syncOrderToCloud(order) {
    if (!order || !order.orderId) return Promise.resolve(false);
    return init().then(function (ctx) {
      if (!ctx.ready || !ctx.db) return false;
      const uid = ctx.auth && ctx.auth.currentUser ? ctx.auth.currentUser.uid : (order.uid || 'guest');
      return ctx.db.collection('orders').doc(order.orderId).set(
        Object.assign({}, order, {
          uid: uid,
          syncedAt: global.firebase.firestore.FieldValue.serverTimestamp()
        }),
        { merge: true }
      ).then(function () { return true; });
    }).catch(function () { return false; });
  }

  function fetchOrdersForUser(uid) {
    if (!uid) return Promise.resolve([]);
    return init().then(function (ctx) {
      if (!ctx.ready || !ctx.db) return [];
      return ctx.db.collection('orders')
        .where('uid', '==', uid)
        .limit(30)
        .get()
        .then(function (snap) {
          const rows = [];
          snap.forEach(function (doc) { rows.push(doc.data()); });
          return rows;
        });
    }).catch(function () { return []; });
  }

  function signOut() {
    return init().then(function (ctx) {
      if (!ctx.ready || !ctx.auth) return;
      return ctx.auth.signOut();
    }).catch(function () {});
  }

  global.NapNowFirebase = {
    isConfigured: isConfigured,
    init: init,
    onAuthChange: onAuthChange,
    sendPhoneOtp: sendPhoneOtp,
    verifyPhoneOtp: verifyPhoneOtp,
    signUpWithEmail: signUpWithEmail,
    signInWithEmail: signInWithEmail,
    sendPasswordReset: sendPasswordReset,
    signInWithGoogle: signInWithGoogle,
    saveUserProfile: saveUserProfile,
    loadUserProfile: loadUserProfile,
    syncOrderToCloud: syncOrderToCloud,
    fetchOrdersForUser: fetchOrdersForUser,
    signOut: signOut
  };
})(window);
