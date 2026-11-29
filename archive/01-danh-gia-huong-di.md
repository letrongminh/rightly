# Đánh giá hướng đi — Demand Signal Agent (LeadGenTools)

**Ngày:** 28/11/2026 · **Góc nhìn:** CPO · **Phạm vi:** 3 artifact trong repo (PRD 16 trang, `demand_signal_agent_v3.html`, `conversation-worker` v0.4)

> 📦 **TÀI LIỆU LƯU TRỮ — KHÔNG CÒN HIỆU LỰC.** Bản đánh giá hướng đi ban đầu (28/11/2026). Nội dung còn giá trị đã được rút gọn vào [`../PRD.md`](../PRD.md) (Phụ lục A) và [`../08-kien-truc-2.2-gop.md`](08-kien-truc-2.2-gop.md) (§14.0). Bước tiếp theo của chuỗi quyết định: [`02-huong-di-v2.md`](02-huong-di-v2.md) → [`../PRD.md`](../PRD.md) → [`../08-kien-truc-2.2-gop.md`](08-kien-truc-2.2-gop.md).

---

## 1. Phán quyết

Hướng đi **đúng ở một nửa, và nửa đúng là nửa khó nhất về kỹ thuật nhưng dễ nhất về kinh doanh**.

Insight gốc — *"nhu cầu thật nằm sâu trong bình luận, không nằm ở tiêu đề bài; hãy xếp hạng theo cơ hội bắt chuyện chứ không theo độ mạnh tín hiệu"* — là một insight tốt, thật, và được cài đặt đúng. Đó là tài sản.

Nhưng có bốn vấn đề cấu trúc khiến hướng đi hiện tại **không thể thành một doanh nghiệp** nếu giữ nguyên:

1. **Vision và sản phẩm chỉ về hai hướng ngược nhau.** Vision viết cho một *cỗ máy bán hàng* ("nhanh nhất, hiệu quả nhất, bán được sản phẩm"); sản phẩm — cả trong nguyên tắc lẫn trong code — lại được xây thành một *radar nhu cầu có phanh đạo đức*. Mọi vấn đề phía sau đều chảy ra từ chỗ này.
2. **Lợi thế cạnh tranh mà PRD tin là của mình thì đã bị ship mất rồi.** Kiểm chứng ngày 28/11/2026: Kite đã làm đúng gói đó với giá $100/tháng và có bậc miễn phí. (Chi tiết §4.1.)
3. **Thứ duy nhất có thể thành hào — vòng học từ kết quả thật — là thứ ít được xây nhất**, và đang phụ thuộc vào việc người dùng tự ghi tay.
4. **Kinh tế đơn vị không đóng ở mức giá đang định**, và **kênh đầu vào vừa bị đóng về pháp lý vừa bị người nhận nhận diện là spam**.

Thêm một sự thật khó chịu: **repo này chưa có sản phẩm, chỉ có bộ dụng cụ.** Không có app, không server, không đăng nhập, không đồng bộ, không lịch chạy, không thanh toán. Người dùng phải chạy Node CLI, đặt biến môi trường, và tự tải/up file JSON mỗi phiên. Không ai trong ICP ("founder độc lập, agency 1–10 người") mua thứ đó.

**Kết luận:** đừng xây v4, đừng viết extension. Trong 2–3 tuần tới: chạy tay trên 3 dự án thật, không viết thêm code, và siết lại vision + ICP + giá. Hiện tại đây là **một prototype tốt, chưa phải một sản phẩm**, và quan trọng hơn: **nó đang được viết PRD cho một sản phẩm khác với sản phẩm nó thực sự là.**

---

## 2. Soi từng mệnh đề của vision

> *"Giúp người dùng bán được sản phẩm tới đúng người một cách nhanh nhất, sâu nhất và hiệu quả nhất"*

| Mệnh đề | Sản phẩm hứa | Thực tế đã xây | Đo được? |
|---|---|---|---|
| **Đúng người** | Lọc bot/vendor/đối thủ, xếp theo cơ hội | **Mạnh.** `rank.js:23-31` loại 5 nhóm rác; `signals.js` tính me-too, câu hỏi chưa trả lời, độ nóng nhánh | Chưa — chưa có bộ mẫu gán nhãn nào |
| **Sâu nhất** | Đọc cả cây, hiểu ngữ cảnh cha–con | **Mạnh về dữ liệu, yếu về ràng buộc.** Có đọc cây + 3 cấp cha; nhưng "bám 1 chi tiết riêng" chỉ là câu lệnh trong prompt, không có kiểm chứng nào | Không |
| **Nhanh nhất** | Cập nhật 60 phút, quét nóng 15 phút | **Xung đột với chính sản phẩm.** Nguyên tắc 4 và 7 (giúp trước, công khai trước, không tự gửi, giới hạn/ngày) *là các phanh tốc độ*. Sản phẩm đã chọn chậm — và chọn đúng | Không |
| **Hiệu quả nhất** | Biết cách nào ra khách | **Yếu nhất.** Vòng kết quả là ghi tay qua CLI; v3 không có nơi lưu | Không (đây là mục tiêu North Star) |
| **"Bán được sản phẩm"** | — | **Ngoài phạm vi.** Sản phẩm dừng ở "đã gửi câu trả lời". Không có CRM, không có pipeline, không có doanh thu | — |

