# Nhóm buyer/account intelligence & intent data — khảo sát cạnh tranh cho RIGHTLY

**Ngày:** 29/11/2026 · **Người thực hiện:** phân tích sản phẩm B2B · **Trạng thái:** bằng chứng thị trường, không phải tài liệu thương hiệu
**Phạm vi:** 13 sản phẩm — Common Room, Koala, Warmly, Clay, Trigify, UserGems, Default, Pocus, Ocean.io, Unify, 6sense, Bombora, Apollo.
**Câu hỏi dẫn đường:** lớp "buyer/account intelligence & intent data" đang bị hút vào CRM/GTM suite; một sản phẩm độc lập như RIGHTLY phải giữ moat ở đâu, và ba tầng `[RAD]`/`[LEN]`/`[PIP]` nên học gì.

### Phương pháp và quy ước bằng chứng

- Giá và tính năng **chỉ lấy từ trang chính thức** của nhà cung cấp, đọc trực tiếp ngày 29/11/2026. Khi trang chặn bot hoặc giá do JS sinh, dùng **nguồn thứ ba có ngày** và ghi rõ nguồn đó.
- Giá "liên hệ"/"Custom" được ghi đúng là **liên hệ** — không suy ra số.
- Không kiểm được → ghi **"chưa kiểm chứng"**. Không có số nào trong tài liệu này là ước lượng của người viết, trừ khi ghi rõ "ước tính".
- Mọi mục `f)` (bài học) đều kết thúc bằng **một yêu cầu cụ thể** gắn `[RAD]`/`[LEN]`/`[PIP]`/`[PLT]`, tham chiếu ID hiện có khi phù hợp (`PRD-LENS.md` §6, `PRD-PIPELINE.md` §7).

### Năm phát hiện lớn (đọc trước)

1. **Lớp độc lập gần như đã biến mất.** Koala → Cursor (7/2025, đóng 30/9/2025); Pocus → Apollo (19/3/2026); Warmly → HubSpot (công bố 30/6/2026); Common Room → Zoom (công bố 2/7/2026, đóng 17/7/2026, **266,8 triệu USD**); Trigify → HubSpot (23/9/2026, đóng 22/10/2026). Không phải nhiễu M&A — cùng một lớp chức năng bị hút vào nơi hành động xảy ra.
2. **Zoom trả 266,8 triệu USD cho một công ty đã gọi được ~53 triệu USD vốn — 198,8 triệu là goodwill.** Đó là giá của *đội + synergy*, không phải của *sổ khách hàng*. Bài học moat nằm ở đây.
3. **Không ai bán đủ bốn thứ Lens muốn bán.** Chuẩn mực hiện tại là *score + lý do dạng tooltip*; **confidence và hạn dùng gần như không tồn tại**; điểm thường ở cấp **tài khoản**, không phải cấp người.
4. **Vòng học từ outcome gần như trống.** Người gần nhất là UserGems — nhưng họ dùng lịch sử closed-won *một lần* để dựng mô hình, không học từ từng lần tiếp cận.
5. **"Không tìm email cá nhân" là lợi thế pháp lý đo được, không chỉ là đạo đức.** Garante phạt Lusha **2 triệu EUR** (14/7/2026) và buộc xoá dữ liệu, bác bỏ "lợi ích chính đáng". Từ 1/1/2026 Việt Nam có Luật BVDLCN 91/2025 với chuẩn đồng thuận chặt hơn.

---

## 1. Bảng tổng quan

### 1.1. Mười ba sản phẩm trong một bảng

| # | Sản phẩm | Làm gì (một dòng) | Phân khúc | Giá thật (29/11/2026) | Moat dữ liệu | Trạng thái |
|---|---|---|---|---|---|---|
| 1 | **Common Room** | Hợp nhất tín hiệu người + tài khoản (sản phẩm, web, cộng đồng, social, CRM), chấm điểm, kích hoạt bằng agent | Mid-market → enterprise | **Essential $2.500/tháng** (trả năm, 5 seat, 100k contact); Advanced/Enterprise **liên hệ** | **Mua lại một phần**: Bombora Company Surge (6–25 topic), + tín hiệu cộng đồng/social tự thu | **Thuộc Zoom** từ 2/7/2026 (đóng 17/7/2026, **$266,8M**) |
| 2 | **Koala** | Intent từ website/person-level, chấm điểm, "plays" tự động | SMB → mid-market | Free / **$200/tháng** Starter / **$1.000/tháng** Growth / Business liên hệ *(giá niêm yết cuối)* | Mua lại (waterfall enrichment + Bombora) | **ĐÃ ĐÓNG 30/9/2025** — Cursor mua 18/7/2025, không tích hợp sản phẩm |
| 3 | **Warmly** | Deanonymize khách truy cập web, agent inbound, TAM agent, tín hiệu | SMB → enterprise | **$10.000/năm** Web-Deanonymization · **$20.000/năm** Inbound Chat · **$30.000/năm** AI Inbound Autopilot; add-on GTM Signals **$10.000/năm** | Mua lại: Bombora (3rd party) + 220M people/40M company/33M tín hiệu/năm | **HubSpot công bố thoả thuận mua 30/6/2026** — chưa xác nhận đóng |
| 4 | **Clay** | "GTM data infrastructure": 200+ nhà cung cấp dữ liệu, waterfall enrichment, workflow, agent | SMB → enterprise | Free / **$167/tháng** Launch / **$446/tháng** Growth / Enterprise liên hệ. Hai đồng hồ: *Actions* + *Data credits* | **Thuê hoàn toàn** — 200+ provider; privacy policy tự nhận là **data broker**, nguồn gồm "consumer data brokers" | Độc lập, Series D **$115M** (9/9/2026, định giá ~$7,1B) |
| 5 | **Trigify** | Biến dữ liệu cộng đồng/social thành tín hiệu + "assistant" cho GTM | SMB → mid | **$40/tháng** Starter · **$199/tháng** mid · enterprise báo giá; overage **$0,012/credit** *(giá cuối trước khi đóng)* | Tự thu từ nguồn công khai (social/community) | **ĐÃ ĐÓNG 22/10/2026** — công bố 23/9/2026, đội vào HubSpot, nền tảng không chuyển sang HubSpot |
| 6 | **UserGems** | Theo dõi *job change* của người mua cũ/champion, chấm điểm, stages, agent viết bài | Mid-market → enterprise | **$40.000/năm** Core · **$75.000/năm** Advanced · **$150.000/năm** Elite **+ implementation $3k/$5k/$10k** một lần | **Sở hữu một phần**: đồ thị job-change + **600+ thuộc tính dựng từ lịch sử bán của chính khách** | Độc lập |
| 7 | **Default** | Workflow, làm giàu dữ liệu, định tuyến lead, đặt lịch — "một nền tảng GTM" | SMB → mid-market | **$12.000/năm** Growth (24k credit) · **$25.000/năm** Enterprise (60k) · seat **$540/user/năm** (routing+scheduling) / **$240** (scheduling) · credit thêm **$0,10** | **Thuê**: Abstract, Apollo, Clearbit, PDL, Wiza… | Độc lập |
| 8 | **Pocus** | "Intelligent inbox" + agent ưu tiên tài khoản, gợi ý người, soạn lời | Mid-market | **Không công bố** ("Contact Us") | Thuê (3rd-party intent + enrichment) | **Thuộc Apollo** (công bố 19/3/2026) |
| 9 | **Ocean.io** | Lookalike company bằng context vector trên 85M công ty; waterfall 16+ nguồn | SMB → mid-market | Trial (credit) · **Growth $250/tháng hoặc $3.000/năm** (60k credit/năm) · Revenue Navigator **liên hệ** | **Thuê một phần**: 85M company / 950M people, 100+ tín hiệu từ "open web"; đối tác Bombora | Độc lập |
| 10 | **Unify** | "System of action": tín hiệu + dữ liệu + sequencing + dialer + plays | SMB → mid-market | Free · **Base $20/seat/tháng** (800 credit) · **Pro $60/seat/tháng** (2.400 credit) · Business **liên hệ** | **Thuê**: 1,1B people / 65M company / 40+ nguồn | Độc lập (được coi là ứng viên bị mua kế tiếp) |
| 11 | **6sense** | Revenue AI enterprise: intent dự đoán, buying stage, 6QA, quảng cáo ABM | Enterprise | **Chỉ báo giá.** Vendr: trung vị **$62.220/năm**; dải $50k–$400k+ | **Sở hữu một phần**: B2BN keyword network + mua Bombora/G2/TrustRadius | Độc lập |
| 12 | **Bombora** | Bán intent data qua **Data Co-op** publisher | Enterprise (bán dữ liệu) | **Liên hệ** ("Speak to a Data Co-op expert") — không công bố giá | **Sở hữu thật**: co-op 10 năm, **86% dữ liệu độc quyền**, JS tag riêng trên hàng nghìn site B2B | Độc lập |
| 13 | **Apollo** | Sales platform: 240M contact/30M company + sequencing + AI | SMB → enterprise | Free · **$49–$119/seat/tháng** trả năm (Basic/Professional/Organization; Organization tối thiểu 3 seat) · Custom | **Sở hữu "Contributor Database"** nhưng tự nhận là **registered B2B data broker**, nguồn: web công khai + nhà cung cấp bên thứ ba | Độc lập (đã mua Pocus) |

**Đọc bảng này theo một trục duy nhất:** ai *sở hữu* dữ liệu, ai *thuê*. Bombora sở hữu thật (co-op có đồng thuận). UserGems sở hữu một phần (job-change + lịch sử bán của khách). 6sense sở hữu một phần (network keyword B2BN). Còn lại — Clay, Apollo, Unify, Ocean.io, Default, Warmly, Koala — chủ yếu **thuê rồi đóng gói lại**. Đó chính là lý do cấu trúc khiến lớp này không đứng riêng được.

### 1.2. Xu hướng hợp nhất — lớp intent/signal có bị hút vào CRM/GTM suite không?

**Có, và đã xong phần lớn.** Dòng thời gian có bằng chứng:

| Ngày | Sự kiện | Bằng chứng |
|---|---|---|
| 18/7/2025 | Cursor (Anysphere) mua Koala; công bố đóng sản phẩm 30/9/2025 | Cursor không tích hợp sản phẩm; trang Koala vẫn treo banner "acquired by Cursor… shutting down on Sept 30" |
| 19/3/2026 | **Apollo mua Pocus** | GTMLens: "Apollo framed the deal as advancing 'an AI-native GTM operating system'" |
| 30/6/2026 | **HubSpot công bố mua Warmly** (giá không công bố) | GTMLens cập nhật 29/10/2026: *"we have found no confirmation the deal has closed"* |
| 2/7/2026 | **Zoom công bố mua Common Room** | Thông cáo Zoom; đóng **17/7/2026**, **$266,8M** tiền mặt, trong đó **$198,8M goodwill**, **$43,8M tài sản vô hình** (Zoom 10-Q) |
| 23/9/2026 | **Trigify → HubSpot**; nền tảng đóng 22/10/2026 | Trang chính thức Trigify: "the standalone Trigify platform is being retired"; dữ liệu khách **không** chuyển sang HubSpot |

**Vì sao cấu trúc, không phải ngẫu nhiên.** GTMLens (4/7/2026, cập nhật 29/10/2026) đặt vấn đề đúng chỗ:

> "a signal is only worth what you can do with it, and the doing happens somewhere else… The signal vendor pays for the data, carries the privacy risk, and hands the conversion moment to the platform."

Và: *"platforms do not lease fuel lines; they buy them."* Đây là mô tả chính xác cái bẫy của một lớp trung gian: **trả tiền dữ liệu, gánh rủi ro pháp lý, rồi trao khoảnh khắc chuyển đổi cho nền tảng khác.**

**Giá của một lần thoát ra nói lên moat thật ở đâu.** Zoom trả 266,8 triệu USD cho một công ty đã huy động ~53 triệu USD vốn — khoảng **5x vốn**, và **3/4 giá là goodwill**. Cùng lúc, CFO Zoom mô tả đóng góp doanh thu của Common Room là "de minimis" trên nền ~5 tỷ USD. Nói cách khác: người mua **không mua doanh thu, không mua sổ khách** — mua đội, mua năng lực, mua tốc độ. Kết luận cho RIGHTLY: **một lớp intelligence độc lập không được định giá bằng dữ liệu nó có; nó bị định giá bằng việc nó có thể bị hấp thụ nhanh đến đâu.**

**Hệ quả trực tiếp cho RIGHTLY.** Ba lựa chọn chiến lược, và chỉ một là đúng:

| Chiến lược | Nội dung | Phán quyết |
|---|---|---|
| A. Bán "dữ liệu tốt hơn" | Cạnh tranh enrichment/contact data | **Sai.** Đây đúng là chỗ đã chết: thuê dữ liệu → đóng gói UI đẹp → bị mua. Kamil Rextin (7/2026): *"A lot of these companies rented data from Clearbit, Apollo, LinkedIn, 6sense… then packaged it with a cleaner UI and if-this-then-else logic."* |
| B. Bán "signal feed" | Giống Trigify/Common Room bản đầu | **Sai.** Tín hiệu là nhiên liệu, không phải sản phẩm. Không ai trả giá cao cho nhiên liệu. |
| C. Bán **vòng học outcome độc quyền trên một thị trường chưa ai phủ** | Dữ liệu tiếng Việt + outcome thật + quyết định đã chấm | **Đúng.** Đây là thứ nền tảng mua lại *không* có, và cũng là thứ họ sẽ phải trả giá để có — nếu RIGHTLY chứng minh được nó. |

**Moat phải là gì — ba tầng xếp theo độ bền:**

1. **Bền nhất: vòng học outcome** (`PIP-021`). Không ai trong 13 sản phẩm có vòng kín thật từ *từng lần tiếp cận* đến *kết quả*. Zalo/Facebook tiếng Việt cho RIGHTLY một luồng outcome mà HubSpot/Zoom không thu được. Đây là tài sản không mua được bằng tiền.
2. **Bền vừa: dữ liệu tiếng Việt có cấu trúc.** Không phải "dữ liệu nhiều" mà "dữ liệu *không ai có*": cây hội thoại tiếng Việt, ngữ cảnh cộng đồng VN, nhu cầu viết bằng tiếng Việt. Xem §1.4.
3. **Không bền: danh bạ liên hệ.** Ai cũng thuê được. Và nay thuê còn nguy hiểm về pháp lý — xem §1.3.

### 1.3. Đạo đức & pháp lý dữ liệu — "không tìm email cá nhân" là lợi thế hay bất lợi?

Đây là phần bằng chứng mạnh nhất của toàn bộ khảo sát, và nó **đảo ngược** trực giác thông thường.

**(a) Họ nói gì về nguồn dữ liệu — đọc nguyên văn**

| Sản phẩm | Tự mô tả nguồn | Tính chất |
|---|---|---|
| **Apollo** | *"Apollo operates as a registered business-to-business data broker."* Nguồn: *"publicly accessible websites, professional directories, public regulatory and government sources, and vetted third-party data providers."* Cơ sở pháp lý: **legitimate interests** | Data broker, tự nhận |
| **Clay** | Privacy policy tự nhận *"Clay is a data broker"*; nguồn gồm **"Resellers: Consumer data brokers"**, "Public: Publicly accessible sources", "Partners" | Data broker, tự nhận |
| **Bombora** | *"the industry's only durable, **consent-driven**, privacy-first B2B data set"*; **86% dữ liệu độc quyền**; JS tag riêng; *"designed to meet the quality and privacy standards of industry-leading companies (e.g., GDPR, CCPA)"* | Co-op có đồng thuận |
| **Common Room** | *"We're fully GDPR compliant"*; có tích hợp theo chương trình để xoá PII; SOC 2 Type 2; CCPA | Tuyên bố tuân thủ |
| **Ocean.io** | 100+ tín hiệu/công ty từ *"reliable public sources"* (website, LinkedIn description, specialties) | Nguồn công khai |
| **6sense** | Đầu vào model: CRM, MAP, web, **B2BN keyword**, intent bên thứ ba (Bombora, G2, TrustRadius) | Hỗn hợp |
| **Warmly** | Chia ba lớp rõ: 1st party (site, in-app, CRM), 2nd party (social monitoring), 3rd party (Bombora) | Minh bạch theo lớp |

