-- 001_core — lược đồ lõi của lát A0 (kien-truc/05 §4.1, kien-truc/04 §2, kien-truc/01 §8.2)
--
-- Quy ước:
--  * Mọi bảng dữ liệu có owner_tenant_id (NULL = dùng chung) + cột sinh owner_key.
--    SQLite coi mỗi NULL là khác nhau, nên mọi khoá chống trùng có cột NULL-able
--    phải đi qua cột sinh ifnull(...) (01 §8.2).
--  * Tiền: INTEGER micro-USD (USD × 10^6), cột đặt tên *_micro_usd.
--  * Thời gian: TEXT ISO-8601 UTC; "ngày" theo giờ Việt Nam do tầng ứng dụng tính.
--  * raw_envelope / source_record / event giữ hợp đồng schemas/*.json; JSON lưu TEXT.
--  * KHÔNG có vec_card_eg2_768 và fts_card_* — thuộc S1b.

-- ============ NGUỒN VÀ DUYỆT ============

CREATE TABLE source (
  id             TEXT PRIMARY KEY,
  name           TEXT NOT NULL,
  tier           TEXT NOT NULL CHECK (tier IN ('green', 'grey', 'capture')),
  kind           TEXT NOT NULL,                       -- provider kind trong bản khai
  provider_ref   TEXT NULL,
  config_json    TEXT NOT NULL DEFAULT '{}',          -- bản khai đồng bộ từ config/sources/*.json
  legal_hash     TEXT NULL,                           -- băm khối legal + tầng + kiểu kết nối
  owner_tenant_id TEXT NULL,
  owner_key      TEXT GENERATED ALWAYS AS (ifnull(owner_tenant_id, '')) VIRTUAL,
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL
);

CREATE TABLE source_approval (
  id             INTEGER PRIMARY KEY,
  source_id      TEXT NOT NULL REFERENCES source(id),
  owner_tenant_id TEXT NULL,
  approver       TEXT NULL,
  approved_at    TEXT NULL,
  reader         TEXT NULL,
  read_at        TEXT NULL,
  cadence        TEXT NULL,
  legal_hash     TEXT NOT NULL,
  created_at     TEXT NOT NULL,
  owner_key      TEXT GENERATED ALWAYS AS (ifnull(owner_tenant_id, '')) VIRTUAL,
  UNIQUE (source_id, legal_hash, owner_key)
);

-- Công tắc chỉ đổi qua hành động admin có audit_log (05 §4.4).
CREATE TABLE source_switch (
  source_id      TEXT PRIMARY KEY REFERENCES source(id),
  owner_tenant_id TEXT NULL,
  collect        INTEGER NOT NULL DEFAULT 0 CHECK (collect IN (0, 1)),
  visible        INTEGER NOT NULL DEFAULT 1 CHECK (visible IN (0, 1)),
  auto_publish   INTEGER NOT NULL DEFAULT 0 CHECK (auto_publish IN (0, 1)),
  updated_at     TEXT NOT NULL,
  owner_key      TEXT GENERATED ALWAYS AS (ifnull(owner_tenant_id, '')) VIRTUAL
);

CREATE TABLE source_run (
  id             TEXT PRIMARY KEY,
  source_id      TEXT NOT NULL REFERENCES source(id),
  owner_tenant_id TEXT NULL,
  started_at     TEXT NOT NULL,
  finished_at    TEXT NULL,
  fetched_count  INTEGER NOT NULL DEFAULT 0,
  valid_count    INTEGER NOT NULL DEFAULT 0,
  duplicate_count INTEGER NOT NULL DEFAULT 0,
  cost_micro_usd INTEGER NULL,
  cost_status    TEXT NOT NULL DEFAULT 'pending' CHECK (cost_status IN ('pending', 'settled')),
  actor_id       TEXT NULL,
  actor_build    TEXT NULL,
  error          TEXT NULL,
  owner_key      TEXT GENERATED ALWAYS AS (ifnull(owner_tenant_id, '')) VIRTUAL
);

-- ============ L0 PHONG BÌ THÔ ============

-- Nội dung thô vẫn là file dưới data/<nguồn>/ (đĩa máy chủ); bảng này là siêu dữ liệu.
CREATE TABLE raw_envelope (
  envelope_id    TEXT PRIMARY KEY,
  source_id      TEXT NOT NULL REFERENCES source(id),
  owner_tenant_id TEXT NULL,
  provider_kind  TEXT NOT NULL,
  provider_ref   TEXT NOT NULL,
  provider_run_id TEXT NOT NULL,
  request_json   TEXT NULL,
  fetched_at     TEXT NOT NULL,
  payload_hash   TEXT NOT NULL,
  expires_at     TEXT NOT NULL,                       -- fetched_at + 30 ngày
  storage_path   TEXT NULL,
  created_at     TEXT NOT NULL,
  owner_key      TEXT GENERATED ALWAYS AS (ifnull(owner_tenant_id, '')) VIRTUAL
);

-- ============ L1 BẢN GHI NGUỒN ============

-- Chỉ thêm: nội dung đổi thì thêm dòng content_version mới; is_latest = 1 cho bản mới nhất.
-- record_id = source_id : external_id (hoặc hash khi không có) : content_version : mapping_version.
CREATE TABLE source_record (
  record_id      TEXT PRIMARY KEY,
  source_id      TEXT NOT NULL REFERENCES source(id),
  owner_tenant_id TEXT NULL,
  external_id    TEXT NULL,
  content_version INTEGER NOT NULL CHECK (content_version >= 1),
  content_hash   TEXT NOT NULL,
  mapping_version TEXT NOT NULL,
  record_type    TEXT NOT NULL,
  url            TEXT NULL,
  link_status    TEXT NOT NULL CHECK (link_status IN ('verified', 'unverified', 'no_permalink')),
  lookup_hint    TEXT NULL,
  published_at   TEXT NULL,
  observed_at    TEXT NOT NULL,
  starts_at      TEXT NULL,
  expires_at     TEXT NULL,
  deadline_at    TEXT NULL,
  lang           TEXT NULL,
  title          TEXT NULL,
  text           TEXT NULL,                           -- NULL sau hạn lưu thô
  quote          TEXT NULL CHECK (quote IS NULL OR length(quote) <= 300),
  org_name       TEXT NULL,
  org_external_ref TEXT NULL,
  metrics_json   TEXT NOT NULL DEFAULT '{}',
  attrs_json     TEXT NOT NULL DEFAULT '{}',
  envelope_id    TEXT NULL REFERENCES raw_envelope(envelope_id),
  provider_ref   TEXT NULL,
  run_id         TEXT NULL,
  origin         TEXT NULL,
  source_tier    TEXT NULL CHECK (source_tier IN ('green', 'grey', 'capture')),
  license_note   TEXT NULL,
  is_latest      INTEGER NOT NULL DEFAULT 1 CHECK (is_latest IN (0, 1)),
  created_at     TEXT NOT NULL,
  -- Khoá chống trùng (prd/06 §4): external_id nếu có, không thì 'h:' + băm(url + tiêu đề).
  -- Do tầng ứng dụng tính (repo.dedupeKey); KHÔNG dùng ifnull(external_id,''), vì mọi bản ghi
  -- không có id sẽ dồn về một khoá.
  external_key   TEXT NOT NULL,
  owner_key      TEXT GENERATED ALWAYS AS (ifnull(owner_tenant_id, '')) VIRTUAL,
  -- Lịch sử: một (source, external, owner, content_version, mapping_version) chỉ một dòng.
  UNIQUE (source_id, external_key, owner_key, content_version, mapping_version)
);

-- Bản mới nhất: đúng khoá chống trùng của 05 §4.1 / 01 §8.2, áp cho is_latest = 1.
CREATE UNIQUE INDEX uq_source_record_latest
  ON source_record (source_id, external_key, owner_key)
  WHERE is_latest = 1;

CREATE INDEX idx_source_record_source_observed ON source_record (source_id, observed_at);
CREATE INDEX idx_source_record_expires ON source_record (expires_at);

-- ============ L2 SỰ KIỆN ============

-- Khoá chống trùng KHÔNG dùng record_id: đổi content_version của cùng bản ghi
-- không được sinh sự kiện mới (05 §4.1, rủi ro "tin cũ quay lại").
CREATE TABLE event (
  id             INTEGER PRIMARY KEY,
  event_id       TEXT NOT NULL UNIQUE,
  source_id      TEXT NOT NULL REFERENCES source(id),
  event_type     TEXT NOT NULL,
  external_id    TEXT NULL,                           -- id ổn định gốc của nguồn (có thể rỗng)
  external_key   TEXT NOT NULL,                       -- như source_record.external_key (repo.dedupeKey)
  owner_tenant_id TEXT NULL,
  subject_party_id  TEXT NULL,
  subject_entity_id TEXT NULL,
  objects_json   TEXT NOT NULL DEFAULT '[]',
  fields_json    TEXT NOT NULL DEFAULT '{}',
  occurred_at    TEXT NOT NULL,
  record_id      TEXT NULL REFERENCES source_record(record_id),  -- bằng chứng, không phải khoá
  strength       INTEGER NOT NULL CHECK (strength BETWEEN 0 AND 3),
  extractor      TEXT NOT NULL,
  extractor_version TEXT NOT NULL,
  model          TEXT NULL,
  prompt_version TEXT NULL,
  created_at     TEXT NOT NULL,
  event_key      TEXT GENERATED ALWAYS AS (event_type || ':' || external_key) VIRTUAL,
  owner_key      TEXT GENERATED ALWAYS AS (ifnull(owner_tenant_id, '')) VIRTUAL,
  UNIQUE (source_id, event_key, owner_key)
);

CREATE INDEX idx_event_occurred ON event (occurred_at);
CREATE INDEX idx_event_source_occurred ON event (source_id, occurred_at);
CREATE INDEX idx_event_record ON event (record_id);

-- ============ L3 THỰC THỂ ============

CREATE TABLE entity (
  id             TEXT PRIMARY KEY,
  kind           TEXT NOT NULL,                       -- company | product | topic
  name           TEXT NOT NULL,
  domain         TEXT NULL,
  tax_id         TEXT NULL,
  merged_into    TEXT NULL REFERENCES entity(id),
  owner_tenant_id TEXT NULL,
  owner_key      TEXT GENERATED ALWAYS AS (ifnull(owner_tenant_id, '')) VIRTUAL,
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL
);

CREATE INDEX idx_entity_domain ON entity (domain);
CREATE INDEX idx_entity_tax_id ON entity (tax_id);

CREATE TABLE entity_alias (
  id             INTEGER PRIMARY KEY,
  entity_id      TEXT NOT NULL REFERENCES entity(id),
  alias          TEXT NOT NULL,
  alias_folded   TEXT NOT NULL,                       -- NFD, bỏ dấu, đ→d
  source_id      TEXT NULL,
  confidence     REAL NULL,
  decided_by     TEXT NULL,
  owner_tenant_id TEXT NULL,
  owner_key      TEXT GENERATED ALWAYS AS (ifnull(owner_tenant_id, '')) VIRTUAL,
  created_at     TEXT NOT NULL,
  UNIQUE (alias_folded, entity_id)
);

-- ============ L4 CÂU CHUYỆN ============

CREATE TABLE story (
  story_id       TEXT PRIMARY KEY,
  subject_party_id  TEXT NULL,
  subject_entity_id TEXT NULL,
  window_anchor  TEXT NOT NULL,                       -- YYYY-Www (tuần ISO)
  window_days    INTEGER NOT NULL,
  occurrence_ids_json TEXT NOT NULL DEFAULT '[]',
  lead_occurrence_id TEXT NULL,
  status         TEXT NOT NULL CHECK (status IN ('new', 'developing', 'stale')),
  first_at       TEXT NOT NULL,
  last_at        TEXT NOT NULL,
  n_events       INTEGER NOT NULL,
  source_ids_json TEXT NOT NULL DEFAULT '[]',
  score          REAL NULL,
  owner_tenant_id TEXT NULL,
  owner_key      TEXT GENERATED ALWAYS AS (ifnull(owner_tenant_id, '')) VIRTUAL,
  computed_at    TEXT NOT NULL
);

-- ============ THẺ VÀ CHẤM THẺ ============

CREATE TABLE card (
  id             INTEGER PRIMARY KEY,
  entity_id      TEXT NOT NULL REFERENCES entity(id),
  story_id       TEXT NOT NULL REFERENCES story(story_id),
  owner_tenant_id TEXT NULL,
  headline_vi    TEXT NULL,
  body_vi        TEXT NULL,
  consequence_vi TEXT NULL,
  record_ids_json TEXT NOT NULL DEFAULT '[]',
  lane           TEXT NULL,
  tags_json      TEXT NOT NULL DEFAULT '[]',
  score          REAL NULL,
  card_version   TEXT NOT NULL,                       -- băm phần chữ + link
  selected_by    TEXT NOT NULL CHECK (selected_by IN ('llm', 'human', 'import')),
  prompt_version TEXT NULL,
  model_version  TEXT NULL,
  status         TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'removed')),
  removed_reason TEXT NULL,
  removed_at     TEXT NULL,
  published_at   TEXT NULL,
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL,
  owner_key      TEXT GENERATED ALWAYS AS (ifnull(owner_tenant_id, '')) VIRTUAL,
  UNIQUE (entity_id, story_id, owner_key)
);

CREATE INDEX idx_card_status_published ON card (status, published_at);

-- Đúng khuôn kien-truc/02 (RAD-056): passed là cột sinh từ 3 tiêu chí.
CREATE TABLE card_eval (
  id             INTEGER PRIMARY KEY,
  entity_id      TEXT NOT NULL REFERENCES entity(id),
  card_version   TEXT NOT NULL,
  prompt_version TEXT NOT NULL,
  model_version  TEXT NOT NULL,
  factual        INTEGER NOT NULL CHECK (factual IN (0, 1)),
  why_ok         INTEGER NOT NULL CHECK (why_ok IN (0, 1)),
  vn_fit_ok      INTEGER NOT NULL CHECK (vn_fit_ok IN (0, 1)),
  passed         INTEGER GENERATED ALWAYS AS (factual AND why_ok AND vn_fit_ok) STORED,
  rater          TEXT NOT NULL,
  note           TEXT NULL,
  created_at     TEXT NOT NULL,
  owner_tenant_id TEXT NULL,
  owner_key      TEXT GENERATED ALWAYS AS (ifnull(owner_tenant_id, '')) VIRTUAL,
  UNIQUE (entity_id, card_version, prompt_version, rater)
);

-- ============ HÀNG VIỆC VÀ NGÂN SÁCH ============

CREATE TABLE job (
  id             INTEGER PRIMARY KEY,
  kind           TEXT NOT NULL,                       -- fetch | records | resolve | select | publish | …
  source_id      TEXT NULL,
  owner_tenant_id TEXT NULL,
  payload_json   TEXT NOT NULL DEFAULT '{}',
  idem_key       TEXT NOT NULL,
  status         TEXT NOT NULL DEFAULT 'queued'
                 CHECK (status IN ('queued', 'running', 'done', 'failed', 'dead')),
  priority       INTEGER NOT NULL DEFAULT 0,
  attempts       INTEGER NOT NULL DEFAULT 0,
  max_attempts   INTEGER NOT NULL DEFAULT 3,
  run_after      TEXT NOT NULL,
  locked_until   TEXT NULL,
  locked_by      TEXT NULL,
  heartbeat_at   TEXT NULL,
  last_error     TEXT NULL,
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL,
  finished_at    TEXT NULL,
  owner_key      TEXT GENERATED ALWAYS AS (ifnull(owner_tenant_id, '')) VIRTUAL,
  UNIQUE (idem_key, owner_key)
);

-- Nhận việc: WHERE status = 'queued' AND run_after <= now ORDER BY priority DESC, id.
CREATE INDEX idx_job_claim ON job (status, run_after);

CREATE TABLE budget_reservation (
  id             INTEGER PRIMARY KEY,
  job_id         INTEGER NOT NULL REFERENCES job(id),
  source_id      TEXT NULL,
  owner_tenant_id TEXT NULL,
  estimate_micro_usd INTEGER NOT NULL,
  actual_micro_usd   INTEGER NULL,
  status         TEXT NOT NULL DEFAULT 'held' CHECK (status IN ('held', 'settled', 'released')),
  day            TEXT NOT NULL,                       -- ngày giờ Việt Nam
  created_at     TEXT NOT NULL,
  settled_at     TEXT NULL,
  owner_key      TEXT GENERATED ALWAYS AS (ifnull(owner_tenant_id, '')) VIRTUAL,
  UNIQUE (job_id, owner_key)
);

CREATE INDEX idx_budget_reservation_day ON budget_reservation (day, status);

CREATE TABLE cost_event (
  id             INTEGER PRIMARY KEY,
  ts             TEXT NOT NULL,
  day            TEXT NOT NULL,                       -- ngày giờ Việt Nam, cho trần ngày
  run_id         TEXT NULL,
  source_id      TEXT NULL,
  owner_tenant_id TEXT NULL,
  origin         TEXT NULL,
  actor_id       TEXT NULL,
  kind           TEXT NOT NULL CHECK (kind IN ('acquire', 'llm', 'embed', 'notify', 'hosting')),
  quantity       REAL NOT NULL DEFAULT 1,
  unit           TEXT NULL,
  unit_price_micro_usd INTEGER NULL,
  amount_micro_usd     INTEGER NOT NULL,
  settled        INTEGER NOT NULL DEFAULT 1 CHECK (settled IN (0, 1)),  -- 0 = chưa chốt
  created_at     TEXT NOT NULL,
  owner_key      TEXT GENERATED ALWAYS AS (ifnull(owner_tenant_id, '')) VIRTUAL
);

CREATE INDEX idx_cost_event_source_day ON cost_event (source_id, day);
CREATE INDEX idx_cost_event_day ON cost_event (day);

-- ============ VÒNG ĐỜI DỮ LIỆU ============

CREATE TABLE deletion_request (
  id             TEXT PRIMARY KEY,
  subject_ref_hash TEXT NOT NULL,
  received_at    TEXT NOT NULL,
  due_at         TEXT NOT NULL,                       -- received_at + 72 giờ (điều #4)
  status         TEXT NOT NULL DEFAULT 'open'
                 CHECK (status IN ('open', 'in_progress', 'done', 'rejected')),
  completed_at   TEXT NULL,
  tombstone_hash TEXT NULL,
  downstream_json TEXT NOT NULL DEFAULT '{}',
  owner_tenant_id TEXT NULL,
  owner_key      TEXT GENERATED ALWAYS AS (ifnull(owner_tenant_id, '')) VIRTUAL,
  created_at     TEXT NOT NULL
);

CREATE INDEX idx_deletion_request_due ON deletion_request (status, due_at);

-- ============ NHẬT KÝ CHỈ THÊM (điều #10) ============

CREATE TABLE audit_log (
  id             INTEGER PRIMARY KEY,
  ts             TEXT NOT NULL,
  actor          TEXT NULL,
  action         TEXT NOT NULL,
  object_type    TEXT NULL,
  object_id      TEXT NULL,
  owner_tenant_id TEXT NULL,
  detail_json    TEXT NOT NULL DEFAULT '{}',
  prev_hash      TEXT NULL,
  entry_hash     TEXT NULL,
  owner_key      TEXT GENERATED ALWAYS AS (ifnull(owner_tenant_id, '')) VIRTUAL
);

CREATE INDEX idx_audit_log_ts ON audit_log (ts);
CREATE INDEX idx_audit_log_object ON audit_log (object_type, object_id);

CREATE TRIGGER audit_log_no_update
BEFORE UPDATE ON audit_log
BEGIN
  SELECT RAISE(ABORT, 'audit_log is append-only: UPDATE bị chặn (điều #10)');
END;

CREATE TRIGGER audit_log_no_delete
BEFORE DELETE ON audit_log
BEGIN
  SELECT RAISE(ABORT, 'audit_log is append-only: DELETE bị chặn (điều #10)');
END;
