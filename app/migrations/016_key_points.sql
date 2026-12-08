-- 016_key_points — "Ý chính" của một thẻ (planning/doc-nhu-san-pham-tin-ai.md Việc 5)
--
-- Mỗi thẻ đã đăng có 3–6 gạch đầu dòng, mỗi dòng MỘT sự thật cụ thể của tin
-- (con số, tên, giá, thời hạn, điều kiện) kèm đoạn nguồn nguyên văn để người
-- đọc mở ra xem. Chỉ ý đã đạt kiểm máy và kiểm chéo mới được lưu.
--
--  * key_points_json: mảng JSON
--      [{"text":"…","spans":[{"record_id","field","start","end","evidence"}]}]
--    `spans` là đoạn chứng nguyên văn do vai Auditor xác nhận (đã định vị lại
--    bằng locateEvidence), nên bấm ra là thấy đúng câu nguồn. NULL = chưa viết.
--  * key_points_model_version, key_points_written_at: model và lúc viết, để
--    truy vết như card.text_origin; `worker card key-points` dùng để biết thẻ
--    nào còn thiếu.
--  * key_points_attempts: số lượt đã thử viết; worker dừng thử ở 3 để một thẻ
--    không viết được không bị gọi LLM lại mãi.
ALTER TABLE card ADD COLUMN key_points_json TEXT NULL;
ALTER TABLE card ADD COLUMN key_points_model_version TEXT NULL;
ALTER TABLE card ADD COLUMN key_points_written_at TEXT NULL;
ALTER TABLE card ADD COLUMN key_points_attempts INTEGER NOT NULL DEFAULT 0;
