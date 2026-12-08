-- 022_personal_clause — câu nối cá nhân ở cuối Nhận định
-- (planning/tin-noi-ve-minh.md việc 3, CPO 07/12/2026).
--
-- Bảng `personal_clause` do 007 dựng khi chưa có người đọc đăng nhập: khoá
-- (card_id, match_key, template_version, model_version) và không có cột trạng
-- thái. Việc 3 mở khoá theo HỒ SƠ người đọc (`profile_hash`) và cần nhớ cả
-- trường hợp tin không chạm mảng, nên dựng lại bảng:
--
--   card_id + profile_hash           một dòng cho mỗi tin × hồ sơ đã chuẩn hoá
--   relevant = 1, status = 'ok'      câu đạt kiểm nguồn/giọng, hiện cuối Nhận định
--   relevant = 0, status = 'not_relevant'  LLM trả tin không chạm mảng của hồ sơ
--   relevant = 0, status = 'rejected'      có câu nhưng trượt kiểm nguồn/giọng
--
-- `profile_hash` là sha256 của product + segments sau khi gập chữ và sắp xếp,
-- nên hai người khai giống nhau dùng chung một dòng và chỉ tốn một lần gọi LLM.
-- Lần gọi LLM lỗi hay chạm trần token KHÔNG ghi dòng: lần xem sau còn thử lại.
--
-- Dữ liệu cũ (nếu có) được giữ: coi `match_key` cũ là một `profile_hash` và câu
-- cũ là câu đạt kiểm; `created_at` cũ thành `written_at` (thời hạn lưu vẫn 90
-- ngày, `src/readers/retention.ts`).

PRAGMA defer_foreign_keys = ON;

CREATE TABLE personal_clause_new (
  card_id      INTEGER NOT NULL REFERENCES card(id),
  profile_hash TEXT NOT NULL,
  clause       TEXT NULL,
  relevant     INTEGER NOT NULL DEFAULT 0 CHECK (relevant IN (0, 1)),
  status       TEXT NOT NULL CHECK (status IN ('ok', 'not_relevant', 'rejected')),
  model        TEXT NULL,
  written_at   TEXT NOT NULL,
  PRIMARY KEY (card_id, profile_hash)
);

INSERT OR IGNORE INTO personal_clause_new
  (card_id, profile_hash, clause, relevant, status, model, written_at)
SELECT card_id, match_key, clause, 1, 'ok', model_version, created_at
  FROM personal_clause;

DROP TABLE personal_clause;

ALTER TABLE personal_clause_new RENAME TO personal_clause;

CREATE INDEX idx_personal_clause_written ON personal_clause (written_at);
