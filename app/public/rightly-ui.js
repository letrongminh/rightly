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

  // DESIGN v0.5 §3: tối là mặc định (như hình mẫu), Sáng chọn được; không theo prefers-color-scheme.
  function storedTheme() {
    try {
      return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
    } catch (error) {
      return 'dark';
    }
  }

  function applyTheme(mode) {
    if (mode === 'light') root.setAttribute('data-theme', 'light');
    else root.removeAttribute('data-theme');
    if (themeButton) {
      themeButton.setAttribute('aria-label', mode === 'light' ? 'Đang ở giao diện Sáng, chuyển sang Tối' : 'Đang ở giao diện Tối, chuyển sang Sáng');
    }
  }

  applyTheme(storedTheme());

  if (themeButton) {
    themeButton.addEventListener('click', function () {
      var next = storedTheme() === 'light' ? 'dark' : 'light';
      try {
        if (next === 'dark') localStorage.removeItem(THEME_KEY);
        else localStorage.setItem(THEME_KEY, next);
      } catch (error) {
        /* chế độ riêng tư chặn localStorage: vẫn đổi được trong tab này */
      }
      applyTheme(next);
    });
  }

  /* ---------- thanh mục: đánh dấu mục đang xem (DESIGN v0.5 §6.4) ---------- */

  Array.prototype.forEach.call(document.querySelectorAll('[data-nav]'), function (link) {
    var prefix = link.getAttribute('data-nav');
    var path = location.pathname;
    var here = prefix === '/' ? path === '/' || path.indexOf('/news/') === 0 : path === prefix || path.indexOf(prefix + '/') === 0;
    if (here) link.setAttribute('aria-current', 'page');
  });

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

  /* Mã giới thiệu (việc 7): người đã đăng nhập nhận mã CỐ ĐỊNH theo người từ
   * thẻ meta máy chủ dựng; khách có mã ngẫu nhiên 8 ký tự giữ ở localStorage
   * `rightly-ref-v1`. Cả hai khớp /^[A-Za-z0-9_-]{4,32}$/ để beacon nhận. */
  var SHARE_REF_KEY = 'rightly-ref-v1';
  var SHARE_REF_PATTERN = /^[A-Za-z0-9_-]{4,32}$/;
  var shareRefMeta = document.querySelector('meta[name="rightly-share-ref"]');
  var serverShareRef = shareRefMeta ? shareRefMeta.getAttribute('content') || '' : '';

  function randomShareRef() {
    var alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    var bytes = new Uint8Array(8);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (var i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    }
    var out = '';
    for (var j = 0; j < bytes.length; j += 1) out += alphabet.charAt(bytes[j] % alphabet.length);
    return out;
  }

  function shareRef() {
    if (SHARE_REF_PATTERN.test(serverShareRef)) return serverShareRef;
    var stored = null;
    try {
      stored = localStorage.getItem(SHARE_REF_KEY);
    } catch (error) {
      stored = null;
    }
    if (stored && SHARE_REF_PATTERN.test(stored)) return stored;
    var code = randomShareRef();
    try {
      localStorage.setItem(SHARE_REF_KEY, code);
    } catch (error) {
      /* chế độ riêng tư: dùng mã tạm cho lượt này */
    }
    return code;
  }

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
    var url = new URL(button.getAttribute('data-share-url') || location.href, location.href);
    url.searchParams.set('ref', shareRef());
    var title = button.getAttribute('data-share-title') || document.title;
    if (navigator.share) {
      navigator.share({ title: title, url: url.href }).catch(function () {
        /* người đọc huỷ hộp chia sẻ: không làm gì */
      });
    } else {
      copyText(url.href);
    }
  });

  /* ---------- tài khoản và phản hồi (Đáng đọc / Không hợp) ---------- */

  // Khách: nút mang aria-disabled (vẫn bấm được) để mở lời mời đăng nhập thay vì im lặng.
  var account = { signedIn: false, feedback: {}, watching: [], watchingTopics: [] };

  function feedbackButtons(scope) {
    return Array.prototype.slice.call((scope || document).querySelectorAll('button[data-feedback]'));
  }

  /** Số "Đáng đọc" trên chân thẻ lưới: số máy chủ (đã gồm lựa chọn cũ của người này) ± lựa chọn mới. */
  function paintWorthCount(button, before, after) {
    var count = button.querySelector('[data-worth-count]');
    if (!count) return;
    var base = Number(button.getAttribute('data-worth')) || 0;
    var n = base - (before === 'worth' ? 1 : 0) + (after === 'worth' ? 1 : 0);
    if (n < 0) n = 0;
    count.textContent = n > 0 ? String(n) : '';
    button.setAttribute('aria-label', n > 0 ? 'Đáng đọc, ' + n + ' người đã chọn' : 'Đáng đọc');
  }

  function markFeedback(cardId, value, before) {
    feedbackButtons().forEach(function (button) {
      if (button.getAttribute('data-card-id') !== String(cardId)) return;
      button.setAttribute('aria-pressed', button.getAttribute('data-feedback') === value ? 'true' : 'false');
      if (button.getAttribute('data-feedback') === 'worth') paintWorthCount(button, before, value);
    });
  }

  function initialsOf(name) {
    var words = String(name || '').split(/\s+/).filter(Boolean);
    var text = words.length > 1
      ? Array.from(words[0])[0] + Array.from(words[1])[0]
      : Array.from(words[0] || '?').slice(0, 2).join('');
    return text.toLocaleUpperCase('vi-VN');
  }

  /** Áp trạng thái tài khoản cho một vùng (cả trang lúc tải, hay nội dung ngăn chi tiết sau đó). */
  function applyAccount(scope) {
    if (!account.signedIn) return;
    feedbackButtons(scope).forEach(function (button) {
      button.removeAttribute('aria-disabled');
      button.disabled = false;
      var chosen = account.feedback[button.getAttribute('data-card-id')];
      button.setAttribute('aria-pressed', chosen && chosen === button.getAttribute('data-feedback') ? 'true' : 'false');
    });
  }

  if (
    window.fetch &&
    feedbackButtons().length +
      document.querySelectorAll('[data-account-link]').length +
      document.querySelectorAll('[data-watch-topic]').length >
      0
  ) {
    fetch('/api/feedback', { credentials: 'same-origin', cache: 'no-store' })
      .then(function (response) {
        return response.ok ? response.json() : { signedIn: false };
      })
      .then(function (state) {
        if (!state || !state.signedIn) return;
        account.signedIn = true;
        account.feedback = state.feedback || {};
        account.watching = Array.isArray(state.watching) ? state.watching.map(String) : [];
        account.watchingTopics = Array.isArray(state.watchingTopics) ? state.watchingTopics.map(String) : [];
        root.classList.add('signed-in');
        Array.prototype.forEach.call(document.querySelectorAll('[data-watch-link]'), function (link) {
          link.hidden = false;
          var dot = link.querySelector('[data-watch-dot]');
          if (dot) dot.hidden = !(state.watchFresh > 0);
          if (state.watchFresh > 0) link.setAttribute('aria-label', 'Theo dõi, có ' + state.watchFresh + ' tin mới');
        });
        paintWatch(document);
        syncSavedWithAccount(Array.isArray(state.saved) ? state.saved.map(String) : []);
        document.querySelectorAll('[data-account-link]').forEach(function (link) {
          // Cùng khuôn với SiteHeader: vòng chữ viết tắt + tên (DESIGN §6.4 v0.2).
          var name = state.name || 'Tài khoản';
          var badge = document.createElement('span');
          badge.className = 'account-initials';
          badge.setAttribute('aria-hidden', 'true');
          badge.textContent = initialsOf(name);
          var label = document.createElement('span');
          label.className = 'account-name';
          label.textContent = name;
          link.replaceChildren(badge, label);
        });
        applyAccount(document);
      })
      .catch(function () {
        /* mạng lỗi: giữ trạng thái khách */
      });
  }

  /* Lời mời đăng nhập khi khách bấm Đáng đọc / Không hợp. */
  var guestSheet = null;
  var guestReturn = null;

  /** /login?next=<trang đang đọc> (bỏ ?r= để mã người đọc không đi qua URL đăng nhập). */
  function loginHref() {
    var params = new URLSearchParams(location.search);
    params.delete('r');
    var query = params.toString();
    return '/login?next=' + encodeURIComponent(location.pathname + (query ? '?' + query : ''));
  }

  function closeGuestSheet() {
    if (!guestSheet || guestSheet.hidden) return;
    guestSheet.hidden = true;
    if (guestReturn && guestReturn.focus) guestReturn.focus();
    guestReturn = null;
  }

  function openGuestSheet(trigger) {
    if (!guestSheet) {
      guestSheet = document.createElement('div');
      guestSheet.className = 'guest-sheet';
      guestSheet.setAttribute('role', 'dialog');
      guestSheet.setAttribute('aria-modal', 'false');
      guestSheet.setAttribute('aria-labelledby', 'guest-sheet-title');
      guestSheet.innerHTML =
        '<p class="guest-title" id="guest-sheet-title">Đăng nhập để RIGHTLY học từ lựa chọn của bạn</p>' +
        '<p class="guest-sub">Đáng đọc và Không hợp giúp Radar chọn tin hợp hơn cho bạn.</p>' +
        '<div class="guest-actions"><a class="btn primary" href="/login" data-login-next>Đăng nhập</a>' +
        '<button type="button" class="btn ghost" data-guest-close>Để sau</button></div>';
      document.body.appendChild(guestSheet);
      guestSheet.addEventListener('click', function (event) {
        if (event.target.closest('[data-guest-close]')) closeGuestSheet();
      });
    }
    guestReturn = trigger;
    if (toast) toast.hidden = true;
    var login = guestSheet.querySelector('[data-login-next]');
    if (login) login.setAttribute('href', loginHref());
    guestSheet.hidden = false;
    var first = guestSheet.querySelector('a');
    if (first) first.focus();
  }

  document.addEventListener('click', function (event) {
    var button = event.target && event.target.closest ? event.target.closest('button[data-feedback]') : null;
    if (!button) return;
    event.preventDefault();
    if (!account.signedIn || button.getAttribute('aria-disabled') === 'true') {
      openGuestSheet(button);
      return;
    }
    var cardId = button.getAttribute('data-card-id');
    var value = button.getAttribute('aria-pressed') === 'true' ? null : button.getAttribute('data-feedback');
    var before = account.feedback[cardId] || null;
    fetch('/api/feedback', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ card_id: Number(cardId), value: value }),
    })
      .then(function (response) {
        if (!response.ok) throw new Error(String(response.status));
        if (value) account.feedback[cardId] = value;
        else delete account.feedback[cardId];
        markFeedback(cardId, value, before);
        showToast(value === 'worth' ? 'Đã ghi: Đáng đọc' : value === 'not_fit' ? 'Đã ghi: Không hợp' : 'Đã bỏ chọn');
      })
      .catch(function () {
        showToast('Chưa ghi được phản hồi');
      });
  });

  /* ---------- Lưu và Đã đọc: chỉ trong trình duyệt (DESIGN.md §6.8) ---------- */

  var SAVED_KEY = 'rightly-saved-v1';
  var READ_KEY = 'rightly-read-v1';
  var SAVED_MAX = 200;
  var READ_MAX = 500;

  // Đã đọc theo lựa chọn cookie (D8): chọn "Không" thì chỉ nhớ trong tab (sessionStorage).
  function readStore() {
    try {
      return readCookie(CONSENT_KEY) === 'no' ? window.sessionStorage : window.localStorage;
    } catch (error) {
      return null;
    }
  }

  function loadIds(store, key) {
    try {
      var value = store ? JSON.parse(store.getItem(key) || '[]') : [];
      return Array.isArray(value) ? value.map(String).filter(function (id) { return /^\d{1,9}$/.test(id); }) : [];
    } catch (error) {
      return [];
    }
  }

  function storeIds(store, key, ids, max) {
    try {
      if (store) store.setItem(key, JSON.stringify(ids.slice(0, max)));
    } catch (error) {
      /* hết chỗ hay chế độ riêng tư: bỏ qua */
    }
  }

  function localStore() {
    try {
      return window.localStorage;
    } catch (error) {
      return null;
    }
  }

  var savedIds = loadIds(localStore(), SAVED_KEY);
  var readIds = loadIds(readStore(), READ_KEY);

  /** Mới đăng nhập: gộp danh sách trong trình duyệt lên tài khoản một lần, rồi dùng danh sách tài khoản. */
  function syncSavedWithAccount(serverIds) {
    var local = savedIds.filter(function (id) {
      return serverIds.indexOf(id) < 0;
    });
    savedIds = serverIds.slice();
    paintSaved(document);
    if (local.length === 0) return;
    fetch('/api/save', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ merge: local.map(Number) }),
    })
      .then(function (response) {
        return response.ok ? response.json() : null;
      })
      .then(function (result) {
        if (!result || !Array.isArray(result.saved)) return;
        savedIds = result.saved.map(String);
        storeIds(localStore(), SAVED_KEY, [], SAVED_MAX);
        paintSaved(document);
        if (result.added > 0) showToast('Đã chuyển ' + result.added + ' tin đã lưu vào tài khoản');
      })
      .catch(function () {});
  }

  function paintSaved(scope) {
    Array.prototype.forEach.call((scope || document).querySelectorAll('button[data-save]'), function (button) {
      var on = savedIds.indexOf(button.getAttribute('data-card-id')) >= 0;
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
      // Nút biểu tượng (chân thẻ lưới) giữ hình, chỉ đổi nhãn đọc được.
      if (button.hasAttribute('data-save-icon')) button.setAttribute('aria-label', on ? 'Đã lưu, bấm để bỏ lưu' : 'Lưu');
      else button.textContent = on ? 'Đã lưu' : 'Lưu';
    });
    var count = savedIds.length;
    Array.prototype.forEach.call(document.querySelectorAll('[data-saved-link]'), function (link) {
      link.hidden = count === 0 && page !== 'saved';
      link.setAttribute('href', account.signedIn || count === 0 ? '/saved' : '/saved?ids=' + savedIds.join(','));
      var n = link.querySelector('[data-saved-count]');
      if (n) n.textContent = count > 0 ? String(count) : '';
    });
  }

  function paintRead(scope) {
    Array.prototype.forEach.call((scope || document).querySelectorAll('[data-card-item]'), function (item) {
      if (readIds.indexOf(item.getAttribute('data-card-item')) >= 0) item.classList.add('is-read');
    });
  }

  function markRead(cardId) {
    var id = String(cardId || '');
    if (!/^\d{1,9}$/.test(id)) return;
    if (readIds.indexOf(id) < 0) {
      readIds.unshift(id);
      storeIds(readStore(), READ_KEY, readIds, READ_MAX);
    }
    Array.prototype.forEach.call(document.querySelectorAll('[data-card-item="' + id + '"]'), function (item) {
      if (!item.closest('.drawer')) item.classList.add('is-read');
    });
  }

  paintSaved(document);
  paintRead(document);
  if (page === 'card' && main) markRead(main.getAttribute('data-card'));

  // Trang /saved mở không kèm ?ids= (gõ tay, link cũ): chuyển sang danh sách trong trình duyệt.
  if (
    page === 'saved' &&
    !(main && main.getAttribute('data-signed-in')) &&
    !new URLSearchParams(location.search).get('ids') &&
    savedIds.length > 0
  ) {
    location.replace('/saved?ids=' + savedIds.join(','));
  }

  document.addEventListener('click', function (event) {
    var button = event.target && event.target.closest ? event.target.closest('button[data-save]') : null;
    if (!button) return;
    event.preventDefault();
    var id = button.getAttribute('data-card-id');
    var at = savedIds.indexOf(id);
    var message = at >= 0 ? 'Đã bỏ lưu' : 'Đã lưu. Xem lại ở "Đã lưu" trên đầu trang';
    if (account.signedIn) {
      fetch('/api/save', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ card_id: Number(id), on: at < 0 }),
      })
        .then(function (response) {
          if (!response.ok) throw new Error(String(response.status));
          return response.json();
        })
        .then(function (result) {
          savedIds = (result.saved || []).map(String);
          paintSaved(document);
          showToast(message);
        })
        .catch(function () {
          showToast('Chưa lưu được, thử lại sau');
        });
      return;
    }
    if (at >= 0) savedIds.splice(at, 1);
    else savedIds.unshift(id);
    if (savedIds.length > SAVED_MAX) savedIds.length = SAVED_MAX;
    storeIds(localStore(), SAVED_KEY, savedIds, SAVED_MAX);
    paintSaved(document);
    showToast(message);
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
  var refParam = params.get('ref');
  var refCode = refParam && /^[A-Za-z0-9_-]{4,32}$/.test(refParam) ? refParam : undefined;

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
      ref: refCode,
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

  /* Lượt xem: mỗi lần tải trang, ở MỌI trang, cùng luật 5 giây + tab đang xem. */
  var visitSent = false;
  var visitTimer = null;

  function armVisit() {
    if (visitSent || visitTimer || document.visibilityState !== 'visible') return;
    visitTimer = setTimeout(function () {
      visitTimer = null;
      visitSent = true;
      beacon('visit', null);
    }, 5000);
  }

  function disarmVisit() {
    if (visitTimer) {
      clearTimeout(visitTimer);
      visitTimer = null;
    }
  }

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') armVisit();
    else if (!visitSent) disarmVisit();
  });

  armVisit();

  document.addEventListener(
    'click',
    function (event) {
      var link = event.target && event.target.closest ? event.target.closest('a[data-out]') : null;
      if (!link) return;
      var cardId = link.getAttribute('data-card-id') || (main ? main.getAttribute('data-card') : null);
      beacon('card_click_out', cardId);
      markRead(cardId);
    },
    true,
  );
  /* ---------- Theo dõi công ty và chủ đề (đã đăng nhập; DESIGN.md §6.9) ---------- */

  function paintWatch(scope) {
    Array.prototype.forEach.call((scope || document).querySelectorAll('button[data-watch]'), function (button) {
      var on = account.watching.indexOf(button.getAttribute('data-entity-id')) >= 0;
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
      button.textContent = on ? 'Đang theo dõi' : 'Theo dõi';
      button.setAttribute(
        'aria-label',
        (on ? 'Bỏ theo dõi ' : 'Theo dõi ') + (button.getAttribute('data-entity-name') || ''),
      );
    });
    Array.prototype.forEach.call(
      (scope || document).querySelectorAll('button[data-watch-topic]'),
      function (button) {
        var on = account.watchingTopics.indexOf(button.getAttribute('data-topic-slug')) >= 0;
        button.setAttribute('aria-pressed', on ? 'true' : 'false');
        button.textContent = on ? 'Đang theo dõi' : 'Theo dõi';
        button.setAttribute(
          'aria-label',
          (on ? 'Bỏ theo dõi chủ đề ' : 'Theo dõi chủ đề ') + (button.getAttribute('data-topic-name') || ''),
        );
      },
    );
  }

  document.addEventListener('click', function (event) {
    var button = event.target && event.target.closest ? event.target.closest('button[data-watch]') : null;
    if (!button) return;
    event.preventDefault();
    if (!account.signedIn) {
      openGuestSheet(button);
      return;
    }
    var entityId = button.getAttribute('data-entity-id');
    var name = button.getAttribute('data-entity-name') || 'công ty này';
    var on = account.watching.indexOf(entityId) < 0;
    fetch('/api/follow', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ entity_id: entityId, on: on }),
    })
      .then(function (response) {
        if (!response.ok) throw new Error(String(response.status));
        return response.json();
      })
      .then(function (result) {
        account.watching = (result.watching || []).map(String);
        paintWatch(document);
        showToast(on ? 'Đang theo dõi ' + name + '. Tin mới gom ở mục Theo dõi' : 'Đã bỏ theo dõi ' + name);
      })
      .catch(function () {
        showToast('Chưa ghi được, thử lại sau');
      });
  });

  document.addEventListener('click', function (event) {
    var button = event.target && event.target.closest ? event.target.closest('button[data-watch-topic]') : null;
    if (!button) return;
    event.preventDefault();
    if (!account.signedIn) {
      openGuestSheet(button);
      return;
    }
    var topic = button.getAttribute('data-topic-slug');
    var name = button.getAttribute('data-topic-name') || 'chủ đề này';
    var on = account.watchingTopics.indexOf(topic) < 0;
    fetch('/api/follow', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: 'topic', query: topic, on: on }),
    })
      .then(function (response) {
        if (!response.ok) throw new Error(String(response.status));
        return response.json();
      })
      .then(function (result) {
        account.watchingTopics = (result.watchingTopics || []).map(String);
        paintWatch(document);
        showToast(
          on
            ? 'Đang theo dõi chủ đề ' + name + '. Tin mới gom ở mục Theo dõi'
            : 'Đã bỏ theo dõi chủ đề ' + name,
        );
      })
      .catch(function () {
        showToast('Chưa ghi được, thử lại sau');
      });
  });

  /* ---------- menu "…" trên thẻ (chỉ khi đã đăng nhập; CSS ẩn/hiện theo html.signed-in) ---------- */

  var openMenu = null;

  function closeMenu(focusToggle) {
    if (!openMenu) return;
    var toggle = openMenu.toggle;
    openMenu.panel.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    openMenu = null;
    if (focusToggle && toggle.focus) toggle.focus();
  }

  document.addEventListener('click', function (event) {
    var toggle = event.target && event.target.closest ? event.target.closest('[data-more-toggle]') : null;
    if (toggle) {
      event.preventDefault();
      var panel = toggle.parentNode.querySelector('[data-more]');
      if (openMenu && openMenu.toggle === toggle) {
        closeMenu(false);
        return;
      }
      closeMenu(false);
      if (!panel) return;
      panel.classList.add('open');
      toggle.setAttribute('aria-expanded', 'true');
      openMenu = { toggle: toggle, panel: panel };
      var first = panel.querySelector('button');
      if (first) first.focus();
      return;
    }
    if (openMenu && !openMenu.panel.contains(event.target)) closeMenu(false);
    else if (openMenu && event.target.closest && event.target.closest('button')) {
      // Chọn một mục thì đóng menu sau khi hành động chạy.
      setTimeout(function () {
        closeMenu(false);
      }, 0);
    }
  });

  /* ---------- ô tìm ⌘K dạng bảng lệnh có tab (DESIGN.md §6.9, việc 6) ---------- */

  var search = null;
  var searchTimer = null;
  var searchTicket = 0;
  var searchReturn = null;
  var searchTab = 'all';
  var searchActive = -1;
  var sectionOrder = 0;
  var SEARCH_TABS = [
    ['all', 'Tất cả'],
    ['news', 'Tin'],
    ['companies', 'Công ty'],
    ['topics', 'Chủ đề'],
  ];

  function ensureSearch() {
    if (search) return;
    search = document.createElement('div');
    search.className = 'search-overlay';
    search.hidden = true;
    var tabs = SEARCH_TABS.map(function (pair) {
      return (
        '<button type="button" role="tab" data-search-tab="' +
        pair[0] +
        '" aria-selected="' +
        (pair[0] === searchTab ? 'true' : 'false') +
        '">' +
        pair[1] +
        '</button>'
      );
    }).join('');
    search.innerHTML =
      '<div class="search-panel" role="dialog" aria-modal="true" aria-label="Tìm trên RIGHTLY">' +
      '<form class="search-form" action="/search" method="get" role="search">' +
      '<label class="sr-only" for="search-overlay-q">Tìm tin, công ty, chủ đề hoặc dán link</label>' +
      '<input id="search-overlay-q" class="search-input" type="search" name="q" maxlength="120" autocomplete="off" ' +
      'placeholder="Tìm tin, công ty, chủ đề, hoặc dán link…" role="combobox" aria-autocomplete="list" ' +
      'aria-expanded="true" aria-controls="search-listbox" aria-haspopup="listbox">' +
      '<button type="button" class="icon-btn" data-search-close aria-label="Đóng">✕</button>' +
      '</form>' +
      '<div class="search-tabs" role="tablist" aria-label="Nhóm kết quả">' +
      tabs +
      '</div>' +
      '<div class="search-results" id="search-listbox" role="listbox" aria-label="Kết quả"></div>' +
      '<p class="search-status" role="status"></p>' +
      '</div>';
    document.body.appendChild(search);
    var input = search.querySelector('input');
    input.addEventListener('input', function () {
      if (searchTimer) clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        runSearch(input.value, searchTab);
      }, 180);
    });
    input.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActive(searchActive + 1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActive(searchActive - 1);
      } else if (event.key === 'Home') {
        event.preventDefault();
        setActive(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        setActive(optionNodes().length - 1);
      }
    });
    search.addEventListener('click', function (event) {
      if (event.target === search || event.target.closest('[data-search-close]')) {
        event.preventDefault();
        closeSearch();
        return;
      }
      var tab = event.target.closest('[data-search-tab]');
      if (tab) {
        event.preventDefault();
        selectTab(tab.getAttribute('data-search-tab'));
        return;
      }
      var hit = event.target.closest('a[data-search-hit]');
      if (hit && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && page !== 'card') {
        event.preventDefault();
        var id = hit.getAttribute('data-search-hit');
        closeSearch(true);
        openDrawer(id, null, 'push');
      }
    });
    search.addEventListener('mouseover', function (event) {
      var option = event.target.closest('[data-search-option]');
      if (!option) return;
      setActive(optionNodes().indexOf(option));
    });
    search.querySelector('form').addEventListener('submit', function (event) {
      var nodes = optionNodes();
      var target = nodes[searchActive >= 0 ? searchActive : 0];
      if (target) {
        event.preventDefault();
        target.click();
      }
    });
  }

  function optionNodes() {
    return Array.prototype.slice.call(search.querySelectorAll('[data-search-option]'));
  }

  function setActive(index) {
    var nodes = optionNodes();
    var input = search.querySelector('input');
    if (nodes.length === 0) {
      searchActive = -1;
      input.removeAttribute('aria-activedescendant');
      return;
    }
    if (index < 0) index = 0;
    if (index >= nodes.length) index = nodes.length - 1;
    nodes.forEach(function (node, i) {
      var on = i === index;
      node.classList.toggle('active', on);
      node.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on) node.id = 'search-option-' + i;
    });
    searchActive = index;
    input.setAttribute('aria-activedescendant', 'search-option-' + index);
    var node = nodes[index];
    if (node && node.scrollIntoView) node.scrollIntoView({ block: 'nearest' });
  }

  function optionFor(item, kind, hot) {
    var a = document.createElement('a');
    a.className = 'search-option';
    a.setAttribute('role', 'option');
    a.setAttribute('aria-selected', 'false');
    a.setAttribute('data-search-option', '');
    a.tabIndex = -1;
    if (kind === 'news') {
      a.href = '/news/' + item.id;
      a.setAttribute('data-search-hit', String(item.id));
    } else {
      a.href = item.href;
    }
    var title = document.createElement('span');
    title.className = 'search-title';
    title.textContent =
      kind === 'company'
        ? item.name
        : kind === 'topic'
          ? '#' + item.label
          : kind === 'demand'
            ? item.label
            : item.title;
    var meta = document.createElement('span');
    meta.className = 'search-meta';
    if (kind === 'news') meta.textContent = [item.entity, item.lane, item.date].filter(Boolean).join(' · ');
    else if (kind === 'demand') meta.textContent = [item.kindLabel, item.count + ' tín hiệu'].filter(Boolean).join(' · ');
    else meta.textContent = hot ? item.count + ' tin trong 7 ngày' : item.count + ' tin';
    a.appendChild(title);
    a.appendChild(meta);
    return a;
  }

  function appendSection(title, items, kind, hot) {
    if (!items || items.length === 0) return;
    var section = document.createElement('section');
    section.className = 'search-group';
    section.setAttribute('role', 'group');
    var heading = document.createElement('h3');
    heading.className = 'search-group-title';
    heading.textContent = title;
    heading.id = 'search-group-' + sectionOrder++;
    section.setAttribute('aria-labelledby', heading.id);
    section.appendChild(heading);
    var list = document.createElement('ul');
    list.className = 'search-list';
    list.setAttribute('role', 'presentation');
    items.forEach(function (item) {
      var li = document.createElement('li');
      li.setAttribute('role', 'presentation');
      li.appendChild(optionFor(item, kind, hot));
      list.appendChild(li);
    });
    section.appendChild(list);
    search.querySelector('.search-results').appendChild(section);
  }

  function appendHeading(text) {
    var heading = document.createElement('h2');
    heading.className = 'search-heading';
    heading.setAttribute('role', 'presentation');
    heading.textContent = text;
    search.querySelector('.search-results').appendChild(heading);
  }

  function selectTab(tab) {
    searchTab = tab;
    Array.prototype.forEach.call(search.querySelectorAll('[data-search-tab]'), function (button) {
      button.setAttribute('aria-selected', button.getAttribute('data-search-tab') === tab ? 'true' : 'false');
    });
    if (searchTimer) {
      clearTimeout(searchTimer);
      searchTimer = null;
    }
    runSearch(search.querySelector('input').value, tab);
  }

  function runSearch(value, tab) {
    var query = String(value || '').trim();
    var status = search.querySelector('.search-status');
    var list = search.querySelector('.search-results');
    var ticket = ++searchTicket;
    searchActive = -1;
    if (query.length > 0 && query.length < 2) {
      status.textContent = 'Gõ ít nhất 2 ký tự.';
      list.replaceChildren();
      return;
    }
    fetch('/api/search?q=' + encodeURIComponent(query) + '&tab=' + encodeURIComponent(tab || 'all'), {
      credentials: 'same-origin',
      cache: 'no-store',
    })
      .then(function (response) {
        return response.ok ? response.json() : { mode: 'text', groups: { news: [], companies: [], topics: [], demand: [] } };
      })
      .then(function (data) {
        if (ticket !== searchTicket) return;
        renderResults(data);
      })
      .catch(function () {
        if (ticket === searchTicket) {
          status.textContent = 'Không tìm được, thử lại sau.';
          list.replaceChildren();
        }
      });
  }

  function renderResults(data) {
    var status = search.querySelector('.search-status');
    var list = search.querySelector('.search-results');
    var groups = data.groups || { news: [], companies: [], topics: [], demand: [] };
    list.replaceChildren();
    searchActive = -1;
    sectionOrder = 0;

    if (data.mode === 'url') {
      var note = document.createElement('p');
      note.className = 'search-note';
      var matched = data.link && data.link.matched;
      note.textContent = matched ? 'RIGHTLY đã viết về link này' : 'RIGHTLY chưa viết về link này';
      list.appendChild(note);
      if (matched) appendSection('Tin RIGHTLY đã viết', (data.link && data.link.results) || [], 'news');
      status.textContent = '';
      setActive(0);
      return;
    }

    if (data.mode === 'empty') {
      if (groups.companies.length > 0 || groups.topics.length > 0) {
        appendHeading('Đang nóng');
        appendSection('Công ty', groups.companies, 'company', true);
        appendSection('Chủ đề', groups.topics, 'topic', true);
      }
      appendSection(groups.news.length === 5 ? '5 tin mới nhất' : 'Tin mới nhất', groups.news, 'news');
      status.textContent = '';
      setActive(0);
      return;
    }

    appendSection('Tin', groups.news, 'news');
    appendSection('Công ty', groups.companies, 'company');
    appendSection('Chủ đề', groups.topics, 'topic');
    appendSection('Nhu cầu', groups.demand, 'demand');
    var total = groups.news.length + groups.companies.length + groups.topics.length + (groups.demand || []).length;
    status.textContent =
      total > 0 ? total + ' kết quả khớp “' + (data.q || '') + '”' : 'Không có kết quả nào khớp “' + (data.q || '') + '”.';
    setActive(0);
  }

  function openSearch() {
    ensureSearch();
    var input = search.querySelector('input');
    if (!search.hidden) {
      input.focus();
      return;
    }
    searchReturn = document.activeElement;
    search.hidden = false;
    root.classList.add('search-open');
    input.focus();
    input.select();
    runSearch(input.value, searchTab);
  }

  function closeSearch(keepFocus) {
    if (!search || search.hidden) return;
    search.hidden = true;
    root.classList.remove('search-open');
    if (!keepFocus && searchReturn && searchReturn.focus) searchReturn.focus();
    searchReturn = null;
  }

  document.addEventListener('click', function (event) {
    var link = event.target && event.target.closest ? event.target.closest('[data-search-open]') : null;
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    openSearch();
  });

  document.addEventListener('keydown', function (event) {
    var typing = event.target && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName);
    if ((event.metaKey || event.ctrlKey) && String(event.key).toLowerCase() === 'k') {
      event.preventDefault();
      openSearch();
      return;
    }
    if (event.key === '/' && !typing && !(drawer && !drawer.hidden)) {
      event.preventDefault();
      openSearch();
      return;
    }
    if (event.key === 'Escape') {
      if (search && !search.hidden) {
        event.stopImmediatePropagation();
        closeSearch();
        return;
      }
      if (openMenu) {
        event.stopImmediatePropagation();
        closeMenu(true);
      }
    }
  }, true);

  /* ---------- ngăn chi tiết (DESIGN.md §6.8, CPO 06/12/2026) ----------
   * Tăng cường trên link thật /news/<thẻ>: bấm thường thì mở ngăn (màn rộng: ngăn phải,
   * điện thoại: sheet đáy), ⌘/Ctrl/Shift/chuột giữa vẫn mở trang như cũ. Địa chỉ đổi sang
   * /news/<thẻ> CHUẨN (không mang ?r=), Back đóng ngăn. Đo: ngăn mở ≥ 5 giây khi tab đang xem
   * mới gửi `card_open`, một lần mỗi tin mỗi lần tải trang; đóng sớm thì huỷ. */

  var drawer = null;
  var drawerBody = null;
  var drawerScrim = null;
  var drawerCard = null;
  var drawerReturn = null;
  var drawerPrevTitle = '';
  var drawerBodyOverflow = null;
  var drawerInert = [];
  var drawerTimer = null;
  var drawerSent = {};
  var drawerLoading = 0;

  function ensureDrawer() {
    if (drawer) return;
    drawerScrim = document.createElement('div');
    drawerScrim.className = 'drawer-scrim';
    drawerScrim.hidden = true;
    drawer = document.createElement('div');
    drawer.className = 'drawer';
    drawer.hidden = true;
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.setAttribute('aria-labelledby', 'drawer-title');
    drawer.innerHTML =
      '<div class="drawer-bar">' +
      '<button type="button" class="act" data-drawer-step="-1">‹ Tin trước</button>' +
      '<button type="button" class="act" data-drawer-step="1">Tin sau ›</button>' +
      '<a class="act drawer-full" data-drawer-full href="/">Mở trang</a>' +
      '<button type="button" class="icon-btn" data-drawer-close aria-label="Đóng">✕</button>' +
      '</div><div class="drawer-body" tabindex="-1"></div>';
    drawerBody = drawer.querySelector('.drawer-body');
    document.body.appendChild(drawerScrim);
    document.body.appendChild(drawer);
    drawerScrim.addEventListener('click', function () {
      requestClose();
    });
    drawer.addEventListener('click', function (event) {
      if (event.target.closest('[data-drawer-close]')) {
        event.preventDefault();
        requestClose();
        return;
      }
      var step = event.target.closest('[data-drawer-step]');
      if (step && !step.disabled) {
        event.preventDefault();
        var next = neighbour(drawerCard, Number(step.getAttribute('data-drawer-step')));
        if (next) openDrawer(next, null, 'replace');
      }
    });
  }

  /** Thứ tự tin trên trang đang xem, để Tin trước / Tin sau. */
  function listIds() {
    var ids = [];
    Array.prototype.forEach.call(document.querySelectorAll('main a[data-open-card]'), function (link) {
      var id = link.getAttribute('data-open-card');
      if (ids.indexOf(id) < 0) ids.push(id);
    });
    return ids;
  }

  function neighbour(id, step) {
    var ids = listIds();
    var at = ids.indexOf(String(id));
    if (at < 0) return null;
    return ids[at + step] || null;
  }

  function armDrawerOpen(id) {
    disarmDrawerOpen();
    if (drawerSent[id] || document.visibilityState !== 'visible') return;
    drawerTimer = setTimeout(function () {
      drawerTimer = null;
      if (drawerCard !== id || drawer.hidden) return;
      drawerSent[id] = true;
      beacon('card_open', id);
    }, 5000);
  }

  function disarmDrawerOpen() {
    if (drawerTimer) {
      clearTimeout(drawerTimer);
      drawerTimer = null;
    }
  }

  document.addEventListener('visibilitychange', function () {
    if (!drawer || drawer.hidden || !drawerCard) return;
    if (document.visibilityState === 'visible') armDrawerOpen(drawerCard);
    else disarmDrawerOpen();
  });

  /**
   * Câu nối cá nhân: trang tin đã dựng chỗ trống (ẩn) khi người đọc có hồ sơ mà
   * chưa có câu. Gọi API viết nền rồi chèn câu khi có; lỗi hay tin không chạm
   * mảng thì để nguyên chỗ trống ẩn, trang không đổi.
   */
  function hydratePersonalClause(scope) {
    if (!window.fetch || !scope) return;
    var nodes = scope.querySelectorAll('[data-personal-clause][data-card-id][data-personal-clause-pending]');
    Array.prototype.forEach.call(nodes, function (node) {
      if (node.getAttribute('data-clause-tried') === '1') return;
      node.setAttribute('data-clause-tried', '1');
      var cardId = Number(node.getAttribute('data-card-id'));
      if (!cardId) return;
      fetch('/api/personal-clause', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ card_id: cardId }),
      })
        .then(function (response) {
          return response.ok ? response.json() : null;
        })
        .then(function (data) {
          if (!data || typeof data.clause !== 'string' || data.clause.length === 0) return;
          var text = node.querySelector('.personal-clause-text');
          if (!text) return;
          text.textContent = data.clause;
          node.removeAttribute('data-personal-clause-pending');
          node.hidden = false;
        })
        .catch(function () {});
    });
  }

  /** Chèn mảnh HTML đã escape phía máy chủ; vẫn bỏ <script> và thuộc tính on* cho chắc. */
  function insertFragment(html) {
    var template = document.createElement('template');
    template.innerHTML = html;
    Array.prototype.forEach.call(template.content.querySelectorAll('script, iframe, object, embed'), function (node) {
      node.remove();
    });
    Array.prototype.forEach.call(template.content.querySelectorAll('*'), function (node) {
      Array.prototype.slice.call(node.attributes).forEach(function (attr) {
        if (/^on/i.test(attr.name)) node.removeAttribute(attr.name);
      });
    });
    drawerBody.replaceChildren(template.content);
  }

  function setInert(on) {
    if (on) {
      drawerInert = Array.prototype.filter.call(document.body.children, function (node) {
        return node !== drawer && node !== drawerScrim && !node.classList.contains('toast') && !node.hasAttribute('inert');
      });
      drawerInert.forEach(function (node) {
        node.setAttribute('inert', '');
      });
    } else {
      drawerInert.forEach(function (node) {
        node.removeAttribute('inert');
      });
      drawerInert = [];
    }
  }

  function updateSteps() {
    Array.prototype.forEach.call(drawer.querySelectorAll('[data-drawer-step]'), function (button) {
      button.disabled = !neighbour(drawerCard, Number(button.getAttribute('data-drawer-step')));
    });
    var full = drawer.querySelector('[data-drawer-full]');
    if (full) full.setAttribute('href', '/news/' + drawerCard);
  }

  /**
   * Mở (hay đổi) tin trong ngăn. mode: 'push' (bấm từ danh sách), 'replace' (Tin trước/sau,
   * tin cùng chuyện), 'none' (từ popstate: địa chỉ đã đúng).
   */
  function openDrawer(id, trigger, mode) {
    ensureDrawer();
    var ticket = ++drawerLoading;
    var wasOpen = !drawer.hidden;
    fetch('/news/' + encodeURIComponent(id) + '?partial=1', { credentials: 'same-origin', cache: 'no-store' })
      .then(function (response) {
        return response.text().then(function (text) {
          return { status: response.status, text: text };
        });
      })
      .then(function (result) {
        if (ticket !== drawerLoading) return;
        if (result.status !== 200 && result.status !== 410 && result.status !== 404) throw new Error(String(result.status));
        if (!wasOpen) {
          drawerReturn = trigger || document.activeElement;
          drawerPrevTitle = document.title;
          drawerBodyOverflow = document.body.style.overflow;
          document.body.style.overflow = 'hidden';
          setInert(true);
          drawerScrim.hidden = false;
          drawer.hidden = false;
          document.documentElement.classList.add('drawer-open');
        }
        insertFragment(result.text);
        hydratePersonalClause(drawerBody);
        drawerCard = String(id);
        var detail = drawerBody.querySelector('[data-title]');
        document.title = detail ? detail.getAttribute('data-title') + ' · RIGHTLY Radar' : drawerPrevTitle;
        if (mode === 'push') history.pushState({ rightlyDrawer: drawerCard }, '', '/news/' + drawerCard);
        else if (mode === 'replace') history.replaceState({ rightlyDrawer: drawerCard }, '', '/news/' + drawerCard);
        drawerBody.scrollTop = 0;
        updateSteps();
        paintSaved(drawerBody);
        paintWatch(drawerBody);
        applyAccount(drawerBody);
        if (result.status === 200) {
          markRead(drawerCard);
          armDrawerOpen(drawerCard);
        } else {
          disarmDrawerOpen();
          // Tin đã gỡ hay không còn công khai: bỏ khỏi danh sách đang xem.
          Array.prototype.forEach.call(document.querySelectorAll('main [data-card-item="' + drawerCard + '"]'), function (item) {
            item.hidden = true;
          });
        }
        drawerBody.focus();
      })
      .catch(function () {
        if (ticket !== drawerLoading) return;
        // Không tải được mảnh: đi trang tin như không có JS.
        location.href = '/news/' + encodeURIComponent(id);
      });
  }

  function teardownDrawer() {
    if (!drawer || drawer.hidden) return;
    drawerLoading += 1;
    disarmDrawerOpen();
    drawer.hidden = true;
    drawerScrim.hidden = true;
    document.documentElement.classList.remove('drawer-open');
    drawerBody.replaceChildren();
    setInert(false);
    document.body.style.overflow = drawerBodyOverflow || '';
    document.title = drawerPrevTitle || document.title;
    var back = drawerReturn;
    drawerReturn = null;
    drawerCard = null;
    // Trả tiêu điểm về đúng thẻ đã mở (Tin sau có thể đã đổi sang thẻ khác).
    if (back && document.contains(back) && back.focus) back.focus();
  }

  function requestClose() {
    if (history.state && history.state.rightlyDrawer) history.back();
    else teardownDrawer();
  }

  window.addEventListener('popstate', function (event) {
    var state = event.state;
    if (state && state.rightlyDrawer) openDrawer(state.rightlyDrawer, null, 'none');
    else teardownDrawer();
  });

  // Chỉ các trang danh sách mới mở ngăn; trang /news thì đi link bình thường.
  if (page !== 'card') {
    document.addEventListener('click', function (event) {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      var link = event.target && event.target.closest ? event.target.closest('a[data-open-card]') : null;
      if (!link || !window.fetch || !window.history || !history.pushState) return;
      event.preventDefault();
      var id = link.getAttribute('data-open-card');
      var inDrawer = drawer && !drawer.hidden && drawer.contains(link);
      openDrawer(id, inDrawer ? drawerReturn : link, inDrawer ? 'replace' : 'push');
    });
  }

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      if (guestSheet && !guestSheet.hidden) {
        closeGuestSheet();
        return;
      }
      if (drawer && !drawer.hidden) {
        event.preventDefault();
        requestClose();
      }
      return;
    }
    if (event.key === 'Tab' && drawer && !drawer.hidden) {
      var focusable = Array.prototype.filter.call(
        drawer.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'),
        function (node) {
          return node.offsetParent !== null;
        },
      );
      if (focusable.length === 0) return;
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === drawerBody)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  /* ---------- form Nhận tin mỗi ngày (012_gate_metrics) ---------- */

  var subBlock = document.querySelector('[data-subscribe]');
  var subForm = subBlock ? subBlock.querySelector('[data-sub-form]') : null;

  function subSetMessage(text, isError) {
    if (!subBlock) return;
    var box = subBlock.querySelector('[data-sub-msg]');
    if (!box) return;
    box.textContent = text;
    box.className = isError ? 'sub-msg sub-msg-error' : 'sub-msg';
    box.hidden = false;
  }

  function subReplaceWithCompact() {
    if (!subBlock) return;
    subBlock.className = 'sub-block sub-block-compact';
    subBlock.innerHTML =
      '<p class="sub-compact">Đã đăng ký nhận tin <span aria-hidden="true">·</span> <a href="/unsubscribe">Huỷ</a></p>';
  }

  if (subBlock && window.fetch) {
    fetch('/api/subscribe', {
      headers: { accept: 'application/json' },
      credentials: 'same-origin',
    })
      .then(function (response) {
        return response.json();
      })
      .then(function (state) {
        if (state && state.subscribed) subReplaceWithCompact();
      })
      .catch(function () {});
  }

  if (subForm) {
    var addressInput = subForm.querySelector('[data-sub-address]');
    var channelInputs = subForm.querySelectorAll('input[name="channel"]');

    function paintChannel() {
      var channel = 'email';
      Array.prototype.forEach.call(channelInputs, function (input) {
        if (input.checked) channel = input.value;
      });
      if (!addressInput) return;
      if (channel === 'telegram') {
        addressInput.setAttribute('inputmode', 'text');
        addressInput.setAttribute('autocomplete', 'off');
        addressInput.setAttribute('placeholder', '@ten_telegram');
      } else {
        addressInput.setAttribute('inputmode', 'email');
        addressInput.setAttribute('autocomplete', 'email');
        addressInput.setAttribute('placeholder', 'email@example.com');
      }
    }

    Array.prototype.forEach.call(channelInputs, function (input) {
      input.addEventListener('change', paintChannel);
    });
    paintChannel();

    subForm.addEventListener('submit', function (event) {
      if (!window.fetch || !window.FormData) return;
      event.preventDefault();
      var data = new FormData(subForm);
      if (!data.get('ref') && refCode) data.set('ref', refCode);
      fetch('/api/subscribe', {
        method: 'POST',
        headers: { accept: 'application/json', 'x-rightly-fetch': '1' },
        credentials: 'same-origin',
        body: data,
      })
        .then(function (response) {
          return response.json().then(function (body) {
            return { ok: response.ok, body: body };
          });
        })
        .then(function (result) {
          if (!result.ok || !result.body || result.body.ok !== true) {
            var message =
              result.body && result.body.error ? result.body.error : 'Chưa gửi được. Thử lại.';
            subSetMessage(message, true);
            return;
          }
          subForm.hidden = true;
          if (!subBlock) return;
          var old = subBlock.querySelector('[data-sub-msg]');
          if (old) old.remove();
          var confirm = document.createElement('p');
          confirm.className = 'sub-msg';
          confirm.textContent = result.body.message || 'Đã ghi nhận.';
          subBlock.appendChild(confirm);
          if (result.body.cancelUrl) {
            var note = document.createElement('p');
            note.className = 'sub-msg-note';
            note.appendChild(document.createTextNode('Lưu link huỷ để dùng sau: '));
            var link = document.createElement('a');
            link.href = result.body.cancelUrl;
            link.textContent = result.body.cancelUrl;
            note.appendChild(link);
            subBlock.appendChild(note);
          }
        })
        .catch(function () {
          subSetMessage('Không gửi được. Kiểm tra kết nối rồi thử lại.', true);
        });
    });
  }

  /* ---------- Hồ sơ người đọc: tìm công ty để thêm ---------- */

  var profileSearch = document.querySelector('[data-profile-company-search]');
  if (profileSearch && window.fetch) {
    var profileSuggest = document.querySelector('[data-profile-suggest]');
    var profileSelected = document.querySelector('[data-profile-selected]');
    var profileTimer = null;

    function clearProfileSuggest() {
      if (!profileSuggest) return;
      profileSuggest.hidden = true;
      profileSuggest.replaceChildren();
    }

    function addProfileCompany(id, name) {
      if (!profileSelected || !id) return;
      var exists = Array.prototype.some.call(
        profileSelected.querySelectorAll('input[name="companies"]'),
        function (input) {
          return input.value === id;
        },
      );
      if (exists) {
        showToast('Công ty này đã có trong hồ sơ');
        return;
      }
      var item = document.createElement('li');
      var label = document.createElement('label');
      label.className = 'check-chip';
      var input = document.createElement('input');
      input.type = 'checkbox';
      input.name = 'companies';
      input.value = id;
      input.checked = true;
      var text = document.createElement('span');
      text.textContent = name || id;
      label.appendChild(input);
      label.appendChild(text);
      item.appendChild(label);
      profileSelected.appendChild(item);
      showToast('Đã thêm ' + (name || id) + '. Bấm Lưu hồ sơ để theo dõi');
    }

    function paintProfileSuggest(companies) {
      if (!profileSuggest) return;
      profileSuggest.replaceChildren();
      companies.forEach(function (company) {
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'chip';
        button.textContent = company.name;
        button.addEventListener('click', function () {
          addProfileCompany(company.id, company.name);
          profileSearch.value = '';
          clearProfileSuggest();
        });
        profileSuggest.appendChild(button);
      });
      profileSuggest.hidden = companies.length === 0;
    }

    profileSearch.addEventListener('input', function () {
      var q = profileSearch.value.trim();
      if (profileTimer) clearTimeout(profileTimer);
      if (q.length < 2) {
        clearProfileSuggest();
        return;
      }
      profileTimer = setTimeout(function () {
        fetch('/api/profile/companies?q=' + encodeURIComponent(q), {
          credentials: 'same-origin',
          cache: 'no-store',
        })
          .then(function (response) {
            return response.ok ? response.json() : { companies: [] };
          })
          .then(function (data) {
            paintProfileSuggest(Array.isArray(data.companies) ? data.companies : []);
          })
          .catch(function () {
            clearProfileSuggest();
          });
      }, 180);
    });

    document.addEventListener('click', function (event) {
      if (event.target === profileSearch) return;
      if (profileSuggest && profileSuggest.contains(event.target)) return;
      clearProfileSuggest();
    });
  }

  hydratePersonalClause(document);
})();
