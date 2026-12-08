-- 019_entity_parent — gộp sản phẩm về công ty mẹ (planning/doc-nhu-san-pham-tin-ai.md việc 11).
--
-- Chọn cột `entity.parent_id` thay vì bảng quan hệ riêng:
--  * một sản phẩm chỉ có tối đa MỘT công ty mẹ, nên quan hệ là 1-nhiều;
--  * truy vấn trang Công ty / tìm kiếm / Theo dõi chỉ cần đọc thêm một cột trên
--    chính dòng `entity` đã nằm trong mọi JOIN hiện có;
--  * bằng chứng quyết định nằm ngay trên dòng đó (rule/evidence/decided_*), không
--    phải JOIN thêm bảng để biết vì sao gộp.
--
-- `entity_card_product` là sổ riêng cho thẻ: sau khi gộp, `card.entity_id` trỏ
-- về công ty mẹ nên tên sản phẩm gốc của thẻ sẽ mất. Sổ này giữ đúng thẻ nào đã
-- được chuyển từ sản phẩm nào, để lệnh `entity split` trả tin về đúng chỗ.
--
-- `selection_proposal.product_entity_id` giữ sản phẩm gốc của đề xuất trong khi
-- `entity_id` trỏ công ty mẹ (yêu cầu của việc: đề xuất gắn công ty mẹ). Nhờ vậy
-- thẻ đăng sau khi gộp vẫn biết mình thuộc sản phẩm nào để tách lại.

ALTER TABLE entity ADD COLUMN parent_id TEXT NULL REFERENCES entity(id);
ALTER TABLE entity ADD COLUMN parent_rule TEXT NULL;
ALTER TABLE entity ADD COLUMN parent_evidence TEXT NULL;
ALTER TABLE entity ADD COLUMN parent_decided_by TEXT NULL;
ALTER TABLE entity ADD COLUMN parent_decided_at TEXT NULL;
-- Lần cuối tầng hiểu biết (LLM + kiểm web) đã xét thực thể này; NULL = chưa xét.
-- Mỗi thực thể chỉ hỏi LLM một lần; luật `knowledge` (chưa kiểm web) được kiểm lại.
ALTER TABLE entity ADD COLUMN parent_checked_at TEXT NULL;

CREATE INDEX idx_entity_parent ON entity (parent_id);

ALTER TABLE selection_proposal ADD COLUMN product_entity_id TEXT NULL REFERENCES entity(id);

CREATE INDEX idx_selection_proposal_product ON selection_proposal (product_entity_id);

CREATE TABLE entity_card_product (
  card_id    INTEGER PRIMARY KEY REFERENCES card(id),
  product_id TEXT NOT NULL REFERENCES entity(id),
  moved_at   TEXT NOT NULL
);

CREATE INDEX idx_entity_card_product_product ON entity_card_product (product_id);
