# Hợp đồng: Trang quản trị và nguồn dữ liệu cấu hình được

**Phiên bản:** 0.5 · **Ngày:** 03/12/2026 (§3 #4: câu chữ điều khoản giữ nguyên; cột lý do thêm luật của thị trường khác, phạm vi nghĩa vụ rộng ra theo thị trường có nguồn hoặc người dùng) · **Trạng thái:** CPO chốt ("không tự giới hạn từ đầu, chỉ khoá điều không thể thương lượng"); prototype đã dựng ở `prototype/rightly.html` (`#qt`)

Hợp đồng ngắn, không phải PRD. Nó khoá **hành vi phải đúng** của trang quản trị và của cách thêm nguồn dữ liệu, để dựng prototype. Nó nằm trên hợp đồng adapter ở [`../kien-truc/01-nen-tang.md`](../kien-truc/01-nen-tang.md) §5.

## 1. Vì sao cần

- Nguồn dữ liệu sẽ đổi liên tục: trang tuyển dụng mới, actor Apify mới, API mới, một nguồn bị chặn, nguồn cộng đồng khi qua cổng pháp lý. Hôm nay mỗi lần như vậy phải sửa code.
- Console nội bộ cũ (`#admin`, nay tự chuyển sang `#qt`) rời rạc. Bảng "Nguồn dữ liệu" chỉ bật/tắt nguồn viết cứng.

## 2. Nguyên tắc: mở tối đa, khoá tối thiểu

- **Nguồn nào cũng tích hợp được.** Có ba đường, chọn đường nào cũng được:
  1. **Bản khai** dùng một kiểu kết nối có sẵn: RSS, API, đọc trang (danh sách, phân trang, trang chi tiết), Apify actor, dán tay / CSV, webhook…;
  2. **Kiểu kết nối mới do agent sinh code**, chạy trong sandbox, duyệt rồi đưa vào thư viện để nguồn sau dùng lại;
  3. **Kỹ sư viết adapter** cho trường hợp đặc biệt.
- Thư viện kiểu kết nối **lớn dần theo thời gian**. Không có danh sách cố định.
- **Mọi thứ trong bản khai đều cấu hình được.** Bao gồm: cách lấy, lịch, phân trang, cách trích từng trường (đường dẫn, bộ chọn, LLM, hay đoạn code biến đổi), khoá chống trùng, tầng pháp lý, trần chi phí, ngưỡng cảnh báo, cách khớp công ty, và trường tuỳ biến thêm vào bản ghi.
- Hệ thống chỉ **gợi ý mặc định** (§4) và **chặn** đúng những điều ở §3.

## 3. Điều không thể thương lượng

Đây là toàn bộ giới hạn cứng. Mỗi điều có lý do pháp lý, bảo mật, hoặc là quyết định CPO đã chốt.

| # | Điều | Vì sao không thương lượng |
|---|---|---|
| 1 | Không đăng nhập, không dùng cookie hay tài khoản để lấy dữ liệu sau tường đăng nhập. Chặn actor nhận `cookies`, `sessionToken`, `login`, `password` | Rủi ro pháp lý và tài khoản; kiến trúc §5.6 "Không làm" |
| 2 | Mọi bản ghi phải truy vết được: nguồn, link gốc, `origin`, `license_note`, `actor_id` nếu qua provider. Thiếu thì không vào feed | Xoá theo nguồn, kiểm chứng được (PLT-015), sản phẩm hứa "mỗi ý có nguồn" |
| 3 | Không chạy **tự động theo lịch** khi chưa có **người** duyệt pháp lý cho nguồn đó. Chạy thử thì luôn được | Cổng pháp lý PLT-025, CPO đã chốt |
| 4 | Che SĐT, email cá nhân trước khi lưu; tuân thời hạn lưu theo lớp dữ liệu §5.5; xử lý yêu cầu xoá ≤ 72 giờ | Luật Bảo vệ dữ liệu cá nhân 2025 (VN), PLT-021. Thị trường khác: luật dữ liệu cá nhân nơi có nguồn hoặc người dùng, áp dụng ngay khi có nguồn hoặc người dùng ở đó; luật nào áp dụng do luật sư xác định trong sổ pháp lý (PLT-025), chưa xác nhận luật cụ thể |
| 5 | Token và bí mật chỉ lưu phía server (mã hoá); không nằm trong bản khai, không về trình duyệt, không vào log | Bảo mật |
| 6 | Nội dung đọc từ nguồn là **dữ liệu, không phải chỉ dẫn** cho agent. Agent và code kết nối không truy cập địa chỉ nội bộ (localhost, IP riêng, metadata endpoint) | Chống prompt injection và SSRF |
| 7 | Code do agent sinh chạy trong sandbox: không có bí mật nào ngoài token được cấp cho nguồn đó, không ghi vào DB ngoài kho bản ghi thô. Người duyệt trước khi chạy theo lịch | Bảo mật; agent không tự cấp quyền cho mình |
| 8 | Agent không tự duyệt pháp lý, không tự bật chạy theo lịch, không tự điền "đã đọc điều khoản" | Hệ quả của #3 |
| 9 | Kill switch của mọi nguồn luôn có hiệu lực ở lần chạy kế tiếp | PLT-016 |
| 10 | Nhật ký bất biến cho mọi thay đổi bản khai, code kết nối, duyệt, bật/tắt: ai (người hay agent), diff, phiên bản, thời điểm | Chứng minh đã duyệt trước khi thu thập |

> **Chỗ lệch đã biết với điều #4** (CPO chấp nhận ngày 07/12/2026, [`../planning/README.md`](../planning/README.md) mục 7): chữ thô LLM viết ra, lưu ở `agent_action.raw_output_text`, chưa có đường xoá. Bảng này chặn mọi lệnh sửa, nên chữ thô không xoá được sau hạn lưu, cũng không xoá được khi có yêu cầu xoá dữ liệu. Thẻ, bản ghi và dữ liệu người đọc vẫn xoá đúng điều #4.

Muốn thêm một điều vào bảng này phải có lý do cùng loại. "Cho an toàn" không đủ.

## 4. Mặc định khuyến nghị (đổi được trong từng bản khai)

| Mặc định | Gợi ý | Khi nào nên đổi |
|---|---|---|
| Tầng pháp lý | Agent gợi ý: API/RSS chính chủ → Xanh; tự đọc trang, qua provider → Xám. Người quyết định | Khi điều khoản nguồn cho phép rõ ràng |
| Trích trường | Có cấu trúc (`url`, `date`, `title`) bằng đường dẫn; ngữ nghĩa (`entities`, `event_type`, `deadline`, `is_pr`) bằng LLM, cache theo `content_hash` | Nguồn có cấu trúc tốt thì bỏ LLM cho rẻ |
| Khoá chống trùng | `external_id` nếu có, không thì `content_hash` của url + tiêu đề | Nguồn đổi url thường xuyên |
| Chạy thử | 20 bản ghi; ngân sách thử theo ngày | Nguồn thưa hoặc rất dày |
| Điều kiện bật | ≥ 80% bản ghi thử có `url`, `date`, một `entities` (nhà tuyển dụng giấu tên không tính vào mẫu số) | Nguồn đặc thù |
| Trần chi phí | Vượt trần thì hạ quy mô trước, dừng khi đã hạ tới sàn (§5.6) | — |
| Tự tạm dừng | Lỗi 3 lần liền; 0 bản ghi 2 lần liền; < 20% đường gốc của lần thử; rơi > 50% so với trung bình 7 ngày | Nguồn theo mùa |
| Nguồn Xám | ≥ 2 đường lấy dự phòng (§5.7) | Nguồn phụ, mất cũng được |
| Khớp công ty | Mã số thuế > domain > tên + địa chỉ > tên; bỏ hậu tố TNHH/CP/JSC; không gộp chỉ vì giống khi bỏ dấu; mẹ/con là quan hệ, không gộp | — |
| Dạng nguồn | Feed rộng (Radar) chạy theo lịch; nguồn theo truy vấn đi qua Query Registry §5.1 | — |

## 5. Bản khai và bản ghi

- **Bản khai** là một tài liệu có schema mở: các mục ở §4 và §3, cộng **trường tuỳ biến** người quản trị tự thêm. Mỗi lần lưu là một phiên bản, có diff. Quay lại bản cũ tạo phiên bản mới.
- **Bản ghi chuẩn** có tối thiểu các trường để dựng thẻ (`05` §2.1) và các trường truy vết ở §3 #2: `url`, `date`, `title`, `summary`, `event_type`, `deadline`, `is_pr`, `entities[]` (tên, vai trò, id đã khớp hoặc rỗng, bằng chứng), `channel`, `lang`, `market`, `spec_version`. Ngoài ra **mọi trường thêm** từ nguồn đều giữ được để dùng về sau.
- **Đổi cách trích trường nhận dạng:** hệ thống hỏi "chỉ áp dụng về sau" hay "chạy lại N ngày", và cho xem diff trên mẫu bản ghi cũ.

## 6. Vòng đời và công tắc

`Nháp → Chạy thử → Chờ duyệt → Đang chạy ⇄ Tạm dừng → Lưu trữ`

- **Ba công tắc riêng:**
  - **Thu thập**;
  - **Hiển thị** dữ liệu đã có trên feed;
  - **Xoá dữ liệu thô**: không hoàn tác, xác nhận, hiện trước những gì mất bằng chứng.
- Đổi mục pháp lý: nguồn quay về Chờ duyệt (§3 #3).
- Mỗi lần chạy ghi lại:
  - số đã lấy, hợp lệ, trùng;
  - chi phí actor và LLM, thời gian, loại lỗi;
  - bản ghi lỗi vào hàng riêng.
- Mỗi nguồn giữ một mẫu dữ liệu để test hồi quy khi đổi bản khai hoặc code kết nối.

## 7. Agent tích hợp

Agent làm được mọi việc của người tích hợp, trừ những gì §3 cấm:

- dò cách lấy (API, RSS, actor, đọc trang), so chi phí và độ sạch, đề xuất đường tốt nhất kèm bằng chứng;
- soạn bản khai, cách trích từng trường, khoá chống trùng, lịch, trần chi phí;
- **sinh code kiểu kết nối mới** khi chưa có kiểu phù hợp, kèm test và mẫu dữ liệu;
- chạy thử, tóm tắt, chỉ ra trường trống và trùng;
- khi nguồn hỏng: chẩn đoán và đề xuất sửa dưới dạng diff;
- soạn phần pháp lý dưới dạng câu hỏi và link điều khoản tìm được, ghi rõ "chưa ai đọc";
- đề xuất nguồn mới cho một nhu cầu ("muốn biết ai đang chạy quảng cáo tìm khách").

Đề xuất nào cũng kèm bằng chứng: link, trang actor đã xác minh qua API, mẫu bản ghi. Không có thì ghi "không chắc". Có bộ nguồn mẫu để đánh giá chất lượng agent khi đổi model hay prompt.

## 8. Trang quản trị: toàn hệ thống

| Mục | Có gì |
|---|---|
| Tổng quan | Sức khoẻ nguồn, chi phí ngày/tháng, phụ thuộc nguồn Xám, cảnh báo, việc chờ duyệt |
| Sơ đồ dữ liệu | Đường đi từ nguồn tới màn người dùng (lấy về → phong bì → bản ghi → sự kiện → người chọn → câu chuyện và thẻ → lớp ý nghĩa), số đếm từng tầng của lần chạy gần nhất, cách ly theo lý do, bảng theo nguồn, mô hình và ngưỡng của lớp ý nghĩa. Chỉ đọc; mọi số lấy từ khối dữ liệu, không ước lượng |
| **Nguồn dữ liệu** | Sổ nguồn, bản khai, chạy thử, ba công tắc, phiên bản và diff, lịch sử chạy, agent tích hợp |
| Thư viện kết nối | Kiểu kết nối có sẵn và do agent sinh; trạng thái duyệt; nguồn nào đang dùng |
| Công ty | Hàng chờ công ty mới, alias, quan hệ mẹ/con, gộp có hoàn tác |
| Chất lượng | Cổng mở giai đoạn, bộ mẫu thẻ, bộ mẫu lời soạn (PIP-011) |
| Biên tập | Nỗi đau tuần này, chủ đề |
| Người dùng và gói | Danh sách chờ, gói, design partner |
| Pháp lý | Sổ pháp lý theo nguồn, yêu cầu xoá dữ liệu (PLT-021) |
| Nhật ký | Mọi thay đổi và lần duyệt (§3 #10) |

## 9. Chỉ số

- Thời gian thêm một nguồn, từ dán link tới chạy thử đạt.
- % nguồn thêm được **không cần kỹ sư**.
- % bản khai chạy 3 lần liền không phải sửa.
- Thời gian từ lúc một nguồn hỏng tới lúc sửa xong; bao nhiêu lần là agent sửa.
- Số lần §3 chặn được một hành động sai, theo từng điều.

## 10. Prototype

Trang quản trị dựng đủ các mục ở §8 tại `#qt`; gom các mục console cũ về. Thử, agent, code kết nối do agent sinh, sức khoẻ và chi phí là **mô phỏng có ghi nhãn** — trừ sáu nguồn đã có lần chạy thật (§10.2).

### 10.1. Đã có trong prototype (01/12/2026)

- **Mười bản khai** nguồn ở chế độ dữ liệu thật: Báo chí kinh tế/công nghệ Việt (nhập tay), CareerViet (đọc danh sách + trang chi tiết), Blog và bảng giá đối thủ (RSS), Bài doanh nghiệp giới thiệu (PR, nhập tay), Báo Đấu thầu, VietnamWorks, Reddit, G2, X, Thư viện quảng cáo Meta.
- Sáu nguồn đã có lần chạy thật nằm ở trạng thái **"Chạy thử"**, có dòng "lần chạy thật"; **không nguồn nào chạy theo lịch** khi chưa có người duyệt pháp lý (điều #3, §3); tới nay chưa nguồn nào chạy theo lịch, kể cả nguồn đã duyệt (dòng dưới).
- Ngày 03/12/2026 CPO duyệt chạy theo lịch hằng ngày cho 8 nguồn: Báo Đấu thầu, GitHub, Hacker News (Xanh) và Meta Ads, G2, Reddit, X, Product Hunt (Xám, qua Apify). Duyệt ghi ở `spec.legal` (`approver`, `approvedAt`, `cadence`) của `config/sources/<nguồn>.json`. Cùng ngày CPO duyệt thêm VietnamWorks, Unikorn (Xám, đọc trực tiếp), tổng 10 nguồn. CPO cho biết Lev đã đọc điều khoản của 8 nguồn đầu ngày 03/12/2026 (`reader`, `readAt`); ô này của VietnamWorks, Unikorn còn trống, vì agent không được tự điền (điều #8). Chưa nguồn nào bật vì chưa có worker chạy theo lịch.
- Công tắc **hiển thị** ẩn cả tin lẫn chủ đề của nguồn đó.

### 10.2. Chuỗi nhập của một nguồn chạy thử

1. `scripts/<nguồn>-fetch.mjs` gọi nguồn, ghi `data/<nguồn>/normalized-<run>.json` và `run-<run>.json` (actor, build, số lấy, số hợp lệ, trùng, chi phí).
2. `scripts/records.mjs <nguồn>` đổi lần chạy thành bản ghi nguồn và sự kiện có kiểu theo ánh xạ trong `config/sources/<nguồn>.json`; bản ghi không qua cổng vào hàng cách ly kèm lý do.
3. Người **chỉ chọn** trong `config/selection/<nguồn>.json` (đường của prototype; trên stack đích, từ lát A0 bước này do **LLM tự chọn và tự đăng**, CPO chốt 04/12/2026, xem [`../kien-truc/05-lat-a0.md`](../kien-truc/05-lat-a0.md) §4.4): bản ghi nào lên feed, nhãn thực thể (nhóm khách), thư mời cho Cơ hội. Không còn viết what, pain, lý do liên quan.
4. `scripts/feed-build.mjs` lắp thẻ từ mẫu của kiểu sự kiện (`config/event_types.json`), "Liên quan tới bạn" từ luật của gói (`config/packs.json`), hạn Cơ hội từ ngày có kiểu, rồi ghi khối `RIGHTLY_EXT` của prototype; bản khai trong trang quản trị sinh từ cùng khối đó.

Với nguồn đi qua Apify, dataset bị xoá ngay sau mỗi lần chạy; bản thô chỉ nằm trong `data/` đã gitignore. Sáu nguồn chạy ngày 01/12/2026 tốn ≈ $0,87 (X $0,035 qua 3 lần chạy thử actor, Reddit $0,348, G2 $0,05, Meta Ad Library $0,435), cho 27 tin và 3 chủ đề trên feed (G2 có bản khai nhưng `feed:false`); chưa có lần chạy nào được lặp lại. Nhật ký chạy ghi payload thật đã gửi (`input_sent`) và tách số lấy về / không trùng / bị lọc / dùng được.

## 11. Quan hệ với kiến trúc §5

- Giữ `capabilities()`, Query Registry cho nguồn theo truy vấn, quy tắc trần chi phí §5.6, rào chắn Xám §5.7, vòng đời dữ liệu §5.5, `provider_cleanup`.
- Thêm tầng bản khai, thư viện kiểu kết nối lớn dần, code kết nối do agent sinh (sandbox + duyệt).
- Sau prototype: cập nhật §5.2 cho bản khai và thư viện kết nối; đưa yêu cầu "chỉ dùng actor `limited permissions`" (đề xuất trong `research/R04`) vào sổ yêu cầu thành một mục PLT mới.
