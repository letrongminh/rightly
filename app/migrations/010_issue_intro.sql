-- 010_issue_intro — câu mở đầu của mỗi số do vai Publisher (LLM) viết (kien-truc/07 §0.5, B1c)
--
--  * issue.intro_vi: một câu mở số, chỉ nói về các tin trong số (template
--    `issue_intro.mo_so`, ≤ 160 ký tự). NULL = chưa viết hay viết không đạt kiểm:
--    trang số không hiện câu mở, không bao giờ hiện chữ mẫu (Agentic first).
--  * intro_model, intro_at: model và lúc viết (truy vết, giống card.text_origin).
--  * intro_attempts: số lượt viết đã thử; worker dừng thử ở 3.
-- Câu mở viết MỘT lần sau khi chốt số rồi bất biến như danh sách tin của số.

ALTER TABLE issue ADD COLUMN intro_vi TEXT NULL;
ALTER TABLE issue ADD COLUMN intro_model TEXT NULL;
ALTER TABLE issue ADD COLUMN intro_at TEXT NULL;
ALTER TABLE issue ADD COLUMN intro_attempts INTEGER NOT NULL DEFAULT 0;
