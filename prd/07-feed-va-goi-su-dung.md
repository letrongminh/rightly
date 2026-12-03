# Hợp đồng: Feed, kiểu sự kiện và gói trường hợp dùng

**Phiên bản:** 0.2 · **Ngày:** 01/12/2026 · **Trạng thái:** đề xuất, đã qua outside voice, chờ CPO duyệt
**Kiến trúc đi kèm:** [`../kien-truc/04-du-lieu-da-nguon.md`](../kien-truc/04-du-lieu-da-nguon.md) (5 lớp dữ liệu, hợp đồng, ánh xạ là dữ liệu, chạy lại, dấu vết).
**Liên quan:** [`01-radar.md`](01-radar.md) (feed, làn) · [`05-co-hoi-va-hoi-rightly.md`](05-co-hoi-va-hoi-rightly.md) (Cơ hội, Hỏi RIGHTLY) · [`06-quan-tri-va-nguon-du-lieu.md`](06-quan-tri-va-nguon-du-lieu.md) (bản khai nguồn, 10 điều không thể thương lượng).

Đây là hợp đồng, không phải PRD. Nó khoá **hành vi phải đúng** của feed khi nguồn, kiểu dữ liệu và trường hợp dùng tăng lên. Sổ yêu cầu chỉ viết lại sau khi prototype cho ra bằng chứng.

## 1. Vì sao đổi

Feed trong prototype là đoạn văn do người viết tay cho từng tin. Cách này có ba vấn đề:

- **Không lớn được:** mỗi nguồn mới cần người viết lại từ đầu, và câu chữ không sửa hàng loạt được.
- **Dễ sai:** outside voice ngày 01/12/2026 bắt được sai tên tổ chức, dịch sai, suy luận không gắn nhãn, hạn tự đặt.
- **Dễ ra giọng AI** khi chuyển sang để model viết.

Đổi sang: **feed lắp từ dữ kiện có kiểu, qua mẫu trình bày.** Người và AI chỉ điền ô trống có kiểm, không viết văn tự do.

## 2. Đơn vị của feed là câu chuyện

- **Câu chuyện** = các sự kiện của một công ty, sản phẩm hoặc chủ đề nối nhau trong một cửa sổ thời gian (mặc định 30 ngày). Đây là cách **gom thẻ khi hiển thị**; mỗi sự kiện vẫn là một `occurrence` để lưu, đo, gửi digest (`kien-truc/04` §2).
  - Sự kiện mạnh nhất làm tiêu đề.
  - Các sự kiện còn lại hiện "+N chuyện khác".
  - Ví dụ: "Sunteco · đang quảng cáo Cloud GPU · +1: tuyển 2 sales Cloud".
- **Một công ty không chiếm nhiều thẻ.** Tín hiệu chéo giữa các nguồn (quảng cáo + tuyển dụng) là lý do thẻ đứng cao, không phải lý do lặp thẻ.
- **Chủ đề Nỗi đau** cũng là câu chuyện, với chủ thể là chủ đề. Giữ quy tắc RAD-057: chỉ số đếm thật, không bịa xu hướng.

## 3. Thẻ trên điện thoại (390px trước)

Bốn dòng cố định, không dòng nào quá 2 hàng chữ:

```
① [Logo] Silkwires · Tuyển dụng · 2 ngày trước                 [Khách tiềm năng]
② Tuyển BD Manager mảng AI, người bán đầu tiên của mảng này
③ "You will be one of the first sales hires in our AI business…"
④ VietnamWorks · đăng 4/11 · hạn 4/12 · +1 chuyện khác
```

| Dòng | Nội dung | Lấy từ |
|---|---|---|
| ① Chủ thể | Tên, loại sự kiện, tuổi, nhãn liên quan | Thực thể, `event_type`, `occurred_at`, luật liên quan |
| ② Tiêu đề | **Lắp từ mẫu** của `event_type` | Trường của sự kiện |
| ③ Bằng chứng | **Một** câu trích gốc (hoặc bản dịch của nó, mở được câu gốc) **hoặc** một con số | Trường `copied`, hoặc `translated` có span trên văn bản gốc |
| ④ Nguồn | Nguồn, ngày có kiểu (đăng / thấy / hạn), số chuyện khác | Bản ghi, câu chuyện |

