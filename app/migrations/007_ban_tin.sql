-- 007_ban_tin — bản tin công khai, dây chuyền tự đăng và đo người đọc (kien-truc/06 §4, kien-truc/07 §3.3/§6.4)
--
--  * selection_proposal: SQLite không sửa được CHECK, nên DỰNG LẠI bảng TRƯỚC mọi
--    bảng khác tham chiếu tới nó. Giữ NGUYÊN UNIQUE (source_id, prompt_version,
--    record_ids_json), mọi cột/mặc định/khoá ngoại của 006, và dựng lại đúng hai
--    chỉ mục idx_selection_proposal_run / idx_selection_proposal_entity. Thêm
--    trạng thái published / publish_failed và cột publish_error.
--    migrate.ts chạy mỗi tệp trong BEGIN IMMEDIATE với foreign_keys=ON, nên
--    `foreign_keys=OFF` là vô tác dụng; dùng `defer_foreign_keys=ON` để hoãn kiểm
--    khoá ngoại tới lúc COMMIT.
--  * card: ALTER ADD (không dựng lại bảng) một chủ cho chữ đã đăng:
--    text_origin ('llm' | 'template'), template_id, template_version, prompt_hash.
--    Chữ vẫn nằm ở headline_vi/body_vi/consequence_vi có sẵn (E-A3: bỏ card_text).
--  * cost_event: khoá chống trùng thêm `origin` (OV 12) để chi phí compose không
--    bị bỏ khi cùng lần chạy cũng có chi phí select. ifnull(origin,'') để dòng
--    origin NULL vẫn chống trùng như trước.
--
-- Thời hạn lưu (kien-truc/06 §4): read_event/anon_id 90 ngày; personal_clause tới
-- khi thẻ bị Gỡ, tối đa 90 ngày; issue_delivery/telegram_update 90 ngày;
-- survey_answer 12 tháng; session tới hạn/thu hồi. DSAR xoá cứng theo prd/06 #4.

PRAGMA defer_foreign_keys = ON;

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
                   CHECK (status IN ('proposed', 'quarantined', 'published', 'publish_failed')),
  quarantine_reason TEXT NULL,
  publish_error    TEXT NULL,
  prompt_version   TEXT NOT NULL,
  model_version    TEXT NOT NULL,
  batch_id         INTEGER NULL REFERENCES select_batch(id),
  created_at       TEXT NOT NULL,
  UNIQUE (source_id, prompt_version, record_ids_json)
);

INSERT INTO selection_proposal_new (
  id, source_id, run_id, record_ids_json, entity_id, entity_name, lane, tags_json,
  publish, reason, confidence, status, quarantine_reason, publish_error,
  prompt_version, model_version, batch_id, created_at
)
SELECT
  id, source_id, run_id, record_ids_json, entity_id, entity_name, lane, tags_json,
  publish, reason, confidence, status, quarantine_reason, NULL,
  prompt_version, model_version, batch_id, created_at
FROM selection_proposal;

DROP TABLE selection_proposal;
ALTER TABLE selection_proposal_new RENAME TO selection_proposal;

CREATE INDEX idx_selection_proposal_run ON selection_proposal (source_id, run_id, status);
CREATE INDEX idx_selection_proposal_entity ON selection_proposal (entity_id);

-- ============ THẺ: MỘT CHỦ CHO CHỮ ĐÃ ĐĂNG ============

ALTER TABLE card ADD COLUMN text_origin TEXT
  CHECK (text_origin IN ('llm', 'template') OR text_origin IS NULL);
ALTER TABLE card ADD COLUMN template_id TEXT NULL;
ALTER TABLE card ADD COLUMN template_version INTEGER NULL;
ALTER TABLE card ADD COLUMN prompt_hash TEXT NULL;

-- ============ DÂY CHUYỀN NỘI DUNG (compose) ============

CREATE TABLE compose_batch (
  id               INTEGER PRIMARY KEY,
  card_id          INTEGER NULL REFERENCES card(id),
  proposal_id      INTEGER NULL REFERENCES selection_proposal(id),
  template_id      TEXT NULL,
  template_version INTEGER NULL,
  model_version    TEXT NULL,
  prompt_hash      TEXT NULL,
  tokens_in        INTEGER NOT NULL DEFAULT 0,
  tokens_out       INTEGER NOT NULL DEFAULT 0,
  status           TEXT NOT NULL CHECK (status IN ('ok', 'error', 'fallback')),
  error            TEXT NULL,
  created_at       TEXT NOT NULL
);