Tóm lại: vision hứa 5 điều, sản phẩm làm tốt 2, cố tình từ chối 1, và 2 điều còn lại thì **không có cơ chế đo**.

**Điểm CPO quan trọng nhất ở đây:** ba chữ "nhất" chỉ về ba hướng khác nhau và *triệt tiêu nhau*. Không thể vừa nhanh nhất, vừa sâu nhất, vừa hiệu quả nhất. Vision không tự xếp hạng được ưu tiên của chính nó, nên roadmap sẽ bị kéo về phía nào ồn nhất. Hiện tại nó đang bị kéo về phía **volume/spam** — ngược lại với bộ nguyên tắc rất tốt mà team đã viết.

**Đề nghị viết lại vision** (giữ đúng thứ sản phẩm làm được, bỏ ba chữ "nhất"):

> *"Giúp người bán B2B nhìn thấy nhu cầu thật đang hình thành trong hội thoại công khai — trước đối thủ, đúng ngữ cảnh, và bước vào cuộc trò chuyện theo cách cộng đồng chấp nhận."*

Bản này thay "nhanh nhất" bằng "**trước đối thủ**" (một lợi ích đo được, có mốc thời gian), "sâu nhất" bằng "**đúng ngữ cảnh**", và "hiệu quả nhất" bằng "**cách cộng đồng chấp nhận**" (một cam kết giao được). Nó cũng nói thật rằng đây là radar, không phải máy bán.

---

## 3. Ba thứ đang đúng và đáng bảo vệ

1. **Đọc cả cây hội thoại, điểm vào có thể là một bình luận sâu.** Đúng, và được code đúng (`pipeline.js`, `signals.js:structure`). Đây là chỗ các tool cảnh báo từ khoá thật sự gãy.
2. **Triết lý xếp hạng theo "cơ hội bắt chuyện", không theo "độ mạnh tín hiệu".** Ưu tiên câu hỏi chưa ai trả lời, độ nóng tính theo *lần trả lời mới nhất của nhánh* (không theo tuổi bài), và cộng đồng có cho tham gia không. Đây là **IP thật** — không phải prompt, mà là một hàm xếp hạng có chủ kiến.
3. **Nguyên tắc "LLM gán nhãn, code đếm và xếp hạng".** Rất tốt: kiểm tra được, đổi model không đổi chuẩn, không khoá vào một nhà cung cấp. Đây là nền để sau này bán được cho người khó tính.

Một điểm thứ tư, ít được nhận ra: **bộ phanh đạo đức là tài sản định vị, không phải chi phí.** Trong một thị trường nơi "AI SDR" đang bị ghét, "công cụ duy nhất không cho bạn spam" là một câu bán được — *với điều kiện bán đúng người* (§6).

---

## 4. Năm vấn đề cấu trúc

### 4.1. Tiền đề cạnh tranh trong PRD đã lỗi thời — đây là vấn đề nặng nhất

PRD khẳng định (tr.2): *"Tool cảnh báo buying-intent ($19–159/tháng, như Octolens) chỉ báo theo từng bài đăng và dừng ở thông báo."*

Kiểm chứng trực tiếp ngày 28/11/2026 cho thấy **cả hai vế đều sai**:

| Điều PRD tin | Thực tế đã kiểm chứng |
|---|---|
| Octolens từ $19 | **$159/tháng** (Pro, trả năm) — $499 (Scale) — $1,599 (Max). Bậc $19 là listing Capterra cũ, không còn tồn tại |
| "Chỉ báo theo bài đăng" | **Đọc cả bình luận**; có AI relevance scoring; phủ X, Reddit, LinkedIn, Bluesky, DEV, TikTok; refresh theo giờ |
| "Dừng ở thông báo" | Có **Agent Skills** ship "top 5 bài nên trả lời hôm nay" kèm bản nháp; có API, MCP, webhook |
| — | **Kite** (đã kiểm chứng trực tiếp): đọc **cả luồng** + **đọc luật subreddit** + **soạn câu trả lời** + **đăng câu đã duyệt** + **theo dõi phản hồi** + **ghi lại học được**, chạy theo lịch. Giá: **free tier + $100/tháng** |

