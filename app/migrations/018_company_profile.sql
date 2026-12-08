-- 018_company_profile — đoạn mô tả trang Công ty, viết từ web công khai
-- (planning/doc-nhu-san-pham-tin-ai.md việc 7, CPO 08/12/2026).
--
--  * Mỗi dòng là bản mô tả MỚI NHẤT của một thực thể, ghi đè lần viết trước.
--  * sentences_json: mảng [{ text, url, evidence }]. `text` là câu người đọc thấy,
--    `url` là trang đã đọc, `evidence` là đoạn nguyên văn trên trang dùng để kiểm.
--    Chỉ câu đã qua kiểm nguồn mới được ghi vào đây.
--  * links_json: mảng [{ kind: 'web'|'github'|'x', url }] — chỉ link có nguồn thật
--    (miền của thực thể hoặc trang đã đọc trong lượt này).
--  * Không có bảng này hay câu nào đạt: trang Công ty hiện "đang thu thập thêm nguồn".
-- Bản ghi không phải nguồn dữ liệu tin; nguồn pháp lý là config/sources/web_research.json.

CREATE TABLE company_profile (
  entity_id      TEXT PRIMARY KEY REFERENCES entity(id),
  sentences_json TEXT NOT NULL DEFAULT '[]',
  links_json     TEXT NOT NULL DEFAULT '[]',
  model          TEXT NOT NULL,
  written_at     TEXT NOT NULL
);

CREATE INDEX idx_company_profile_written ON company_profile (written_at);