-- Cộng token compose vào cùng trần select.maxTokensPerDay: đọc theo created_at.
CREATE INDEX idx_compose_batch_created ON compose_batch (created_at);
CREATE INDEX idx_compose_batch_card ON compose_batch (card_id);
CREATE INDEX idx_compose_batch_proposal ON compose_batch (proposal_id);

CREATE TABLE compose_check (
  id               INTEGER PRIMARY KEY,
  compose_batch_id INTEGER NOT NULL REFERENCES compose_batch(id),
  check_name       TEXT NOT NULL,
  offending_text   TEXT NULL,
  created_at       TEXT NOT NULL
);

CREATE INDEX idx_compose_check_batch ON compose_check (compose_batch_id);

-- Câu nối cá nhân sinh sẵn, khoá theo mã DB (không theo người): hai người cùng
-- khai một sản phẩm dùng chung một câu (kien-truc/07 §3.3).
CREATE TABLE personal_clause (
  id               INTEGER PRIMARY KEY,
  card_id          INTEGER NOT NULL REFERENCES card(id),
  match_key        TEXT NOT NULL,
  template_version INTEGER NOT NULL,
  model_version    TEXT NOT NULL,
  clause           TEXT NOT NULL,
  created_at       TEXT NOT NULL,
  UNIQUE (card_id, match_key, template_version, model_version)
);

CREATE INDEX idx_personal_clause_card ON personal_clause (card_id);

-- ============ NGƯỜI ĐỌC VÀ NGƯỜI ĐƯỢC MỜI ============

CREATE TABLE reader (
  id               TEXT PRIMARY KEY,
  google_sub       TEXT NOT NULL UNIQUE,
  email            TEXT NOT NULL,
  display_name     TEXT NULL,
  is_cpo           INTEGER NOT NULL DEFAULT 0 CHECK (is_cpo IN (0, 1)),
  referred_by_code TEXT NULL,
  created_at       TEXT NOT NULL,
  deleted_at       TEXT NULL
);

CREATE INDEX idx_reader_email ON reader (email);

-- Người CPO mời: DB CHỈ có tên hiển thị, không có tên thật. Mã ký dùng cho
-- /start <mã mời> (B1a2); reader_id nối khi người đó đăng nhập và bấm "đây là tôi".
CREATE TABLE invitee (
  id               TEXT PRIMARY KEY,
  display_name     TEXT NOT NULL,
  signing_code     TEXT NOT NULL UNIQUE,
  telegram_chat_id TEXT NULL,
  reader_id        TEXT NULL REFERENCES reader(id),
  created_at       TEXT NOT NULL
);

CREATE INDEX idx_invitee_chat ON invitee (telegram_chat_id);
CREATE INDEX idx_invitee_reader ON invitee (reader_id);

CREATE TABLE reader_profile (
  reader_id        TEXT PRIMARY KEY REFERENCES reader(id),
  product          TEXT NULL,
  competitors_json TEXT NOT NULL DEFAULT '[]',
  segments_json    TEXT NOT NULL DEFAULT '[]',
  market           TEXT NULL,
  updated_at       TEXT NOT NULL
);

-- ============ SỐ BẢN TIN ============

CREATE TABLE issue (
  issue_no         INTEGER PRIMARY KEY,
  day_vn           TEXT NOT NULL,
  closed_at        TEXT NULL,
  sent_at          TEXT NULL,
  created_at       TEXT NOT NULL
);

CREATE INDEX idx_issue_day ON issue (day_vn);
CREATE INDEX idx_issue_sent ON issue (sent_at);

CREATE TABLE issue_card (
  issue_no         INTEGER NOT NULL REFERENCES issue(issue_no),
  card_id          INTEGER NOT NULL REFERENCES card(id),
  position         INTEGER NOT NULL,
  UNIQUE (issue_no, card_id)
);

CREATE INDEX idx_issue_card_card ON issue_card (card_id);