Nghĩa là: **gói "đọc cả cây + soạn trả lời không bị coi là spam" — thứ được viết trong PRD như lợi thế số 1 — là tính năng đang bán ở mức $100–159, có bậc miễn phí, và Kite còn làm được nhiều hơn (tự đăng, CRM).**

Đồng thời sàn giá đã có 10+ tool ở $14–59 (Prowlo, Redreach, RedShip, AILeads, Subreddit Signals, Pulse, repco, Linkeddit…), phần lớn đã chấm intent, lọc vendor, soạn nháp.

**Hệ quả cho chiến lược:** sản phẩm đang nhắm vào **một khoảng trống không tồn tại**. Nó sẽ vào thị trường ở đúng điểm yếu nhất: sàn thì commoditized, trần thì đã có người chiếm bằng sản phẩm hoàn chỉnh hơn. Không có lý do chuyển đổi.

> Việc cần làm ngay: **sửa lại chương cạnh tranh của PRD** trước khi nó tiếp tục dẫn dắt roadmap. Một PRD dẫn roadmap bằng một tiền đề sai sẽ đốt 3 tháng.

### 4.2. Hào duy nhất khả thi thì chưa xây — và đang phụ thuộc vào việc ghi tay

Thứ duy nhất trên thị trường *chưa* có ai làm tốt: **dữ liệu "kiểu người nào, thời điểm nào, mở lời kiểu gì → phản hồi / cuộc gọi / deal"**. Đó là thứ một scraper không copy được, và là thứ duy nhất tích luỹ theo thời gian. **Đó phải là hào.**

Nhưng hiện trạng kỹ thuật:

- Worker có `personaW` học từ kết quả (`rank.js:9-10`) — nhưng **chỉ sau khi có ≥3 kết quả cho mỗi kiểu người**, và mỗi kết quả phải được ghi bằng lệnh tay: `node src/cli.js outcome <person_key> answered` (`cli.js:31`).
- v3 **không lưu gì cả**: 0 hit cho `localStorage`/`sessionStorage`/`IndexedDB`. Lưu dự án = **tải file JSON về máy**; mở lại = **chọn file upload lên**. Đóng tab = mất hết sổ cái, bảng hiệu chuẩn và hàng đợi.
- File `*.v3conv.json` do worker xuất ra **không có trường `version`**, nên v3 **từ chối mở**; người dùng phải chạy tay `merge-v3 --into <ledger.json>`.

**Kết luận:** hào hiện là một biểu thức `Math.max(0.3, 0.7 + 0.9*good/n - 0.5*wrong/n)` chờ được cấp dữ liệu bởi hành vi mà con người ghét làm nhất — ghi chép thủ công — trên một file phải tự tải về mỗi ngày. **Đây là mâu thuẫn chết người:** sản phẩm giả định người dùng sẽ ghi chép kỷ luật, trong khi cả insight gốc của nó là "người dùng lười và sợ" (họ mở hồ sơ rồi thoát ra).

### 4.3. Kinh tế đơn vị không đóng — số cụ thể

Tính từ đúng giới hạn trong `config.example.json` (maxClassifyPerRun 1500, expandTopShare 0.2, 40 luồng, 720 lần chạy/tháng):

| Hạng mục | Chi phí |
|---|---|
| LLM/lần chạy (flash rẻ) | **$0.12–0.37** |
| LLM/tháng ở mức cận trên, mỗi giờ | **$84–263 / tháng / dự án** |
| LLM/tháng ở trạng thái ổn định (¼ tải) | **$21–66** |
| Riêng lượt đọc X (40 luồng × ~200 lượt) | **$40–80 / lần chạy** |

Đối chiếu: **Solo $19/tháng, Pro $49/tháng** (`PRD` tr.8). Ngay ở kịch bản tốt nhất, chi phí biến đổi đã **vượt hoặc xấp xỉ giá bán**, chưa tính hạ tầng, hỗ trợ, và phí API Reddit/X. Ở mức cận trên, chi phí gấp **11 lần** giá Solo.

Vấn đề cấu trúc sâu hơn: **chi phí tỉ lệ với *thời gian*, không tỉ lệ với *giá trị người dùng nhận*.** Polling mỗi 60 phút tốn tiền kể cả khi người dùng không mở app. Với một freelancer dùng 30 phút/ngày, đó là 20× lãng phí.