Sheet chi tiết giữ 4 khối hiện có (Chuyện gì · Liên quan tới bạn · Nên làm gì · Bằng chứng). Khối "Chuyện gì" đổi thành: tiêu đề mẫu, rồi **bảng dữ kiện** (vị trí, hạn, số tiền…), rồi câu trích gốc. Không còn đoạn văn.

## 4. Câu chữ: không ra giọng AI

**Mẫu trình bày theo kiểu sự kiện.** Viết bằng giọng người, động từ trước, không tính từ khen. Mẫu thật nằm trong danh mục `event_type` (`kien-truc/04` §3.3); bảng dưới chỉ là ví dụ:

| `event_type` | Mẫu tiêu đề |
|---|---|
| `hiring` | Tuyển {role}{count>1: " và {count-1} vị trí bán hàng khác"} |
| `tender` | Mở thầu "{package}" · {buyer} |
| `ad_running` | Đang chạy {n} mẫu quảng cáo · mẫu mới nhất {starts_at} |
| `funding` | Gọi vốn {amount} vòng {round}{investor: " từ {investor}"} |
| `launch` | Ra mắt {product}: {feature} |
| `price_change` | Đổi giá {product}: {old} → {new} |
| `complaint` / `review` | {n} người than về {aspect} của {product} |
| `leadership_change` | {org} có {person_public_role} mới |
| `discussion` | {comments} bình luận về {topic} ở {community} |

**AI chỉ làm ba việc:**
1. Dịch câu trích gốc sang tiếng Việt. Bản dịch có `origin: translated` và trỏ về đoạn gốc; bộ kiểm span chạy trên đoạn gốc.
2. Chọn đoạn trích. Phải là đoạn **có thật** trong bản ghi, ≤ 300 ký tự.
3. Gắn nhãn rời rạc (cấp bậc, chức năng, khía cạnh than phiền).

Không viết "Vì sao đáng chú ý", "Hệ quả", "Tiếp theo là gì" bằng văn tự do. Các ô này **thay bằng luật đã khớp** ("Khớp: bạn bán cho công ty tư vấn AI · họ tuyển người bán đầu tiên"), hoặc để trống.

**Bộ kiểm giọng** chạy trước khi thẻ hiện. Không đạt thì thẻ vào hàng cách ly, không sửa im lặng:
- **Cụm bị cấm**, danh sách là một danh mục có phiên bản (`kien-truc/04` §3.3), sửa được trong quản trị: "đáng chú ý", "bứt phá", "mạnh mẽ", "đột phá", "không chỉ … mà còn", "trong bối cảnh", "hứa hẹn", "cách mạng", "tối ưu hoá trải nghiệm", "đầy tiềm năng".
- Câu ≤ 25 từ. Không câu cảm thán. Không dấu "!" ngoài câu trích gốc.
- Phạm vi: mọi chữ RIGHTLY sinh ra (mẫu đã điền, bản dịch, nhãn). Câu trích gốc nguyên văn không bị kiểm cụm cấm.
- **Mọi con số trên thẻ có trong bản ghi.** Trường suy ra có chữ "Suy ra".
- Tên tổ chức trên thẻ khớp đúng tên trong bản ghi hoặc tên đã duyệt ở trang Công ty.

**Hấp dẫn bằng dữ kiện, không bằng chữ:**
- con số lớn lên đầu thẻ;
- dấu "lần đầu thấy";
- "chuyện thứ 3 trong 30 ngày";
- tín hiệu chéo giữa nhiều nguồn;
- hạn gần ("còn 3 ngày").

## 5. Danh mục kiểu sự kiện v1

Mỗi mục là cấu hình (`kien-truc/04` §3.3). Admin thêm hoặc sửa được, có phiên bản. **Số thật** (hạn, cửa sổ) nằm trong `config/event_types.json` khi bước 1 xong; bảng dưới là giá trị khởi đầu đề xuất. `prd/05` §2.1 trỏ về danh mục này cho hạn Cơ hội.

