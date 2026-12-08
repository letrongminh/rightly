-- 014_issue_brief — tiêu đề số (luận điểm) và phần mở số do vai Publisher viết
-- (planning/doc-nhu-san-pham-tin-ai.md mục 4, kien-truc/07 §12.4, B1c).
--
--  * issue.title_vi: tiêu đề số là MỘT LUẬN ĐIỂM, không phải "Số 312"
--    (template `issue_brief.title`, ≤ 90 ký tự). NULL = chưa viết hay viết
--    không đạt kiểm: khối "Số hôm nay" hiện "Số #<n>" thay thế, không chữ mẫu.
--  * issue.opening_json: mảng JSON các câu đã đạt kiểm, mỗi câu
--    {"kind":"item"|"pattern","card_id":<id>|null,"text":"…"}. Câu `item` gắn với
--    đúng một tin của số; câu `pattern` gọi tên mẫu hình chung và đứng cuối.
--    NULL = chưa có phần mở (không hiện gì thay thế).
--  * brief_model, brief_at: model và lúc viết (truy vết, giống card.text_origin).
--  * brief_attempts: số lượt viết đã thử; worker dừng thử ở 3.
-- Số đã có tiêu đề hay phần mở thì bất biến như danh sách tin của số.
-- `intro_vi` (migration 010) giữ nguyên cho số cũ; số mới dùng tiêu đề + phần mở.

ALTER TABLE issue ADD COLUMN title_vi TEXT NULL;
ALTER TABLE issue ADD COLUMN opening_json TEXT NULL;
ALTER TABLE issue ADD COLUMN brief_model TEXT NULL;
ALTER TABLE issue ADD COLUMN brief_at TEXT NULL;
ALTER TABLE issue ADD COLUMN brief_attempts INTEGER NOT NULL DEFAULT 0;