**Cách sửa (và nó thay đổi cả kiến trúc lẫn định vị):** **crawl một lần dùng chung, chấm điểm riêng từng khách.** Một pool thu thập dùng chung cho mọi người cùng ngách, mỗi người một lớp xếp hạng riêng theo offer của họ. Điều này đồng thời: (a) chia chi phí → biên gộp dương; (b) tạo network effect dữ liệu → hào thật; (c) tăng độ mới. PRD có nêu ý này như một *câu hỏi mở* (`PRD` tr.10) — nhưng nó không phải câu hỏi mở, nó là **điều kiện sống còn**, và nó kéo theo vấn đề §4.4.

### 4.4. Kênh đầu vào đang tự cháy — hai phía cùng lúc

**Phía pháp lý (nguồn cung):**

- **Reddit:** RSS tắt 13/11/2026 (15 ngày trước); yêu cầu API mới đóng 31/10/2026; public API chết 3/2027; API thương mại là **hợp đồng doanh nghiệp đàm phán**, và điều khoản Data API cấm "kiếm doanh thu từ API mà không có văn bản cho phép". **GummySearch đã chết vì đúng điều này — ở 140.000 người dùng, gói $48/tháng.** Một sản phẩm $49/tháng đọc cả cây Reddit là **lặp lại cái chết đó**.
- **LinkedIn:** chỉ Partner Program; lại vừa có phán quyết consent tháng 9/2026 chống ProAPIs/Netswift về cào bình luận/bài. Dán tay là bắt buộc, không phải giải pháp tạm.
- **X:** không có bậc miễn phí; ~$0.005/lượt đọc; tìm gần chỉ 7 ngày; 1 triệu post ≈ $5.000. Rule automation 4/2026 cấm "trả lời tự động chỉ dựa trên tìm từ khoá" — nhưng sản phẩm là người gửi tay, nên hợp lệ; **chi phí đọc thì vẫn còn**.
- **YouTube:** hợp pháp, nhưng `search.list` giới hạn **100 call/ngày** (khám phá yếu) và chính sách yêu cầu **xoá/refresh dữ liệu API trong 30 ngày** — xung đột trực tiếp với cửa sổ "độ nóng" 90 ngày và lưu trữ 180 ngày mà PRD thiết kế.
- **HN, StackExchange, GitHub, Qiita:** sạch, miễn phí — nhưng đây là nơi **ý định mua thấp nhất**.

→ **Tương quan nghịch:** nơi có tín hiệu mua tốt nhất (Reddit, LinkedIn, FB groups, X) là nơi khó/hợp pháp nhất; nơi hợp pháp và rẻ (HN, YouTube, GitHub) là nơi ít người đang mua nhất. PRD xử lý chuyện này bằng một dòng "mỗi nền tảng là một module thay được" — nhưng không có module nào thay được quyền truy cập.

**Phía người nhận (nhu cầu bị cháy):** một phép đo công khai (Josh Strange, 11/2026) đếm thư đến về bình luận HN của anh: năm 2022 có **20%** là chào hàng; năm 2026 là **88%** — với đúng công thức "thấy bình luận của bạn + khen + câu hỏi mở + chuyển sang bán". *Đây là phép đo cá nhân, không phải nghiên cứu diện rộng*, nhưng hướng thì khớp với mọi quan sát khác: người nhận đã học được cách nhận diện đúng cái khuôn mà sản phẩm này có ý định sinh ra. Bản thân Octolens cũng vừa **thu hẹp định vị từ "B2B SaaS" xuống "developers"** và báo churn thấp hơn — dấu hiệu cho thấy độ rộng của tệp khách đang bị kênh thu hẹp.

**Và nghịch lý lớn nhất:** nếu sản phẩm thành công và có 100 khách cùng ngách, cả 100 người sẽ được gợi ý nói chuyện với *cùng một tá người*. PRD có nêu ý này như câu hỏi mở cuối cùng (tr.10). Nhưng đây không phải câu hỏi mở — đây là **trần tăng trưởng**: thành công của sản phẩm phá huỷ đầu vào của chính nó, và nó đặt **trần mật độ khách trên mỗi ngách**. Không có "giới hạn/ngày" nào sửa được điều đó.

### 4.5. Chưa có bề mặt sản phẩm — đây là bộ dụng cụ, không phải sản phẩm

Trong repo **không có app, server, DB, auth, đồng bộ, lịch chạy dịch vụ, thanh toán**. Chỉ có: một CLI, một file HTML cục bộ, và một PDF.