Không sản phẩm nào trong 13 nói "chúng tôi bán danh bạ email/SĐT" theo nghĩa đen — nhưng **Apollo và Clay tự nhận là data broker**, và Pocus/Apollo bán "contact database" là mô hình kinh doanh cốt lõi. Đó là bán danh bạ, chỉ gọi tên khác.

**(b) Bằng chứng pháp lý: "lợi ích chính đáng" không còn cứu được data broker**

Ngày **14/7/2026**, Garante (Ý) ra Quyết định số 542, phạt **2.000.000 EUR** một data broker Mỹ bán "enriched professional contact information (name, email address, telephone number, job title, seniority, role and location)" của những người **không đồng ý**. Báo cáo pháp lý của Legance (30/7/2026) ghi ba phát hiện, và cả ba đều đánh trúng mô hình enrichment:

1. **Không có cơ sở pháp lý hợp lệ.** Cả ba điều kiện của phép cân bằng lợi ích đều trượt: (i) lợi ích bán dữ liệu cho bên thứ ba để tiếp thị trực tiếp **không phải lợi ích chính đáng**; (ii) dữ liệu vượt quá mức cần thiết — gồm cả *"calendar entries, email account data, and contact details reconstructed via algorithms or purchased from third-party vendors"*; (iii) **chủ thể dữ liệu không có kỳ vọng hợp lý** rằng dữ liệu của họ bị gom từ nhiều nguồn ngoài tầm kiểm soát và bán cho vô số công ty thuê bao.
2. **Vi phạm nghĩa vụ minh bạch** — không nêu cơ sở pháp lý của lần thu thập đầu; thông báo khó tìm.
3. **Vi phạm privacy by design** — có bộ lọc tự nguyện nhưng không có biện pháp kỹ thuật hiệu quả để thực thi.

Hình phạt kèm **lệnh chấm dứt xử lý ngay và xoá dữ liệu**, thông báo tuân thủ trong 60 ngày.

Và đây là câu quan trọng nhất cho RIGHTLY (Legance, nguyên văn):

> *"the mere creation of a profile on a professional networking platform does not, in itself, give rise to a reasonable expectation that one's contact details will be aggregated from multiple sources and made available to an indefinite number of third parties for commercial purposes outside the platform."*

Dịch nghĩa thực dụng: **"họ tự đăng công khai trên LinkedIn" không phải lá chắn pháp lý.** Đó chính xác là lập luận mà mọi công cụ enrichment dùng, và nó vừa bị bác.

Thêm hai điểm củng cố:
- **Phạm vi lãnh thổ:** GDPR áp được với chủ thể ngoài EU qua tiêu chí "theo dõi hành vi" (Điều 3(2)(b)) — *"irrespective of whether profiling… is carried out"*. Nghĩa là công ty Việt Nam bán cho khách EU vẫn bị với tới.
- **Nghĩa vụ kiểm tra nguồn gốc** thuộc về **người vận hành cơ sở dữ liệu**, không phải khách hàng gửi tin. Nghĩa là RIGHTLY không đẩy được rủi ro sang khách.

**(c) Việt Nam: luật đã đổi từ 1/1/2026**

Luật Bảo vệ dữ liệu cá nhân **91/2025/QH15** (thông qua 26/6/2025, **hiệu lực 1/1/2026**) cùng **Nghị định 356/2025/NĐ-CP**:

- Đồng thuận chỉ có hiệu lực khi **tự nguyện**, chủ thể **biết rõ** loại dữ liệu, mục đích, bên kiểm soát; phải **rõ ràng, cụ thể, tương ứng từng mục đích**; **im lặng hoặc không phản hồi không phải là đồng ý**.
- Dùng dữ liệu cá nhân cho **quảng cáo** phải có đồng thuận trên cơ sở khách biết nội dung, phương thức, hình thức, **tần suất**, và phải có **cách từ chối**.
- Nghị định 356 đưa **"dịch vụ xử lý dữ liệu cá nhân" thành ngành nghề kinh doanh có điều kiện** — phải có Giấy chứng nhận đủ điều kiện từ Bộ Công an. Phân tích pháp lý (Lexology, 21/7/2026) cảnh báo định nghĩa **rất rộng**, có thể vướng cả "SaaS platforms, cloud computing providers, marketing agencies".

**(d) Phán quyết: lợi thế, và là lợi thế *ba lớp***

| Lớp lợi thế | Nội dung | Bằng chứng |
|---|---|---|
| **Pháp lý** | Không lưu/tìm email cá nhân → không phải "data broker" theo nghĩa Garante đã phạt → rủi ro thấp hơn hẳn | Lusha €2M; Legance về "reasonable expectation"; Apollo/Clay tự nhận data broker |
| **Bán hàng** | Ở VN, khách doanh nghiệp ngày càng sợ rủi ro dữ liệu; "chúng tôi không bán danh bạ" là điểm khác biệt *kiểm chứng được*, không phải khẩu hiệu | Luật 91/2025; Nghị định 356 |
| **Sản phẩm** | Che PII + không lưu email buộc phải **hiểu** thay vì **phân phối** → đẩy sản phẩm về phía phán đoán, đúng nơi moat bền | `LEN-007` |

**Nhưng có ba cái giá phải trả, phải nói thẳng:**

1. **Mất tính năng "gửi được ngay".** Khách quen Apollo/Clay kỳ vọng bấm là có email. RIGHTLY phải biến giới hạn thành luận điểm bán: *"chúng tôi không đưa bạn email — chúng tôi đưa bạn lý do và câu mở lời đúng người, qua kênh công khai của họ."* (Khớp `BRAND-FOUNDATION.md` §6.3 — không hứa tự động gửi.)
2. **Phễu chuyển đổi hẹp hơn.** Pipeline bán "hàng đợi quyết định", không bán "danh sách". Giá trị phải chứng minh bằng **tỷ lệ phản hồi**, không bằng số record.
3. **Cạnh tranh giá khó hơn ở phân khúc thấp.** Đối thủ bán $20/seat vì dữ liệu là hàng thuê. RIGHTLY không thể đua giá đó, và **không nên**.

> **Kết luận §1.3:** RIGHTLY nên **nâng "không tìm email cá nhân" từ một quy tắc kỹ thuật thành một tuyên bố định vị có bằng chứng pháp lý**. Đây là điểm mà 13/13 sản phẩm khảo sát không thể copy mà không phá mô hình kinh doanh của chính họ.

### 1.4. Việt Nam / SEA — có ai làm chưa?

**Trong 13 sản phẩm khảo sát: không ai.** Không trang chính thức nào nêu tiếng Việt, thị trường Việt Nam, hay dữ liệu nguồn Việt Nam. Đây là suy luận từ việc đọc 13 trang chính thức, không phải từ một tuyên bố "chúng tôi không hỗ trợ VN" → ghi là **chưa kiểm chứng đầy đủ**.

**Vì sao vắng — ba lý do có bằng chứng:**

1. **Intent data của họ dựng trên panel publisher B2B tiếng Anh.** Bombora: co-op gồm *"hundreds of publishers and brands, and thousands of B2B sites"*, tag JS trên site — mô hình này cần một hệ publisher B2B trưởng thành. 6sense: intent từ **keyword** trên nội dung web + **"B2BN keyword"**. Ocean.io: keyword lấy từ website/LinkedIn. Tất cả giả định nội dung tiếng Anh và hành vi mua kiểu phương Tây.
2. **SEO/market data của họ nghiêng US/EU.** Apollo, Clay, Unify đều quảng cáo số liệu people/company toàn cầu, nhưng độ phủ *chất lượng* ở VN không được nêu ở đâu → **chưa kiểm chứng**.
3. **Bằng chứng gián tiếp rất mạnh:** một nhà bán intent data cho thị trường Indonesia (Techsalerator) ghi rõ dataset của họ *"captures global intent signals, not Indonesia-specific data exclusively… collected across a worldwide publisher network"*. Tức là "có dữ liệu SEA" thường chỉ nghĩa là **panel toàn cầu tình cờ phủ được vài tài khoản SEA**, không phải hiểu thị trường.

**Nhưng VN không trống — có hai loại đối thủ thật, và một trong hai đáng lo hơn nhiều:**

| Đối thủ | Mô hình | Bằng chứng | Mức đe dọa |
|---|---|---|---|
| **D2 Group** (`d2group.co`) | **Dịch vụ nghiên cứu** DSI/DSR theo Brief & SOW; không bán list thô, không chạy outreach; mỗi hồ sơ có `WHY_SELECTED` + `WHY_NOW` + **URL nguồn & ngày kiểm tra**; trạng thái QA **ACCEPT / GAP / REJECT**; tách bạch *dữ kiện / suy luận / điểm cần xác minh*; từ chối đoán email theo mẫu; **market hub Việt Nam đã live** | Trang chính thức (tiếng Việt), đọc 29/11/2026. Giá: **không niêm yết**, "tư vấn & báo giá theo Brief/SOW" | **Cao — về triết lý.** Đây gần như bản dịch triết lý của RIGHTLY sang mô hình dịch vụ: minh bạch nguồn, có trạng thái thiếu dữ liệu, không suy diễn. Họ đã chiếm chỗ "intelligence có kiểm chứng cho VN" trong nhận thức người mua enterprise |
| **BuyerBeats** (Singapore) | "Agentic demand oracle": Signal Feed bắt tín hiệu mua từ **social media**, biến thành task bán hàng, agent thực thi, đo đến **closed order** — cho **SME** | Hồ sơ startup (19/10/2026) + thông cáo gọi vốn **$2M seed** (19/6/2026); mô tả: *"Turns scattered social media buying intent into structured sales tasks and measurable outcomes — from first signal to closed order"* | **Cao — về mô hình.** Cùng chuỗi Radar→Pipeline, cùng social-first, cùng nhắm SME. Sản phẩm đang sống hay chỉ là định vị marketing: **chưa kiểm chứng** |

**Đọc gì từ đây:**

- **Khoảng trống thật của RIGHTLY không phải "chưa ai làm VN"** — mà là **"chưa ai làm VN bằng sản phẩm"**. D2 làm bằng người (SOW, hợp đồng, không scale). BuyerBeats làm bằng agent nhưng ở SEA nói tiếng Anh, không có dữ liệu hội thoại tiếng Việt.
- **Rủi ro chiến lược rõ nhất:** D2 chứng minh *người mua VN đã được dạy rằng "intelligence phải có nguồn và ngày kiểm tra"*. Đó là tiêu chuẩn RIGHTLY phải vượt, không phải bỏ qua — và là lý do `LEN-008` (lý do đọc được) + `LEN-015` (hạn dùng) không phải tính năng phụ mà là **chuẩn gia nhập thị trường**.
- **Cơ hội:** D2 không scale (mỗi dự án một SOW); BuyerBeats không có tiếng Việt. Giao điểm *sản phẩm tự phục vụ × tiếng Việt × có nguồn kiểm chứng* là chỗ trống thật.

---

## 2. Phân tích từng sản phẩm

> Mỗi mục theo đúng bảy câu hỏi a)–g). "Có/Không/Một phần" ở mục e) là kết luận từ bằng chứng ghi kèm, không phải đánh giá cảm tính.

### 2.1. Common Room — chuẩn mực của lớp, và là bài học về "lý do dạng tooltip"

**a) Làm gì, phục vụ ai.** Hợp nhất tín hiệu người và tài khoản từ sản phẩm, website, cộng đồng, social, CRM, support; định danh (`Person360`), xác định `Buying Committee`, chấm điểm (`AI Scoring`), kích hoạt bằng agent (`RoomieAI Activate/Capture/Research/Messages`, `Prospector`). **Mid-market → enterprise.** Khách tham chiếu: Atlassian, Anthropic, Notion, Okta, Snowflake (GTMLens 7/2026). Không có free tier, không có trial.

**b) Giá thật.** Trang chính thức: **Essential $2.500/tháng** trả năm = **~$30.000/năm**, 5 seat, tới 100k contact, 5k credit RoomieAI, 2.5k credit Prospector, 6 topic Bombora. Advanced (15 seat, 250k contact) và Enterprise (30 seat, 750k contact) = **Custom/liên hệ**. Chính sách: *"The difference is scale, not accuracy"* — tức không bán độ chính xác cao hơn cho gói cao, chỉ bán quy mô.

**c) Moat.** **Mua lại một phần + tự thu một phần.** Mua: `Bombora Company Surge®` (6/12/25 topic theo gói). Tự thu: 50+ tích hợp tín hiệu (product, web, community, social, CRM, support), cộng đồng/social — đây là phần khó copy hơn. Cách họ nói về nguồn: **không khoe "chúng tôi có X triệu contact"**, mà khoe *"Complete buyer intelligence at every tier"* và định vị Prospector là *"significantly more cost-effective alternative to ZoomInfo — often at around 20% of the cost — while going beyond standalone contact data."* Đây là **định vị chống data broker**, rất đáng học.

**d) Ba điểm mạnh đáng học.**
1. **Điểm ở cấp người rồi cuộn lên tài khoản:** *"Common Room's signal-based account scoring works at the person level, then rolls up to the account. You see not just which company is interested, but who."* — đúng hướng `LEN-001`/`LEN-003`.
2. **Đã sửa đúng lỗi "hộp đen"** — xem e).
3. **Định vị giá theo "thay thế cái đắt hơn"** chứ không theo số credit: bán "20% giá ZoomInfo" dễ hiểu hơn bán credit.

**e) Ba câu then chốt.**
- **Lớp phán đoán: CÓ (score + lý do), THIẾU confidence và hạn dùng.** Bằng chứng tự thân: bài chính thức (4/2024) viết *"Most lead and account scores are a black box… They tell reps whether a lead is 'good' or 'bad,' but they don't tell them why or how to follow up"*, rồi công bố tính năng khắc phục: *"Spotlight exactly why leads and accounts were scored the way they were"*, *"The behaviors and characteristics that drive scores are just a hover away."* → **lý do là tooltip, không phải trường dữ liệu**. Không có confidence, không có `expires_at`.
- **Hành động: CÓ.** `RoomieAI Messages` (soạn lời), `Activate`, workflows/plays tự động, alert. Đây là mảng họ mạnh nhất.
- **Vòng học từ outcome: KHÔNG thấy.** Không tài liệu công khai nào nói điểm được cập nhật từ kết quả thắng/thua. Scoring dựa trên ICP fit + tín hiệu, không dựa trên outcome. → **chưa kiểm chứng** (có thể có nội bộ, nhưng không công bố).

**f) Bài học cho RIGHTLY.**
- `[LEN]` **Lý do phải là dữ liệu, không phải tooltip.** Common Room đã đi từ "black box" tới "hover away" — đó là **trần của ngành hiện tại**, và Lens vượt được bằng cách biến lý do thành trường có cấu trúc. **Yêu cầu:** `LEN-008` phải nghiệm thu bằng *"lý do render được thành chuỗi từ dữ liệu đã lưu, không sinh lại từ LLM khi hiển thị; Pipeline đọc được từng thành phần"* — không chỉ "có chữ lý do".
- `[LEN]` **Person-level rồi roll-up là kiến trúc đúng**, nhưng Common Room dừng ở cấp tài khoản cho intent. **Yêu cầu:** `LEN-003` (organization) phải giữ được liên kết hai chiều người↔tổ chức *có bằng chứng*, không roll-up mù.
- `[PIP]` **Bán "thay thế cái đắt hơn" thay vì bán credit** — mẫu định giá dùng được cho VN: so với chi phí một SDR hoặc một agency, không so với Apollo.
- `[PLT]` **Bài học rủi ro:** đây là sản phẩm mạnh nhất trong nhóm và vẫn bị mua. Đừng xây theo hình dạng của nó.