-- Giữ chỗ trước khi gửi: một (số, người) chỉ một dòng (E-A2). status theo
-- kien-truc/06 §14.2: pending → delivered | error | ambiguous (mơ hồ thì KHÔNG gửi lại).
CREATE TABLE issue_delivery (
  id                  INTEGER PRIMARY KEY,
  issue_no            INTEGER NOT NULL REFERENCES issue(issue_no),
  invitee_id          TEXT NOT NULL REFERENCES invitee(id),
  code                TEXT NOT NULL,
  status              TEXT NOT NULL DEFAULT 'pending'
                      CHECK (status IN ('pending', 'delivered', 'error', 'ambiguous')),
  delivered_at        TEXT NULL,
  attempts            INTEGER NOT NULL DEFAULT 0,
  last_error          TEXT NULL,
  telegram_message_id TEXT NULL,
  created_at          TEXT NOT NULL,
  UNIQUE (issue_no, invitee_id)
);

CREATE INDEX idx_issue_delivery_issue_status ON issue_delivery (issue_no, status);
CREATE INDEX idx_issue_delivery_invitee ON issue_delivery (invitee_id);

-- ============ ĐO ĐỌC VÀ TƯƠNG TÁC ============

-- anon_id chỉ có khi khách đã bấm đồng ý banner cookie (D8); chưa đồng ý thì NULL
-- (chỉ đếm gộp). Không ghi với bot/HEAD/prefetch.
CREATE TABLE read_event (
  id               INTEGER PRIMARY KEY,
  reader_id        TEXT NULL REFERENCES reader(id),
  invitee_id       TEXT NULL REFERENCES invitee(id),
  anon_id          TEXT NULL,
  kind             TEXT NOT NULL CHECK (kind IN ('issue_open', 'card_open', 'card_click_out')),
  issue_no         INTEGER NULL REFERENCES issue(issue_no),
  card_id          INTEGER NULL REFERENCES card(id),
  share_code       TEXT NULL,
  created_at       TEXT NOT NULL
);

CREATE INDEX idx_read_event_issue_kind ON read_event (issue_no, kind);
CREATE INDEX idx_read_event_invitee_issue ON read_event (invitee_id, issue_no);
CREATE INDEX idx_read_event_reader_created ON read_event (reader_id, created_at);
CREATE INDEX idx_read_event_anon_created ON read_event (anon_id, created_at);
CREATE INDEX idx_read_event_card_kind ON read_event (card_id, kind);

CREATE TABLE card_feedback (
  reader_id        TEXT NOT NULL REFERENCES reader(id),
  card_id          INTEGER NOT NULL REFERENCES card(id),
  value            TEXT NOT NULL CHECK (value IN ('worth', 'not_fit')),
  updated_at       TEXT NOT NULL,
  UNIQUE (reader_id, card_id)
);

CREATE TABLE share_link (
  code             TEXT NOT NULL UNIQUE,
  reader_id        TEXT NOT NULL REFERENCES reader(id),
  card_id          INTEGER NOT NULL REFERENCES card(id),
  created_at       TEXT NOT NULL,
  UNIQUE (reader_id, card_id)
);

CREATE INDEX idx_share_link_card ON share_link (card_id);

CREATE TABLE survey_answer (
  id               INTEGER PRIMARY KEY,
  invitee_id       TEXT NOT NULL REFERENCES invitee(id),
  question         TEXT NOT NULL,
  answer           TEXT NOT NULL,
  created_at       TEXT NOT NULL
);

CREATE INDEX idx_survey_answer_invitee_question ON survey_answer (invitee_id, question);

CREATE TABLE session (
  id               TEXT PRIMARY KEY,
  reader_id        TEXT NOT NULL REFERENCES reader(id),
  created_at       TEXT NOT NULL,
  expires_at       TEXT NOT NULL,
  revoked_at       TEXT NULL
);

CREATE INDEX idx_session_reader ON session (reader_id);
CREATE INDEX idx_session_expires ON session (expires_at);

-- Long polling Telegram: update_id đã xử lý không xử lý lại (E-A1, B1a2).
CREATE TABLE telegram_update (
  update_id        INTEGER PRIMARY KEY,
  kind             TEXT NULL,
  chat_id          TEXT NULL,
  processed_at     TEXT NULL,
  result           TEXT NULL
);

CREATE INDEX idx_telegram_update_processed ON telegram_update (processed_at);

-- ============ cost_event: KHOÁ CHỐNG TRÙNG THÊM origin (OV 12) ============

DROP INDEX uq_cost_event_run;
CREATE UNIQUE INDEX uq_cost_event_run
  ON cost_event (source_id, run_id, kind, ifnull(origin, ''))
  WHERE run_id IS NOT NULL;