- Người dùng phải: cài Node 18+, copy `config.example.json`, `export FPT_API_KEY`, chạy `node src/cli.js watch`, rồi mở file HTML và **upload file JSON**.
- v3 mất toàn bộ dữ liệu khi đóng tab (§4.2).
- Trạng thái PRD ghi các yêu cầu P0 (C2 slot/giới hạn ngày, C3 soạn trả lời) là **"App"** — nhưng **không có App nào trong repo**. (Hoặc App nằm ngoài repo và repo này chưa đầy đủ; cần xác nhận. Nếu không có, thì cột trạng thái của PRD đang đánh dấu "đã xong" cho những thứ chưa xây.)
- Kiểm chứng thêm: **C2 (slot/nghỉ/giới hạn mỗi ngày) = 0 dòng code** ở cả hai artifact. Tức là **cam kết chống spam không có lớp thực thi** — chỉ có một câu trong hành động gợi ý.
- Worker **không soạn câu trả lời nào**: nó chỉ yêu cầu LLM trả `angle` ≤20 từ **tiếng Việt** (`classify.js:21`), cho một luồng có thể là tiếng Anh/Nhật. Toàn bộ "soạn trả lời" chỉ tồn tại trong v3.

Người dùng đích ("founder độc lập, agency 1–10 người") phần lớn **không chạy CLI**. Đây không phải lỗ hổng kỹ thuật nhỏ; nó là **khoảng cách giữa một prototype và một thứ bán được**.

### 4.6. (Phụ) Bộ mẫu đánh giá độ chính xác không tồn tại

PRD đặt mục tiêu "độ chính xác top 10 ≥ 6/10" và "lọc bot/vendor ≥ 90% trên **300 bình luận gán nhãn tay**". Trong repo: **không có file mẫu gán nhãn nào, không có script đo độ chính xác nào**. 5/5 test đều chạy trên `fetch` giả lập do chính tác giả viết (`test/pipeline.test.js:76`), nên chúng xác nhận *tính nhất quán nội bộ*, không xác nhận *chất lượng mô hình*. Và PRD tự thừa nhận: **"Worker chưa được chạy với API thật."** Nghĩa là mọi con số trong PRD — kể cả North Star — đang là giả định chưa có một điểm dữ liệu nào.

---

## 5. Mâu thuẫn chiến lược gốc

Sản phẩm chứa hai mục tiêu đối nghịch và chưa chọn bên nào:

| Muốn **nhanh + nhiều + hiệu quả** (vision) | Muốn **chậm + ít + tử tế** (nguyên tắc + code) |
|---|---|
| Volume, tự động hoá, nhiều kênh | Giúp trước, công khai trước, không tự gửi, giới hạn/ngày, kiểm tra lặp khuôn |
| "Bán được sản phẩm" | "Đừng bị coi là spam" |

Cả hai đều có lý, nhưng **không thể là cùng một sản phẩm**. Và team — dù chưa nói ra — **đã chọn bên phải**: North Star là *"số cuộc hội thoại có phản hồi"* (chất lượng), không phải số người đã liên hệ (khối lượng). Bộ nguyên tắc tốt hơn vision.

Việc cần làm: **đưa vision về đúng bên đã chọn**, rồi để ICP, giá, roadmap và thông điệp tự sắp lại theo. Nếu không, mỗi quyết định nhỏ sẽ lại bị kéo về phía volume, và sản phẩm sẽ trôi dần thành đúng thứ mà nó đang cố tránh.

---

## 6. Hướng điều chỉnh đề xuất

### 6.1. Đổi định vị: bán *phán đoán*, không bán *thu thập*

Discovery đã commoditized ($14–59, 10+ tool, có bậc free). Crawl thì bị khoá quyền truy cập. **Thứ chưa ai bán là lớp quyết định:** *"Người này có đáng trả lời không, vì sao, vào lúc nào, bằng giọng nào, và lần trước kiểu người này phản ứng ra sao."*

Định vị lại:

> Không phải *"tool tìm người cho bạn"* (Kite/Octolens làm rồi, và rẻ hơn/đầy đủ hơn).
> Mà là *"lớp phán đoán + lớp học nằm trên bất kỳ nguồn nào bạn đã có"* — HN/YouTube tự crawl (hợp pháp, miễn phí), phần còn lại nhận từ công cụ khách đang dùng hoặc từ luồng khách dán vào.

Lợi ích của việc đổi định vị này:
- **Không đối đầu trực diện** Kite/Octolens — mà bổ trợ, thậm chí tích hợp.
- **Tránh được cái chết của GummySearch** — không phụ thuộc vào một giấy phép API đắt.
- **Tập trung mọi nguồn lực vào đúng hào**: xếp hạng + vòng học.
- **Biến bộ phanh đạo đức từ chi phí thành sản phẩm** — "chúng tôi cho bạn biết khi nào *không* nên nói".

### 6.2. Xây vòng học trước mọi thứ khác — đây là quyết định quan trọng nhất

Đảo ngược thứ tự ưu tiên. Hiện PRD xếp C6 (ghi kết quả) là P0 nhưng thực tế nó là tính năng bị bỏ rơi nhất. Đề nghị:

