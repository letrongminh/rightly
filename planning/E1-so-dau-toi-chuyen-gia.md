# E1. Chuyên gia nhận số bản tin mỗi sáng trên Telegram

**Kết quả sản phẩm:** 20–30 chuyên gia đã mời bấm `/start` với bot RIGHTLY, mỗi sáng nhận link riêng tới số mới, mở trên tên miền thật (HTTPS, điện thoại), số có tin mới của 24–72 giờ qua do worker tự thu, tự viết, tự chốt.
**Bằng chứng nghiệm thu:** sáng 11/12, CPO (và một chuyên gia thật) nhận tin nhắn bot lúc ~08:00, bấm link, đọc số trên điện thoại; `issue_delivery` ghi đủ người đã gửi; số có ≥ 5 tin có ngày nguồn trong 72 giờ; ảnh chụp tin nhắn + trang số 390 px.
**Kế hoạch kỹ thuật:** `kien-truc/06` (B1a2, B3a, B3b), `deploy/demo/README.md`.
**Hạn:** số thử 09/12, số đầu 11/12.

| Story | Việc | Nghiệm thu | Trạng thái |
|---|---|---|---|
| E1-S1 | **Duyệt pháp lý và bật lịch nguồn.** Agent soạn phiếu duyệt cho từng nguồn (điều khoản, mục đích, PII, chi phí, đường dự phòng) từ `config/sources/*.json`; **CPO tự duyệt**: điền người duyệt, ngày, nhịp chạy vào khối `legal` của bản khai rồi chạy `worker approve <nguồn> --by <tên>` (agent không được tự duyệt, `prd/06` #3, #8) | ≥ 3 nguồn có dòng duyệt người thật; `worker status` báo hết `legal_not_approved` cho các nguồn đó | Chặn: CPO duyệt |
| E1-S2 | **Tin mới mỗi ngày trên server:** worker chạy trọn fetch → records → select → compose → publish trên linux-box (token Apify trên server, chmod 600, trần USD mỗi lần chạy), kiểm chi phí ngày đầu | Một vòng 06:00 tạo thẻ mới có ngày nguồn ≤ 72 giờ; chi phí Apify ngày ≤ trần; `feed-check --db` xanh | Chặn: E1-S1 |
| E1-S3 | **Tên miền thật + HTTPS** (D7): DNS, Caddy hay Cloudflare named tunnel cố định thay quick tunnel đổi địa chỉ mỗi lần khởi động | Link số mở được từ điện thoại qua tên miền; địa chỉ không đổi sau khởi động lại | Chặn: CPO chọn tên miền |
| E1-S4 | **Bot Telegram thật** (B1a2): bỏ chặn `live`, long polling, `/start <mã mời>`, gửi số với link ký, 429/4xx | Test gửi/giữ chỗ/429; một tin thật tới Telegram của CPO | Chặn: token bot |
| E1-S5 | **Danh sách mời:** `worker reader invite --file` (tệp ngoài repo), mỗi người một mã, link mời bot | 20–30 mã; CPO bấm thử một mã nối được `telegram_chat_id` | Chặn: CPO gửi danh sách |
| E1-S6 | **Sao lưu và người canh** (B3b): Litestream (hay sao lưu định kỳ trong container), khôi phục thử; người canh nhắn CPO khi worker hay web chết | Khôi phục ra máy khác `integrity_check` ok; tắt worker → CPO nhận tin ≤ 30 phút | Chưa làm |
| E1-S7 | **Số thử 09/12 trọn vòng** trên tên miền thật, gửi riêng CPO | Kịch bản nghiệm thu E1 chạy với một người | Chưa làm |

**Đường dự phòng (thứ tự cắt `kien-truc/06`):** thiếu token bot → `issue send` in link ký, CPO gửi tay; thiếu tên miền → link Cloudflare cố định.
