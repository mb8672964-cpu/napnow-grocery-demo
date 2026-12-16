/**
 * Dedicated Flipkart-Style Login & Signup Controller (login.html)
 * Connects Phone OTP, Email/Password & Google Sign-In via Firebase (napnow-c79fd).
 */
(function () {
  'use strict';

  const ICONS = window.NapNowIcons;
  const S = window.NapNowStore;
  const FB = window.NapNowFirebase || { isConfigured: function () { return false; } };

  const params = new URLSearchParams(window.location.search);
  const nextDest = params.get('next') || 'home';

  const persisted = S.loadPersistedState();
  const state = {
    mode: 'phone',
    emailMode: 'signin',
    pendingPhone: '',
    authCompleting: false,
    resendSeconds: 0,
    resendInterval: null
  };

  const el = {
    authLogoSlot: document.getElementById('authLogoSlot'),
    heroTitle: document.getElementById('heroTitle'),
    heroSub: document.getElementById('heroSub'),
    checkoutPromptBanner: document.getElementById('checkoutPromptBanner'),
    authAlertBox: document.getElementById('authAlertBox'),
    authAlertTitle: document.getElementById('authAlertTitle'),
    authAlertMsg: document.getElementById('authAlertMsg'),
    phoneEntryForm: document.getElementById('phoneEntryForm'),
    phoneFieldWrap: document.getElementById('phoneFieldWrap'),
    mobileNumberInput: document.getElementById('mobileNumberInput'),
    phoneFieldErr: document.getElementById('phoneFieldErr'),
    sendOtpBtn: document.getElementById('sendOtpBtn'),
    switchToEmailBtn: document.getElementById('switchToEmailBtn'),
    emailAuthForm: document.getElementById('emailAuthForm'),
    switchToPhoneBtn: document.getElementById('switchToPhoneBtn'),
    emailFormHeading: document.getElementById('emailFormHeading'),
    emailNameGroup: document.getElementById('emailNameGroup'),
    emailFullNameInput: document.getElementById('emailFullNameInput'),
    emailNameErr: document.getElementById('emailNameErr'),
    emailAddressInput: document.getElementById('emailAddressInput'),
    emailAddrErr: document.getElementById('emailAddrErr'),
    emailPasswordInput: document.getElementById('emailPasswordInput'),
    emailPassErr: document.getElementById('emailPassErr'),
    toggleEmailPassBtn: document.getElementById('toggleEmailPassBtn'),
    forgotPassRow: document.getElementById('forgotPassRow'),
    forgotPassBtn: document.getElementById('forgotPassBtn'),
    emailSubmitBtn: document.getElementById('emailSubmitBtn'),
    otpVerifyForm: document.getElementById('otpVerifyForm'),
    otpTargetPhone: document.getElementById('otpTargetPhone'),
    editMobileBtn: document.getElementById('editMobileBtn'),
    otpDigitBoxes: document.getElementById('otpDigitBoxes'),
    otpFieldErr: document.getElementById('otpFieldErr'),
    resendTimerText: document.getElementById('resendTimerText'),
    resendOtpBtn: document.getElementById('resendOtpBtn'),
    verifyOtpBtn: document.getElementById('verifyOtpBtn'),
    socialLoginSection: document.getElementById('socialLoginSection'),
    googleSignInBtn: document.getElementById('googleSignInBtn'),
    loginToastWrap: document.getElementById('loginToastWrap')
  };

  function showToast(msg) {
    const t = document.createElement('div');
    t.className = 'fk-login-toast';
    t.textContent = msg;
    el.loginToastWrap.appendChild(t);
    setTimeout(function () { t.remove(); }, 2800);
  }

  function showAlert(title, msg, isInfo) {
    el.authAlertBox.hidden = false;
    el.authAlertBox.classList.toggle('info', Boolean(isInfo));
    el.authAlertTitle.textContent = title;
    el.authAlertMsg.textContent = msg;
  }

  function clearAlert() {
    el.authAlertBox.hidden = true;
    el.phoneFieldWrap.classList.remove('invalid');
    el.phoneFieldErr.textContent = '';
    el.emailNameErr.textContent = '';
    el.emailAddrErr.textContent = '';
    el.emailPassErr.textContent = '';
    el.otpFieldErr.textContent = '';
  }

  function getRedirectTarget() {
    if (nextDest === 'checkout') return 'index.html?checkout=1';
    if (nextDest === 'account') return 'index.html?account=1';
    return 'index.html';
  }

  function finishSignIn(fbUser, provider, extraPhone) {
    if (!fbUser || state.authCompleting) return Promise.resolve();
    state.authCompleting = true;
    const uid = fbUser.uid;
    return Promise.all([
      FB.loadUserProfile(uid),
      FB.fetchOrdersForUser(uid)
    ]).then(function (results) {
      const profile = results[0];
      const cloudOrders = results[1] || [];
      const current = S.loadPersistedState();

      const validPhone = S.isValidIndianMobile(extraPhone)
        ? S.normalizeIndianPhone(extraPhone)
        : (profile && S.isValidIndianMobile(profile.phone))
          ? S.normalizeIndianPhone(profile.phone)
          : S.isValidIndianMobile(fbUser.phoneNumber)
            ? S.normalizeIndianPhone(fbUser.phoneNumber)
            : (S.isValidIndianMobile(current.customer.phone) ? S.normalizeIndianPhone(current.customer.phone) : '');

      const displayName = fbUser.displayName
        || (profile && profile.name)
        || current.customer.name
        || (fbUser.email ? fbUser.email.split('@')[0] : 'NapNow Customer');

      current.authUser = {
        uid: uid,
        name: displayName,
        phone: validPhone,
        email: fbUser.email || (profile && profile.email) || '',
        provider: provider,
        verifiedAt: new Date().toISOString(),
        isDemoVerified: false
      };

      current.customer.name = displayName;
      if (validPhone) current.customer.phone = validPhone;

      if (profile && profile.savedLocation && profile.savedLocation.fullAddress) {
        current.savedLocation = profile.savedLocation;
        current.customer.address = profile.savedLocation.fullAddress;
        if (profile.savedLocation.landmark) {
          current.selectedLandmark = profile.savedLocation.landmark;
        }
      }

      const existingIds = Object.create(null);
      current.orders.forEach(function (o) { existingIds[o.orderId] = true; });
      cloudOrders.forEach(function (o) {
        if (o && o.orderId && !existingIds[o.orderId]) {
          current.orders.unshift(o);
        }
      });

      S.savePersistedState(current);
      FB.saveUserProfile(uid, {
        name: current.authUser.name,
        phone: current.authUser.phone,
        email: current.authUser.email,
        savedLocation: current.savedLocation || null
      });

      showToast('Welcome ' + displayName + '!');
      window.location.replace(getRedirectTarget());
    }).catch(function (err) {
      state.authCompleting = false;
      throw err;
    });
  }

  function handleFirebaseFailure(err, methodLabel) {
    const code = (err && err.code) || '';
    const rawMsg = (err && err.message) || 'Authentication failed.';
    const detail = code ? (rawMsg + ' [' + code + ']') : rawMsg;

    if (code === 'auth/billing-not-enabled') {
      showAlert(methodLabel + ': Spark Plan SMS Limit', detail, false);
      return;
    }
    if (code === 'auth/operation-not-allowed' || code === 'auth/unauthorized-domain') {
      showAlert(methodLabel + ' setup needed in Firebase Console (napnow-c79fd)', detail, false);
      return;
    }
    showAlert(methodLabel + ' Error', detail, false);
  }

  function setView(viewName) {
    clearAlert();
    state.mode = viewName;
    el.phoneEntryForm.hidden = viewName !== 'phone';
    el.emailAuthForm.hidden = viewName !== 'email';
    el.otpVerifyForm.hidden = viewName !== 'otp';
    el.socialLoginSection.hidden = viewName === 'otp';

    if (viewName === 'otp') {
      el.heroTitle.textContent = 'Verify OTP';
      el.heroSub.textContent = 'Enter the 6-digit verification code sent to your mobile number.';
    } else if (viewName === 'email') {
      el.heroTitle.textContent = 'Sign in with Email';
      el.heroSub.textContent = 'Access your NapNow account, saved delivery addresses, and order sheets.';
    } else {
      el.heroTitle.textContent = 'Log in for the best experience';
      el.heroSub.textContent = 'Get access to your Orders, Wishlist, and Saved Delivery Addresses across Campierganj & nearby areas.';
    }
  }

  function setEmailMode(emMode) {
    state.emailMode = emMode === 'signup' ? 'signup' : 'signin';
    const isSignup = state.emailMode === 'signup';
    Array.prototype.forEach.call(el.emailAuthForm.querySelectorAll('.fk-etab'), function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-em-mode') === state.emailMode);
    });
    el.emailNameGroup.hidden = !isSignup;
    el.emailFormHeading.textContent = isSignup ? 'Create your NapNow account' : 'Sign in with Email-ID';
    el.emailSubmitBtn.textContent = isSignup ? 'Create Account' : 'Sign In';
    el.forgotPassRow.hidden = isSignup;
    el.emailPasswordInput.setAttribute('autocomplete', isSignup ? 'new-password' : 'current-password');
    clearAlert();
  }

  function startResendCountdown() {
    clearInterval(state.resendInterval);
    state.resendSeconds = 30;
    el.resendOtpBtn.hidden = true;
    el.resendTimerText.hidden = false;
    el.resendTimerText.innerHTML = 'Resend code in <strong>30s</strong>';

    state.resendInterval = setInterval(function () {
      state.resendSeconds -= 1;
      if (state.resendSeconds <= 0) {
        clearInterval(state.resendInterval);
        el.resendTimerText.hidden = true;
        el.resendOtpBtn.hidden = false;
      } else {
        el.resendTimerText.innerHTML = 'Resend code in <strong>' + state.resendSeconds + 's</strong>';
      }
    }, 1000);
  }

  function getOtpInputs() {
    return Array.prototype.slice.call(el.otpDigitBoxes.querySelectorAll('.fk-otp-cell'));
  }

  function collectOtpCode() {
    return getOtpInputs().map(function (inp) { return inp.value.trim(); }).join('');
  }

  function setupOtpCells() {
    const cells = getOtpInputs();
    cells.forEach(function (cell, idx) {
      cell.addEventListener('input', function () {
        const digits = cell.value.replace(/\D/g, '');
        if (digits.length > 1) {
          digits.slice(0, cells.length).split('').forEach(function (ch, offset) {
            if (cells[offset]) cells[offset].value = ch;
          });
          const focusIdx = Math.min(cells.length - 1, digits.length - 1);
          cells[focusIdx].focus();
          return;
        }
        cell.value = digits;
        if (digits && idx < cells.length - 1) {
          cells[idx + 1].focus();
        }
      });

      cell.addEventListener('keydown', function (e) {
        if (e.key === 'Backspace' && !cell.value && idx > 0) {
          cells[idx - 1].focus();
        }
      });
    });
  }

  function init() {
    el.authLogoSlot.innerHTML = ICONS.NAPNOW_LOGO_SVG;
    if (nextDest === 'checkout') {
      el.checkoutPromptBanner.hidden = false;
    }
    if (persisted.customer && persisted.customer.phone) {
      el.mobileNumberInput.value = S.normalizeIndianPhone(persisted.customer.phone);
    }

    setupOtpCells();

    if (FB.isConfigured()) {
      FB.init().then(function (ctx) {
        if (ctx && ctx.redirectUser) {
          finishSignIn(ctx.redirectUser, 'firebase-redirect');
        }
      });
    }

    el.switchToEmailBtn.addEventListener('click', function () {
      setView('email');
      el.emailAddressInput.focus();
    });
    el.switchToPhoneBtn.addEventListener('click', function () {
      setView('phone');
      el.mobileNumberInput.focus();
    });
    el.editMobileBtn.addEventListener('click', function () {
      clearInterval(state.resendInterval);
      setView('phone');
      el.mobileNumberInput.focus();
    });

    el.emailAuthForm.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-em-mode]');
      if (btn) setEmailMode(btn.getAttribute('data-em-mode'));
    });

    el.toggleEmailPassBtn.addEventListener('click', function () {
      const isHidden = el.emailPasswordInput.type === 'password';
      el.emailPasswordInput.type = isHidden ? 'text' : 'password';
      el.toggleEmailPassBtn.textContent = isHidden ? 'Hide' : 'Show';
    });

    // Phone OTP Step 1
    el.phoneEntryForm.addEventListener('submit', function (e) {
      e.preventDefault();
      clearAlert();
      const raw = el.mobileNumberInput.value.trim();
      if (!S.isValidIndianMobile(raw)) {
        el.phoneFieldWrap.classList.add('invalid');
        el.phoneFieldErr.textContent = 'Enter a valid 10-digit Indian mobile number.';
        return;
      }
      const phone10 = S.normalizeIndianPhone(raw);
      state.pendingPhone = phone10;

      el.sendOtpBtn.disabled = true;
      el.sendOtpBtn.textContent = 'Sending OTP...';
      FB.sendPhoneOtp(phone10, 'recaptcha-container')
        .then(function () {
          el.sendOtpBtn.disabled = false;
          el.sendOtpBtn.textContent = 'Continue';
          el.otpTargetPhone.textContent = '+91 ' + phone10;
          getOtpInputs().forEach(function (c) { c.value = ''; });
          setView('otp');
          startResendCountdown();
          getOtpInputs()[0].focus();
          showToast('OTP sent to +91 ' + phone10);
        })
        .catch(function (err) {
          el.sendOtpBtn.disabled = false;
          el.sendOtpBtn.textContent = 'Continue';
          handleFirebaseFailure(err, 'Phone OTP');
        });
    });

    // Phone OTP Step 2
    el.otpVerifyForm.addEventListener('submit', function (e) {
      e.preventDefault();
      clearAlert();
      const code = collectOtpCode();
      if (code.length < 6) {
        el.otpFieldErr.textContent = 'Enter the full 6-digit OTP code.';
        return;
      }
      el.verifyOtpBtn.disabled = true;
      el.verifyOtpBtn.textContent = 'Verifying...';
      FB.verifyPhoneOtp(code)
        .then(function (fbUser) {
          return finishSignIn(fbUser, 'firebase-phone', state.pendingPhone);
        })
        .catch(function (err) {
          el.verifyOtpBtn.disabled = false;
          el.verifyOtpBtn.textContent = 'Verify';
          el.otpFieldErr.textContent = (err && err.message) || 'Invalid OTP code.';
        });
    });

    el.resendOtpBtn.addEventListener('click', function () {
      if (!state.pendingPhone) return;
      clearAlert();
      el.resendOtpBtn.disabled = true;
      FB.sendPhoneOtp(state.pendingPhone, 'recaptcha-container')
        .then(function () {
          el.resendOtpBtn.disabled = false;
          startResendCountdown();
          showToast('OTP resent to +91 ' + state.pendingPhone);
        })
        .catch(function (err) {
          el.resendOtpBtn.disabled = false;
          handleFirebaseFailure(err, 'Resend OTP');
        });
    });

    // Email & Password Auth
    el.emailAuthForm.addEventListener('submit', function (e) {
      e.preventDefault();
      clearAlert();
      const isSignup = state.emailMode === 'signup';
      const name = el.emailFullNameInput.value.trim();
      const email = el.emailAddressInput.value.trim();
      const pass = el.emailPasswordInput.value;
      let valid = true;

      if (isSignup && name.length < 2) {
        el.emailNameErr.textContent = 'Enter your full name.';
        valid = false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        el.emailAddrErr.textContent = 'Enter a valid email address.';
        valid = false;
      }
      if (!pass || pass.length < 6) {
        el.emailPassErr.textContent = 'Password must be at least 6 characters.';
        valid = false;
      }
      if (!valid) return;

      el.emailSubmitBtn.disabled = true;
      el.emailSubmitBtn.textContent = isSignup ? 'Creating account...' : 'Signing in...';
      const req = isSignup ? FB.signUpWithEmail(email, pass, name) : FB.signInWithEmail(email, pass);
      req.then(function (fbUser) {
        return finishSignIn(fbUser, 'firebase-email');
      }).catch(function (err) {
        el.emailSubmitBtn.disabled = false;
        el.emailSubmitBtn.textContent = isSignup ? 'Create Account' : 'Sign In';
        handleFirebaseFailure(err, isSignup ? 'Sign Up' : 'Email Sign In');
      });
    });

    el.forgotPassBtn.addEventListener('click', function () {
      clearAlert();
      const email = el.emailAddressInput.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        el.emailAddrErr.textContent = 'Enter your email address first.';
        return;
      }
      FB.sendPasswordReset(email)
        .then(function () {
          showAlert('Reset email sent', 'Check ' + email + ' inbox/spam to reset your password.', true);
        })
        .catch(function (err) {
          handleFirebaseFailure(err, 'Password Reset');
        });
    });

    // Google Sign-In
    el.googleSignInBtn.addEventListener('click', function () {
      clearAlert();
      el.googleSignInBtn.disabled = true;
      FB.signInWithGoogle()
        .then(function (fbUser) {
          if (!fbUser) {
            el.googleSignInBtn.disabled = false;
            return;
          }
          return finishSignIn(fbUser, 'firebase-google');
        })
        .catch(function (err) {
          el.googleSignInBtn.disabled = false;
          handleFirebaseFailure(err, 'Google Sign-In');
        });
    });
  }

  init();
})();
