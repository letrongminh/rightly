# E2. Tin sai tự biến mất, người đã nhận được đính chính

**Kết quả sản phẩm:** người đọc không gặp tin sai quá một giờ: agent Biên tập kiểm lại tin đã đăng, tự Gỡ khi bằng chứng không còn khớp, tự khôi phục khi khớp lại; ai đã nhận số có tin bị Gỡ thì nhận một dòng đính chính. Yêu cầu xoá dữ liệu cá nhân (DSAR) chạy trọn tới khi tin biến mất khỏi Radar, số và danh sách Lưu.
**Bằng chứng nghiệm thu:** trên bản sao DB demo, làm hỏng bằng chứng một tin đã gửi → sau 2 vòng tin trả 410 "Tin đã được gỡ", trang số ghi "1 tin đã được gỡ", CPO nhận báo cáo vận hành, người đã nhận có tin đính chính; khôi phục bằng chứng → tin hiện lại. DSAR theo một người trong nguồn → tin của họ biến mất khỏi `/`, `/b/<số>`, `/da-luu`.
**Kế hoạch kỹ thuật:** `kien-truc/07` §0.2, §0.4; `kien-truc/06` B1e.

| Story | Việc | Nghiệm thu | Trạng thái |
|---|---|---|---|
| E2-S1 | **DSAR xoá thẻ không bị khoá ngoại chặn:** `deleteCards` dọn mọi bảng trỏ tới `card` (phản hồi, Lưu, chia sẻ, câu nối, vị trí trong số, đính chính: xoá; lượt đọc, đề xuất, lượt viết: bỏ mã thẻ) | Test tái hiện lỗi `FOREIGN KEY constraint failed` rồi xanh; test canh gác liệt kê mọi bảng có khoá ngoại tới `card` | Xong 06/12 |
| E2-S2 | **Biên tập kiểm lại mỗi giờ:** đọc lại nguồn của tin đã đăng, chạy lại kiểm sự thật; chỉ Gỡ vì bằng chứng (hai lần liên tiếp); phiếu "Không hợp" chỉ hạ thứ tự | Test: nguồn 404 một lần không Gỡ, hai lần Gỡ; 4 phiếu Không hợp không Gỡ | Chưa làm |
| E2-S3 | **Tự khôi phục và trần:** bằng chứng khớp lại trong 72 giờ thì khôi phục; trần Gỡ mỗi ngày (cấu hình) | Test khôi phục; vượt trần thì dừng và báo CPO | Chưa làm |
| E2-S4 | **Đính chính:** `issue_correction` + một dòng trên trang số và tin nhắn cho người đã nhận số đó | Test đúng người nhận; trang số hiện dòng đính chính | Chưa làm |
| E2-S5 | **Viết lại tin bị hoãn** (`compose-retry`, ≤ 3 lần, lỗi hạ tầng không đốt lượt) | Test hoãn → viết lại → đăng | Chưa làm |
| E2-S6 | **Báo cáo vận hành hằng ngày** cho CPO (Telegram): số tin đăng, Gỡ, hoãn, chi phí, nguồn lỗi | Tin nhắn mẫu từ dữ liệu demo | Chặn: E1-S4 (bot) |
| E2-S7 | **Chữ thô trong nhật ký agent hết hạn 90 ngày và theo DSAR:** `agent_action.raw_output_text` hiện không xoá được vì bảng chặn mọi UPDATE; cần đường xoá có kiểm soát (giữ hash) | Test: quá 90 ngày còn hash, mất chữ; DSAR xoá chữ thô của tin bị xoá; mọi UPDATE khác vẫn bị chặn | Chưa làm |
