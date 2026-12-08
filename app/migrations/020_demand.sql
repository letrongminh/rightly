-- 020_demand — Nhu cầu thị trường (planning/nhu-cau-thi-truong.md việc 1 + 2).
--
-- Ba bảng:
--  * demand_cluster: một cụm nhu cầu ("thị trường đang hỏi/mua/tuyển gì"). Loại
--    dùng tiếng Anh (`ask` | `buy` | `hire`) để code/URL ổn định; nhãn hiển thị
--    là tiếng Việt. Cụm bị gộp giữ dòng và trỏ `merged_into` sang cụm còn sống,
--    nên tách lại (`demand split`) chỉ cần xoá con trỏ này.
--  * demand_signal: một bản ghi nguồn đã được xác nhận là tín hiệu nhu cầu.
--    `record_id` là khoá chính: mỗi bản ghi chỉ thuộc tối đa MỘT cụm, và đã có
--    tín hiệu thì không hỏi LLM lại. `quote` là câu trích NGUYÊN VĂN trong
--    `quote_field` (`title` | `text`) — bộ kiểm ở tầng ứng dụng đã đối chiếu.
--    `merged_from` giữ cụm gốc của tín hiệu khi bị gộp, để `demand split` trả
--    tín hiệu về đúng cụm (một tầng: mỗi lần gộp ghi đè cụm gốc gần nhất).
--  * demand_skip: bản ghi đã xét nhưng bị loại, kèm lý do. Có dòng ở đây thì
--    lần chạy sau KHÔNG gửi lại LLM (tự động hoàn toàn, không có hàng chờ duyệt).
--
-- demand_batch chỉ để đếm token theo ngày VN (trần `demand.maxTokensPerDay`)
-- và in báo cáo; nội dung nghiệp vụ nằm ở hai bảng trên.

CREATE TABLE demand_cluster (
  id          TEXT PRIMARY KEY,
  kind        TEXT NOT NULL CHECK (kind IN ('ask', 'buy', 'hire')),
  label       TEXT NOT NULL,
  slug        TEXT NOT NULL,
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  merged_into TEXT NULL REFERENCES demand_cluster(id)
);

-- Chỉ cụm còn sống mới giữ slug: sau khi gộp, nhãn của cụm đã gộp có thể được
-- dùng lại cho cụm mới mà không đụng chỉ mục.
CREATE UNIQUE INDEX ux_demand_cluster_live_slug
  ON demand_cluster (kind, slug)
  WHERE merged_into IS NULL;
CREATE INDEX idx_demand_cluster_kind ON demand_cluster (kind, merged_into);

CREATE TABLE demand_signal (
  record_id   TEXT PRIMARY KEY REFERENCES source_record(record_id),
  cluster_id  TEXT NOT NULL REFERENCES demand_cluster(id),
  kind        TEXT NOT NULL CHECK (kind IN ('ask', 'buy', 'hire')),
  quote       TEXT NOT NULL CHECK (length(quote) BETWEEN 6 AND 300),
  quote_field TEXT NOT NULL CHECK (quote_field IN ('title', 'text')),
  occurred_at TEXT NOT NULL,
  source_id   TEXT NOT NULL REFERENCES source(id),
  merged_from TEXT NULL REFERENCES demand_cluster(id),
  model       TEXT NULL,
  assigned_at TEXT NOT NULL
);

CREATE INDEX idx_demand_signal_cluster ON demand_signal (cluster_id);
CREATE INDEX idx_demand_signal_occurred ON demand_signal (occurred_at);

CREATE TABLE demand_skip (
  record_id  TEXT PRIMARY KEY REFERENCES source_record(record_id),
  reason     TEXT NOT NULL,
  checked_at TEXT NOT NULL
);

CREATE INDEX idx_demand_skip_reason ON demand_skip (reason);

CREATE TABLE demand_batch (
  id         INTEGER PRIMARY KEY,
  operation  TEXT NOT NULL CHECK (operation IN ('assign', 'merge')),
  model      TEXT NOT NULL,
  n_records  INTEGER NOT NULL,
  tokens_in  INTEGER NOT NULL DEFAULT 0,
  tokens_out INTEGER NOT NULL DEFAULT 0,
  status     TEXT NOT NULL CHECK (status IN ('ok', 'error')),
  error      TEXT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX idx_demand_batch_created ON demand_batch (created_at);
