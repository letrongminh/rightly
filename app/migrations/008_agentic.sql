-- 008_agentic — agentic first: hoãn là trạng thái thật, nhật ký agent, con trỏ template
-- (kien-truc/07 §0.3, §0.4 mục 3, 5, 8, 9; kien-truc/06 B1d1).
--
--  * selection_proposal: DỰNG LẠI để thêm trạng thái `compose_deferred` và ba cột
--    `defer_count`, `next_retry_at`, `last_error_json`. Giữ NGUYÊN UNIQUE
--    (source_id, prompt_version, record_ids_json) và hai chỉ mục của 007, để lệnh
--    upsert `ON CONFLICT` của select.ts vẫn chạy trên bảng mới.
--  * compose_batch: DỰNG LẠI để nhận thêm status `deferred` (quyết định hoãn tin).
--    Giữ nguyên các cột và ba chỉ mục của 007; `fallback` giữ cho dòng cũ, không sinh mới.
--  * agent_action: nhật ký CHỈ THÊM (trigger như audit_log), đủ trường để kiểm và
--    để học: vai, hành động, đối tượng, attempt/parent/undo, quyết định + bằng chứng,
--    chữ thô + hash, model/prompt/template, token, độ trễ, chi phí, kết quả.
--  * model_binding: đổi model phải qua bộ đo (role, model, params_hash, eval_run_id).
--  * template_active: con trỏ template đang chạy theo section/event_type, không cần commit.
--  * issue_skipped / issue_correction: ngày không gửi được số; đính chính tin đã gửi bị Gỡ.
--
-- migrate.ts chạy mỗi tệp trong BEGIN IMMEDIATE với foreign_keys=ON, nên
-- `foreign_keys=OFF` vô tác dụng; dùng `defer_foreign_keys=ON` để hoãn kiểm tới COMMIT.

PRAGMA defer_foreign_keys = ON;

-- Hai bảng con đang giữ khoá ngoại tới hai bảng phải dựng lại. Runner bật
-- foreign_keys=ON và không tắt được trong transaction, nên phải cất dữ liệu
-- con ra bảng tạm không khoá ngoại, bỏ bảng con, dựng lại bảng cha, rồi dựng
-- lại bảng con và trả dữ liệu về. Không mất dòng nào.
CREATE TABLE compose_check_backup AS SELECT * FROM compose_check;
DROP TABLE compose_check;

CREATE TABLE compose_batch_backup AS SELECT * FROM compose_batch;
DROP TABLE compose_batch;

-- ============ DỰNG LẠI selection_proposal (PHẢI LÀM TRƯỚC) ============

CREATE TABLE selection_proposal_new (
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
  status           TEXT NOT NULL
                   CHECK (status IN ('proposed', 'quarantined', 'published',
                                     'publish_failed', 'compose_deferred')),
  quarantine_reason TEXT NULL,
  publish_error    TEXT NULL,
  defer_count      INTEGER NOT NULL DEFAULT 0,
  next_retry_at    TEXT NULL,
  last_error_json  TEXT NULL,
  prompt_version   TEXT NOT NULL,
  model_version    TEXT NOT NULL,
  batch_id         INTEGER NULL REFERENCES select_batch(id),
  created_at       TEXT NOT NULL,
  UNIQUE (source_id, prompt_version, record_ids_json)
);

INSERT INTO selection_proposal_new (
  id, source_id, run_id, record_ids_json, entity_id, entity_name, lane, tags_json,
  publish, reason, confidence, status, quarantine_reason, publish_error,
  defer_count, next_retry_at, last_error_json,
  prompt_version, model_version, batch_id, created_at
)
SELECT
  id, source_id, run_id, record_ids_json, entity_id, entity_name, lane, tags_json,
  publish, reason, confidence, status, quarantine_reason, publish_error,
  0, NULL, NULL,
  prompt_version, model_version, batch_id, created_at
FROM selection_proposal;

DROP TABLE selection_proposal;
ALTER TABLE selection_proposal_new RENAME TO selection_proposal;

CREATE INDEX idx_selection_proposal_run ON selection_proposal (source_id, run_id, status);
CREATE INDEX idx_selection_proposal_entity ON selection_proposal (entity_id);

-- ============ DỰNG LẠI compose_batch: thêm status deferred ============

CREATE TABLE compose_batch_new (
  id               INTEGER PRIMARY KEY,
  card_id          INTEGER NULL REFERENCES card(id),
  proposal_id      INTEGER NULL REFERENCES selection_proposal(id),
  template_id      TEXT NULL,
  template_version INTEGER NULL,
  model_version    TEXT NULL,
  prompt_hash      TEXT NULL,
  tokens_in        INTEGER NOT NULL DEFAULT 0,
  tokens_out       INTEGER NOT NULL DEFAULT 0,
  status           TEXT NOT NULL CHECK (status IN ('ok', 'error', 'fallback', 'deferred')),
  error            TEXT NULL,
  created_at       TEXT NOT NULL
);

INSERT INTO compose_batch_new (
  id, card_id, proposal_id, template_id, template_version, model_version, prompt_hash,
  tokens_in, tokens_out, status, error, created_at
)
SELECT
  id, card_id, proposal_id, template_id, template_version, model_version, prompt_hash,
  tokens_in, tokens_out, status, error, created_at
FROM compose_batch_backup;

DROP TABLE compose_batch_backup;
ALTER TABLE compose_batch_new RENAME TO compose_batch;

CREATE INDEX idx_compose_batch_created ON compose_batch (created_at);
CREATE INDEX idx_compose_batch_card ON compose_batch (card_id);
CREATE INDEX idx_compose_batch_proposal ON compose_batch (proposal_id);