- **Ghi kết quả bằng 1 cú bấm**, ngay trong hàng đợi — không CLI. (Đây là thứ *duy nhất* cần xây trong 2 tháng tới.)
- **Lưu trữ thật** (localStorage ở mức tối thiểu, DB ở mức sản phẩm). Không có lưu trữ thì không có hào.
- **Hạ ngưỡng học** từ 3 kết quả/kiểu người xuống mức có thể học sớm hơn, hoặc học ở cấp *tín hiệu* chứ không chỉ cấp *kiểu người*.
- **Bán bằng chứng**: khi có dữ liệu, hiển thị "kiểu người X phản hồi 3× kiểu Y" — đó là lý do để trả tiền, và là thứ scraper không copy được.

### 6.3. Thu hẹp ICP theo ACV, không theo loại sản phẩm

Toán của kênh này chỉ đóng khi **ACV ≥ ~$2.000–5.000**:

```
~150 lượt tiếp cận/tháng (đã bị phanh giới hạn/ngày)
→ ×15% có phản hồi  ≈ 22 cuộc
→ ×50% thành hội thoại thật ≈ 11
→ ×10–20% thành deal ≈ 1–2 deal/tháng
```

1–2 deal/tháng biện minh cho $49/tháng **chỉ khi** mỗi deal đáng ≥ $2.000. Với SaaS $29/tháng, kênh này lỗ về mặt cơ hội.

→ **ICP nên là:** dịch vụ/sản phẩm B2B giá cao (tư vấn, triển khai AI, automation, agency retainer, on-prem/enterprise nhỏ), người bán **đứng tên thật**. Bỏ "SaaS ngách" giá thấp ra khỏi ICP chính.

### 6.4. Đảo thứ tự thị trường: Việt Nam/Nhật trước, tiếng Anh sau

PRD xếp thị trường địa phương (Voz, Tinhte, Viblo, Zenn, Qiita, Pantip) vào **"Giai đoạn 2"**. Đề nghị **đảo lại thành Giai đoạn 1**, vì:

- **Tiếng Anh đã bị cháy:** 88% thư đến về bình luận là chào hàng; 10+ tool chen chúc ở $14–59.
- **VN/JP/PH gần như trống:** không tìm thấy tool SMB nào làm intent-engagement cho VN/PH (chưa kiểm chứng được có player ẩn).
- **Lợi thế sẵn có:** team là người Việt; đang dùng FPT AI + DeepSeek cho tiếng Việt; `config.example.json` hiện tại chính là **ASR cho ngân hàng VN/JP** — tức là team đã có domain VN/JP trong tay.
- **Khuôn "thấy bình luận của bạn" chưa bị nhận diện** ở các cộng đồng này.

Rủi ro phải chấp nhận: willingness-to-pay ở VN thấp hơn → giá có thể phải theo bậc, hoặc bán như dịch vụ (done-for-you) trước khi productize. Nhưng đây là **cửa sổ thật**, và nó đang bị xếp sai thứ tự.

### 6.5. Sửa kinh tế: crawl dùng chung + giá $99+

- **Một pool crawl dùng chung**, chấm điểm riêng từng khách (§4.3). Đây là điều kiện để có biên gộp dương *và* để có hào dữ liệu.
- **Giá khởi điểm $99–199/tháng**, không phải $19. Ở $19 không có chỗ cho hạ tầng + hỗ trợ + API, và định giá thấp tự nó nói rằng sản phẩm là commodity.
- **Tần suất theo nhu cầu**, không polling mỗi 60 phút cho mọi người. Queue nóng thì quét dày; ngách nguội thì thưa.
- **Trần chi phí theo nền tảng phải được code** (hiện PRD yêu cầu nhưng không có dòng nào).

### 6.6. Biến trần mật độ thành định vị

Nếu mỗi ngách chỉ có vài chục người đang thật sự cần trong một tháng, thì **đừng bán cho 100 khách cùng ngách**. Bán theo kiểu ngược lại:

> *"Chúng tôi chỉ nhận 5 khách mỗi ngách."*

Biến ràng buộc vật lý thành (a) khan hiếm → giá cao hơn, (b) bảo vệ ROI của khách, (c) lý do để mua sớm. Đây là cách duy nhất để sản phẩm không tự phá kênh của mình.

### 6.7. Cần xác nhận: "App" trong PRD là gì?

PRD (tr.4) nói *"App là ứng dụng hiện tại (hàng đợi, soạn trả lời)"*. Trong repo không có app nào. Cần trả lời dứt khoát: **có tồn tại hay không?** Nếu không, cột trạng thái PRD đang sai, và kế hoạch beta đang thiếu toàn bộ bề mặt sản phẩm. Nếu có, cần đưa vào repo này để đánh giá được.