| `event_type` | Trường chính | Ngày dùng làm mốc | Tạo Cơ hội | Hạn Cơ hội |
|---|---|---|---|---|
| `hiring` | role, function, count, seniority | ngày đăng | Có | ngày hết hạn của tin |
| `tender` | buyer, package, notice_code, value? | ngày đăng báo | Có (khách bán vào khu vực công) | ngày đóng thầu nếu có, không thì 30 ngày |
| `tender_award` | buyer, winner, package, value | ngày công bố | Có (với nhà thầu thắng là khách) | 45 ngày. **Chờ nguồn:** connector đấu thầu hiện chỉ đọc thông báo mời thầu |
| `ad_running` | n_ads, newest_start, platforms | ngày mẫu mới nhất bắt đầu | Có nếu ≤ 30 ngày | mẫu mới nhất + 30 ngày |
| `funding` | amount, round, investors | ngày công bố | Có | 45 ngày |
| `launch` | product, feature | ngày ra mắt | Không; vào "Đối thủ" nếu khớp | — |
| `price_change` | product, old, new | ngày thấy đổi | Không | — |
| `leadership_change` | person_public_role, org | ngày công bố | Có | 60 ngày |
| `complaint` / `review` | product, aspect, stars? | ngày đăng | Không; gom vào chủ đề | — . **Chờ nguồn kiểm được link:** G2 đang `feed:false` |
| `discussion` | community, comments | ngày đăng | Không; gom vào chủ đề | — |

`leadership_change` chỉ dùng chức danh công khai do tổ chức công bố, không lưu thông tin cá nhân khác.

## 6. Công thức feed

- **Làn = truy vấn đã lưu** trên câu chuyện: kiểu sự kiện, thẻ thực thể, tầng tối thiểu, độ mới, gói. Bốn làn hiện tại (Sản phẩm mới · Ai đang đầu tư · Sự kiện thị trường · Nỗi đau) là bốn công thức mặc định.
- **Xếp hạng** là trọng số sửa được: độ mới, độ mạnh, mức liên quan với hồ sơ, độ tin của nguồn, số nguồn độc lập. Thêm **trần đa dạng**: mỗi nguồn và mỗi công ty tối đa N thẻ ở 10 thẻ đầu.
- **Biên tập:** ghim, ẩn, gộp hoặc tách câu chuyện, sửa trường (qua lớp ghi đè, có lý do). Mọi thao tác vào nhật ký.
- **Xem trước:** đổi trọng số hoặc mẫu thì thấy feed thật đổi ngay, trước khi lưu.

## 7. Gói trường hợp dùng

Một gói gồm:
- lược đồ hồ sơ (bán gì, cho ai, đối thủ, vùng);
- các kiểu sự kiện được bật;
- công thức feed;
- luật liên quan;
- luật Cơ hội: chỉ được tắt hoặc rút ngắn so với luật của kiểu sự kiện, không đặt hạn mới;
- câu chữ riêng (ví dụ "khách tiềm năng" hay "bên mời thầu").

| Gói | Sự kiện chính | Ghi chú |
|---|---|---|
| **Tư vấn AI / automation** (hiện tại, persona RIGHTLY) | hiring, ad_running, funding, launch đối thủ | Mặc định |
| **SaaS B2B** | hiring, funding, complaint về đối thủ, price_change | complaint, price_change chờ nguồn |
| **Bán vào khu vực công** | tender, tender_award | Chỉ nguồn dữ liệu công bố |
| **Agency marketing** | ad_running, launch, funding | |
| **Tuyển dụng / headhunter** | hiring theo ngành, funding | |
| **Nhà đầu tư dò startup** | funding, launch, hiring tăng nhanh | Thuộc D6 (phía người mua), mở cùng D6 (CPO, 01/12/2026) |

Khách chọn gói ở màn thiết lập 3 câu. Admin tạo gói mới bằng cấu hình.

## 8. Việc của admin vận hành