-- Dựng lại compose_check (giữ khoá ngoại và chỉ mục của 007), trả dòng đã cất.
CREATE TABLE compose_check (
  id               INTEGER PRIMARY KEY,
  compose_batch_id INTEGER NOT NULL REFERENCES compose_batch(id),
  check_name       TEXT NOT NULL,
  offending_text   TEXT NULL,
  created_at       TEXT NOT NULL
);

INSERT INTO compose_check (id, compose_batch_id, check_name, offending_text, created_at)
SELECT id, compose_batch_id, check_name, offending_text, created_at
FROM compose_check_backup;

DROP TABLE compose_check_backup;
CREATE INDEX idx_compose_check_batch ON compose_check (compose_batch_id);

-- ============ NHẬT KÝ AGENT (CHỈ THÊM) ============

CREATE TABLE agent_action (
  id               INTEGER PRIMARY KEY,
  role             TEXT NOT NULL,                 -- writer | repair | verifier | editor | optimizer | issue
  action           TEXT NOT NULL,                 -- compose | repair | verify | remove | restore | apply_template ...
  object_type      TEXT NULL,                     -- selection_proposal | card | issue ...
  object_id        TEXT NULL,
  proposal_id      INTEGER NULL,
  card_id          INTEGER NULL,
  attempt          INTEGER NOT NULL DEFAULT 0,    -- 0..2 cho vai Viết/Sửa
  parent_id        INTEGER NULL REFERENCES agent_action(id),
  undo_of          INTEGER NULL REFERENCES agent_action(id),
  decision_json    TEXT NOT NULL DEFAULT '{}',
  evidence_json    TEXT NOT NULL DEFAULT '{}',
  raw_output_text  TEXT NULL,                     -- giữ 90 ngày, sau đó chỉ còn hash
  raw_output_hash  TEXT NULL,
  model_fingerprint TEXT NULL,
  model_version    TEXT NULL,
  prompt_version   TEXT NULL,
  prompt_hash      TEXT NULL,
  template_id      TEXT NULL,
  template_version INTEGER NULL,
  tokens_in        INTEGER NOT NULL DEFAULT 0,
  tokens_out       INTEGER NOT NULL DEFAULT 0,
  cost_micro_usd   INTEGER NOT NULL DEFAULT 0,
  latency_ms       INTEGER NOT NULL DEFAULT 0,
  reversible       INTEGER NOT NULL DEFAULT 1 CHECK (reversible IN (0, 1)),
  outcome          TEXT NULL,
  outcome_at       TEXT NULL,
  outcome_signal   TEXT NULL,
  created_at       TEXT NOT NULL
);

CREATE INDEX idx_agent_action_object ON agent_action (object_type, object_id);
CREATE INDEX idx_agent_action_role_created ON agent_action (role, created_at);
CREATE INDEX idx_agent_action_proposal ON agent_action (proposal_id);
CREATE INDEX idx_agent_action_card ON agent_action (card_id);

CREATE TRIGGER agent_action_no_update
BEFORE UPDATE ON agent_action
BEGIN
  SELECT RAISE(ABORT, 'agent_action is append-only: UPDATE bị chặn (kien-truc/07 §0.4 mục 8)');
END;

CREATE TRIGGER agent_action_no_delete
BEFORE DELETE ON agent_action
BEGIN
  SELECT RAISE(ABORT, 'agent_action is append-only: DELETE bị chặn (kien-truc/07 §0.4 mục 8)');
END;

-- ============ ĐỔI MODEL PHẢI QUA BỘ ĐO ============

CREATE TABLE model_binding (
  role         TEXT NOT NULL,
  model_id     TEXT NOT NULL,
  params_hash  TEXT NOT NULL,
  eval_run_id  TEXT NULL,
  approved_at  TEXT NULL,
  metrics_json TEXT NOT NULL DEFAULT '{}',
  created_at   TEXT NOT NULL,
  PRIMARY KEY (role, model_id, params_hash)
);

CREATE INDEX idx_model_binding_role ON model_binding (role, approved_at);

-- ============ CON TRỎ TEMPLATE ĐANG CHẠY ============

CREATE TABLE template_active (
  section          TEXT NOT NULL,
  event_type       TEXT NOT NULL DEFAULT '*',      -- '*' = mặc định của section
  template_id      TEXT NOT NULL,
  template_version INTEGER NOT NULL,
  updated_at       TEXT NOT NULL,
  PRIMARY KEY (section, event_type)
);

-- ============ NGÀY KHÔNG GỬI ĐƯỢC SỐ ============

CREATE TABLE issue_skipped (
  id             INTEGER PRIMARY KEY,
  day_vn         TEXT NOT NULL,
  reason         TEXT NOT NULL,
  cards_ok       INTEGER NOT NULL DEFAULT 0,
  cards_deferred INTEGER NOT NULL DEFAULT 0,
  tokens_used    INTEGER NOT NULL DEFAULT 0,
  created_at     TEXT NOT NULL,
  UNIQUE (day_vn, reason)
);

CREATE INDEX idx_issue_skipped_day ON issue_skipped (day_vn);

-- ============ ĐÍNH CHÍNH TIN ĐÃ GỬI BỊ GỠ ============

CREATE TABLE issue_correction (
  id          INTEGER PRIMARY KEY,
  issue_no    INTEGER NOT NULL REFERENCES issue(issue_no),
  card_id     INTEGER NOT NULL REFERENCES card(id),
  reason      TEXT NOT NULL,
  text        TEXT NOT NULL,
  delivered_at TEXT NULL,
  created_at  TEXT NOT NULL,
  UNIQUE (issue_no, card_id)
);

CREATE INDEX idx_issue_correction_card ON issue_correction (card_id);