**g) Nguồn.** [commonroom.io/pricing](https://www.commonroom.io/pricing/) · [commonroom.io/security](https://www.commonroom.io/security/) · [blog: score leads and accounts using every signal](https://www.commonroom.io/blog/score-leads-and-accounts-using-every-signal/) · [Zoom: thoả thuận mua](https://investors.zoom.us/news-releases/news-release-details/zoom-acquire-common-room-bringing-buyer-intelligence-its-ai) · [GTMLens về giá $266,8M](https://gtmlens.com/gtm-stack-movements-august-2026/) — truy cập 29/11/2026.

---

### 2.2. Koala — bài học về cái chết êm: mua để lấy người, không lấy sản phẩm

**a) Làm gì, phục vụ ai.** Deanonymize khách truy cập web ở cấp người, `Identity Graph`, tự động prospecting, intent scoring, `ICP Scoring`, `Trending accounts`, `Coach` (chiến lược + soạn nháp outreach), `Triggers/Plays`, routing, SEP. **SMB → mid-market**, tự phục vụ hoàn toàn.

**b) Giá thật.** Trang chính thức (còn cache): **Free** (2 seat, 100 credit/tháng) · **Starter $200/tháng** (1.000 credit) · **Growth $1.000/tháng** (5.000 credit) · **Business liên hệ**. ⚠️ **Sản phẩm đã đóng 30/9/2025** (Cursor mua 18/7/2025, không tích hợp sản phẩm; app không còn tải được). Số trên là **giá niêm yết cuối**, không phải giá đang bán.

**c) Moat.** **Thuê.** Waterfall enrichment + intent bên thứ ba; `Identity Graph` là logic định danh chứ không phải tài sản dữ liệu độc quyền. Không có tuyên bố sở hữu dữ liệu nào trên trang.

**d) Ba điểm mạnh đáng học.**
1. **Giá PLG thật sự:** free tier có *"All features"* — không cắt tính năng, chỉ cắt credit. Dạy rằng **cắt credit chứ đừng cắt năng lực** ở bậc miễn phí.
2. **`Coach` tách "chiến lược" khỏi "viết":** soạn lời dựa trên chiến lược tiếp cận, không chỉ sinh text — gần với `PIP-006` (NBA) hơn là "AI viết email".
3. **Tự phục vụ trọn vẹn** (*"fully self-service… set up in minutes"*) — đúng mục tiêu "SaaS tự phục vụ ngay" của `PRD-PIPELINE.md`.

**e) Ba câu then chốt.**
- **Phán đoán: CÓ.** `Intent scoring`, `ICP Scoring`, `Trending accounts`, `High-converting content reports`. Lý do/confidence: **không thấy công bố** → chưa kiểm chứng.
- **Hành động: MỘT PHẦN.** `Coach` (soạn nháp + chiến lược), automated outbound/actions. Không có bằng chứng về NBA có taxonomy + lý do.
- **Vòng học outcome: KHÔNG thấy.**

**f) Bài học cho RIGHTLY.**
- `[RAD]` **Free tier nên mở hết tính năng, chỉ giới hạn liều lượng.** Đây là mô hình đã được thị trường chấp nhận ở phân khúc SMB và khớp `PRD.md` §4 (Radar miễn phí). **Yêu cầu:** Radar miễn phí không khoá làn/tính năng nào; chỉ giới hạn số tín hiệu và tần suất digest.
- `[PIP]` **Tách "chiến lược tiếp cận" khỏi "câu chữ".** `PIP-006` nên có trường *cách tiếp cận* (help-only / so sánh / hỏi lại) **trước** khi sinh lời, không để LLM tự chọn giọng.
- `[PLT]` **Cảnh báo chiến lược:** Koala có PLG tốt, giá hợp lý, được ưa — vẫn bị đóng. **Sản phẩm tốt không phải moat.** Đừng dùng "dễ dùng, giá tốt" làm lý do tồn tại.

**g) Nguồn.** [getkoala.com/pricing](https://www.getkoala.com/pricing) (giá cuối, banner đóng cửa) · [Cursor mua Koala 18/7/2025](https://www.ainvest.com/news/cursor-acquires-ai-startup-koala-bolster-enterprise-offerings-2507/) · [Koala alternatives — xác nhận app ngừng tải](https://salesmotion.io/blog/koala-alternatives) — truy cập 29/11/2026.

---

### 2.3. Warmly — bài học về "Next Best Action có lý do", và về giá bán theo sản phẩm rời

**a) Làm gì, phục vụ ai.** Gồm ba sản phẩm rời: (1) **AI Web-Deanonymization** — nhận diện người/tổ chức đang truy cập; (2) **Inbound Chat** — chatbot + live chat + booking; (3) **AI Inbound Autopilot** — agent tự chạy inbound. Cộng **TAM Agent** (outbound: audience, ICP tiering, buying committee, enrichment, LinkedIn ads, sequencing) và **Context Graph**. **SMB → enterprise**, bán qua sales ("Talk to Sales" trên mọi gói).

**b) Giá thật.** Trang chính thức, mọi gói **"Talk To Sales"**, số công bố là giá khởi điểm:
- **AI Web-Deanonymization: từ $10.000/năm** (hoặc **$4.875/quý**), từ 10k credit/tháng
- **Inbound Chat: từ $20.000/năm** (hoặc **$6.500/quý**)
- **AI Inbound Autopilot: từ $30.000/năm** (hoặc **$9.750/quý**)
- Add-on: **GTM Signals Package $10.000/năm**, **Warm Experiences $10.000/năm**; AI 24/7 Video Chat Agent = Contact Sales.

**c) Moat.** **Thuê + minh bạch theo lớp.** Tự công bố nền dữ liệu: **220M+ people, 40M+ companies, 33M+ intent signals/năm, 10M+ entity làm mới/tháng**. Chia nguồn thành ba lớp rõ ràng — đây là cách nói về nguồn **tốt nhất trong 13 sản phẩm**:

| Lớp | Warmly ghi |
|---|---|
| 1st party (sở hữu) | website visits (person + company), in-app visits, CRM fields, lead scoring |
| 2nd party | social media monitoring |
| 3rd party (suy luận) | **Bombora research intent**, competitor keyword monitoring |

**d) Ba điểm mạnh đáng học.**
1. **`Next Best Action & Reasoning` là một khối trong Context Graph**, đứng cạnh `Insights` (ICP Tier, Intent Score, Account Summary) — nghĩa là **NBA là hạng công dân cấp một của mô hình dữ liệu**, không phải màn hình phụ. Đúng `PIP-006`.
2. **`Activity Ledger` + `Entities` + `Insights`** là kiến trúc ba lớp rất đáng copy: *chuyện gì đã xảy ra* → *các danh từ của thị trường* → *nghĩa là gì*. Tương ứng `PLT` (sự kiện) → `LEN` (đối tượng) → `PIP` (quyết định).
3. **Bán theo sản phẩm rời** thay vì một gói lớn: khách mua phần rẻ trước. Với VN, đây là mẫu định giá khả thi hơn "nền tảng".

**e) Ba câu then chốt.**
- **Phán đoán: CÓ.** `Intent Score`, `ICP Tier`, `ML Intent Scoring`, và **`Next Best Action & Reasoning`** — có chữ "reasoning" ngay trong tên. Confidence/hạn dùng: không thấy → chưa kiểm chứng.
- **Hành động: CÓ.** NBA + lý do, AI chatbot, AI call agent, sinh landing page/popup cá nhân hoá, retargeting, routing.
- **Vòng học outcome: MỘT PHẦN.** Có *"Auto-learn and improve AI chat"* trên gói Autopilot — học từ kết quả **hội thoại chat**, không phải từ outcome deal. Đó là vòng học hẹp nhưng thật, và là mẫu đáng học: **học ở nơi có phản hồi nhanh nhất**.

**f) Bài học cho RIGHTLY.**
- `[PIP]` **"Reasoning" phải nằm trong tên và trong schema.** Warmly đặt `Next Best Action & Reasoning` như một entity. **Yêu cầu:** `PIP-006` phải lưu `action` + `reason` + `evidence_ref` như ba cột bắt buộc, và API trả cả ba; không có `reason` thì không có action.
- `[PIP]` **Học ở nơi phản hồi nhanh nhất trước.** `PIP-021` hiện học trên outcome (deal/cuộc gọi) — chu kỳ dài, dữ liệu thưa. **Yêu cầu:** thêm bậc học trung gian từ **phản hồi trong 14 ngày** (đã có trong định nghĩa "cuộc hội thoại thật", `PRD-PIPELINE.md` §5.1) làm tín hiệu học sớm, trước khi có deal.
- `[LEN]` **Ba lớp nguồn 1st/2nd/3rd phải hiện cho người dùng.** **Yêu cầu:** `LEN-013` (rủi ro) thêm trường `source_class` (1st/2nd/3rd) để người bán biết mình đang dựa vào bằng chứng gì.
- `[PLT]` **Mẫu giá "sản phẩm rời, khởi điểm thấp":** Radar miễn phí → Lens không bán riêng → Pipeline bán theo làn. Có thể bán **theo làn** (hội thoại / sự kiện) thay vì theo seat.

**g) Nguồn.** [warmly.ai/p/pricing](https://www.warmly.ai/p/pricing) · [warmly.ai/p/inbound-agent](https://www.warmly.ai/p/inbound-agent) · GTMLens: HubSpot công bố mua 30/6/2026, **chưa xác nhận đóng** — [gtmlens.com/the-great-signal-grab](https://gtmlens.com/the-great-signal-grab/) — truy cập 29/11/2026.

---

### 2.4. Clay — bài học lớn nhất về chi phí biến đổi và định giá theo đơn vị

**a) Làm gì, phục vụ ai.** "GTM data infrastructure": kết nối 200+ nhà cung cấp dữ liệu trong một chỗ, **waterfall enrichment** (thử nhiều nguồn tới khi có kết quả), workflow/automation, `Claygent` (agent nghiên cứu web), `Account agents`, `Inbound SDR agent`, sequencer, ads, MCP cho rep. **SMB → enterprise**, tự phục vụ.

**b) Giá thật — và đây là mô hình quan trọng nhất của cả khảo sát.** Từ **3/2026** Clay đổi sang **hai đồng hồ đo**:

> *"The new model uses two simple usage meters: **Actions** (for running workflows and automations) and **Data credits** (for accessing data from our marketplace)."*

| Gói | Giá nền | Actions | Data credits |
|---|---|---|---|
| Free | $0 | 500/tháng (6.000/năm) | 100/tháng (1.200/năm) |
| Launch | **$167/tháng** | từ 15.000/tháng | từ 3.000/tháng (30.000/năm) |
| Growth | **$446/tháng** | từ 40.000/tháng | từ 6.000/tháng (72.000/năm) |
| Enterprise | Custom | Custom | Custom |

Mua thêm theo bậc, ví dụ actions: `15K/mo ($60) · 40K ($150) · 60K ($200) · 100K ($290) · 200K ($540)`; data credits: `2.5K/mo ($125) … 50K/mo ($2.125)`. Enterprise có **Credit Budgeting** (ngân sách credit theo nhóm) và RBAC.

**c) Moat.** **Không có moat dữ liệu — moat là *sự lựa chọn*.** 200+ provider qua marketplace. Privacy policy tự nhận: *"Clay is a data broker"*, nguồn gồm *"Resellers: Consumer data brokers"*. Nghĩa là **Clay không sở hữu dữ liệu; Clay sở hữu lớp điều phối rẻ nhất**. Nhưng họ có moat khác thật: **hệ sinh thái + hiệu ứng nhà phát triển** (Functions, CLI/API, MCP) và vốn (Series D $115M, 9/9/2026).

**d) Ba điểm mạnh đáng học.**
1. **Tách "chi phí tính toán" khỏi "chi phí dữ liệu"** — Actions vs Data credits. Đây là cách duy nhất để một sản phẩm dùng LLM+enrichment có biên lợi nhuận nhìn thấy được.
2. **Waterfall: thử nguồn rẻ trước, đắt sau.** Tự động hoá việc "nguồn nào cũng có thể trượt" — đúng bài toán của RIGHTLY khi phủ dữ liệu VN thưa.
3. **Credit Budgeting ở Enterprise** — cho khách đặt trần chi tiêu theo nhóm. Chống đúng nỗi sợ lớn nhất của người mua mô hình credit: *"hết credit lúc nào không biết"*.

**e) Ba câu then chốt.**
- **Phán đoán: MỘT PHẦN.** Không có điểm+confidence native; người dùng *tự dựng* điểm bằng công thức/AI column. Có `Signals` (job change, news, web intent, topic intent) và "score leads" như hành động bạn tự cấu hình.
- **Hành động: CÓ.** Sequencer, outbound tự động, AI SDR agent, ads audience, email.
- **Vòng học outcome: KHÔNG.** Clay là công cụ dữ liệu/quy trình; không có cơ chế học từ kết quả. Đây là lý do Clay **không thể** thay Pipeline — và là lý do RIGHTLY không nên cố thành Clay.

**f) Bài học cho RIGHTLY.**
- `[PLT]` **Hai đồng hồ là mô hình chi phí đúng cho RIGHTLY**, nhưng phải đặt tên theo *giá trị*, không theo *hạ tầng*: **"lượt thu thập"** (biến phí thật: request, API, LLM) + **"quyết định đã chấm"** (giá trị khách trả). Nếu chỉ có một đồng hồ, RIGHTLY sẽ hoặc lỗ khi dùng nhiều, hoặc bị coi là đắt. **Yêu cầu:** `PLT` phải có bảng chi phí biến đổi theo workspace và **trần chi phí mỗi ngách** trước khi mở bán (khớp ràng buộc "ngân sách thu thập theo ngách" trong `PRD-PIPELINE.md` §5.2).
- `[RAD]` **Waterfall cho nguồn dữ liệu VN.** Nguồn VN sẽ trượt thường xuyên (site đổi, API đóng). **Yêu cầu:** lớp thu thập phải có **chuỗi nguồn dự phòng có thứ tự ưu tiên theo chi phí**, và ghi lại nguồn nào đã trả kết quả — vì đó cũng là dữ liệu cho việc chọn ngách.
- `[PIP]` **Credit Budgeting là tính năng bắt buộc, không phải Enterprise-only.** Với SMB VN, "trần chi tiêu theo tháng" là điều kiện để họ dám dùng. **Yêu cầu:** `PIP` có ngân sách theo workspace, cảnh báo ở 80%, và **tự hạ cấp hành vi** (giảm tần suất) thay vì dừng đột ngột.
- `[PLT]` **Không xây marketplace.** Clay thắng nhờ marketplace + vốn $115M. RIGHTLY không nên đối đầu ở đó.

**g) Nguồn.** [clay.com/pricing](https://www.clay.com/pricing) · [Clay University: Legacy plans — mô hình hai đồng hồ từ 3/2026](https://university.clay.com/docs/legacy-plans) · [privacy.clay.com/policies — "Clay is a data broker"](https://privacy.clay.com/policies) · [clay.com/signals](https://www.clay.com/signals) · [clay.com/integrations](https://www.clay.com/integrations) — truy cập 29/11/2026.

---

### 2.5. Trigify — bài học về đóng cửa sạch, và về "tín hiệu không phải sản phẩm"

**a) Làm gì, phục vụ ai.** Biến dữ liệu cộng đồng/social (ai theo dõi, ai tương tác, ai bình luận) thành tín hiệu cho GTM; có "assistant" chạy phân tích; đẩy sang CRM/Clay. **SMB → mid-market**, tự phục vụ.

**b) Giá thật.** Công bố **23/9/2026**: đội Trigify vào HubSpot; nền tảng độc lập **ngừng 22/10/2026, 23:59 BST**. Giá cuối (nguồn thứ ba có ngày, trang chính thức đã thay bằng thông báo đóng): **Starter $40/tháng** (4.000 credit, 2 seat, giữ lịch sử 7 ngày) · **mid $199/tháng** (40.000 credit, 5 seat, 12 tháng) · **enterprise báo giá** (200.000+ credit, không giới hạn seat). **Overage $0,012/credit.**

**c) Moat.** Tự thu từ nguồn công khai (social/community engagement) — không sở hữu nền tảng, phụ thuộc API/ToS bên ngoài. Đây là moat yếu nhất trong nhóm: **không có tài sản, chỉ có quy trình.**

**d) Ba điểm mạnh đáng học.**
1. **Đóng cửa minh bạch** — điển hình tốt: ngày cụ thể, hướng dẫn export, FAQ rõ, và **dữ liệu khách không chuyển sang HubSpot**: *"Your customer data will not be used by HubSpot as part of the team's move."* Đây là chuẩn đối xử với khách khi bị mua.
2. **Đo credit theo *hành động thực* của workflow**, không theo record: *"Actions inside loops run once per item, so enriching 100 commenters cost 400 credits"* (phân tích của bên thứ ba, 21/10/2026). Dạy rằng **credit phải phản ánh chi phí biến đổi thật**, nếu không sẽ lỗ.
3. **Định vị bằng "better signals and better context"** — ngôn ngữ đúng cho một lớp trung gian.

