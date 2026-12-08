-- 015_pipeline_retry — một lượt thử lại duy nhất cho đề xuất hoãn vì lý do sửa được
-- (`worker pipeline`, quyết định CPO 08/12/2026).
--
-- `selection_proposal.pipeline_retry_count`: số lần `worker pipeline` đã thử lại
-- một đề xuất `compose_deferred` vì lý do viết lại được (length/voice/shape).
-- 0 = chưa thử lại; 1 = đã dùng lượt thử lại duy nhất. `defer_count` (008) vẫn
-- đếm mọi lần hoãn trong lượt viết; cột này tách riêng lượt thử lại GIỮA các lần
-- chạy để lỗi dữ liệu (event_age) và lỗi kiểm nền (number/name/negation/time…)
-- không bao giờ bị thử lại.
ALTER TABLE selection_proposal ADD COLUMN pipeline_retry_count INTEGER NOT NULL DEFAULT 0;
