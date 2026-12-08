# Đọc RIGHTLY như một sản phẩm tin AI

**Người dùng làm được gì:** mỗi sáng người xem mở RIGHTLY và làm được:
- đọc **Số hôm nay** (tiêu đề là một luận điểm, 3 câu mở, mục lục kèm phút đọc);
- lướt lưới tin;
- mở một tin, nắm ngay **Ý chính**;
- tìm bằng ⌘K;
- xem trang một công ty y như trang công ty của AlphaSignal;
- theo dõi công ty và chủ đề.

Hình mẫu là AlphaSignal ([`research/R10-alphasignal.md`](../research/R10-alphasignal.md)). Thiết kế ở [`DESIGN.md`](../DESIGN.md) v0.5; cách viết ở [`kien-truc/07`](../kien-truc/07-noi-dung-va-thiet-ke-ban-tin.md) §12.

**Nghiệm thu:** trên app localhost (`deploy/local/run.sh`), ở 390 px và 1440 px:
- đi trọn đường Radar → Số hôm nay → một tin (có Ý chính) → trang công ty (có mô tả có nguồn, bấm một tháng thì lọc tin) → Theo dõi chủ đề → ⌘K tìm theo tab;
- có ảnh đặt cạnh ảnh AlphaSignal cùng màn; console sạch.

**CPO 07/12/2026:**
- phần đã làm "hiện tại ổn dù chưa xuất sắc như tôi muốn. Giữ rồi refine sau";
- nguyên tắc: RIGHTLY đưa tin hữu ích, người đọc tự đánh giá ai là đối thủ hay khách.

