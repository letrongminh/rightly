-- 012_gate_metrics — đo cổng 25/12 và form "Nhận tin mỗi ngày"
-- (planning/mo-radar-va-do-cong.md việc 3–4, CPO 07/12/2026).
--
--  * visit_day: một dòng cho mỗi (người, ngày VN) — đo người xem quay lại ở
--    ≥ 2 ngày khác nhau trong cửa sổ 7 ngày. `visitor_key` là `a:<anon_id>`
--    (chỉ khi cookie đồng ý = yes) hoặc `r:<reader_id>` (người đăng nhập).
--    Người đọc `is_cpo = 1` KHÔNG vào bảng này. Không có khoá ngoại: dòng đo
--    không được kéo dài đời sống của reader, và xoá tài khoản (DSAR) chỉ xoá
--    theo mã người đọc ở tầng ứng dụng.
--  * visit_count_day: đếm gộp MỌI lượt xem (kể cả người không đồng ý cookie,
--    kể cả CPO), không có định danh.
--  * subscription: địa chỉ email/Telegram đã đồng ý nhận tin. Huỷ = XOÁ CỨNG
--    dòng, nên không có cột trạng thái; "còn hiệu lực" = còn dòng.
--    `cancel_token_hash` giữ sha256 của mã huỷ, không giữ mã thô.

CREATE TABLE visit_day (
  visitor_key   TEXT NOT NULL,
  day           TEXT NOT NULL,
  first_seen_at TEXT NOT NULL,
  ref_code      TEXT NULL,
  PRIMARY KEY (visitor_key, day)
);

CREATE INDEX idx_visit_day_day ON visit_day (day);
CREATE INDEX idx_visit_day_ref ON visit_day (ref_code);

CREATE TABLE visit_count_day (
  day   TEXT PRIMARY KEY,
  views INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE subscription (
  id                INTEGER PRIMARY KEY,
  channel           TEXT NOT NULL CHECK (channel IN ('email', 'telegram')),
  address           TEXT NOT NULL,
  address_norm      TEXT NOT NULL,
  consent_version   TEXT NOT NULL,
  cancel_token_hash TEXT NOT NULL UNIQUE,
  visitor_key       TEXT NULL,
  ref_code          TEXT NULL,
  created_at        TEXT NOT NULL,
  UNIQUE (channel, address_norm)
);

CREATE INDEX idx_subscription_created ON subscription (created_at);