---

## 7. Cổng quyết định 3 tuần (không viết thêm code)

Chạy đúng đề xuất số 1 mà chính PRD đã có (tr.15) — **nhưng phải đo và phải có ngưỡng dừng**:

| Tuần | Việc | Ngưỡng đạt |
|---|---|---|
| 1 | Chạy v3 với dự án ASR thật: HN + YouTube tự động, dán tay 10 luồng LinkedIn/FB. Gán nhãn tay 300 bình luận. | Lọc bot/vendor **≥ 85%**; top-10 **≥ 6/10** "đáng trả lời" |
| 2 | Gửi tay **30 câu trả lời công khai** (đúng nguyên tắc: công khai, giúp trước, nói rõ mình làm sản phẩm). | **≥ 15% phản hồi**; tỷ lệ bị mod xoá **≤ 10%** |
| 3 | Ghi kết quả từng người **bằng tay** (bảng tính là đủ). So sánh kiểu người / kiểu tín hiệu. | **≥ 1 cuộc gọi**; xác định được 1 kiểu người ra kết quả tốt nhất |

**Nếu trượt các ngưỡng này:** vấn đề không phải code, mà là **hàm xếp hạng chưa đủ giỏi** — và cũng chưa đáng để xây thêm. Quay lại sửa bộ chấm, không mở nền tảng mới, không viết extension.

**Nếu đạt:** lúc đó mới bàn tới host sản phẩm, lưu trữ, và giá. Và lúc đó thứ cần xây **không phải** extension, mà là: **lưu trữ + ghi kết quả 1 cú bấm + hàng đợi có slot/giới hạn**.

---

## 8. Nên dừng làm ngay

| Dừng | Vì sao |
|---|---|
| **Extension trình duyệt** (A7) | LinkedIn/FB cấm; lại vừa có phán quyết 9/2026. Rủi ro pháp lý cao nhất, giá trị thấp nhất (dán tay đủ dùng cho 3 tuần tới). Không làm trước khi có ≥10 khách trả tiền |
| **Thêm nền tảng** (Reddit, X bật lên) | Reddit = đàm phán giấy phép (GummySearch chết ở đó). X = tiền đọc không giới hạn. HN + YouTube + dán tay là đủ để chứng minh giả thuyết |
| **v4: hồ sơ tổ chức, dòng thời gian** (B5) | Đẹp nhưng không ai trả tiền cho nó ở giai đoạn này. Đây là scope magnet |
| **Mở rộng sổ cái giả thuyết** (D2) | Đây là *sản phẩm nghiên cứu*, không phải sản phẩm bán hàng — hai nghề khác nhau. Xem §9 |
| **Mọi thứ "tự động gửi"** | Sẽ giết đúng cái định vị đang là tài sản |

---

## 9. Một quan sát về bản sắc sản phẩm

Ba artifact trong repo không nói cùng một câu chuyện:

- **PRD** nói: *máy tìm người để bán* (outreach).
- **v3 HTML** (artifact được xây nhiều nhất) nói: *sổ cái nhu cầu* — giả thuyết, khoảng trống hai phía, mốc giá, phản đối, từ ngữ người mua, thí nghiệm 7 ngày. Đây là **công cụ nghiên cứu thị trường**.
- **`config.example.json`** nói: *ASR cho ngân hàng VN/JP* — việc nghiên cứu cho **một sản phẩm khác** của team.

Artifact được đầu tư nhiều nhất đang tiết lộ trung tâm khối lượng thật của sản phẩm: **nghiên cứu nhu cầu**, không phải bán hàng. Điều này không xấu — nó có thể là một doanh nghiệp tốt hơn (không có vấn đề tự phá kênh, ACV cao hơn, không phụ thuộc giấy phép API, cạnh tranh khác và ít hơn). Nhưng nó là **một sản phẩm khác**, và PRD đang mô tả sản phẩm kia.

Đây là quyết định bản sắc phải làm **trước** mọi quyết định roadmap:

> **Đây là "radar nhu cầu" hay "máy mở lời"?**

Đề nghị của tôi: **radar nhu cầu, với hàng đợi như workflow và sổ cái như tài sản.** Hàng đợi là thói quen hằng ngày (giữ chân); sổ cái là thứ tích luỹ và là hào (định vị, ACV). Bán *sự hiểu biết*, tặng kèm *cái hàng đợi*.

Nhưng điều quan trọng hơn cả việc chọn bên nào: **hãy chọn một bên và viết lại PRD theo bên đó.** Sự mơ hồ hiện tại là thứ đang đốt tiền nhanh nhất.

---

## Phụ lục A — Bảng đối chiếu PRD vs code (tóm tắt)