| Việc | Ở đâu (`prd/06` §8) | Không cần |
|---|---|---|
| Thêm nguồn: kết nối + ánh xạ sang kiểu sự kiện, xem trước 20 bản ghi | Thêm nguồn / Bản khai | Lập trình viên, khi đã có connector cùng kiểu **và** kiểu sự kiện phù hợp |
| Đổi nhà cung cấp của nguồn, bật đường dự phòng | Bản khai › Đường dự phòng (binding + ánh xạ của đường đó) | Sửa sự kiện, feed, Cơ hội |
| Thêm hoặc sửa kiểu sự kiện, mẫu tiêu đề | Danh mục (mục mới) | Nhập lại dữ liệu |
| Chỉnh trọng số, làn, trần đa dạng | Công thức feed (mục mới) | Triển khai lại |
| Sửa một tin sai, gộp hoặc tách câu chuyện | Biên tập (lớp ghi đè) | Sửa bản ghi gốc |
| Xử lý hàng cách ly (sai lược đồ, không qua bộ kiểm giọng, link chưa kiểm) | Chất lượng | — |

## 9. Hỏi RIGHTLY, Đào sâu, Theo dõi dùng chung dữ liệu này

- Mỗi ý trong báo cáo trích tới bản ghi kèm đoạn trích. Không có đoạn trích thì không được trích.
- Xu hướng lấy từ chuỗi đếm sự kiện theo tuần. Nguồn chưa chạy theo lịch thì ghi "chưa đo được".
- Đào sâu một Cơ hội mở dòng thời gian sự kiện của công ty đó.
- Theo dõi đăng ký trên công ty, kiểu sự kiện hoặc truy vấn đã lưu.

## 9a. Lớp ý nghĩa: chủ đề, đọc tiếp, gom cùng chuyện (CPO, 02/12/2026)

Người đọc tin không đi tuyến tính. Họ lướt, thấy một cụm đang nóng, đào sâu một tin, rồi đọc thêm vài tin cùng chuyện. Lớp này phục vụ cách đọc đó.

**Hai lớp, hai luật:**

| Lớp | Gồm | Luật |
|---|---|---|
| **Điều hướng** | Chủ đề tự động, "Đọc tiếp", gom tin khác nguồn cùng nội dung | Lỏng và linh hoạt. Ghi rõ là RIGHTLY gom hoặc gợi ý. Người dùng sửa được (bỏ gợi ý, tách ra), và RIGHTLY học từ hành vi đọc. Không đòi lý do kiểm chứng cho từng gợi ý |
| **Khẳng định** | Số, ngày, quan hệ ("A đầu tư vào B", "A là đối thủ của B"), lời chào hàng | Giữ nguyên `AGENTS.md` §7 và §4 ở trên. Lớp ý nghĩa **không sinh ra khẳng định nào** |

**Cách làm (`scripts/semantic.mjs`):**
- **Nhà cung cấp:** `token-api.fpt.ai`, key BYOK.
- **Model:** embedding `multilingual-e5-large`; rerank `bge-reranker-v2-m3`; đặt tên chủ đề `gemma-4-31B-it`. Đây là lần chạy 02/12/2026. Từ 03/12/2026 embedding là EmbeddingGemma 2 (270M) và rerank `bge-reranker-v2-m3` bản GGUF, cả hai chạy llama.cpp tại chỗ (sidecar, gọi qua HTTP); chỉ đặt tên chủ đề còn gọi FPT AI. Vẫn chuyển được sang embed, rerank online (vd FPT: `multilingual-e5-large`, `bge-reranker-v2-m3`) bằng `config/ai-providers.json`, mỗi model giữ ngưỡng riêng. Đã nhúng lại và hiệu chỉnh ngưỡng theo phân vị ([`../kien-truc/01-nen-tang.md`](../kien-truc/01-nen-tang.md) §8.2).
- **Đọc tiếp:** lấy 20 thẻ gần nhất theo cosine, rerank, giữ tối đa 5. Bỏ thẻ cùng thực thể, vì những thẻ đó đã gộp ở lớp câu chuyện.
- **Chủ đề:** gom liên kết trung bình trên cosine; chủ đề cần ít nhất 3 tin từ ít nhất 2 thực thể.
  - LLM đặt tên chủ đề và viết một câu "chung điều gì", chỉ dựa trên tiêu đề các tin.
  - Tên và câu tóm tắt phải qua bộ kiểm giọng. Không đạt thì dùng tên dự phòng theo luật.