**e) Ba câu then chốt.**
- **Phán đoán: MỘT PHẦN.** Có tín hiệu + "assistant runs" phân tích; không có score + reason + confidence công bố.
- **Hành động: MỘT PHẦN.** Đẩy tín hiệu vào công cụ khác để hành động; không tự quyết định NBA.
- **Vòng học outcome: KHÔNG.**

**f) Bài học cho RIGHTLY.**
- `[PIP]` **Chuẩn đóng cửa/exit là một phần của niềm tin.** RIGHTLY nên công bố trước: nếu bị mua, dữ liệu khách **không** tự chuyển, và luôn có export đầy đủ. **Yêu cầu:** `PIP`/`PLT` có **export toàn bộ đối tượng + quyết định + outcome** ở mọi gói (kể cả free), và điều khoản "change of control" ghi trong ToS.
- `[PLT]` **Credit phải tính theo hành động thật.** Nếu RIGHTLY tính credit theo record mà mỗi record tốn nhiều lần gọi, biên lợi nhuận sẽ âm ở quy mô. **Yêu cầu:** định nghĩa đơn vị tính **ánh xạ 1:1 với lần gọi nguồn/LLM**, có log đối soát.
- `[PLT]` **Cảnh báo:** Trigify có tín hiệu tốt, giá tốt, khách hàng thật — và chết vì **không có nơi hành động**. Đừng xây một sản phẩm "tín hiệu + dashboard". Radar phải nối vào Pipeline, không dừng ở feed.

**g) Nguồn.** [trigify.io — thông báo đóng cửa 23/9/2026, ngừng 22/10/2026](https://www.trigify.io/) · [phân tích giá & credit có ngày 21/10/2026](https://intentsly.com/blog/trigify-pricing-and-replacement-costs) · [trang giá (nguồn thứ ba, 10/11/2026)](https://gtmtechindex.com/vendors/trigify/pricing) — truy cập 29/11/2026.

---

### 2.6. UserGems — người gần nhất với "vòng học outcome", và bài học về tín hiệu *đắt mà hẹp*

**a) Làm gì, phục vụ ai.** Theo dõi **job change / promotion** của người mua cũ, champion cũ, và người liên hệ trong tài khoản mục tiêu → biến thành tín hiệu/campaigns; chấm điểm tài khoản & contact; `Buying Stages`; `Writing Agent`, `Research Agent`, `Automated Campaigns`, `MCP`, `Ad Audience Sync`, `Calendar Capture`, CRM hygiene. **Mid-market → enterprise**, bán qua sales.

**b) Giá thật.** Trang chính thức, **công bố thẳng số** (hiếm trong nhóm):
- **Core $40.000/năm** — 4.000.000 credit (≈40k data actions **hoặc** 400k AI actions), TAM 2–4k account
- **Advanced $75.000/năm** — 10.000.000 credit, TAM 4–10k account
- **Elite $150.000/năm** — 25.000.000 credit, TAM 10k+ account
- **Implementation một lần: $3k / $5k / $10k**; **Retroactive Job Change Leads: +$3k** (tuỳ chọn)
- Cam kết: *"Results guaranteed — Money back if you don't get ROI in closed-won revenue."*

**c) Moat.** **Sở hữu một phần, và phần sở hữu rất hẹp.** Hai tài sản: (1) **đồ thị job-change** theo dõi liên tục; (2) **600+ thuộc tính dựng từ lịch sử bán của chính khách**: *"UserGems scores every account against 600+ company attributes — built from your own sales history — to find the accounts uniquely suited to your business."* Đây là tín hiệu **hẹp nhưng không ai copy được**, vì nó phụ thuộc dữ liệu riêng của từng khách.

**d) Ba điểm mạnh đáng học.**
1. **Chọn một tín hiệu *đắt* thay vì nhiều tín hiệu *rẻ*.** Job change là tín hiệu mạnh nhất trong B2B vì nó vừa là thời điểm vừa là quan hệ. Một tín hiệu đúng > mười tín hiệu ồn.
2. **Dùng lịch sử closed-won của khách để dựng mô hình** — cách duy nhất để "fit" có nghĩa với từng doanh nghiệp. Gần nhất với `PIP-021`.
3. **Cam kết hoàn tiền theo ROI closed-won** — biến rủi ro mô hình thành cam kết thương mại. Dũng cảm và đáng học về *cách bán*, dù RIGHTLY chưa đủ dữ liệu để hứa.

**e) Ba câu then chốt.**
- **Phán đoán: CÓ.** `Account & Contact Scoring`, `Buying Stages`, 600+ thuộc tính từ lịch sử bán. Lý do: có (thuộc tính nào đóng góp — hiển thị trong CRM field/playbook). **Confidence và hạn dùng: không công bố** → chưa kiểm chứng.
- **Hành động: CÓ.** `Writing Agent` (soạn email), `Research Agent`, `Automated Campaigns`, đẩy sang Outreach/Salesloft/Gong Engage.
- **Vòng học outcome: MỘT PHẦN — và là mức cao nhất trong 13 sản phẩm.** Học từ **lịch sử closed-won** (offline, một lần, trước khi chạy), **không** học từ từng lần tiếp cận rồi cập nhật. Đây vẫn là "học một lần", không phải "vòng học".

**f) Bài học cho RIGHTLY.**
- `[LEN]` **Chọn một tín hiệu đắt cho VN thay vì nhiều tín hiệu rẻ.** Ứng viên: **tuyển dụng** (đã có trong `LEN-003`, `trigger_strength`), **gọi vốn**, **gói thầu**, và tín hiệu VN đặc thù: **mở chi nhánh/mở địa điểm**, **đổi nhà phân phối**. **Yêu cầu:** `LEN-003` chốt **tối đa 4 loại sự kiện kích hoạt cho beta**, mỗi loại có nguồn + ngày kiểm tra bắt buộc (mượn chuẩn `WHY_NOW` của D2), không mở rộng danh sách trước Cổng 1.
- `[PIP]` **`PIP-021` phải học từ closed-won *của chính workspace* trước, prior chung sau.** UserGems chứng minh giá trị nằm ở fit riêng từng doanh nghiệp. **Yêu cầu:** `PIP-021` giữ hai tầng rõ ràng — `w_learn` riêng của tenant (khi ≥3 outcome/segment) và prior chung opt-in; không để prior chung lấn át tín hiệu riêng.
- `[PIP]` **Đừng hứa hoàn tiền theo ROI khi chưa có dữ liệu.** UserGems làm được vì hợp đồng $40k+ và có đội CS. RIGHTLY tự phục vụ **không nên** copy; thay bằng cam kết đo được: *"mỗi quyết định đều có lý do và hạn dùng; bạn kiểm tra được"*.
- `[PLT]` **Giá theo TAM/credit là mẫu định giá enterprise dùng được**, nhưng $40k là quá cao cho VN. Bài học thật là **cấu trúc**: nền + credit theo TAM + phí triển khai một lần.

**g) Nguồn.** [usergems.com/pricing](https://www.usergems.com/pricing) · [usergems.com/product/signals](https://www.usergems.com/product/signals) · [usergems.com/product/scoring](https://www.usergems.com/product/scoring) — truy cập 29/11/2026.

---

### 2.7. Default — bài học về "hành động không cần phán đoán", và credit rẻ có địa chỉ

**a) Làm gì, phục vụ ai.** "One platform to manage workflows, enrich records, route leads, and schedule meetings" — workflow, làm giàu dữ liệu, định tuyến lead (queues, round robin, object routing), booking link, handoff, Chrome extension, `DefaultOS`. **SMB → mid-market**, giá công khai.

**b) Giá thật.** Trang chính thức:
- **Growth $12.000/năm** — 24.000 enrichment credit/năm, 200.000 workflow run/năm, Slack support
- **Enterprise $25.000/năm** — 60.000 credit/năm
- Seat: **Routing + Scheduling $540/user/năm**; **Scheduling $240/user/năm**
- Credit thêm: **$0,10/credit**

Định nghĩa credit rất rõ, đáng học: *"A credit is a single call to one provider."*

**c) Moat.** **Thuê hoàn toàn.** Trang giá hiển thị thẳng các nhà cung cấp: **Abstract, Apollo, Clearbit, People Data Labs, Wiza**. Không có tuyên bố sở hữu dữ liệu nào.

**d) Ba điểm mạnh đáng học.**
1. **Định nghĩa credit bằng một câu, kiểm chứng được:** "một credit = một lần gọi một nhà cung cấp". Không mơ hồ, không credit "ảo".
2. **Bán hành động vận hành, không bán phán đoán.** Default không cố nói "ai nóng"; nó lo "lead vào thì ai nhận, lúc nào". Đây là mảng RIGHTLY **không cần** làm nhưng phải **tương thích** (đừng bắt khách đổi quy trình).
3. **Tách giá theo seat-theo-vai-trò** ($540 routing vs $240 scheduling) — người dùng khác nhau trả khác nhau cho cùng nền tảng.

**e) Ba câu then chốt.**
- **Phán đoán: MỘT PHẦN.** Có qualification/rule-based routing, không có score + reason + confidence.
- **Hành động: CÓ** (mạnh nhất nhóm về vận hành): routing, scheduling, handoff, workflow.
- **Vòng học outcome: KHÔNG thấy.**

**f) Bài học cho RIGHTLY.**
- `[PLT]` **Định nghĩa đơn vị tính trong một câu, và câu đó phải đúng về mặt kỹ thuật.** **Yêu cầu:** mọi đơn vị tính của RIGHTLY phải có định nghĩa một câu trong tài liệu bán hàng **và** một dòng log đối soát tương ứng.
- `[PIP]` **Đừng cạnh tranh ở lớp vận hành** (routing/booking/CRM sync). Đó là commodity và là chỗ CRM đã thắng. **Yêu cầu:** `PIP-017` (pipeline nhẹ) giữ tối thiểu — chỉ trạng thái tự chảy từ outcome, không xây CRM.
- `[PIP]` **Tương thích thay vì thay thế:** quyết định của Pipeline phải xuất được sang công cụ khách đang dùng (kể cả khi khách dùng Default/HubSpot), nếu không sẽ bị loại ngay vòng dùng thử.

**g) Nguồn.** [default.com/pricing](https://www.default.com/pricing) — truy cập 29/11/2026.

---

### 2.8. Pocus — bài học về "intelligent inbox" và về việc bị nuốt bởi nhà cung cấp dữ liệu

**a) Làm gì, phục vụ ai.** Hai sản phẩm: **`Pocus AI`** (agent ưu tiên tài khoản, nghiên cứu, gợi ý người liên hệ, viết lời) và **`Intelligent Inbox`** (mỗi rep mở ra có danh sách task đã ưu tiên, "no guesswork"), cộng `Intent` (kết hợp dữ liệu nội bộ + tín hiệu bên thứ ba). Khách tham chiếu: Asana, Monday, Webflow. **Mid-market.**

**b) Giá thật.** **Không công bố** — trang pricing dẫn tới "Contact Us". Cần lưu ý: **Pocus đã thuộc Apollo** (công bố 19/3/2026), nên giá không còn ý nghĩa thương mại.

**c) Moat.** **Thuê.** Mô tả sản phẩm: *"Combine all of your internal data with rich 3rd party intent signals and enrichment."* Không có tài sản dữ liệu riêng → đây chính là lý do cấu trúc khiến nó bị Apollo (chủ sở hữu contact database) mua.

**d) Ba điểm mạnh đáng học.**
1. **"Intelligent Inbox" là cách đóng gói *hàng đợi quyết định* hay nhất trong nhóm.** Rep không mở dashboard; mở ra thấy việc. Đúng tinh thần `PIP` (hàng đợi) nhưng ở dạng thao tác được ngay.
2. **"No guesswork"** — định vị bằng việc *loại bỏ quyết định*, không bằng việc *thêm dữ liệu*. Rất gần triết lý Lens.
3. **Đo bằng pipeline** ($500M qualified pipeline/quý; Monday $10–12M/năm) — bán bằng kết quả đầu ra, không bằng tính năng.

**e) Ba câu then chốt.**
- **Phán đoán: CÓ.** Agent *"prioritize accounts, research, recommend contacts"* — có thứ hạng + gợi ý. Reason/confidence: có gợi ý lý do (agent giải thích), nhưng **không có confidence/hạn dùng công bố** → chưa kiểm chứng.
- **Hành động: CÓ.** Viết messaging, "suggests the best plays", enroll vào sequence, Chrome extension.
- **Vòng học outcome: MỘT PHẦN.** Có phân tích pipeline/attribution; **không** thấy vòng học cập nhật mô hình từ outcome → chưa kiểm chứng.

**f) Bài học cho RIGHTLY.**
- `[PIP]` **Hàng đợi phải là *inbox công việc*, không phải bảng xếp hạng.** Đây là khác biệt giữa "tool" và "thói quen". **Yêu cầu:** `PIP-028` (phiên đầu ≥10 dòng) không chỉ đủ dòng mà mỗi dòng phải **thao tác được trong một cú bấm** (mở lời / bỏ qua / cần xem xét), và trạng thái rỗng phải nói được *vì sao chưa có gì*.
- `[PIP]` **Bán bằng "bớt phải đoán", không bằng "thêm dữ liệu".** Đây là ngôn ngữ đúng cho `PIP` ở VN, nơi khách đã mệt vì dashboard.
- `[PLT]` **Cảnh báo:** Pocus bị mua bởi **chính nhà cung cấp dữ liệu của nó**. Bài học sống: một lớp trung gian phụ thuộc dữ liệu thuê sẽ bị chủ dữ liệu nuốt. RIGHTLY **không được** phụ thuộc một nhà cung cấp dữ liệu VN duy nhất — nếu có, phải giữ song song ≥2 nguồn và sở hữu vòng học.

**g) Nguồn.** [pocus.com](https://www.pocus.com/) (banner "Pocus is joining Apollo") · [pocus.com/blog/our-next-chapter-pocus-is-joining-apollo](https://www.pocus.com/blog/our-next-chapter-pocus-is-joining-apollo) · [GTMLens: Apollo mua Pocus 19/3/2026](https://gtmlens.com/the-great-signal-grab/) — truy cập 29/11/2026.

---

### 2.9. Ocean.io — bài học về lookalike hẹp và "một URL là đủ để bắt đầu"

**a) Làm gì, phục vụ ai.** Tìm công ty giống khách tốt nhất bằng **context vector** từ website/CRM (lookalike), search & enrich company/people, waterfall 16+ nguồn, MCP server, REST API. **SMB → mid-market**, có trial tự phục vụ.

**b) Giá thật.** Trang chính thức: **Trial** (credit dùng thử) · **Growth $250/tháng hoặc $3.000/năm**, **60.000 credit/năm**, waterfall 16+ nguồn, email support · **Revenue Navigator** (custom volume) = **liên hệ**. Ghi chú: giá marketing Growth $3.000/năm khác với checkout trong app (tối thiểu 48.000 credit) — **chưa kiểm chứng** chi tiết này.

**c) Moat.** **Thuê một phần, nhưng có thuật toán riêng.** Dữ liệu: **85M+ công ty, 950M+ people, 100+ tín hiệu/công ty** từ *"reliable public sources"* (website, mô tả LinkedIn, specialties). Điểm khác biệt không phải dữ liệu mà **cách hiểu**: *"Ocean doesn't just read a website. It understands it"* — context vector biến website thành hồ sơ ngữ nghĩa. Là đối tác Bombora.

**d) Ba điểm mạnh đáng học.**
1. **Lookalike từ *một* URL hoặc từ closed-won list** — hạ thấp ngưỡng nhập cuộc xuống gần bằng không. Với VN, đây là cách tốt để bắt đầu khi chưa có ICP trưởng thành.
2. **Hiểu bằng ngữ nghĩa, không bằng keyword** — đúng bài toán tiếng Việt (từ đồng nghĩa, viết tắt, không dấu).
3. **Giá theo credit gắn với *kết quả* (60k credit = 60k kết quả)**, không gắn số lần thử.