| Yêu cầu | Trạng thái | Ghi chú |
|---|---|---|
| A1 điểm vào cả bài lẫn bình luận | **Một phần** | Chỉ HN và X; Reddit/YouTube ở mức bài/video |
| A2 lọc 20% | Đã có | "20%" là **sàn** (`minExpand=5`), không phải trần |
| A3 bung đủ cây | Một phần | Có code; chưa kiểm chứng hình dạng thật của API |
| A4 quét lại 6/24/72h | Đã có | v3 không có |
| A5 luật subreddit | Một phần | Một regex trên text luật |
| A6 dán luồng | Đã có (chỉ v3) | Worker không có |
| B1 chấm theo ngữ cảnh | Một phần | v3 thiếu `relation`/`signals` |
| B2 phân biệt đối thủ đội lốt | Một phần | Chỉ là câu lệnh trong prompt; **triage còn bỏ hẳn luồng của đối thủ** → mất luôn người mua trong đó |
| B3 tín hiệu bằng code | Đã có | v3 thiếu open/cluster/rules |
| B4 gộp người đa nền tảng | Một phần | Không có nhận diện tự liên kết |
| B5 hồ sơ tổ chức | Một phần | Chỉ gộp, không có dòng thời gian |
| C1 hàng đợi theo cơ hội + lý do | Một phần | Không có cột "lý do" trong output |
| **C2 slot/nghỉ/giới hạn/ngày** | **Thiếu** | 0 dòng code |
| C3 soạn trả lời + DM sau phản hồi | Một phần | Chỉ v3; 1 phương án (PRD cần 2–3); **worker không soạn gì** |
| C4 chống lặp khuôn | Một phần | Chỉ CLI; v3 **không** kiểm tra trước khi copy |
| C5 kiểm tra câu trả lời sống | Một phần | Phải chạy tay |
| C6 ghi kết quả + hiệu chuẩn | Đã có | Nhưng phụ thuộc ghi tay |
| D1 tổng kết tuần | **Thiếu** | |
| D2 sổ cái giả thuyết | Đã có (chỉ v3) | |
| E1 xoá người | Đã có | **Tự xoá 180 ngày: không có code** |
| **Bộ mẫu 300 bình luận** | **Thiếu** | Không có file, không có script đo |

## Phụ lục B — Nguồn kiểm chứng chính

- Kite — [kite.ai/use-cases/find-buyer-conversations](https://kite.ai/use-cases/find-buyer-conversations) (đọc cả luồng, đọc luật subreddit, soạn nháp, đăng bài đã duyệt, theo dõi phản hồi; free + $100/tháng) — **đã kiểm chứng trực tiếp**
- Octolens — [octolens.com/pricing](https://octolens.com/pricing) ($159/$499/$1.599; phủ X, Reddit, LinkedIn, Bluesky, DEV, TikTok; AI relevance; refresh theo giờ) — **đã kiểm chứng trực tiếp**
- GummySearch — [gummysearch.com/final-chapter](https://gummysearch.com/final-chapter/) (chết vì không có giấy phép thương mại Reddit)
- Common Room $2.500/tháng; Zoom mua lại 2/7/2026 — [investors.zoom.us](https://investors.zoom.us/news-releases/news-release-details/zoom-acquire-common-room-bringing-buyer-intelligence-its-ai)
- Trigify → HubSpot (9/2026), nền tảng đóng 22/10/2026
- Reddit RSS/API — [medianama.com](https://www.medianama.com/2026/10/223-reddit-rss-feeds-public-api-bots/); [redditinc.com/policies/data-api-terms](https://redditinc.com/policies/data-api-terms)
- X API — [weirapp.io/blog/twitter-search-api](https://weirapp.io/blog/twitter-search-api) ($0.005/post, 7 ngày); [help.x.com/rules-and-policies/x-automation](https://help.x.com/en/rules-and-policies/x-automation)
- LinkedIn — [help.linkedin.com](https://www.linkedin.com/help/linkedin/answer/a1341387); phán quyết 9/2026 [therecord.media](https://therecord.media/linkedin-wins-court-order-blocking-mass-scraping)
- YouTube quota & chính sách — [developers.google.com/youtube/v3/determine_quota_cost](https://developers.google.com/youtube/v3/determine_quota_cost)
- Phép đo 20% → 88% — [joshstrange.com/2026/11/09/i-saw-your-hn-comment](https://joshstrange.com/2026/11/09/i-saw-your-hn-comment/) *(phép đo cá nhân, không phải nghiên cứu diện rộng)*

Chi tiết cạnh tranh đầy đủ: [`03-brief-canh-tranh.md`](03-brief-canh-tranh.md) — **đã rút gọn vào [`../PRD.md`](../PRD.md) Phụ lục A**
