-- 002_queue_search — hàng việc có hạn thuê + tìm kiếm (kien-truc/05 §4.1, §4.3; kien-truc/01 §8.2)
--
--  * job.lease_token: mã thuê ngẫu nhiên mỗi lần nhận việc; complete/fail/heartbeat
--    chỉ được thao tác khi token khớp (chống worker cũ ghi đè sau khi hết hạn thuê).
--  * fts_card_vi / fts_card_en: bảng FTS5 độc lập, rowid = card.id. Tiếng Việt có
--    cột gập do tầng ứng dụng tính (NFD, bỏ dấu, đ→d) để gõ "duoc" ra "được".
--  * vec_card_eg2_768: vec0, KNN chính xác, partition key theo phạm vi tenant
--    ('' = dùng chung). Một bảng vec0 cho một model (EmbeddingGemma 2, 768 chiều).
--
-- vec0 cần extension sqlite-vec; migrate() nạp extension TRƯỚC khi áp file này.

ALTER TABLE job ADD COLUMN lease_token TEXT NULL;

-- Nhận lại việc có hạn thuê đã hết: status = 'running' AND locked_until < now.
CREATE INDEX idx_job_lease_reclaim ON job (status, locked_until);

CREATE VIRTUAL TABLE fts_card_vi USING fts5(
  headline,
  body,
  folded,
  tokenize = 'unicode61 remove_diacritics 2'
);

CREATE VIRTUAL TABLE fts_card_en USING fts5(
  headline,
  body,
  tokenize = 'unicode61 remove_diacritics 2'
);

CREATE VIRTUAL TABLE vec_card_eg2_768 USING vec0(
  card_id INTEGER PRIMARY KEY,
  owner_key TEXT PARTITION KEY,
  embedding float[768]
);