**e) Ba câu then chốt.**
- **Phán đoán: MỘT PHẦN.** Có "lookalike score" (độ giống), **không** phải điểm nhu cầu + lý do + confidence.
- **Hành động: KHÔNG.** Là lớp dữ liệu; đẩy sang CRM/Clay.
- **Vòng học outcome: KHÔNG.** (Dù lookalike *dùng* closed-won làm đầu vào — đó là input, không phải vòng học.)

**f) Bài học cho RIGHTLY.**
- `[LEN]` **Hạ ngưỡng nhập cuộc: cho phép bắt đầu từ một URL hoặc một khách đã thắng.** **Yêu cầu:** onboarding Lens chấp nhận *"dán 1 website khách tốt nhất"* **hoặc** *"chọn 3 khách đã mua"* để suy ra ICP ban đầu — không bắt khai form dài trước khi thấy giá trị.
- `[LEN]` **Hiểu bằng ngữ nghĩa là bắt buộc cho tiếng Việt.** Keyword matching sẽ hỏng vì viết tắt/không dấu/đồng nghĩa. **Yêu cầu:** `L2` (câu hỏi mở về model embedding tiếng Việt) phải được trả lời **trước Cổng 1**, đo trên 200 câu gán nhãn — đây không phải chi tiết kỹ thuật mà là điều kiện đúng/sai của Lens.
- `[PLT]` **Giá theo "kết quả có được", không theo "lần thử".** Nếu RIGHTLY tính tiền theo lần gọi nguồn thất bại, khách sẽ phản ứng. **Yêu cầu:** chỉ tính đơn vị khi có kết quả dùng được; lần trượt nguồn không tính.

**g) Nguồn.** [ocean.io/pricing](https://www.ocean.io/pricing) (trang chặn bot trực tiếp; đọc qua bản sao có ngày) · [Ocean Help: keywords filter — nguồn dữ liệu](https://support.ocean.io/en/articles/6984289-keywords-filter) · [Ocean Help: lookalike bằng context vector](https://support.ocean.io/en/articles/14652761-how-ocean-io-finds-lookalike-companies-from-a-website-url) · [bản ghi giá có ngày 28/10/2026](https://apis.io/plans/ocean-io/ocean-io-plans-pricing/) — truy cập 29/11/2026.

---

### 2.10. Unify — bài học về "ghép tín hiệu với hành động" và về vị trí bị nhắm mua kế tiếp

**a) Làm gì, phục vụ ai.** Tự định vị là **"The system of action for growing revenue"**: tín hiệu & intent + dữ liệu B2B + sequencing + deliverability + dialer + plays + reporting; AI viết email. **SMB → mid-market**, tự phục vụ, có free.

**b) Giá thật.** Trang chính thức:
- **Free** — $0, credit giới hạn, "AI outbound", **1,1B+ people & 65M+ companies, 40+ nguồn dữ liệu**, tối đa 3 seat
- **Base $20/seat/tháng** — 800 credit/seat/tháng (bán theo tháng), thêm job change & hiring signals, enrichment phone/email
- **Pro $60/seat/tháng** — 2.400 credit/seat/tháng, sync HubSpot/Salesforce (read-only), Slack
- **Business** — **liên hệ**, "custom credits/workspace", website intent & product signals, signal-triggered automations, mailbox quản lý

**c) Moat.** **Thuê.** 40+ nguồn dữ liệu; không có tuyên bố sở hữu. Moat thật là **sự ghép nối** (tín hiệu → agent → sequencing trong một chỗ) — đúng thứ các nền tảng vừa mua để có.

**d) Ba điểm mạnh đáng học.**
1. **Free tier hào phóng về dữ liệu, hẹp về seat** (3 seat) — mời dùng thật rồi bán theo mức sử dụng.
2. **Ghép "signal-triggered automations" ngay ở gói Business** — biến tín hiệu thành hành động là tính năng trả tiền, không phải tính năng phụ.
3. **Giá theo seat + credit** — dễ hiểu với SMB, dễ mở rộng.

**e) Ba câu then chốt.**
- **Phán đoán: MỘT PHẦN.** Có intent/web/product signals và "plays", AI; **không** công bố score + reason + confidence.
- **Hành động: CÓ.** AI viết email, multi-channel sequencing, dialer, signal-triggered automations.
- **Vòng học outcome: MỘT PHẦN / chưa kiểm chứng.** Có reporting; không thấy vòng học công bố.

**f) Bài học cho RIGHTLY.**
- `[PIP]` **Ghép tín hiệu với hành động ngay từ gói thấp nhất.** Đây là kết luận thị trường rõ: bán tín hiệu rời thì chết (Trigify), bán tín hiệu + hành động thì sống (Unify). RIGHTLY đã đúng hướng; **yêu cầu:** Radar (miễn phí) không cần tự động gửi nhưng phải **dẫn thẳng** sang Pipeline bằng một cú bấm — không có ngõ cụt.
- `[PLT]` **Free tier: hào phóng ở dữ liệu/giá trị, chặt ở quy mô.** Mẫu: free = đủ để hiểu giá trị, không đủ để thay quy trình. Áp cho Radar: free xem toàn bộ feed + tối đa N tín hiệu/ngày.
- `[PLT]` **Cảnh báo:** Unify được GTMLens gọi là *"both the most compelling independent and the most obvious next target"*. Sự độc lập **không tự nó là moat** — nó chỉ là trạng thái tạm.

**g) Nguồn.** [unifygtm.com/pricing](https://www.unifygtm.com/pricing) · GTMLens đánh giá vị trí chiến lược — [gtmlens.com/the-great-signal-grab](https://gtmlens.com/the-great-signal-grab/) — truy cập 29/11/2026.

---

### 2.11. 6sense — chuẩn mực về mô hình intent, và giới hạn của "điểm cấp tài khoản"

**a) Làm gì, phục vụ ai.** Revenue AI cho ABM enterprise: dự đoán intent, xếp **buying stage**, xác định **6QA** (6sense Qualified Account), quảng cáo ABM, conversational email, sales intelligence. **Enterprise.**

**b) Giá thật.** **Chỉ báo giá** — không công bố số ở bất kỳ module nào; mọi bundle dẫn tới demo. Dữ liệu giao dịch có ngày (Vendr): **trung vị $62.220/năm**; nhỏ (TAM hạn chế, module lõi) từ **~$50.000**; mid-market 5.000–10.000 account **$60.000–$100.000**; nhiều module **$120.000–$250.000**; enterprise TAM >15.000 account **$250.000–$400.000+**. Có leo giá 5–10%/năm trong hợp đồng.

**c) Moat.** **Sở hữu một phần.** Network keyword B2BN (theo dõi cụm từ tìm kiếm trên nội dung web thật, khớp về công ty) + **mua** Bombora, G2, TrustRadius cho intent bên thứ ba. Điểm đáng chú ý: họ **công khai đầu vào model** — điều hiếm.

**d) Ba điểm mạnh đáng học.**
1. **Công khai đầu vào của mô hình.** Tài liệu chính thức liệt kê: CRM (trừ Task/Event), MAP, web page activity (WebTag), B2BN keyword, intent bên thứ ba (Bombora, G2, TrustRadius). Dạy rằng **minh bạch đầu vào tạo niềm tin** mà không lộ bí mật mô hình.
2. **Thang điểm có thể giải thích bằng lời:** 0–100, cập nhật hàng ngày, "higher score = higher likelihood of opening an opportunity **in the next 90 days**" — **có khung thời gian**, đúng tinh thần `LEN-015` (hạn dùng) dù họ gắn vào định nghĩa điểm chứ không vào từng quyết định.
3. **6QA + SLA vận hành** (phản hồi 24h, ≥3 hoạt động, ≥3 contact trên tài khoản 6QA) — biến điểm thành **cam kết quy trình**, không chỉ con số.

**e) Ba câu then chốt.**
- **Phán đoán: CÓ, nhưng hẹp.** `Intent score` 0–100 **ở cấp tài khoản, không phải cấp người** (tài liệu ghi rõ: *"The intent score is on the account level not the individual level"*). Có `Model Insights`/`Account behavior model`. Confidence: **không công bố**. Hạn dùng: gắn vào khung 90 ngày của định nghĩa điểm, không phải `expires_at` từng quyết định.
- **Hành động: CÓ.** `RevvyAI`, segment/workflow, conversational email, ads.
- **Vòng học outcome: MỘT PHẦN.** Mô hình dự đoán *"likelihood of an account opening an opportunity in the next 90 days"* dựa trên dữ liệu hoạt động lịch sử — tức có học từ outcome **tổng hợp**, nhưng không có bằng chứng về vòng học từ closed-won **của từng tenant** được cập nhật liên tục → chưa kiểm chứng.

**f) Bài học cho RIGHTLY.**
- `[LEN]` **Điểm cấp tài khoản là đủ cho ABM nhưng không đủ cho RIGHTLY.** 6sense làm 0–100 cấp tài khoản; Lens nhắm **cấp người** — đó là khác biệt thật và phải nói ra trong định vị. **Yêu cầu:** `LEN-001`/`LEN-003` giữ **hai hàng đợi không trộn điểm** (đã đúng trong `PRD-LENS.md` §5.2) và **không** bao giờ hiển thị một "điểm công ty" duy nhất cho người bán.
- `[LEN]` **Công khai đầu vào của công thức.** 6sense liệt kê đầu vào công khai và vẫn bán được giá cao. **Yêu cầu:** `LEN-008` phải xuất được **bảng thành phần điểm** (intent, authority, w_heat, w_open, w_cluster, w_rules, w_learn) cho người dùng — không chỉ một con số và một câu.
- `[LEN]` **Gắn khung thời gian vào định nghĩa điểm.** Học 6sense: nói rõ "khả năng mở cơ hội trong 90 ngày" thay vì "điểm nóng". RIGHTLY đã có `expires_at` — **yêu cầu:** mọi chỗ hiển thị điểm phải kèm *"còn N giờ/N ngày"* ngay cạnh con số, không ẩn trong chi tiết.
- `[PIP]` **Biến điểm thành cam kết quy trình (mẫu 6QA).** **Yêu cầu:** Pipeline có thể gợi ý *"với tín hiệu nóng, nên phản hồi trong 24h"* và đo việc đó — biến phán đoán thành hành vi vận hành có thể cải thiện.

**g) Nguồn.** [6sense.com/plans](https://6sense.com/plans/) (chặn bot; xác nhận quote-only qua nguồn có ngày) · [support.6sense.com/docs/intent-model — đầu vào mô hình, cập nhật 25/11/2026](https://support.6sense.com/docs/intent-model) · [Vendr — dữ liệu giá giao dịch](https://www.vendr.com/marketplace/6sense) · [Bombora × 6sense](https://bombora.com/tw/integration/6sense/) — truy cập 29/11/2026.

---

### 2.12. Bombora — moat dữ liệu duy nhất thật sự trong nhóm, và cái giá của nó

**a) Làm gì, phục vụ ai.** Bán **intent data** qua **B2B Data Co-op**: hàng trăm publisher/brand và hàng nghìn site B2B chia sẻ dữ liệu nghiên cứu; Bombora tổng hợp thành `Company Surge®` (tài khoản nào đang tăng cường nghiên cứu chủ đề nào). Bán cho **enterprise** và qua đối tác (6sense, Common Room, Warmly, Ocean.io, Apollo…).

**b) Giá thật.** **Không công bố.** Trang chính thức chỉ có "Speak to a Data Co-op expert" / "Speak to an expert". Không có bảng giá, không có free tier công khai.

**c) Moat — mạnh nhất trong 13 sản phẩm, và nói rõ nhất.**
- **Quan hệ trực tiếp với publisher**, không qua trung gian: *"Bombora is the only B2B data provider with a direct data-sharing relationship with publishers and brands, and our proprietary tag on thousands of B2B websites."*
- **86% dữ liệu độc quyền**: *"86% of the data in our Co-op is exclusively shared with Bombora for the purpose of deriving Intent. No other data provider has access to these signals."*
- **Thời gian:** *"More than ten years ago we started building our B2B Data Cooperative, publisher by publisher, brand by brand, member by member."*
- **Có đồng thuận, không scrape:** *"the industry's only durable, **consent-driven**, privacy-first B2B data set."*
- **Quyền sử dụng rõ ràng:** *"We have the right to use our data, allowing you to activate it with confidence."*

**d) Ba điểm mạnh đáng học.**
1. **Xây moat bằng *quyền*, không bằng *lượng*.** 86% độc quyền quan trọng hơn 10x dữ liệu dùng chung. Đây là câu trả lời cho "moat phải là gì".
2. **Có tuyên bố pháp lý làm vũ khí bán hàng:** GDPR/CCPA + consent-driven, và "chúng tôi có quyền dùng dữ liệu này".
3. **Bán qua hệ sinh thái (powered-by) thay vì cạnh tranh trực tiếp** — có mặt trong 6sense, Common Room, Warmly, Ocean.io. Chiến lược "trở thành nguyên liệu" rất khác "trở thành sản phẩm".

**e) Ba câu then chốt.**
- **Phán đoán: MỘT PHẦN.** Có "surge" score cho topic/công ty (tăng so với baseline), nhưng **không** kèm lý do/confidence như một quyết định bán hàng; người dùng tự diễn giải.
- **Hành động: KHÔNG.** Bombora không soạn lời, không NBA. Họ bán dữ liệu; kích hoạt do đối tác.
- **Vòng học outcome: KHÔNG.**

**f) Bài học cho RIGHTLY.**
- `[RAD]` **Nếu RIGHTLY muốn moat dữ liệu, phải là co-op có đồng thuận — không phải scrape.** Đây là bài học đắt nhất từ Bombora: 10 năm, từng publisher một. **Yêu cầu:** nếu mở rộng nguồn ngoài nền tảng công khai, ưu tiên **thoả thuận chia sẻ dữ liệu có đồng thuận với cộng đồng/publisher VN** (hội nhóm ngành, báo ngành, diễn đàn), có ghi quyền sử dụng — không mở rộng bằng thu thập không phép.
- `[PLT]` **Tuyên bố pháp lý phải trở thành tài sản bán hàng.** Bombora dùng "consent-driven + có quyền dùng" như lợi thế. RIGHTLY có tuyên bố mạnh hơn (không tìm email cá nhân, che PII) nhưng chưa khai thác. **Yêu cầu:** trang sản phẩm có mục **"Dữ liệu của bạn đến từ đâu và chúng tôi không làm gì"**, viết được bằng tiếng Việt, kiểm chứng được bằng `LEN-007`.
- `[PLT]` **Chiến lược "trở thành nguyên liệu" là một lựa chọn thật.** Bombora không cần thắng người bán cuối. Với RIGHTLY: có thể cấp dữ liệu tín hiệu VN cho agency/CRM — nhưng **chỉ khi** đã có vòng học riêng, nếu không sẽ tự commodity hoá.
- `[PIP]` **Một tín hiệu "surge" không đủ để hành động.** Bombora bán surge, nhưng chính các đối tác của họ (6sense, Common Room) phải thêm tầng chấm điểm + hành động mới bán được. Xác nhận: **giá trị nằm ở tầng diễn giải, không ở tầng dữ liệu.**

**g) Nguồn.** [bombora.com — Data Co-op, 86% độc quyền, consent-driven](https://bombora.com/) · [bombora.com/pricing](https://bombora.com/pricing/) (không có giá công khai) · [Bombora × 6sense](https://bombora.com/tw/integration/6sense/) — truy cập 29/11/2026.

---

### 2.13. Apollo — bài học về quy mô dữ liệu, giá rẻ, và rủi ro pháp lý đi kèm

**a) Làm gì, phục vụ ai.** Sales platform tích hợp: `Apollo Data` (**240M contact, 30M company**), workspace, sequencing, dialer, enrichment, AI assistant, MCP/API, waterfall enrichment, Chrome extension. **SMB → enterprise**; đã mua Pocus (3/2026) để có lớp "intent/AI GTM".

