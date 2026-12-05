-- 009_publish — nối đề xuất đã chọn với thẻ đã đăng (kien-truc/06 B1b)
--
--  * selection_proposal.card_id: thẻ mà đề xuất này đã đăng vào. Cần cho hai
--    đường: (a) `publish --retry-failed` biết đề xuất từng đăng thẻ nào; (b) gộp
--    trùng giữa các nguồn — đề xuất thứ hai của cùng câu chuyện KHÔNG tạo thẻ
--    mới mà trỏ vào thẻ đã có, bản ghi của nó vào `card.record_ids_json`.
--    Thêm cột bằng ALTER ADD (không dựng lại bảng, giữ nguyên UNIQUE và hai
--    chỉ mục của 008) vì cột mới nhận NULL nên không đụng dòng cũ.
--  * idx_selection_proposal_card: đếm/duyệt thẻ theo đề xuất.
--
-- Không đổi bảng `card`: chữ đã đăng đã có đủ cột từ 001/007. Trùng nguồn được
-- xử lý bằng dữ liệu (union record_ids_json), không thêm bảng chữ thứ hai.

ALTER TABLE selection_proposal ADD COLUMN card_id INTEGER NULL REFERENCES card(id);

CREATE INDEX idx_selection_proposal_card ON selection_proposal (card_id);
