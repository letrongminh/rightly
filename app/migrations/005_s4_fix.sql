-- 005_s4_fix — sửa lỗi chốt chi phí, thử lại, DSAR và purge (kien-truc/05 §4.2–4.7)
--
--  * budget_reservation.run_id: mã lần chạy (source_run.id) của ĐÚNG lần thử đã
--    giữ chỗ. `settle-cost` chốt theo (job_id, run_id), không đoán theo việc.
--  * budget_reservation.provider_run_ids_json: mã các lần gọi nhà cung cấp của
--    lần thử đó, để khoản giữ chỗ tự khai có/không có mã — quyết định được phép
--    chốt mù sau 24 giờ hay không.
--  * uq_cost_event_run: một lần chạy chỉ có MỘT dòng chi phí mỗi loại, dù worker
--    chốt hay `import-data` nhập lại. Giữ NULL run_id ngoài chỉ mục (chi phí
--    không gắn lần chạy như llm/notify vẫn được nhiều dòng).
--  * event_evidence: mọi mã bản ghi trong `evidence[]` của sự kiện, không chỉ
--    phần tử đầu. DSAR xoá được sự kiện trích bản ghi đã xoá ở bất kỳ vị trí nào.

ALTER TABLE budget_reservation ADD COLUMN run_id TEXT NULL;
ALTER TABLE budget_reservation ADD COLUMN provider_run_ids_json TEXT NOT NULL DEFAULT '[]';

CREATE UNIQUE INDEX uq_cost_event_run
  ON cost_event (source_id, run_id, kind)
  WHERE run_id IS NOT NULL;

CREATE TABLE event_evidence (
  event_id  TEXT NOT NULL REFERENCES event(event_id),
  record_id TEXT NOT NULL,
  PRIMARY KEY (event_id, record_id)
);

CREATE INDEX idx_event_evidence_record ON event_evidence (record_id);