- **Cùng chuyện, khác nguồn:** cosine và rerank đều rất cao ở cả hai chiều. Khi đó gom thành một thẻ, ghi "RIGHTLY gom tự động"; mỗi tin trong thẻ giữ link và ngày riêng.
- **Ngưỡng:** là mặc định cấu hình được (`prd/06`), in kèm phân bố điểm sau mỗi lần chạy để chỉnh.
- **Cache:** theo sha256 của model và câu chữ, ở `data/semantic/`. Chạy lại không tốn tiền và cho cùng kết quả.
- **Đầu ra:** khối `RIGHTLY_SEM` trong prototype.

**Giữ nguyên:**
- `story_id` vẫn là chủ thể chính cộng tuần (`kien-truc/04` §2.5). Chủ đề là một lớp riêng có id của nó.
- Ghim, ẩn và gộp tay vẫn bám `story_id`.

## 10. Chỉ số (cổng chất lượng nội bộ, chỉ hiện ở quản trị)

- **Tỷ lệ thẻ qua bộ kiểm giọng ngay lần đầu.** Dưới 90% nghĩa là mẫu hoặc ánh xạ có vấn đề.
- **Tỷ lệ trường `inferred` trên thẻ.** Trên 20% nghĩa là đang đoán nhiều hơn chép.
- **Thời gian thêm một nguồn có kiểu sự kiện đã có,** từ lúc khai tới thẻ đầu tiên. Mục tiêu dưới 1 giờ, không cần lập trình viên.
- **Số thay đổi cần sửa code** khi thêm nguồn đã có connector cùng kiểu, hoặc thêm kiểu sự kiện. Mục tiêu bằng 0. Nguồn cần kiểu kết nối mới thì cần một connector, viết một lần.

## 11. Thứ tự làm (prototype trước)

1. Lược đồ và danh mục dạng JSON trong repo; chuyển 6 nguồn hiện có sang bản ghi → sự kiện (`kien-truc/04` §10 bước 1–3).
2. Thẻ và sheet dựng từ sự kiện + mẫu; bộ kiểm giọng; câu chuyện gom theo công ty.
3. Trang quản trị: Danh mục, Công thức feed, hàng cách ly, xem trước ánh xạ.
4. Gói thứ hai để chứng minh tuỳ biến mà không sửa code: chọn gói có đủ nguồn thật (Agency marketing: ad_running + hiring). Gói Bán vào khu vực công chờ connector kết quả thầu.
5. Chụp màn hình so trước/sau, outside voice, rồi mới viết lại PRD và sổ yêu cầu.

## 12. Đã quyết (CPO, 01/12/2026; bổ sung 02/12/2026)

- **Cửa sổ gom câu chuyện: cả hai.** Mặc định chung 30 ngày nằm trong công thức feed; kiểu sự kiện nào cần thì ghi đè cửa sổ riêng trong danh mục.
- **Gói "Nhà đầu tư dò startup" thuộc D6** (`ROADMAP.md` §6), mở cùng D6.
- **Lớp ý nghĩa (02/12/2026, §9a):**
  - nhà cung cấp `token-api.fpt.ai` (BYOK), embedding `multilingual-e5-large`, rerank `bge-reranker-v2-m3`;
  - LLM `gemma-4-31B-it` đặt tên chủ đề ngay từ đầu;
  - tin khác nguồn cùng nội dung thì gom luôn, không cần tách khối riêng;
  - trừ thẻ có Cơ hội: không gộp theo nghĩa, để bằng chứng của Cơ hội chỉ là tin của chính công ty đó (outside voice 02/12); người đọc tách được từng tin khỏi thẻ gộp và gộp lại (khoá `rightly-split-v1`, từ 02/12);
  - tên và câu tóm tắt chủ đề không được mang số không có trong tiêu đề các tin;
  - gợi ý và chủ đề theo hành vi đọc của người, không đòi lý do kiểm chứng cho từng gợi ý.
- **Làm bước 1–4 của `kien-truc/04` §10 trong prototype.**
