/**
 * Firebase Auth + Firestore Bridge for NapNow (napnow-c79fd)
 * Supports Email/Password, Google Sign-In, Phone OTP & Firestore persistence.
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
  let redirectUserResult = null;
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

  function wrapAuthError(err) {
    const code = (err && err.code) || '';
    const host = (global.location && global.location.hostname) || 'current domain';
    let msg = (err && err.message) || 'Firebase authentication failed.';

    if (code === 'auth/unauthorized-domain') {
      msg = 'Domain "' + host + '" is not allowed in Firebase Console -> Authentication -> Settings -> Authorized domains.';
    } else if (code === 'auth/operation-not-allowed') {
      msg = 'This provider is disabled in Firebase Console -> Authentication -> Sign-in method (project napnow-c79fd).';
    } else if (code === 'auth/billing-not-enabled') {
      msg = 'Real SMS OTP requires Firebase Blaze (Pay-as-you-go) plan. For free testing on Spark plan, add a Test Phone Number inside Phone Sign-in settings.';
    } else if (code === 'auth/invalid-app-credential' || code === 'auth/captcha-check-failed') {
      msg = 'reCAPTCHA check failed (' + code + '). Reload page and verify "' + host + '" is in Authorized domains.';
    } else if (code === 'auth/too-many-requests') {
      msg = 'Too many OTP attempts from this device/number. Wait a few minutes or test with a Firebase Test Phone Number.';
    } else if (code === 'auth/invalid-phone-number') {
      msg = 'Invalid phone format. Check the 10-digit Indian mobile number (+91).';
    } else if (code === 'auth/invalid-verification-code') {
      msg = 'Incorrect OTP code. Please check the SMS and try again.';
    } else if (code === 'auth/code-expired') {
      msg = 'OTP expired. Tap Resend code.';
    } else if (code === 'auth/email-already-in-use') {
      msg = 'This email already has an account. Switch to "Sign In".';
    } else if (code === 'auth/wrong-password' || code === 'auth/invalid-credential' || code === 'auth/user-not-found') {
      msg = 'Incorrect email or password.';
    } else if (code === 'auth/weak-password') {
      msg = 'Password should be at least 6 characters.';
    } else if (code === 'auth/popup-blocked') {
      msg = 'Browser blocked the Google Sign-In popup. Allow popups in browser settings and try again.';
    } else if (code === 'auth/popup-closed-by-user') {
      msg = 'Google Sign-In popup was closed before finishing.';
    } else if (code === 'auth/network-request-failed') {
      msg = 'Network error connecting to Firebase. Check mobile data/Wi-Fi and retry.';
    }

    const wrapped = new Error(msg);
    wrapped.code = code;
    wrapped.rawMessage = (err && err.message) || '';
    return wrapped;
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
    if (authInst && dbInst) {
      return Promise.resolve({ ready: true, mode: 'firebase', auth: authInst, db: dbInst, redirectUser: redirectUserResult });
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
      authInst.useDeviceLanguage();
      return authInst.getRedirectResult().catch(function () { return null; }).then(function (res) {
        redirectUserResult = res && res.user ? res.user : null;
        return { ready: true, mode: 'firebase', auth: authInst, db: dbInst, redirectUser: redirectUserResult };
      });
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
    }).catch(function (err) {
      throw wrapAuthError(err);
    });
  }

  function verifyPhoneOtp(code) {
    if (!pendingConfirmation) {
      return Promise.reject(new Error('Please request an OTP first.'));
    }
    return pendingConfirmation.confirm(String(code || '').trim()).then(function (cred) {
      pendingConfirmation = null;
      return cred.user;
    }).catch(function (err) {
      throw wrapAuthError(err);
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
    }).catch(function (err) {
      throw wrapAuthError(err);
    });
  }

  function signInWithEmail(email, password) {
    return init().then(function (ctx) {
      if (!ctx.ready) throw new Error('Firebase is not configured yet.');
      return ctx.auth.signInWithEmailAndPassword(String(email || '').trim(), password)
        .then(function (cred) { return cred.user; });
    }).catch(function (err) {
      throw wrapAuthError(err);
    });
  }

  function sendPasswordReset(email) {
    return init().then(function (ctx) {
      if (!ctx.ready) throw new Error('Firebase is not configured yet.');
      return ctx.auth.sendPasswordResetEmail(String(email || '').trim());
    }).catch(function (err) {
      throw wrapAuthError(err);
    });
  }

  function executeGoogleAuth(ctx) {
    const provider = new global.firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    return ctx.auth.signInWithPopup(provider).catch(function (err) {
      if (err && (err.code === 'auth/popup-blocked' || err.code === 'auth/operation-not-supported-in-this-environment')) {
        return ctx.auth.signInWithRedirect(provider).then(function () { return null; });
      }
      throw err;
    }).then(function (cred) {
      return cred ? cred.user : null;
    });
  }

  function signInWithGoogle() {
    // Keep synchronous user-gesture when authInst is already preloaded (critical for iOS Safari / Android Chrome popups)
    if (authInst && dbInst && global.firebase) {
      return executeGoogleAuth({ ready: true, auth: authInst, db: dbInst }).catch(function (err) {
        throw wrapAuthError(err);
      });
    }
    return init().then(function (ctx) {
      if (!ctx.ready) throw new Error('Firebase is not configured yet.');
      return executeGoogleAuth(ctx);
    }).catch(function (err) {
      throw wrapAuthError(err);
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
      if (!ctx.ready || !ctx.db || !ctx.auth || !ctx.auth.currentUser) return false;
      return ctx.db.collection('orders').doc(order.orderId).set(
        Object.assign({}, order, {
          uid: ctx.auth.currentUser.uid,
          syncedAt: global.firebase.firestore.FieldValue.serverTimestamp()
        })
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
