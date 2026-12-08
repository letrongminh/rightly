# Mở Radar công khai và đo cổng 25/12

**Người dùng làm được gì:**
- Bất kỳ ai mở RIGHTLY trên tên miền thật cũng đọc được Radar mà không cần mật khẩu, thấy tin mới mỗi ngày, và để lại email hay Telegram để nhận tin.
- CPO mở trang quản trị `/admin` trên điện thoại thì thấy số của cổng mỗi ngày, Gỡ được một tin sai, và đặt được tần suất chạy từng nguồn kèm số tiền Apify.

**Nghiệm thu:** trên tên miền thật, một người lạ (không đăng nhập) mở Radar trên điện thoại, đọc một tin, để lại email. Sáng hôm sau họ quay lại. Trang quản trị đếm đúng 1 người xem, 1 người quay lại, 1 đăng ký; số khớp truy vấn tay trên DB. CPO Gỡ một tin từ điện thoại và tin biến mất khỏi Radar.

**Cổng 25/12 (CPO chốt 07/12/2026):**

| Kết cục | Điều kiện, đo từ ngày mở tới 25/12 |
|---|---|
| CONTINUE | ≥ 25% người xem quay lại ở ≥ 2 ngày khác nhau **và** ≥ 30 người đăng ký nhận tin |
| ĐỔI HƯỚNG | mọi kết quả nằm giữa hai mức trên và dưới |
| KILL | < 10% quay lại **và** < 10 người đăng ký |
| Chưa đủ mẫu | < 150 người xem khác nhau: không kết luận, không tính là đạt |

- Không đóng băng trong lúc đo. Mỗi lần đổi điều người xem thấy thì ghi ngày vào `ROADMAP.md` §7.
- **Ngày mở:** CPO quyết sau. Muốn đo đủ 7 ngày quay lại thì phải mở chậm nhất khoảng 14/12; khối việc trước ngày mở hiện khoảng 12 phiên.

## Việc

| # | Việc | Nghiệm thu | Ước | Trạng thái |
|---|---|---|---|---|
| 1 | **Phiếu duyệt 11 nguồn.** Claude soạn mỗi nguồn một trang (điều khoản, mục đích, dữ liệu cá nhân, chi phí, đường dự phòng) và điền sẵn khối `legal`. **CPO tự chạy** `worker approve <nguồn> --by <tên>`; agent không duyệt thay (`prd/06` #3, #8) | `node src/worker/main.ts --dry` không còn `legal_hash_mismatch` / `legal_missing` ở nguồn đã duyệt | 0,5 | Xong 08/12/2026 (168d1ad): CPO "mặc định approved hết các nguồn, tôi sẽ tự tắt sau"; 11 nguồn + 9 nguồn AI News (f167122) đã ghi duyệt, tự đăng bật (62938b0) |
| 2 | **Tên miền cố định** thay link Cloudflare đổi theo mỗi lần khởi động; bỏ mật khẩu demo, tin chỉ hiện theo cờ công khai của nguồn đã duyệt | Link mở từ điện thoại; khởi động lại không đổi địa chỉ | 0,5 | Chặn: CPO chọn tên miền. Lưu ý: bỏ mật khẩu demo thì nút vào bằng tài khoản demo cũng tắt (code chỉ bật khi có mật khẩu), nên CPO chỉ vào được `/admin` khi đã có đăng nhập Google với `is_cpo = 1` |
| 3 | **Đếm người quay lại:** dùng mã ẩn danh của người đã bấm Đồng ý cookie; đếm người xem khác nhau theo ngày và % quay lại ở ≥ 2 ngày trong 7 ngày; tỷ lệ chỉ tính trên nhóm đã đồng ý | Số khớp truy vấn tay trên dữ liệu mẫu; người không đồng ý không bị đếm riêng | 0,5 | Xong 08/12/2026 (033570d) |
| 4 | **Form "Nhận tin mỗi ngày":** thu email hoặc tên Telegram, có câu đồng ý, có xác nhận, tự huỷ được; ghi rõ "Bắt đầu gửi từ tháng 1/2027"; đặt ở đầu Radar và trong trang tin | Test hợp lệ, trùng, huỷ; ảnh 390/1440 | 0,5 | Xong 08/12/2026 (033570d) |
| 5 | **Trang quản trị `/admin`** (chỉ CPO vào được): số của cổng mỗi ngày so với ngưỡng; dòng thời gian việc agent làm; **Gỡ / khôi phục khẩn từ điện thoại**, có nhật ký | Người khác mở thì 404; Gỡ có nhật ký; số khớp truy vấn tay | 1 | Xong 08/12/2026 (5b93292) |
| 6 | **Tần suất từng nguồn trên trang quản trị:** mỗi ngày, mỗi tuần hoặc tắt; ước tiền Apify mỗi tháng tính từ chi phí các lần chạy thật; trần chi tháng, chạm trần thì dừng và báo; mỗi lần đổi có nhật ký với tên CPO | Chỉ CPO đổi được; ước tính khớp sổ chi phí; chạm trần thì dừng | 0,5 | Xong 08/12/2026 (5b93292) |
| 7 | **Chia sẻ có mã giới thiệu:** link chia sẻ mang mã, đếm người xem đến từ mỗi link | Test; ảnh nút Chia sẻ | 0,5 | Xong 08/12/2026 (5b93292) |
| 8 | **Xoá bản thô nguồn Xám sau 30 ngày tự chạy mỗi ngày:** vòng hằng ngày của worker gọi `purge` (code có sẵn ở `app/src/jobs/purge.ts`, hiện chỉ chạy bằng lệnh tay); bật xoá tệp thô trên máy chủ | Test vòng hằng ngày gọi purge; chạy thật trên bản sao DB demo, đếm bản ghi bị xoá văn bản | 0,25 | Xong 08/12/2026 (5b93292) |

**Đã quyết không làm** (CPO 07/12/2026):
- kiểm lại tin đã đăng mỗi giờ, tự Gỡ, đính chính: "không thể có resources để verify mỗi giờ"; Gỡ chỉ làm bằng tay ở việc 5;
- đường xoá chữ thô LLM viết ra trong nhật ký agent: CPO chấp nhận lệch điều không thể thương lượng #4 của `prd/06`, xem `README.md` mục 7;
- khảo sát qua bot, số đo theo người được mời.
