-- 006_select — chọn tin bằng LLM và phân giải thực thể (kien-truc/05 §4.5, Q2)
--
--  * select_batch: một lần gọi LLM (một lô bản ghi), giữ prompt/model, số token
--    và lỗi. Phanh token trong ngày (maxTokensPerDay) cộng từ bảng này.
--  * selection_proposal: một thẻ LLM đề xuất. `status = 'proposed'` là thẻ hợp lệ
--    (chưa đăng — đăng thuộc S5b); `status = 'quarantined'` là thẻ trượt kiểm
--    khuôn, giữ lại kèm lý do để người xem, KHÔNG BAO GIỜ đăng.
--    UNIQUE(source_id, prompt_version, record_ids_json): chạy lại cùng prompt trên
--    cùng bản ghi không nhân đôi đề xuất. `record_ids_json` sắp xếp ổn định ở
--    tầng ứng dụng.
--
-- Không có cột owner ở đây: bản ghi chọn thuộc phạm vi dùng chung, và khoá
-- chống trùng theo đúng ba cột mà kien-truc/05 §4.5 nêu.

CREATE TABLE select_batch (
  id             INTEGER PRIMARY KEY,
  source_id      TEXT NOT NULL REFERENCES source(id),
  run_id         TEXT NOT NULL REFERENCES source_run(id),
  prompt_version TEXT NOT NULL,
  model_version  TEXT NOT NULL,
  n_records      INTEGER NOT NULL DEFAULT 0,
  tokens_in      INTEGER NOT NULL DEFAULT 0,
  tokens_out     INTEGER NOT NULL DEFAULT 0,
  status         TEXT NOT NULL CHECK (status IN ('ok', 'error')),
  error          TEXT NULL,
  created_at     TEXT NOT NULL
);

CREATE INDEX idx_select_batch_source_created ON select_batch (source_id, created_at);
CREATE INDEX idx_select_batch_created ON select_batch (created_at);

CREATE TABLE selection_proposal (
  id               INTEGER PRIMARY KEY,
  source_id        TEXT NOT NULL REFERENCES source(id),
  run_id           TEXT NOT NULL REFERENCES source_run(id),
  record_ids_json  TEXT NOT NULL DEFAULT '[]',
  entity_id        TEXT NULL REFERENCES entity(id),
  entity_name      TEXT NOT NULL,
  lane             TEXT NULL,
  tags_json        TEXT NOT NULL DEFAULT '[]',
  publish          INTEGER NOT NULL DEFAULT 1 CHECK (publish IN (0, 1)),
  reason           TEXT NULL,
  confidence       REAL NULL,
  status           TEXT NOT NULL CHECK (status IN ('proposed', 'quarantined')),
  quarantine_reason TEXT NULL,
  prompt_version   TEXT NOT NULL,
  model_version    TEXT NOT NULL,
  batch_id         INTEGER NULL REFERENCES select_batch(id),
  created_at       TEXT NOT NULL,
  UNIQUE (source_id, prompt_version, record_ids_json)
);

CREATE INDEX idx_selection_proposal_run ON selection_proposal (source_id, run_id, status);
CREATE INDEX idx_selection_proposal_entity ON selection_proposal (entity_id);
