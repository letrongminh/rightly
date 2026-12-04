-- 004_s4 — chạy nguồn thật, nhập lại data/, chốt chi phí, vòng đời dữ liệu (kien-truc/05 §4.2–4.7)
--
--  * source_run.job_id: việc `fetch` đã sinh lần chạy, để `settle-cost` tìm khoản
--    giữ chỗ còn `held` sau khi chi phí chưa chốt.
--  * source_run.provider_run_ids_json: mã các lần gọi nhà cung cấp (Apify) trong
--    một lần chạy script; `settle-cost` đọc lại `usageTotalUsd` của từng mã.
--  * source_record.purged_at: đánh dấu bản ghi đã bị `purge`/`dsar` xoá văn bản
--    (giữ câu trích ≤ 300 ký tự, link, nhãn) — không xoá dòng để còn truy vết.
--  * raw_envelope.purged_at: đánh dấu siêu dữ liệu phong bì đã quá hạn lưu.

ALTER TABLE source_run ADD COLUMN job_id INTEGER NULL;
ALTER TABLE source_run ADD COLUMN provider_run_ids_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE source_run ADD COLUMN quarantine_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE source_run ADD COLUMN quarantine_reasons_json TEXT NOT NULL DEFAULT '{}';
CREATE INDEX idx_source_run_source_started ON source_run (source_id, started_at);
CREATE INDEX idx_source_run_pending ON source_run (cost_status, finished_at);

ALTER TABLE source_record ADD COLUMN purged_at TEXT NULL;
ALTER TABLE raw_envelope ADD COLUMN purged_at TEXT NULL;
