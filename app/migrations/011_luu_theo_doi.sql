-- 011_luu_theo_doi — Lưu đồng bộ tài khoản và Theo dõi công ty (kien-truc/09 §8.5, CPO 06/12/2026)
--
--  * saved_card: tin người đọc đã bấm "Lưu" (đăng nhập). Khách vẫn lưu trong trình duyệt
--    (`rightly-saved-v1`); lúc đăng nhập, danh sách trong trình duyệt được gộp vào đây.
--  * watch_item: đúng thiết kế lát C (kien-truc/08 §3.1) để C0/C3 dùng lại, không đổi schema.
--    Bản này chỉ dùng kind = 'company', origin = 'manual'. Khoá chống trùng là cột sinh
--    `target_key` (cột NULL-able trong khoá duy nhất theo quy ước 001_core).
--  * watch_seen: lần cuối người đọc mở trang Theo dõi, để đếm "tin mới".
-- Xoá tài khoản (DSAR) xoá cứng cả ba bảng (readers/retention.ts).

CREATE TABLE saved_card (
  reader_id   TEXT NOT NULL REFERENCES reader(id),
  card_id     INTEGER NOT NULL REFERENCES card(id),
  saved_at    TEXT NOT NULL,
  PRIMARY KEY (reader_id, card_id)
);

CREATE INDEX idx_saved_card_reader ON saved_card (reader_id, saved_at);

CREATE TABLE watch_item (
  id             INTEGER PRIMARY KEY,
  reader_id      TEXT NOT NULL REFERENCES reader(id),
  kind           TEXT NOT NULL CHECK (kind IN ('company', 'competitor', 'topic', 'hypothesis')),
  entity_id      TEXT NULL REFERENCES entity(id),
  query          TEXT NULL,
  hypothesis_id  INTEGER NULL,
  origin         TEXT NOT NULL CHECK (origin IN ('profile', 'manual', 'import', 'research')),
  status         TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'confirm')),
  muted_until    TEXT NULL,
  created_at     TEXT NOT NULL,
  target_key     TEXT GENERATED ALWAYS AS (
    kind || ':' || ifnull(entity_id, '') || ':' || ifnull(query, '') || ':' || ifnull(hypothesis_id, '')
  ) VIRTUAL
);

CREATE UNIQUE INDEX idx_watch_item_target ON watch_item (reader_id, target_key);
CREATE INDEX idx_watch_item_reader ON watch_item (reader_id, status);
CREATE INDEX idx_watch_item_entity ON watch_item (entity_id);

CREATE TABLE watch_seen (
  reader_id  TEXT PRIMARY KEY REFERENCES reader(id),
  seen_at    TEXT NOT NULL
);

-- Truy vấn nóng của trang Theo dõi: thẻ của một thực thể, mới trước.
CREATE INDEX idx_card_entity_published ON card (entity_id, published_at);
