/* RIGHTLY — tương tác nhỏ của app đọc (thuần JS, không framework).
 * Gồm: chuyển chế độ sáng/tối, banner đồng ý cookie (D8), nút Chia sẻ,
 * và beacon đo đọc (kien-truc/07 §6.4): chỉ gửi SAU khi trang hiện thật ≥ 5 giây,
 * tab đang xem, không gửi lúc dựng trang. Bot không chạy JS nên không bị đếm. */
(function () {
  'use strict';

  var root = document.documentElement;
  var main = document.querySelector('main[data-page]');
  var page = main ? main.getAttribute('data-page') : '';
  var body = document.body;

  function readCookie(name) {
    var pairs = String(document.cookie || '').split(';');
    for (var i = 0; i < pairs.length; i += 1) {
      var part = pairs[i].trim();
      if (part.indexOf(name + '=') === 0) return decodeURIComponent(part.slice(name.length + 1));
    }
    return null;
  }

  function writeCookie(name, value, maxAge) {
    document.cookie =
      name + '=' + encodeURIComponent(value) + '; Path=/; Max-Age=' + String(maxAge) + '; SameSite=Lax';
  }

  function eraseCookie(name) {
    document.cookie = name + '=; Path=/; Max-Age=0; SameSite=Lax';
  }

  function randomId() {
    var bytes = new Uint8Array(18);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (var i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    }
    var out = '';
    for (var j = 0; j < bytes.length; j += 1) out += String.fromCharCode(bytes[j]);
    return btoa(out).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  /* ---------- chế độ sáng/tối (DESIGN §3) ---------- */

  var THEME_KEY = 'rightly-theme';
  var themeButton = document.querySelector('[data-theme-toggle]');

  function storedTheme() {
    try {
      var value = localStorage.getItem(THEME_KEY);
      return value === 'light' || value === 'dark' ? value : 'system';
    } catch (error) {
      return 'system';
    }
  }

  function themeLabel(mode) {
    return mode === 'dark' ? 'Tối' : mode === 'light' ? 'Sáng' : 'Theo hệ thống';
  }

  function applyTheme(mode) {
    if (mode === 'light' || mode === 'dark') root.setAttribute('data-theme', mode);
    else root.removeAttribute('data-theme');
    if (themeButton) themeButton.setAttribute('aria-label', 'Giao diện: ' + themeLabel(mode));
  }

  applyTheme(storedTheme());

  if (themeButton) {
    themeButton.addEventListener('click', function () {
      var current = storedTheme();
      var next = current === 'system' ? 'light' : current === 'light' ? 'dark' : 'system';
      try {
        if (next === 'system') localStorage.removeItem(THEME_KEY);
        else localStorage.setItem(THEME_KEY, next);
      } catch (error) {
        /* chế độ riêng tư chặn localStorage: vẫn đổi được trong tab này */
      }
      applyTheme(next);
    });
  }

  /* ---------- banner đồng ý cookie (D8) ---------- */

  var CONSENT_KEY = 'rightly_consent';
  var ANON_KEY = 'anon_id';
  var banner = document.querySelector('[data-cookie-banner]');

  // Banner nằm đáy màn hình; chừa chỗ để không che tin chính hay chân trang (DESIGN §6.6).
  function reserveForBanner() {
    document.body.style.paddingBottom = banner && !banner.hidden ? banner.offsetHeight + 'px' : '';
  }

  if (banner) {
    if (!readCookie(CONSENT_KEY)) banner.hidden = false;
    reserveForBanner();
    window.addEventListener('resize', reserveForBanner);
    banner.addEventListener('click', function (event) {
      var button = event.target && event.target.closest ? event.target.closest('[data-consent]') : null;
      if (!button) return;
      var yes = button.getAttribute('data-consent') === 'yes';
      writeCookie(CONSENT_KEY, yes ? 'yes' : 'no', 31536000);
      if (yes) writeCookie(ANON_KEY, randomId(), 7776000);
      else eraseCookie(ANON_KEY);
      banner.hidden = true;
      reserveForBanner();
    });
  }

  /* ---------- chia sẻ (Web Share API, dự phòng chép liên kết) ---------- */

  var toast = null;
  var toastTimer = null;

  function showToast(text) {
    if (!toast) {
      toast = document.createElement('p');
      toast.className = 'toast';
      toast.setAttribute('role', 'status');
      document.body.appendChild(toast);
    }
    toast.textContent = text;
    toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      if (toast) toast.hidden = true;
    }, 2400);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () {
          showToast('Đã chép liên kết');
        },
        function () {
          showToast('Không chép được liên kết');
        },
      );
      return;
    }
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', 'readonly');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand('copy');
      showToast('Đã chép liên kết');
    } catch (error) {
      showToast('Không chép được liên kết');
    }
    document.body.removeChild(area);
  }

  document.addEventListener('click', function (event) {
    var button = event.target && event.target.closest ? event.target.closest('[data-share]') : null;
    if (!button) return;
    event.preventDefault();
    var url = new URL(button.getAttribute('data-share-url') || location.href, location.href).href;
    var title = button.getAttribute('data-share-title') || document.title;
    if (navigator.share) {
      navigator.share({ title: title, url: url }).catch(function () {
        /* người đọc huỷ hộp chia sẻ: không làm gì */
      });
    } else {
      copyText(url);
    }
  });

  /* ---------- tài khoản và phản hồi (Đáng đọc / Không hợp) ---------- */

  function feedbackButtons() {
    return Array.prototype.slice.call(document.querySelectorAll('button[data-feedback]'));
  }

  function markFeedback(cardId, value) {
    feedbackButtons().forEach(function (button) {
      if (button.getAttribute('data-card-id') !== String(cardId)) return;
      button.setAttribute('aria-pressed', button.getAttribute('data-feedback') === value ? 'true' : 'false');
    });
  }

  if (window.fetch && feedbackButtons().length + document.querySelectorAll('[data-account-link]').length > 0) {
    fetch('/api/phan-hoi', { credentials: 'same-origin', cache: 'no-store' })
      .then(function (response) {
        return response.ok ? response.json() : { signedIn: false };
      })
      .then(function (state) {
        if (!state || !state.signedIn) return;
        document.querySelectorAll('[data-account-link]').forEach(function (link) {
          // Cùng khuôn với SiteHeader: vòng chữ viết tắt + tên (DESIGN §6.4 v0.2).
          var name = state.name || 'Tài khoản';
          var words = name.split(/\s+/).filter(Boolean);
          var initials = words.length > 1
            ? Array.from(words[0])[0] + Array.from(words[1])[0]
            : Array.from(words[0] || '?').slice(0, 2).join('');
          var badge = document.createElement('span');
          badge.className = 'account-initials';
          badge.setAttribute('aria-hidden', 'true');
          badge.textContent = initials.toLocaleUpperCase('vi-VN');
          link.replaceChildren(badge, document.createTextNode(name));
        });
        feedbackButtons().forEach(function (button) {
          button.disabled = false;
          button.removeAttribute('title');
        });
        var chosen = state.feedback || {};
        Object.keys(chosen).forEach(function (cardId) {
          markFeedback(cardId, chosen[cardId]);
        });
      })
      .catch(function () {
        /* mạng lỗi: giữ trạng thái khách */
      });
  }

  document.addEventListener('click', function (event) {
    var button = event.target && event.target.closest ? event.target.closest('button[data-feedback]') : null;
    if (!button || button.disabled) return;
    event.preventDefault();
    var cardId = button.getAttribute('data-card-id');
    var value = button.getAttribute('aria-pressed') === 'true' ? null : button.getAttribute('data-feedback');
    fetch('/api/phan-hoi', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ card_id: Number(cardId), value: value }),
    })
      .then(function (response) {
        if (!response.ok) throw new Error(String(response.status));
        markFeedback(cardId, value);
        showToast(value === 'worth' ? 'Đã ghi: Đáng đọc' : value === 'not_fit' ? 'Đã ghi: Không hợp' : 'Đã bỏ chọn');
      })
      .catch(function () {
        showToast('Chưa ghi được phản hồi');
      });
  });

  /* Hành động không hoàn tác được (xoá tài khoản) hỏi lại trước khi gửi. */
  document.addEventListener('submit', function (event) {
    var form = event.target;
    var message = form && form.getAttribute ? form.getAttribute('data-confirm') : null;
    if (message && !window.confirm(message)) event.preventDefault();
  });

  /* ---------- beacon đo đọc (kien-truc/07 §6.4) ---------- */

  var params = new URLSearchParams(location.search);
  var readerCode = params.get('r');

  function numberOrUndefined(value) {
    if (value === null || value === undefined || value === '') return undefined;
    var parsed = Number(value);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
  }

  function beacon(kind, cardId) {
    if (document.visibilityState !== 'visible') return;
    var payload = {
      kind: kind,
      cardId: numberOrUndefined(cardId),
      issueNo: numberOrUndefined(main ? main.getAttribute('data-issue') : null),
      r: readerCode || undefined,
    };
    var bodyText = JSON.stringify(payload);
    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon('/api/beacon', new Blob([bodyText], { type: 'application/json' }));
        return;
      }
    } catch (error) {
      /* rơi xuống fetch */
    }
    try {
      fetch('/api/beacon', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: bodyText,
        keepalive: true,
      }).catch(function () {});
    } catch (error) {
      /* không được làm hỏng trang */
    }
  }

  var openKind = page === 'card' ? 'card_open' : page === 'issue' ? 'issue_open' : null;
  var openSent = false;
  var openTimer = null;

  function armOpen() {
    if (openSent || openTimer || !openKind) return;
    if (document.visibilityState !== 'visible') return;
    openTimer = setTimeout(function () {
      openSent = true;
      openTimer = null;
      var cardId = openKind === 'card_open' && main ? main.getAttribute('data-card') : null;
      beacon(openKind, cardId);
    }, 5000);
  }

  function disarmOpen() {
    if (openTimer) {
      clearTimeout(openTimer);
      openTimer = null;
    }
  }

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') armOpen();
    else if (!openSent) disarmOpen();
  });

  armOpen();

  document.addEventListener(
    'click',
    function (event) {
      var link = event.target && event.target.closest ? event.target.closest('a[data-out]') : null;
      if (!link) return;
      var cardId = link.getAttribute('data-card-id') || (main ? main.getAttribute('data-card') : null);
      beacon('card_click_out', cardId);
    },
    true,
  );
})();
