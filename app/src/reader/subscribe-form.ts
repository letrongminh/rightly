import { escapeHtml } from './format.ts';

/**
 * Khối "Nhận tin mỗi ngày" (planning/mo-radar-va-do-cong.md việc 4).
 * Form HTML thường: chạy được khi không có JS (POST /api/subscribe), và
 * rightly-ui.js nâng cấp thành gửi fetch + hiện kết quả tại chỗ.
 * Dùng ở đầu Radar (`page.tsx`) và cuối trang tin (`card-page.ts`).
 */
export function subscribeFormHtml(options: { ref?: string | null } = {}): string {
  const ref = options.ref ? `<input type="hidden" name="ref" value="${escapeHtml(options.ref)}">` : '';
  return `<section class="sub-block" data-subscribe aria-label="Nhận tin mỗi ngày">
  <form class="sub-form" method="post" action="/api/subscribe" data-sub-form>
    <p class="sub-title">Nhận tin mỗi ngày</p>
    <div class="sub-channels" role="radiogroup" aria-label="Kênh nhận tin">
      <label class="sub-channel"><input type="radio" name="channel" value="email" checked><span>Email</span></label>
      <label class="sub-channel"><input type="radio" name="channel" value="telegram"><span>Telegram</span></label>
    </div>
    <label class="sub-field">
      <span class="sub-visually-hidden">Địa chỉ nhận tin</span>
      <input class="sub-input" type="text" name="address" data-sub-address inputmode="email" autocomplete="email" placeholder="email@example.com" required maxlength="254">
    </label>
    <label class="sub-consent">
      <input type="checkbox" name="consent" value="1" required>
      <span>Đồng ý để RIGHTLY lưu địa chỉ này và gửi tin khi bắt đầu gửi (từ tháng 1/2027). Huỷ bất cứ lúc nào.</span>
    </label>
    <input class="sub-hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    ${ref}
    <button class="sub-submit" type="submit">Nhận tin</button>
    <p class="sub-note">Bắt đầu gửi từ tháng 1/2027.</p>
  </form>
  <p class="sub-msg" data-sub-msg role="status" hidden></p>
</section>`;
}

/** Một dòng khi trình duyệt đã có cookie đăng ký hợp lệ. */
export function subscribeCompactHtml(cancelHref = '/unsubscribe'): string {
  return `<section class="sub-block sub-block-compact" data-subscribe aria-label="Nhận tin mỗi ngày">
  <p class="sub-compact">Đã đăng ký nhận tin <span aria-hidden="true">·</span> <a href="${escapeHtml(cancelHref)}">Huỷ</a></p>
</section>`;
}