**CPO 08/12/2026 (AI News):**
- duyệt bộ đọc RSS dùng chung, 8 nguồn AI chính thức, tab "AI News" cạnh "Mới nhất" và "Đáng đọc";
- không cần phiếu duyệt riêng cho từng nguồn. Bước CPO tự chạy lệnh duyệt vẫn giữ (điều #3, #8), làm gọn thành một lệnh cho cả nhóm;
- The Batch: điều khoản của họ chỉ cho dùng cá nhân, phi thương mại. Claude đã báo rằng cào để tìm tin và học cách viết vẫn trái điều khoản đó. CPO: "Cào đi, hãy cứ bỏ hết các rào chắn. RIGHTLY đang dùng nội bộ và miễn phí mà." CPO nhận rủi ro. Claude nhắc xem lại một lần trước ngày mở Radar công khai.

## Việc

| # | Việc | Nghiệm thu | Ước | Trạng thái |
|---|---|---|---|---|
| 1 | **Giao diện học AlphaSignal:** nền tối, thanh mục, Radar dạng lưới, trang tin dạng bài, trang Công ty và Chủ đề, lưu trữ `/issues` | Ảnh 390/1440/sáng; 287 test | — | Xong 07/12/2026 (08ce918) |
| 2 | **Cách viết học AlphaSignal** (template `radar@v6`): tiêu đề có chi tiết cụ thể, nhận định nói "tin này mở ra gì", ghi rõ số tự công bố | Bộ kiểm cứng giữ 100%; thẻ qua hết mọi kiểm tăng từ 4/12 lên 6/12 với LLM thật | — | Xong 07/12/2026 (ab1664c) |
| 3 | **Theo dõi công ty** từ thẻ, trang `/following`, chấm báo tin mới | Thử tay trên demo | — | Xong 06/12/2026 (b252fcb) |
| 4 | **Số mỗi ngày trên web:** khối "Số hôm nay" ở đầu Radar gồm tiêu đề số là một luận điểm, 3 câu mở (3 tin cụ thể rồi một câu gọi tên điểm chung) và mục lục kèm phút đọc. Câu nào trượt kiểm nguồn thì không hiện | Test kiểm từng câu; ảnh 390/1440 | 1 | Xong 08/12/2026 (fd40d5f) |
| 5 | **Ý chính trên trang tin:** 3–6 gạch đầu dòng, mỗi dòng một sự thật có đoạn chứng; viết lại các tin cũ để có khối này | Test kiểm từng dòng; ảnh trang tin | 1,5 | Xong 08/12/2026 (a003682) |
| 6 | **Ô tìm ⌘K có tab:** Tất cả / Tin / Công ty / Chủ đề; mục "Đang nóng" khi chưa gõ; dán link nguồn để tìm tin RIGHTLY viết về link đó | Test API; ảnh | 0,5 | Xong 08/12/2026 (aef5e84, 979c87b) |
| 7 | **Trang Công ty giống hệt AlphaSignal** (`alphasignal.ai/company/anthropicai`): đoạn mô tả có nguồn đọc từ web (làm gì, sản phẩm, mốc gần đây, mỗi câu có link); link web / GitHub / X; bấm một tháng để lọc tin; sắp xếp; bản `.md` cho agent. Không làm "góc mở lời", không lấy người giữ vai trò, không hiện số người theo dõi khi chưa có nguồn số thật | Mô tả ≥ 5 câu, mỗi câu mở được nguồn; lọc tháng đúng; ảnh cạnh ảnh AlphaSignal | 2,5 | Xong 08/12/2026 (73b3c9d, da753d5): mô tả có nguồn từng câu (thật: Carbon Arc 5 câu, Google 6 câu), lọc tháng, sắp xếp, `.md`; chưa chụp cạnh ảnh AlphaSignal |
| 8 | **Theo dõi chủ đề:** nút Theo dõi trên trang chủ đề; tin mới của chủ đề gom vào `/following` | Test; ảnh | 0,5 | Xong 08/12/2026 (aef5e84) |
| 10 | **Tab "AI News" trên Radar** (cạnh "Mới nhất" và "Đáng đọc"): tin AI do RIGHTLY viết lại từ nguồn gốc. Nguồn: (a) bộ đọc RSS dùng chung (mỗi nguồn chỉ một file cấu hình), 8 feed chính thức đã kiểm sống ngày 08/12: OpenAI, Google DeepMind, Google AI, Hugging Face, Microsoft Research, NVIDIA, AWS Machine Learning, Mistral; (b) The Batch (deeplearning.ai): cào theo sitemap, dùng chữ của họ để tìm link nguồn gốc và làm ví dụ văn phong. Bài đăng chỉ viết từ nguồn gốc và kiểm theo nguồn gốc, không chép chữ The Batch. Một lệnh duyệt cả nhóm nguồn | Tab có tin mới từ ≥ 5 nguồn; mỗi tin có link nguồn gốc; không câu nào trùng nguyên văn The Batch; ảnh 390/1440 | 2 | Xong 08/12/2026 (8f8c5ca, 185c14b, f167122, 4d24b71, b1173e4, d3acd6e): tab, 9 nguồn, duyệt nhóm, lấy thật đã chạy; 5 tin từ 4 nguồn lúc đầu; sau luật câu 50 từ: 8 tin từ 5 nguồn (AWS ML 2, NVIDIA 2, The Batch 2, OpenAI 1, Google AI 1) — đạt mốc ≥ 5 nguồn; không chép (kiểm cửa sổ 6 từ); ảnh 390/1440 đã chụp. Nhãn nguồn qua The Batch ghi theo trang gốc (d3acd6e); câu ≤ 50 từ không kể tên riêng (d3acd6e) |
| 11 | **Gộp sản phẩm về công ty mẹ (pipeline chuẩn):** bước nhận diện thực thể (`app/src/select/resolve.ts`) hiện luôn tạo thực thể loại `company` theo tên LLM chọn, nên tên sản phẩm thành "công ty" (08/12/2026: "NVIDIA Vera Rubin", "NVIDIA GeoNeMo", "NVIDIA Aerial Sense" là 3 công ty, không có NVIDIA). Làm: (a) mỗi tin xác định **sản phẩm** và **công ty mẹ** từ bằng chứng của nguồn (tổ chức của bản ghi `org_name`, nguồn chính thức như feed NVIDIA → NVIDIA, miền trang gốc, câu nguồn nói "X của Y"), không đoán khi nguồn không nói; (b) lưu quan hệ sản phẩm → công ty (thực thể `kind=product` trỏ tới công ty; bảng `entity` đã có `kind`, `merged_into` chưa dùng), tin gắn với công ty mẹ, tên sản phẩm vẫn giữ trong tiêu đề; (c) chạy bù cho 109 thực thể hiện có, báo số đã gộp và số để nguyên kèm lý do; (d) gộp sai thì tách lại được (lệnh worker và nút trên `/admin`), có `audit_log`; (e) trang Công ty hiện tin của mọi sản phẩm con và mục "Sản phẩm"; `company describe` chạy trên công ty mẹ | Trên DB local: NVIDIA là một công ty có 3 tin của 3 sản phẩm; trang `/companies/nvidia` hiện đủ 3 tin và mục Sản phẩm; không gộp nhầm hai công ty khác nhau (test có cặp tên gần giống); tách lại một sản phẩm được và tin quay về đúng chỗ; số gộp / để nguyên của lần chạy bù ghi vào ROADMAP | 1,5 | Xong 08/12/2026 (dfd52b4, 870a8e4): 4 tầng (tên, câu nguồn, hiểu biết LLM, tự kiểm web), không hàng chờ duyệt (CPO); DB local gộp 10 / để nguyên 99, NVIDIA có 3 sản phẩm |
| 9 | **Chỉnh dần giao diện và cách viết** tới khi CPO ưng: CPO chỉ chỗ chưa ưng, mỗi chỗ thành một việc ở đây | Theo từng việc | — | Chưa làm |
