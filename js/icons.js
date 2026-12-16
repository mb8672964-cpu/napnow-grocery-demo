/**
 * NapNow Brand Logo & Fallback Image Helper
 */
(function (global) {
  'use strict';

  const NAPNOW_LOGO_SVG = `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="32" cy="32" r="31" fill="#111214" stroke="#FACC15" stroke-width="2"/>
      <path d="M18 39V16h6.4l10.2 14.3V16H41v23h-6.1L24.4 24.4V39H18z" fill="#FACC15"/>
      <path d="M35 14l9-3-4.5 9.5 6.5-1.5-11 11 2.8-8.2L35 23V14z" fill="#FDE047"/>
      <text x="32" y="51" text-anchor="middle" fill="#FFFFFF" font-family="system-ui, -apple-system, sans-serif" font-weight="800" font-size="8.5" letter-spacing="0.4">Nap Now</text>
    </svg>
  `;

  const FALLBACK_PLACEHOLDER =
    'data:image/svg+xml;charset=UTF-8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 192"><rect width="240" height="192" fill="#f3f4f6"/><text x="120" y="102" text-anchor="middle" fill="#9ca3af" font-family="sans-serif" font-size="14" font-weight="700">NapNow Product</text></svg>'
    );

  global.NapNowIcons = {
    NAPNOW_LOGO_SVG: NAPNOW_LOGO_SVG,
    FALLBACK_PLACEHOLDER: FALLBACK_PLACEHOLDER
  };
})(window);
