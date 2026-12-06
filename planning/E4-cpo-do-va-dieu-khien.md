# E4. CPO thấy số đo và điều khiển được; người đọc chia sẻ, trả lời khảo sát

**Kết quả sản phẩm:** CPO mở `/quan-tri` trên điện thoại thấy ngay số của cổng KILL/CONTINUE 25/12 (ai đã đọc, đọc mấy số, tỷ lệ Đáng đọc/Không hợp, chia sẻ), danh sách việc của các agent, và Gỡ/khôi phục khẩn một tin. Người đọc bấm Chia sẻ có mã giới thiệu; ngày 21/12 bot tự hỏi câu khảo sát ngày 14.
**Bằng chứng nghiệm thu:** trên demo, CPO Gỡ khẩn một tin từ `/quan-tri` và thấy nó biến mất khỏi Radar; số trên trang khớp truy vấn tay trên DB; người khác vào `/quan-tri` nhận 404.
**Kế hoạch kỹ thuật:** `kien-truc/06` B2b (quản trị), B5, B6; memo đo `docs/memos/ban-tin-chu-y-truoc.md`.

| Story | Việc | Nghiệm thu | Trạng thái |
|---|---|---|---|
| E4-S1 | **`/quan-tri`:** chỉ CPO; dòng thời gian `agent_action` (ai, làm gì, vì sao), Gỡ/khôi phục khẩn có `audit_log` | Route trả 404 cho người khác; Gỡ khẩn có audit | Chưa làm |
| E4-S2 | **Số đo theo người** (`kien-truc/06` §5): đã nhận, đã mở, số ngày đọc, phản hồi; dòng tổng KILL/CONTINUE | Số khớp truy vấn tay trên fixture | Chưa làm |
| E4-S3 | **Chia sẻ có mã giới thiệu** (`referred_by_code`, mã cuối cùng thắng) | Test; ảnh nút Chia sẻ | Chưa làm (trước 15/12) |
| E4-S4 | **Khảo sát ngày 14** bot tự nhắn 21/12 (và nhắc 23/12), câu trả lời vào `survey_answer` | Test lịch; tin mẫu | Chặn: E1-S4 |
| E4-S5 | **Báo cáo nội dung** (`worker content-report`): theo template/phiên bản/làn/nguồn, kèm cỡ mẫu `n`; hiện trên `/quan-tri` | Đúng trên fixture | Chưa làm |
| E4-S6 | **Màn chấm tin** (RAD-056) cho CPO chấm nhanh, ghi `card_eval` | Một lượt chấm ghi đúng và có audit | Chưa làm |
