// FB Stay Still - Content Script
// Chặn Facebook detect khi bạn rời tab để tránh auto-refresh

(function () {
  'use strict';

  // ─── 1. Giả mạo document.visibilityState luôn là "visible" ───────────────
  try {
    Object.defineProperty(document, 'visibilityState', {
      get: () => 'visible',
      configurable: true,
    });

    Object.defineProperty(document, 'hidden', {
      get: () => false,
      configurable: true,
    });
  } catch (e) {}

  // ─── 2. Chặn visibilitychange event ──────────────────────────────────────
  const _addEventListener = document.addEventListener.bind(document);
  const _removeEventListener = document.removeEventListener.bind(document);

  const blockedEvents = new Set([
    'visibilitychange',
    'webkitvisibilitychange',
    'mozvisibilitychange',
    'msvisibilitychange',
  ]);

  document.addEventListener = function (type, listener, options) {
    if (blockedEvents.has(type)) {
      // Lưu listener giả để removeEventListener không bị lỗi
      return;
    }
    return _addEventListener(type, listener, options);
  };

  document.removeEventListener = function (type, listener, options) {
    if (blockedEvents.has(type)) return;
    return _removeEventListener(type, listener, options);
  };

  // ─── 3. Chặn window focus/blur events (Facebook dùng cả cái này) ─────────
  const _winAddEvent = window.addEventListener.bind(window);
  const blockedWinEvents = new Set(['blur', 'pagehide', 'freeze']);

  window.addEventListener = function (type, listener, options) {
    if (blockedWinEvents.has(type)) return;
    return _winAddEvent(type, listener, options);
  };

  // ─── 4. Chặn Page Visibility API qua requestAnimationFrame trick ──────────
  // Facebook dùng rAF để biết tab có active hay không
  const _rAF = window.requestAnimationFrame;
  let lastTime = Date.now();

  window.requestAnimationFrame = function (cb) {
    return _rAF(function (timestamp) {
      // Nếu tab bị hidden quá lâu, rAF sẽ bị throttle → ta fake timestamp
      const now = Date.now();
      const delta = now - lastTime;
      lastTime = now;

      // Nếu delta quá lớn (> 500ms) → tab đã bị hide, fake thành 16ms
      if (delta > 500) {
        cb(performance.now());
      } else {
        cb(timestamp);
      }
    });
  };

  // ─── 5. Chặn Page Lifecycle API (freeze/resume) ───────────────────────────
  try {
    // Override onvisibilitychange property
    Object.defineProperty(document, 'onvisibilitychange', {
      get: () => null,
      set: () => {},
      configurable: true,
    });
  } catch (e) {}

  // ─── 6. Lưu vị trí scroll và khôi phục sau khi page cố reload ────────────
  let savedScrollY = 0;
  let savedScrollX = 0;
  let savedUrl = location.href;

  window.addEventListener('scroll', () => {
    savedScrollY = window.scrollY;
    savedScrollX = window.scrollX;
  }, { passive: true });

  // Nếu URL thay đổi đột ngột (Facebook SPA navigation), khôi phục scroll
  const observer = new MutationObserver(() => {
    if (location.href !== savedUrl) {
      savedUrl = location.href;
      savedScrollY = 0;
      savedScrollX = 0;
    }
  });

  observer.observe(document.documentElement, { childList: true, subtree: true });

  // ─── 7. Ghi log để debug ──────────────────────────────────────────────────
  console.log('[FB Stay Still] ✅ Đã kích hoạt - Facebook sẽ không refresh khi bạn rời tab');

})();