**b) Giá thật.** Trang chính thức không xuất giá trong HTML tĩnh (render bằng JS); nguồn thứ ba có ngày (19–23/10/2026): **$49–$119/seat/tháng trả năm** — Basic ~$49, Professional ~$79, Organization ~$119 (Organization **bắt buộc trả năm, tối thiểu 3 seat**); trả tháng $65–$99. Kèm credit theo bậc; credit **không roll over**; add-on: Inbound Essentials $149/tháng/team, Inbound Max $799/tháng/team, Advanced Dialer $149/tháng/team.

**c) Moat.** **Sở hữu "Contributor Database" — nhưng tự nhận là data broker.** Nguyên văn: *"Apollo operates as a registered business-to-business data broker. We collect and maintain business contact and firmographic information relating to individuals in their professional or employment capacity."* Nguồn: *"publicly accessible websites, professional directories, public regulatory and government sources, and vetted third-party data providers."* Cơ sở pháp lý: **legitimate interests**, có cân bằng lợi ích, có suppression list, có DPA/SCC, tuyên bố tuân thủ GDPR/UK GDPR/Swiss.

Điểm đáng ghi nhận: họ **nói rõ** AI của họ là *"decision-support tools… that a human reviews and acts upon"* và **không** dùng để ra quyết định kiểu Điều 22 GDPR. Đây là ngôn ngữ pháp lý mà RIGHTLY nên học.

**d) Ba điểm mạnh đáng học.**
1. **Quy mô + giá tạo áp lực phi thường:** 240M contact ở $49/seat khiến "mua danh bạ" trở thành commodity. Bài học: **không đua trục này** — nhưng phải giải thích được vì sao đắt hơn.
2. **Ngôn ngữ pháp lý chính xác về AI:** "decision-support, human reviews, không thay quyết định có hiệu lực pháp lý" — mẫu câu RIGHTLY nên dùng cho Lens/Pipeline.
3. **Waterfall enrichment + credit minh bạch theo hành động**, có bảng credit cost công khai — giảm tranh chấp với khách.

**e) Ba câu then chốt.**
- **Phán đoán: MỘT PHẦN.** Có lead scoring/AI intent trong sản phẩm; **không** có score + reason + confidence như một lớp phán đoán có hợp đồng dữ liệu.
- **Hành động: CÓ.** Sequencing, AI assistant, dialer, MCP; sau khi mua Pocus có thêm "AI agents for GTM".
- **Vòng học outcome: MỘT PHẦN / chưa kiểm chứng.** Có reporting/analytics; không có bằng chứng vòng học cập nhật mô hình từ outcome.

**f) Bài học cho RIGHTLY.**
- `[PLT]` **Định vị chống lại trục "nhiều contact, giá rẻ".** Apollo đã chiếm trục đó và sẽ thắng mọi so sánh về giá/record. RIGHTLY phải **không** xuất hiện trong bảng so sánh đó. **Yêu cầu:** mọi tài liệu bán hàng nói về RIGHTLY **không** dùng đơn vị "contact/record/lead" làm đơn vị giá trị; dùng "quyết định đã chấm" và "cơ hội đã xác định".
- `[PIP]` **Dùng đúng ngôn ngữ pháp lý về AI (mượn Apollo + GDPR Điều 22).** **Yêu cầu:** `PIP` và `LEN` phải có một câu trong tài liệu/ToS: *"đầu ra là hỗ trợ quyết định; người dùng là người quyết định và chịu trách nhiệm"* — khớp `BRAND-FOUNDATION.md` §6.3 ("không hứa tự động gửi").
- `[PLT]` **Bài học rủi ro lớn nhất:** mô hình của Apollo **đang** là mô hình mà Garante phạt (bán enriched professional contact, legitimate interest). RIGHTLY không được trượt vào mô hình đó dù chỉ để "có thêm email cho tiện". **Yêu cầu:** `LEN-007` là **ràng buộc kiến trúc**, không phải tuỳ chọn cấu hình — không có feature flag nào bật lại việc thu thập email cá nhân.

