-- 003_worker — sổ worker của lát A0/S2 (kien-truc/05 §4.3, §4.4, §4.9; prd/06 §3 #8, #9, #10)
--
--  * source_health: tự tạm dừng do hệ thống (lỗi/0 bản ghi/sụt), TÁCH khỏi công tắc
--    người bật/tắt ở source_switch. Chỉ admin.unpause hoặc health.recordRun ghi.
--  * worker_heartbeat: khoá một worker + nhịp sống cho người canh độc lập.
--  * notify_log: chống bão tin Telegram; dedupe_key + ts có chỉ mục.
--  * gate_decision: kết quả cổng ở bước đặt lịch và bước chạy, cho trang quản trị và --dry.
--
-- Tiền vẫn là INTEGER micro-USD ở các bảng khác; bảng ở file này không chứa tiền.

-- Nguồn bị xoá khỏi config/sources/ không bị xoá dòng: đánh dấu archived_at.
-- sync gỡ dấu khi bản khai quay lại; cổng và lịch bỏ qua nguồn đã lưu trữ.
ALTER TABLE source ADD COLUMN archived_at TEXT NULL;

-- Bản khai mới bị từ chối (có khoá đăng nhập/bí mật): KHÔNG lưu trữ nguồn.
-- Giữ dòng đã nhận trước đó, chỉ đánh dấu thời điểm + đường dẫn khoá; cổng chặn
-- nguồn cho tới khi một bản khai được nhận quay lại (sync xoá dấu).
ALTER TABLE source ADD COLUMN config_rejected_at TEXT NULL;
ALTER TABLE source ADD COLUMN config_rejected_path TEXT NULL;

-- Mỗi khoản giữ chỗ gắn với lease_token của lần nhận việc. Worker mất hạn thuê
-- không được chốt/trả khoản đã bị worker khác nhận lại (token khác).
ALTER TABLE budget_reservation ADD COLUMN lease_token TEXT NULL;

CREATE TABLE source_health (
  source_id        TEXT PRIMARY KEY REFERENCES source(id),
  paused           INTEGER NOT NULL DEFAULT 0 CHECK (paused IN (0, 1)),
  paused_at        TEXT NULL,
  pause_reason     TEXT NULL,
  consecutive_errors INTEGER NOT NULL DEFAULT 0 CHECK (consecutive_errors >= 0),
  consecutive_zero   INTEGER NOT NULL DEFAULT 0 CHECK (consecutive_zero >= 0),
  updated_at       TEXT NOT NULL
);

CREATE TABLE worker_heartbeat (
  worker_id        TEXT PRIMARY KEY,
  owner_token      TEXT NOT NULL DEFAULT '',            -- token ngẫu nhiên mỗi tiến trình; beat/release phải khớp
  pid              INTEGER NOT NULL,
  host             TEXT NOT NULL,
  started_at       TEXT NOT NULL,
  beat_at          TEXT NOT NULL
);

CREATE INDEX idx_worker_heartbeat_beat ON worker_heartbeat (beat_at);

CREATE TABLE notify_log (
  id               INTEGER PRIMARY KEY,
  ts               TEXT NOT NULL,
  dedupe_key       TEXT NOT NULL,
  kind             TEXT NOT NULL,
  text             TEXT NOT NULL,
  mode             TEXT NOT NULL CHECK (mode IN ('dry', 'live'))
);

CREATE INDEX idx_notify_log_dedupe ON notify_log (dedupe_key, ts);

CREATE TABLE gate_decision (
  id               INTEGER PRIMARY KEY,
  ts               TEXT NOT NULL,
  day_vn           TEXT NOT NULL,
  source_id        TEXT NOT NULL REFERENCES source(id),
  stage            TEXT NOT NULL CHECK (stage IN ('schedule', 'run')),
  allowed          INTEGER NOT NULL CHECK (allowed IN (0, 1)),
  reasons_json     TEXT NOT NULL DEFAULT '[]'
);

CREATE INDEX idx_gate_decision_source_ts ON gate_decision (source_id, ts);