**g) Nguồn.** [apollo.io/pricing](https://www.apollo.io/pricing) · [apollo.io/privacy-policy — "registered business-to-business data broker", nguồn, legitimate interests, Điều 22](https://www.apollo.io/privacy-policy) · giá có ngày: [cufinder, 19/10/2026](https://cufinder.io/blog/apollo-pricing/) · [noon.ai, 23/10/2026](https://www.noon.ai/blog/articles/430-apollo-io-pricing-2026) — truy cập 29/11/2026.

---

## 3. Bảng khoảng trống

### 3.1. Sản phẩm × bốn năng lực

**Quy ước:** ✅ Có (có bằng chứng công bố) · 🟡 Một phần · ❌ Không · **?** Chưa kiểm chứng

| Sản phẩm | Phán đoán (score + **lý do** + **confidence** + **hạn dùng**) | Hành động (NBA / soạn lời) | Vòng học từ outcome | Việt Nam |
|---|---|---|---|---|
| **Common Room** | 🟡 score ✅ · lý do ✅ *(tooltip)* · confidence ❌ · hạn dùng ❌ | ✅ RoomieAI Messages, Activate, plays | ❌ | ❌ |
| **Koala** *(đã đóng)* | 🟡 score ✅ · lý do ? · confidence ❌ · hạn dùng ❌ | 🟡 Coach soạn nháp + chiến lược | ❌ | ❌ |
| **Warmly** | 🟡 score ✅ · lý do ✅ *("…& Reasoning")* · confidence ❌ · hạn dùng ❌ | ✅ NBA + reasoning, chat, call agent | 🟡 học từ hội thoại chat | ❌ |
| **Clay** | 🟡 không native — người dùng tự dựng điểm | ✅ sequencer, AI SDR agent, ads | ❌ | ❌ |
| **Trigify** *(đã đóng)* | 🟡 tín hiệu, không score+reason | 🟡 đẩy sang công cụ khác | ❌ | ❌ |
| **UserGems** | 🟡 score ✅ · lý do ✅ *thuộc tính* · confidence ❌ · hạn dùng ❌ | ✅ Writing Agent, Research Agent | 🟡 **mạnh nhất**: học từ closed-won *một lần* | ❌ |
| **Default** | 🟡 rule-based routing, không score | ✅ routing, scheduling, handoff | ❌ | ❌ |
| **Pocus** *(thuộc Apollo)* | 🟡 xếp hạng ✅ · lý do 🟡 · confidence ❌ · hạn dùng ❌ | ✅ gợi ý người, soạn lời, plays | 🟡 analytics, chưa rõ vòng học | ❌ |
| **Ocean.io** | 🟡 lookalike score, không phải nhu cầu | ❌ lớp dữ liệu | ❌ | ❌ |
| **Unify** | 🟡 tín hiệu + plays, không score+reason công bố | ✅ AI viết email, sequencing, dialer | 🟡 ? | ❌ |
| **6sense** | 🟡 score 0–100 ✅ **cấp tài khoản** · lý do 🟡 *Model Insights* · confidence ❌ · hạn dùng 🟡 *(khung 90 ngày, không per-decision)* | ✅ RevvyAI, workflow, email | 🟡 học từ outcome tổng hợp | ❌ |
| **Bombora** | 🟡 surge score, không lý do/confidence | ❌ dữ liệu thuần | ❌ | ❌ |
| **Apollo** | 🟡 scoring nội bộ, không lớp phán đoán có hợp đồng | ✅ sequencing, AI assistant, dialer | 🟡 ? | ❌ |

### 3.2. Đọc bảng này — bốn khoảng trống, xếp theo độ lớn

**Khoảng trống 1 — `confidence` và `hạn dùng`: 0/13 sản phẩm có cả hai.**
Không một sản phẩm nào công bố **độ tin cậy của một quyết định cụ thể**. Gần nhất là 6sense gắn khung "90 ngày" vào *định nghĩa điểm* — nhưng đó là thuộc tính của mô hình, không phải của từng quyết định, và không có nghĩa "quá hạn thì không hiện". `LEN-012` + `LEN-015` không phải cải tiến nhỏ: đó là **ô trống lớn nhất trên bảng**.

**Khoảng trống 2 — phán đoán cấp *người*: 1/13 (Common Room, và chỉ để cuộn lên tài khoản).**
6sense nói thẳng điểm ở cấp tài khoản. UserGems chấm contact nhưng trọng tâm là tài khoản. Ocean.io là company. Clay là bạn tự làm. Chỉ Common Room làm person-level thật. **Lens nhắm cấp người là khác biệt cấu trúc, không phải khác biệt tính năng.**

**Khoảng trống 3 — vòng học outcome: 0/13 có vòng kín thật.**
UserGems gần nhất nhưng là "học một lần từ lịch sử". Warmly học từ chat. 6sense học từ outcome tổng hợp. **Không ai học từ *từng lần tiếp cận* và cập nhật trọng số theo kết quả thật của chính tenant.** Đây là chỗ RIGHTLY có thể tạo tài sản không ai mua được — và là lý do `PIP-021` quan trọng hơn vẻ ngoài của nó.

**Khoảng trống 4 — Việt Nam: 0/13.**
Không sản phẩm nào trong nhóm phục vụ tiếng Việt hay dữ liệu VN. Nhưng **khoảng trống này không trống**: D2 Group (dịch vụ, có market hub VN, triết lý gần giống RIGHTLY) và BuyerBeats (Singapore, SME, social-first) đang ở đó. Xem §1.4.

**Một nhận xét ngược chiều quan trọng:** ba sản phẩm có **nhiều ✅ nhất** — Common Room, UserGems, Warmly — là ba sản phẩm **đã bị mua hoặc đang bị mua**. Còn ba sản phẩm **sống độc lập** (Bombora, 6sense, Apollo) đều **không** có lớp phán đoán đầy đủ — họ sống bằng **dữ liệu** hoặc **quy mô**, không bằng phán đoán. Bài học: **phán đoán tốt làm bạn trở thành mục tiêu mua lại; dữ liệu/quy mô làm bạn sống độc lập.** RIGHTLY cần cả hai, nhưng phải sở hữu vòng học — thứ duy nhất vừa giữ được độc lập, vừa là lý do để được trả giá cao.

---

## 4. Bài học xếp theo giá trị

> Xếp theo **giá trị thực thi** cho RIGHTLY: cái nào làm sai thì hỏng sản phẩm, cái nào làm đúng thì tạo moat. Mỗi bài học có yêu cầu kiểm chứng được.

### L1 — Moat phải là **vòng học outcome**, không phải dữ liệu. `[PIP]` `[PLT]`

**Bằng chứng.** 5 thương vụ trong 15 tháng; 0/13 sản phẩm có vòng học kín; GTMLens: *"The signal vendor pays for the data, carries the privacy risk, and hands the conversion moment to the platform."* Zoom trả $266,8M nhưng 3/4 là goodwill, doanh thu "de minimis" — **mua đội, không mua sổ khách**. Apollo mua Pocus, chính chủ dữ liệu nuốt lớp trên.

**Vì sao đây là bài học #1.** Mọi thứ khác trong danh sách này đều có thể copy trong 6 tháng. Vòng học outcome tích luỹ theo thời gian và gắn với từng tenant — **không copy được**, và **không bị mua rẻ**.

**Yêu cầu cụ thể.**
1. `PIP-021` phải là **tài sản chiến lược có tên trong tài liệu đầu tư**, không phải mục kỹ thuật: mô tả được *"càng nhiều outcome → trọng số càng đúng → hàng đợi càng chính xác → càng nhiều outcome"*. Viết thành một vòng lặp có số đo.
2. `PIP-016` (ghi tay 1 cú bấm) + `PIP-012…015` (ghi tự động) là **điều kiện sống còn của moat**, không phải tính năng tiện. Ngưỡng "ghi tự động ≥70%" phải coi là **chỉ số moat**, không phải chỉ số UX.
3. Cấm mọi tính năng khiến dữ liệu outcome bị mất khi khách rời đi — export đầy đủ là bắt buộc.

---

### L2 — "Không tìm email cá nhân" phải được nâng thành **vũ khí định vị có bằng chứng pháp lý**. `[LEN]` `[PLT]`

**Bằng chứng.** Garante phạt **€2.000.000** (14/7/2026), buộc xoá dữ liệu, bác bỏ legitimate interest cho đúng mô hình "enriched professional contact". Luật VN 91/2025 hiệu lực **1/1/2026**: đồng thuận phải rõ ràng, theo từng mục đích, **im lặng ≠ đồng ý**. Apollo và Clay **tự nhận là data broker**.

**Vì sao quan trọng.** Đây là lợi thế **duy nhất trong toàn bộ khảo sát mà 13/13 đối thủ không thể copy** mà không phá mô hình kinh doanh. Nhưng hiện RIGHTLY đang giữ nó như một *hạn chế kỹ thuật* (`LEN-007` nằm trong bảng yêu cầu), không như một *tuyên bố thị trường*.

**Yêu cầu cụ thể.**
1. `LEN-007` phải có **tuyên bố đối ngoại** đi kèm: một đoạn tiếng Việt trên website nói rõ *"chúng tôi không thu thập email/số điện thoại cá nhân; đây là lựa chọn thiết kế, không phải thiếu sót"* — đặt cạnh bằng chứng (che PII, recall ≥95%).
2. `PLT` phải có **trang "nguồn dữ liệu"** công khai: mỗi loại tín hiệu đến từ đâu, có đồng thuận hay công khai, lưu bao lâu, xoá thế nào — theo mẫu phân lớp 1st/2nd/3rd của Warmly + tuyên bố consent của Bombora.
3. Chuẩn bị trước cho Nghị định 356: rà xem RIGHTLY có bị coi là "dịch vụ xử lý dữ liệu cá nhân" (ngành nghề có điều kiện) không. Việc **không lưu email cá nhân** là lập luận mạnh để thoát khỏi ngưỡng này — phải nêu trong ý kiến pháp lý ở Cổng 2 (`PRD-PIPELINE.md` §11).

---

### L3 — Chuẩn của ngành là **lý do dạng tooltip**; RIGHTLY phải làm lý do thành **dữ liệu**. `[LEN]`

**Bằng chứng.** Common Room tự viết: *"Most lead and account scores are a black box… they don't tell them why or how to follow up"*, rồi sửa bằng *"the behaviors and characteristics that drive scores are just a hover away"*. 6sense có `Model Insights` nhưng vẫn là báo cáo, không phải trường. **Không ai có confidence và hạn dùng.** 0/13.

**Vì sao.** Pipeline cần `reason` để soạn lời (`PRD-PIPELINE.md` §8 bàn giao năm trường). Nếu `reason` chỉ là tooltip cho người đọc, Pipeline không dùng được; nếu là trường có cấu trúc, Pipeline soạn lời **từ bằng chứng**, không từ phỏng đoán. Đây là kiến trúc, không phải UI.

**Yêu cầu cụ thể.**
1. `LEN-008`: `reason` phải render được **từ dữ liệu đã lưu**, có thành phần (`intent=2 vì "cần gấp trước Tết"`, `w_open=1,30 vì chưa ai trả lời`, `w_heat=1,25 vì 1 ngày`). Nghiệm thu: Pipeline đọc được từng thành phần mà không gọi LLM.
2. `LEN-012` + `LEN-015` là **cặp đôi bắt buộc**: không có `confidence` thì không xếp hạng được; không có `expires_at` thì hàng đợi mục ruỗng. Nghiệm thu: mọi dòng trong hàng đợi có đủ 5 trường của §8, và **quá hạn thì không hiện** (kiểm bằng test thời gian, không bằng review mắt).
3. Cấm hiển thị điểm mà không kèm hạn dùng ngay cạnh (học 6sense: khung "90 ngày" là cách nói dễ hiểu).

---

### L4 — Điểm cấp **người** là khác biệt cấu trúc; đừng bao giờ gộp thành điểm công ty. `[LEN]`

**Bằng chứng.** 6sense nói thẳng: *"The intent score is on the account level not the individual level."* Ocean.io là company. UserGems là account-centric. Chỉ Common Room làm person-level — và đó là lý do nó được trả $266,8M.

**Yêu cầu cụ thể.**
1. Giữ nguyên quyết định trong `PRD-LENS.md` §5.2: **hai hàng đợi không trộn điểm** (hội thoại = người, sự kiện = tổ chức). Đây là lợi thế, không phải bất tiện.
2. Không bao giờ hiển thị một "điểm công ty" duy nhất cho người bán — nếu cần tổng hợp, hiển thị **số người đang nóng trong công ty đó** kèm tên, không phải điểm trung bình.
3. `LEN-003` (organization) phải giữ liên kết người↔tổ chức **có bằng chứng tự nêu**, không roll-up mù.

---

### L5 — Tách **chi phí biến đổi** khỏi **giá bán**; bán theo "quyết định", không theo "record". `[PLT]` `[PIP]`

**Bằng chứng.** Clay đổi sang **hai đồng hồ** (Actions + Data credits) từ 3/2026 — vì một đồng hồ không đủ để phản ánh chi phí thật. Default định nghĩa *"a credit is a single call to one provider"*, $0,10/credit. UserGems: 4.000.000 credit = 40k data actions **hoặc** 400k AI actions. Trigify: vòng lặp tốn 4 credit/người được làm giàu. Warmly: từ 10k credit/tháng.

**Vì sao.** RIGHTLY dùng LLM + thu thập đa nguồn → chi phí biến đổi thật và có thể âm biên ở quy mô. Đây là rủi ro tài chính, không phải rủi ro sản phẩm.

**Yêu cầu cụ thể.**
1. Hai đơn vị, tên theo giá trị: **"lượt thu thập"** (biến phí) và **"quyết định đã chấm"** (giá trị khách trả). Không dùng chữ "credit" chung chung.
2. Định nghĩa một câu, kỹ thuật đúng, có log đối soát (mượn chuẩn Default).
3. **Ngân sách + trần** ở mọi gói, kể cả gói thấp — không để Enterprise-only. Cảnh báo 80%, **tự hạ tần suất** thay vì dừng đột ngột (mượn `Credit Budgeting` của Clay, hạ xuống SMB).
4. Chỉ tính đơn vị khi có **kết quả dùng được** (mượn Ocean.io); lần trượt nguồn không tính.

---

### L6 — Chọn **một tín hiệu đắt** thay vì nhiều tín hiệu rẻ; và chọn tín hiệu VN đặc thù. `[LEN]` `[RAD]`

**Bằng chứng.** UserGems xây cả công ty trên **một** tín hiệu (job change) và bán $40k–150k/năm. Bombora xây trên **một** loại dữ liệu (research intent) trong 10 năm. Ngược lại, Clay/Unify/Apollo có hàng trăm nguồn nhưng phải đua giá.

**Yêu cầu cụ thể.**
1. `LEN-003`: chốt **tối đa 4 loại sự kiện kích hoạt cho beta**. Mỗi loại bắt buộc có **nguồn + ngày kiểm tra** (mượn chuẩn `WHY_SELECTED`/`WHY_NOW` của D2) và trạng thái `ACCEPT / GAP / REJECT`.
2. Ứng viên tín hiệu VN đặc thù *chưa ai làm*: mở chi nhánh/địa điểm mới, đổi nhà phân phối, tuyển gấp nhiều vị trí cùng ngành, tham gia hội chợ/triển lãm ngành, gọi vốn công bố. **Yêu cầu:** mỗi tín hiệu phải trả lời được *"vì sao tín hiệu này dự báo nhu cầu cho offer này"* trước khi đưa vào `trigger_strength`.
3. `RAD`: tín hiệu **không** kèm nguồn + ngày **không lên feed**. Không có ngoại lệ cho "tin nóng".

---

### L7 — Chỉ báo giá khi giá trị đã rõ; công bố giá khi tự phục vụ. `[PLT]`

**Bằng chứng.** Phổ giá thị trường: **$20–60/seat/tháng** (Unify, Apollo) ↔ **$12k–30k/năm** (Default, Common Room, Warmly) ↔ **$40k–150k/năm** (UserGems) ↔ **$60k–400k+/năm** (6sense). Nhóm **"liên hệ"**: 6sense, Bombora, Pocus, Ocean.io (gói cao), Common Room (gói cao), UserGems (mọi gói — dù công bố số). GTMLens dự đoán: *"Independent intent pricing bifurcates. Free-and-PLG at the bottom, platform bundles at the top, and **very little air in the middle**."*

**Yêu cầu cụ thể.**
1. RIGHTLY ở VN phải chọn **cực dưới** (tự phục vụ, giá công khai) — vì khách SMB VN không đi qua quy trình "book a demo" cho một công cụ mới. **Yêu cầu:** Pipeline có **bảng giá công khai bằng VNĐ** trước khi mở bán, không "liên hệ".
2. **Không có bậc "chết ở giữa":** đừng làm gói $500/tháng cho SMB và cũng đừng làm gói $50k/năm cho enterprise trong 12 tháng đầu. Chọn một.
3. Học Common Room: bán "thay thế cái đắt hơn" (so với một SDR/agency), không bán "credit".

---

### L8 — Bán **"bớt phải đoán"**, không bán "thêm dữ liệu"; hàng đợi phải là inbox thao tác được. `[PIP]`

**Bằng chứng.** Pocus định vị `Intelligent Inbox`: *"Reps start each day with a perfectly prioritized task list, no guesswork."* Pocus bán bằng pipeline ($500M/quý). Warmly đặt `Next Best Action & Reasoning` là entity cấp một. Ngược lại, Trigify bán tín hiệu và **đã đóng**.

**Yêu cầu cụ thể.**
1. `PIP-028`: mỗi dòng trong phiên đầu phải **thao tác được trong một cú bấm** (mở lời / để sau / cần xem xét / bỏ qua) và trạng thái rỗng phải nói **vì sao chưa có gì** (chưa đủ tín hiệu? chưa có ICP? nguồn đang trượt?).
2. `PIP-006`: `action` + `reason` + `evidence_ref` là ba cột bắt buộc, API trả cả ba. Không có `reason` → không có action.
3. Ngôn ngữ bán hàng: "bạn không phải đoán ai nên nói chuyện" — không dùng "chúng tôi có N triệu dữ liệu".

---

### L9 — Học ở **nơi phản hồi nhanh nhất** trước, rồi mới tới deal. `[PIP]`

**Bằng chứng.** Warmly có *"Auto-learn and improve AI chat"* — học từ hội thoại chat vì đó là nơi có phản hồi trong vài giây. UserGems học từ closed-won nhưng chu kỳ dài, dữ liệu thưa, và chỉ học **một lần**. `PIP-021` hiện dựa vào outcome (deal/cuộc gọi) — chu kỳ 14 ngày+, dữ liệu mỏng ở SMB tự phục vụ. Chính `PRD-PIPELINE.md` §12 đã cảnh báo rủi ro *"vòng học thiếu dữ liệu"*.

**Yêu cầu cụ thể.**
1. Thêm **bậc học trung gian** trước deal: phản hồi trong 14 ngày (đã có định nghĩa "cuộc hội thoại thật" ở §5.1) là tín hiệu học sớm; `PIP-021` tính được trên bậc này khi outcome chưa đủ.
2. Ba bậc học rõ ràng, có ngưỡng mẫu riêng: **phản hồi** → **cuộc gọi** → **deal**. Không trộn.
3. Ghi nhận **lý do thất bại** (sai người / sai thời điểm / sai cách mở lời) — vì đó là dữ liệu học quý hơn "mất".

---

### L10 — Niềm tin vận hành: export, điều khoản đổi chủ, và chuẩn đóng cửa. `[PLT]` `[PIP]`

**Bằng chứng.** Trigify khi đóng đã làm đúng: ngày cụ thể, hướng dẫn export, và **không chuyển dữ liệu khách sang HubSpot**. GTMLens khuyến nghị cho người mua: *"data portability… a change-of-control clause, and month-to-month or annual-max terms. Underwrite every signals vendor as if it will have a platform owner within 18 months."*

**Yêu cầu cụ thể.**
1. Export **toàn bộ** đối tượng + quyết định + outcome ở **mọi gói, kể cả miễn phí** — đây là tính năng bán hàng, không phải tính năng tuân thủ.
2. ToS có điều khoản đổi chủ: dữ liệu khách không tự chuyển; khách được chấm dứt không phạt.
3. Công bố trước **chính sách nếu RIGHTLY bị mua** — biến sự trung thực thành khác biệt trong một thị trường vừa chứng kiến 5 thương vụ.

---

### 4.11. Đào sâu góc 3 — **Chấm điểm & giải thích: ai giải thích được "vì sao lead này nóng" theo cách người bán tin?**

Đây là chỗ Lens muốn thắng, nên cần đọc kỹ trạng thái nghệ thuật. Có **bốn cấp độ giải thích** đang tồn tại trên thị trường:

| Cấp | Mô tả | Ai đạt | Người bán có tin không? |
|---|---|---|---|
| **0. Hộp đen** | Chỉ có điểm, "good/bad" | Chuẩn cũ của ngành (Common Room tự mô tả) | Không — đây là lý do "mở hồ sơ rồi thoát ra" (`PRD-LENS.md` §2) |
| **1. Lý do dạng tooltip** | Hover thấy hành vi/thuộc tính đóng góp | **Common Room**, một phần **UserGems** | Tin *một phần*: thấy được nhưng không mang đi được, không dùng để soạn lời |
| **2. Lý do có cấu trúc + báo cáo mô hình** | Đầu vào công khai, báo cáo `Model Insights`, thang điểm có định nghĩa thời gian | **6sense** (0–100, 90 ngày, liệt kê 5 nhóm đầu vào) | Tin hơn: kiểm tra được, nhưng ở cấp tài khoản và không per-quyết-định |
| **3. Lý do + confidence + hạn dùng + câu trích** | Mỗi quyết định có bằng chứng, mức tin, và ngày hết hạn | **Không ai (0/13)** | — |

**Ba kết luận thực thi:**

**(1) "Vì sao" không phải vấn đề UI, mà là vấn đề hợp đồng dữ liệu.** Common Room đã làm đúng phần UI (hover) và vẫn không giải quyết được: người bán thấy lý do nhưng **không mang được sang bước soạn lời**. Lens phải giao `reason` như một trường có cấu trúc để Pipeline soạn lời **từ bằng chứng**. Đây là khác biệt giữa "giải thích" và "giải thích dùng được".

**(2) `confidence` là thứ chưa ai bán — và đó là lý do nó đáng làm.** 6sense có thang 0–100 nhưng không nói "tôi tin 62% vào điểm này". Điểm 80 vì 5 tín hiệu mạnh khác hẳn điểm 80 vì 1 tín hiệu mạnh nhân hệ số. **Người bán không cần thêm điểm — họ cần biết khi nào nên tin.** `LEN-012` là lợi thế định vị, không phải tính năng phụ.

**(3) Hạn dùng là thứ tạo nhịp làm việc.** 6sense gắn "90 ngày" vào định nghĩa điểm; không ai gắn `expires_at` vào **quyết định**. Chính điều này biến hàng đợi từ *danh sách* thành *lịch làm việc*. `LEN-015` (nóng 72h, ấm 7 ngày, sự kiện 30 ngày) là thiết kế đúng và đã đúng hướng hơn toàn bộ 13 sản phẩm.

**Rủi ro cần đề phòng.** Giải thích nhiều hơn không luôn tốt hơn: Common Room cho thấy nguy cơ "lý do quá chi tiết → người bán đọc như báo cáo, không hành động". **Yêu cầu kiểm soát:** `LEN-008` phải có **giới hạn hiển thị** — tối đa 3 lý do chính, có thể mở rộng; và một dòng "nên làm gì" ở cấp cao nhất. Đo bằng *tỷ lệ mở-không-quyết* (`PRD-PIPELINE.md` §5.2, ngưỡng ≤30%), không bằng độ dài lý do.

---

### 4.12. Đào sâu góc 4 — **Waterfall enrichment & credit model (Clay): bài học về chi phí biến đổi và định giá**

**Waterfall là gì và vì sao nó là bài học, không chỉ là kỹ thuật.** Waterfall = thử nguồn A, trượt thì B, trượt thì C… cho đến khi có kết quả. Clay biến nó thành sản phẩm: `200+ providers`, "Combine multiple data providers for the best coverage". Ocean.io: `waterfall across 16+ data sources`. Default: 5 provider hiển thị công khai.

**Ba hệ quả kinh tế mà RIGHTLY phải tính trước:**

**(1) Chi phí biến đổi của RIGHTLY sẽ *cao hơn* Clay, không thấp hơn — vì dữ liệu VN thưa hơn.** Clay thử 2–3 nguồn là trúng (hệ sinh thái Mỹ dày). Ở VN, để có một tín hiệu dùng được có thể phải thử 5–8 nguồn và 2–3 lần gọi LLM để hiểu tiếng Việt. Nếu RIGHTLY bán theo "record" với giá giả định kiểu Mỹ, **biên sẽ âm**. Đây là kết luận quan trọng nhất của mục này.

**(2) Credit phải gắn với *lần gọi*, không với *kết quả cuối* — nhưng thu tiền theo *kết quả dùng được*.** Hai câu này không mâu thuẫn, chúng là hai tầng:
- **Tầng đo (nội bộ):** credit = một lần gọi một nguồn/LLM (mượn Default: *"a credit is a single call to one provider"*) → để tính đúng chi phí.
- **Tầng bán (ra ngoài):** đơn vị = **một quyết định đã chấm** (đã có lý do + confidence + hạn dùng) → để khách hiểu giá trị.
- **Cầu nối:** một "quyết định" tiêu thụ trung bình N lần gọi; N phải được đo, công bố nội bộ, và dùng để định giá. Nếu N tăng mà giá không đổi → lỗ.

**(3) Ngân sách và trần là tính năng, không phải phụ lục hợp đồng.** Clay có `Credit Budgeting`/`RBAC` cho Enterprise; UserGems có credit theo TAM; Trigify cảnh báo overage $0,012/credit. Với SMB VN — đối tượng sợ nhất là "hết credit lúc nào không biết" — **trần chi tiêu hiển thị được là điều kiện để dám trả tiền**. `PRD-PIPELINE.md` §5.2 đã có ràng buộc "ngân sách thu thập theo ngách": nó phải trở thành **tính năng người dùng thấy**, không chỉ là giới hạn kỹ thuật.

**Một cảnh báo về mô hình credit nói chung.** Clay, Trigify, Unify, UserGems, Apollo, Warmly **đều** dùng credit. Nhưng credit là mô hình *của người bán*, không phải *của người mua*: nó chuyển rủi ro biến phí sang khách và làm khách khó dự đoán. Với VN — nơi ngân sách marketing nhỏ và cần biết trước — RIGHTLY có thể **đảo ngược**: bán **gói theo kết quả** (ví dụ: "N quyết định đã chấm/tháng, không giới hạn lần thử") và tự chịu rủi ro waterfall. Đó là khác biệt bán hàng mạnh, nhưng **chỉ làm được nếu** chi phí biến đổi đã được kiểm soát bằng thiết kế (L5). Không kiểm soát được thì đây là đường tự sát.

---

## 5. Điều chưa kiểm chứng

Ghi rõ để người đọc sau không nhầm với bằng chứng:

| # | Điều chưa kiểm chứng | Vì sao | Cách kiểm |
|---|---|---|---|
| 1 | **Warmly đã thuộc HubSpot hay chưa** | GTMLens (cập nhật 29/10/2026) ghi: công bố 30/6/2026 là *thoả thuận*, *"we have found no confirmation the deal has closed"* | Theo dõi thông cáo HubSpot / Warmly; hỏi trực tiếp |
| 2 | **Giá Ocean.io** và chi tiết "marketing $3.000/năm vs checkout tối thiểu 48.000 credit" | Trang ocean.io/pricing chặn bot trực tiếp; số đọc qua bản sao có ngày (28/10/2026) và nguồn thứ ba; mâu thuẫn chưa xác minh | Mở trang bằng trình duyệt thật, chụp lại |
| 3 | **Giá Apollo** | Trang chính thức render bằng JS, không xuất giá trong HTML; số lấy từ nguồn thứ ba có ngày (19–23/10/2026) | Mở bằng trình duyệt, hoặc hỏi sales |
| 4 | **Giá 6sense, Bombora, Pocus** | Cả ba chỉ "liên hệ"; khoảng giá 6sense lấy từ dữ liệu giao dịch Vendr (không phải giá niêm yết) | Không thể kiểm nếu không vào quy trình bán hàng |
| 5 | **Có hay không vòng học outcome bên trong** Common Room / Pocus / Warmly / 6sense / Apollo / UserGems | Không tài liệu công khai nào mô tả; có thể có nhưng không công bố | Cần dùng thử/tài liệu nội bộ; coi là "chưa kiểm chứng" khi so sánh |
| 6 | **`confidence` có tồn tại trong sản phẩm hay không** (13/13) | Chỉ kết luận từ tài liệu công khai; có thể có trong UI mà không nêu trên web | Dùng thử bản trả phí |
| 7 | **Độ phủ thật của 13 sản phẩm với doanh nghiệp Việt Nam** | Không trang nào nêu VN; không có test thực tế trên 100 công ty VN | Test: 20 công ty VN × 13 sản phẩm, đếm tỷ lệ tìm thấy |
| 8 | **BuyerBeats (Singapore) đang sống hay chỉ là định vị** | Chỉ có hồ sơ startup (19/10/2026) + thông cáo gọi vốn (19/6/2026); site là JS app, không đọc được nội dung | Mở bằng trình duyệt; thử signup |
| 9 | **Giá và mô hình của D2 Group** | Trang chính thức nói rõ "không niêm yết bảng giá VNĐ cố định", "báo giá theo Brief/SOW" | Gửi brief thử, xin báo giá — đây là cách duy nhất |
| 10 | **Có player intent data tiếng Việt nào khác** ngoài D2 và BuyerBeats | Đây là kết luận từ tìm kiếm, không phải khảo sát đầy đủ; thị trường kín, nhiều agency không có website | Khảo sát qua mạng lưới agency/community VN |
| 11 | **Chi tiết Nghị định 356/2025** (ngưỡng "dịch vụ xử lý dữ liệu cá nhân") | Chỉ đọc qua phân tích pháp lý thứ cấp (Lexology, 21/7/2026), chưa đọc toàn văn nghị định | Đọc toàn văn + ý kiến luật sư VN |
| 12 | **Ahrefs/Semrush hay dữ liệu traffic** của 13 sản phẩm | Không truy cập công cụ trả phí trong khảo sát này | Nếu cần xếp hạng mức độ đe dọa thực tế |
| 13 | **Clari + Salesloft (12/2025)** có nằm trong làn hợp nhất này không | Chỉ có một nguồn LinkedIn nhắc; chưa xác minh bằng thông cáo | Kiểm thông cáo chính thức nếu cần dùng luận điểm |

---

## 6. Nguồn

### 6.1. Trang chính thức của nhà cung cấp (đọc 29/11/2026)

| Sản phẩm | URL | Dùng cho |
|---|---|---|
| Common Room | [commonroom.io/pricing](https://www.commonroom.io/pricing/) | Giá $2.500/tháng, gói, Bombora topics, Prospector vs ZoomInfo |
| Common Room | [commonroom.io/security](https://www.commonroom.io/security/) | GDPR, CCPA, SOC 2 Type 2, xoá PII theo chương trình |
| Common Room | [blog: Score leads and accounts using every signal](https://www.commonroom.io/blog/score-leads-and-accounts-using-every-signal/) | Nguyên văn "black box", "spotlight why", "hover away" |
| Koala | [getkoala.com/pricing](https://www.getkoala.com/pricing) | Giá Free/$200/$1.000 + banner đóng cửa |
| Warmly | [warmly.ai/p/pricing](https://www.warmly.ai/p/pricing) | Giá $10k/$20k/$30k/năm, add-on $10k, Context Graph, 220M/40M/33M |
| Warmly | [warmly.ai/p/inbound-agent](https://www.warmly.ai/p/inbound-agent) | Giá khởi điểm inbound |
| Clay | [clay.com/pricing](https://www.clay.com/pricing) | Free/$167/$446/Custom, hai đồng hồ, bậc mua thêm |
| Clay | [university.clay.com/docs/legacy-plans](https://university.clay.com/docs/legacy-plans) | Mô hình Actions + Data credits từ 3/2026 |
| Clay | [privacy.clay.com/policies](https://privacy.clay.com/policies) | "Clay is a data broker", nguồn gồm consumer data brokers |
| Clay | [clay.com/signals](https://www.clay.com/signals) · [clay.com/integrations](https://www.clay.com/integrations) | Custom signals, 200+ provider |
| Trigify | [trigify.io](https://www.trigify.io/) | Thông báo 23/9/2026, ngừng 22/10/2026, không chuyển dữ liệu sang HubSpot |
| UserGems | [usergems.com/pricing](https://www.usergems.com/pricing) | $40k/$75k/$150k, implementation $3k/$5k/$10k, credit theo TAM |
| UserGems | [usergems.com/product/signals](https://www.usergems.com/product/signals) · [product/scoring](https://www.usergems.com/product/scoring) | 600+ thuộc tính từ lịch sử bán, Past Champions, job change |
| Default | [default.com/pricing](https://www.default.com/pricing) | $12k/$25k/năm, seat $540/$240, credit $0,10, 5 provider |
| Pocus | [pocus.com](https://www.pocus.com/) · [blog joining Apollo](https://www.pocus.com/blog/our-next-chapter-pocus-is-joining-apollo) | Sản phẩm, Intelligent Inbox, banner Pocus → Apollo |
| Ocean.io | [ocean.io/pricing](https://www.ocean.io/pricing) | Trial/Growth/Revenue Navigator, 60.000 credit |
| Ocean.io | [support: keywords filter](https://support.ocean.io/en/articles/6984289-keywords-filter) · [support: lookalike context vector](https://support.ocean.io/en/articles/14652761-how-ocean-io-finds-lookalike-companies-from-a-website-url) | Nguồn "public sources", cách hiểu ngữ nghĩa |
| Unify | [unifygtm.com/pricing](https://www.unifygtm.com/pricing) | Free/Base $20/Pro $60, 1,1B people/65M company/40+ nguồn |
| 6sense | [support.6sense.com/docs/intent-model](https://support.6sense.com/docs/intent-model) | Điểm 0–100 cấp tài khoản, 5 nhóm đầu vào, Bombora/G2/TrustRadius, cập nhật 25/11/2026 |
| 6sense | [6sense.com/plans](https://6sense.com/plans/) | Xác nhận không công bố giá (chặn bot) |
| Bombora | [bombora.com](https://bombora.com/) | Data Co-op, 86% độc quyền, consent-driven, JS tag, 10 năm |
| Bombora | [bombora.com/pricing](https://bombora.com/pricing/) | Không có giá công khai |
| Apollo | [apollo.io/pricing](https://www.apollo.io/pricing) | Cấu trúc gói, credit, add-on |
| Apollo | [apollo.io/privacy-policy](https://www.apollo.io/privacy-policy) | "registered B2B data broker", nguồn, legitimate interests, Điều 22 |

### 6.2. Hợp nhất thị trường & phân tích ngành (có ngày)

| Nguồn | Ngày | Dùng cho |
|---|---|---|
| [Zoom IR — thoả thuận mua Common Room](https://investors.zoom.us/news-releases/news-release-details/zoom-acquire-common-room-bringing-buyer-intelligence-its-ai) | 2/7/2026 | Nguyên văn thông cáo; luận điểm "signals scattered" |
| [Computer Weekly — Zoom inks deal](https://www.computerweekly.com/news/366645369/Zoom-inks-deal-to-acquire-Common-Room) | 3/7/2026 | Xác nhận độc lập |
| [UCToday — What Zoom's Common Room acquisition says](https://uctoday.com/what-zooms-common-room-acquisition-says-about-its-ai-strategy) | 6/7/2026 | Lý do chiến lược: Revenue Accelerator thiếu "ai để gọi" |
| [GTMLens — The Great Signal Grab](https://gtmlens.com/the-great-signal-grab/) | 4/7/2026, cập nhật 29/10/2026 | Phân tích cấu trúc; Pocus 19/3, Warmly 30/6, Common Room 2/7; "platforms do not lease fuel lines" |
| [GTMLens — GTM Stack Movements Aug 2026](https://gtmlens.com/gtm-stack-movements-august-2026/) | 9/2026, cập nhật 29/10/2026 | **$266,8M** (10-Q), $198,8M goodwill, đóng 17/7/2026, "de minimis" |
| [GTMLens — GTM Stack Movements Jun–Jul 2026](https://gtmlens.com/gtm-stack-movements-june-july-2026/) | 7/2026 | Warmly 30/6, Common Room 2/7, khách tham chiếu |
| [Kamil Rextin — GTM vendor market shifts](https://www.linkedin.com/posts/kamilrextin_clays-biggest-customer-reportedly-told-them-activity-7479850892075302913-lRCI) | 7/2026 | "rented data from Clearbit, Apollo, LinkedIn, 6sense… packaged with cleaner UI" |
| [Chris Hart — GTM Signals Consolidating](https://www.linkedin.com/posts/chrishart1_seeing-is-consolidating-acting-is-still-activity-7482908070495318017-zwDd) | 13/7/2026 | Bốn thương vụ trong 11 tháng; "signals are becoming infrastructure" |
| [AI GTM Playbook — 16 thương vụ 2026](https://www.linkedin.com/posts/ai-gtm-playbook_a-2026-gtm-playbook-worth-stealing-from-operators-activity-7525696077254012929-RJKd) | 8/11/2026 | Danh sách thương vụ (dùng đối chiếu chéo) |

### 6.3. Đạo đức, pháp lý & tuân thủ

| Nguồn | Ngày | Dùng cho |
|---|---|---|
| [Legance — GDPR Enforcement alert (Quyết định 542/2026, Garante)](https://www.legance.it/pubblicazioni/alert-privacy-cybersecurity-update-gdpr-enforcement-and-the-first-cra-compliance-deadline/) | 30/7/2026 | **€2.000.000**, ba nhóm vi phạm, "reasonable expectation", Điều 3(2)(b), lệnh xoá dữ liệu |
| [Lexology — Privacy Update Q3 2026](https://www.lexology.com/library/detail.aspx?g=3aa5b7ea-c995-425f-b557-ab526e9d5b37) | 23/9/2026 | Xác nhận Lusha €2M; legitimate interest không hợp lệ |
| [Lexology — Key highlights PDP Law 2025 & Decree 356 (VN)](https://www.lexology.com/library/detail.aspx?g=61f4616b-b7e0-495f-884e-e65ff8f63788) | 2/4/2026 | Luật 91/2025/QH15 hiệu lực 1/1/2026; Nghị định 356 |
| [Lexology — Decree 356/2025: "personal data processing services"](https://www.lexology.com/library/detail.aspx?g=335ca199-391f-4fc3-8a27-4eb8c583925c) | 21/7/2026 | Ngành nghề có điều kiện; rủi ro với SaaS/cloud/marketing agency |
| [SB Law — Dùng dữ liệu cá nhân để quảng cáo](https://vi.sblaw.vn/doanh-nghiep-co-duoc-su-dung-du-lieu-ca-nhan-cua-khach-hang-de-gui-thong-tin-quang-cao-khong-truong-hop-nao-can-co-su-dong-y-cua-khach-hang/) | 3/9/2026 | Nguyên văn điều kiện đồng thuận; "im lặng không phải đồng ý"; tần suất; quyền từ chối |
| [LuatVietnam — Dữ liệu khách hàng cho quảng cáo/remarketing](https://luatvietnam.vn/linh-vuc-khac/doanh-nghiep-co-duoc-su-dung-du-lieu-khach-hang-de-quang-cao-remarketing-khong-883-107049-article.html) | 5/2/2026 | Hiệu lực 1/1/2026, điều kiện sử dụng |

### 6.4. Việt Nam / SEA

| Nguồn | Ngày | Dùng cho |
|---|---|---|
| [D2 Group — Nghiên cứu Bán hàng B2B (DSI & DSR)](https://d2group.co/vi/services/b2b-leads/markets) | đọc 29/11/2026 | **Market hub VN live**; DSI/DSR; `WHY_SELECTED`/`WHY_NOW`; URL nguồn + ngày; ACCEPT/GAP/REJECT; không bán list thô; không đoán email mẫu; giá theo SOW |
| [AI Market Watch — BuyerBeats (Singapore)](https://www.ai-market-watch.com/company/buyerbeats) | 19/10/2026 | SME, Signal Feed từ social, "first signal to closed order", $2M seed |
| [FinancialContent/ACN — BuyerBeats raises $2M](https://markets.financialcontent.com/stocks/article/acnnewswire-2026-6-19-buyerbeats-raises-2-million-to-scale-ai-workforce-platform-from-data-layer-to-sme-applications) | 19/6/2026 | Xác nhận gọi vốn & mô tả stack |
| [Techsalerator — Intent Data in Indonesia](https://www.techsalerator.com/data/intent-data-in-indonesia) | đọc 29/11/2026 | "captures global intent signals, not Indonesia-specific data exclusively" — bằng chứng panel toàn cầu, không hiểu địa phương |
| [Elite Asia — AI-Powered ABM across Singapore, Indonesia, Vietnam](https://www.eliteasia.co/ai-powered-abm-for-b2b-buyers-across-singapore-indonesia-vietnam/) | 25/6/2026 | Thực hành ABM SEA: sai lầm "personalisation without insight", "saw you hired a new CTO is not strategy" |
| [M4U — Account-Based Everything in APAC](https://m4uholdings.com/blog/account-based-everything-unifying-abm-intent-data-and-outbound-sales-for-enterprise-growth-in-apac/) | 12/9/2026 | Bối cảnh APAC: intent data mua về nhưng nằm im trong dashboard |

### 6.5. Giá & dữ liệu thị trường từ nguồn thứ ba (khi trang chính thức không đọc được)

| Nguồn | Ngày | Dùng cho |
|---|---|---|
| [Vendr — 6sense pricing](https://www.vendr.com/marketplace/6sense) | đọc 29/11/2026 | Trung vị $62.220/năm; dải $50k–$400k+; leo giá 5–10%/năm |
| [GTM Tech Index — Common Room pricing](https://gtmtechindex.com/vendors/common-room/pricing) | 15/11/2026 | Đối chiếu $2.500/tháng + quyền lợi gói |
| [GTM Tech Index — Trigify pricing](https://gtmtechindex.com/vendors/trigify/pricing) | 10/11/2026 | Giá cuối $40/$199, credit, overage $0,012 |
| [Intentsly — Trigify pricing & replacements](https://intentsly.com/blog/trigify-pricing-and-replacement-costs) | 21/10/2026 | Chi phí thật theo hành động trong vòng lặp (100 commenter = 400 credit) |
| [APIs.io — Ocean.io plans](https://apis.io/plans/ocean-io/ocean-io-plans-pricing/) | 28/10/2026 | Growth $250/tháng, 60.000 credit/năm, waterfall 16+ |
| [cufinder — Apollo pricing](https://cufinder.io/blog/apollo-pricing/) | 19/10/2026 | $49–$119/seat/tháng trả năm; $65–$99 trả tháng |
| [noon.ai — Apollo pricing](https://www.noon.ai/blog/articles/430-apollo-io-pricing-2026) | 23/10/2026 | Bảng giá theo seat/năm + credit cost; Organization tối thiểu 3 seat |
| [Salesmotion — Koala alternatives](https://salesmotion.io/blog/koala-alternatives) | 28/5/2026 | Cursor mua 7/2025, đóng 30/9/2025, app không tải được |
| [AInvest — Cursor acquires Koala](https://www.ainvest.com/news/cursor-acquires-ai-startup-koala-bolster-enterprise-offerings-2507/) | 18/7/2025 | Ngày mua 18/7/2025; $15M Series A; đóng cửa tháng 9 |
| [Spotsaas — Default pricing](https://www.spotsaas.com/product/default/pricing) | 7/11/2026 | Đối chiếu $12.000/năm, credit, seat |

---

### Nhật ký tài liệu

| Phiên bản | Ngày | Nội dung |
|---|---|---|
| 1.0 | 29/11/2026 | Khảo sát 13 sản phẩm buyer/account intelligence & intent data; 5 phát hiện lớn; bảng khoảng trống 4 năng lực; 10 bài học xếp theo giá trị + 2 mục đào sâu (giải thích, waterfall/credit); 13 mục chưa kiểm chứng; nguồn theo 5 nhóm. **Chỉ ghi file này** — không sửa PRD/brand/kiến trúc/yêu cầu/scripts |
