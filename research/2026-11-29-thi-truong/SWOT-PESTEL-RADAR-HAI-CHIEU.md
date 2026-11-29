# SWOT & PESTEL — Radar thị trường / demand intelligence, và giả thuyết hai chiều

**Ngày:** 29/11/2026 · **Trạng thái:** phân tích, không quy chuẩn · **Không sửa tài liệu chuẩn tắc**
**Bối cảnh:** anh yêu cầu phân tích nhóm radar thị trường hiện tại (FalcoScan, Crunchbase, PitchBook, Dealroom, Harmonic, StartupRadar, AIIStack, CB Insights) và một định hướng **hai chiều**: demand + market radar phục vụ cả **người mua** (corporate, VC, team product tìm giải pháp AI) và **người bán** (startup/AI product tìm nhu cầu thực, visibility, buyer).
**Nguồn:** khảo sát 7 nhóm thị trường ngày 29/11/2026 ([`TONG-HOP-THI-TRUONG.md`](TONG-HOP-THI-TRUONG.md)) cho nhóm lớn; các tên còn lại **theo mô tả của anh, chưa kiểm chứng** (web search không khả dụng lúc phân tích).

---

## 0. Nguyên tắc ra quyết định — trả lời trực tiếp điều anh nêu

Anh đặt một nguyên tắc bất biến: *"Không phải cứ tính năng nào đối thủ đã có thì mình bỏ hướng chiến lược đó."* Đúng, và tôi áp nó thành một luật ba nhánh để dùng lại được:

| Tình huống | Hành động | Ví dụ |
|---|---|---|
| Đối thủ có, ta **không có lợi thế bất đối xứng** | Hạ xuống **parity** — làm đủ tốt, không đầu tư vượt | alert, search, MCP/API, export, dashboard |
| Đối thủ có, ta **có lợi thế bất đối xứng** | **Không rút.** Làm khác đi hoặc làm sâu hơn | Pipeline (TDS có, nhưng chạy phiên FB khách + không có vòng học) · vòng học (Gong có, nhưng cần CRM) |
| Đối thủ có, và họ có **lợi thế cấu trúc ta không thể có** | **Không đấu trực diện** — đổi đơn vị cạnh tranh | danh bạ email/SĐT: 13/13 đối thủ thuê hoặc sở hữu dữ liệu; ta cấm nên không đấu |
| Đối thủ có, nhưng nó **phá định vị** của ta | Bỏ | tự động gửi hàng loạt — phá "người dùng bấm gửi" |

Hệ quả với bốn phát hiện trước đó — **không phải lý do rút, mà là lý do tái định nghĩa sân**:

| Phát hiện | Phản ứng sai | Phản ứng đúng |
|---|---|---|
| TDS đã làm Pipeline ở VN | Bỏ Pipeline | Giữ Pipeline; thắng ở chỗ họ cấm: **phiên khách + vòng học + pháp lý** |
| Gong/6sense đã có vòng học outcome | Bỏ vòng học | Giữ; **scope lại: trước CRM** |
| Octolens/Kite đã soạn lời và (Kite) đăng bài | Bỏ soạn lời | Giữ; thắng ở **bằng chứng + không cần quyền ghi** |
| Crunchbase/PitchBook đã có market radar | Bỏ Radar | Giữ; thêm **phía cầu** — chỗ họ không có |

---

## 1. SWOT — bản hiệu chỉnh cho nhóm radar thị trường hiện tại

Bản của anh đúng ở hướng, nhưng có ba chỗ tôi cho là **quá lạc quan** và hai chỗ **thiếu**, đánh dấu ⚠ bên dưới. Cột phải là hệ quả cho RIGHTLY, để SWOT không thành bài tập mô tả.

### 1.1. Strengths — và vì sao chúng không cứu được họ

| Điểm mạnh | Bản chất thật | Hệ quả cho ta |
|---|---|---|
| Dữ liệu lịch sử sâu (PitchBook, Crunchbase, Dealroom, CB Insights) | Tài sản **thời gian**: 10–20 năm sự kiện, khó mua lại | Không đấu ở phổ. Dùng **một phần** làm lớp phụ, không làm lõi |
| Coverage funding/valuation/market map | Là **dữ liệu công bố**, ai cũng crawl được một phần | Hàng hoá dần. Không phải moat |
| AI features mạnh (Crunchbase AI, Harmonic early signals, StartupRadar agents) | Từ 2026 là **table stakes** — Octolens/Syften/Brand24 đều ship MCP | Coi là parity. Đừng xây chiến lược trên "có AI" |
| Free/freemium tốt (FalcoScan, Crunchbase free, OpenPitch) | Tốt cho **thu hút**, không chứng minh WTP | Học cơ chế freemium; đừng lấy free làm mô hình |
| Trust với VC/corporate | Có thật, và **đắt** để xây | Đây là rào cản thật của họ — thứ ta phải mua bằng bằng chứng, không bằng marketing |

### 1.2. Weaknesses — chỗ anh nói đúng, cộng ba chỗ nữa

Anh đã đúng ở bốn điểm: nghiêng supply-side, thiếu tín hiệu cầu thật, ít hai chiều, giá cao với SMB.

Ba điểm yếu cấu trúc nữa mà khảo sát cho thấy:

1. **Không có vòng học outcome.** 0/13 nhóm buyer-intent có vòng kín; revenue intelligence có, nhưng **bắt buộc có CRM lịch sử**. Nghĩa là cả nhóm radar không biết "dự đoán của tôi có đúng không" ở tầng tín hiệu công khai.
2. **Không có `confidence` + hạn dùng.** 0/10 nhóm monitoring và 0/13 nhóm buyer-intent có **cả hai**. Điểm số của họ là hộp đen hoặc tooltip (Common Room tự thừa nhận: *"Most lead and account scores are a black box"*).
3. **Độ trễ cấu trúc ở early-stage.** Funding là **sự kiện đã xảy ra**, không phải nhu cầu. Một vòng gọi vốn được công bố sau khi nhu cầu đã hình thành 6–12 tháng.

### 1.3. Opportunities — bản của anh thiếu một cửa rất lớn

Bốn cửa anh nêu đều đúng: demand thật (intent/urgency/budget), hai chiều, early-signals + validation, vertical/geo, agent-native.

⚠ **Chỗ tôi bổ sung, và đây là điểm quan trọng nhất của tài liệu này:** hai chiều thường thất bại vì **bên mua không muốn công bố nhu cầu** (mất lợi thế đàm phán, bảo mật procurement, sợ bị bán hàng). Nhưng có một phân khúc mà việc công bố **bắt buộc theo luật**:

| Loại nhu cầu | Ẩn/danh | Truy cập | Độ chắc |
|---|---|---|---|
| **Công bố** — gói thầu, RFP/RFI, mua sắm công | Công khai, có ngân sách | Hợp pháp, thường miễn phí | **Cao nhất**: có tiền, có hạn, có người ra quyết định |
| **Suy ra** — tuyển dụng, đổi tech stack, mở chi nhánh | Công khai | Hợp pháp | Trung bình: ngân sách ngầm |
| **Hội thoại** — than phiền, hỏi "ai bán cái này" | Công khai | Xám phụ thuộc provider | Thấp–trung bình: nhu cầu chưa chắc có budget |
| **Hành vi** — truy cập web, đọc nội dung | Cần tag/đối tác | Khó, đắt | Cao nhưng chỉ với doanh nghiệp có web traffic |

**Đây là "order book" của một thị trường hai chiều, và nó không cần thuyết phục ai công bố.**
Ở Việt Nam, `muasamcong` là dữ liệu công bố bắt buộc — khảo sát `[CT]` xác nhận miễn phí, chỉ không có API (phải tự viết adapter). Trên thị trường quốc tế, mảng này dưới-phục-vụ so với mức đáng có.

Hai cửa nữa:

- **Vị thế pháp lý là tính năng bán.** Garante phạt **€2.000.000** (14/7/2026), bác lập luận "lợi ích chính đáng" cho enriched professional contact; Việt Nam từ **1/1/2026** cấm mua bán dữ liệu cá nhân. Nhóm radar hiện tại phần lớn thuê dữ liệu hoặc tự nhận là data broker (Clay/Apollo). "Không bán danh bạ, chỉ đọc nội dung công bố" là **khác biệt cấu trúc**, không phải khẩu hiệu.
- **Xác minh lời tuyên bố.** Cả nhóm để người bán tự mô tả sản phẩm. Một nguồn hai chiều đáng tin phải trả lời: *tuyên bố này có bằng chứng nào?* — đây là chỗ ta có lợi thế vì ta đọc được hội thoại và gói thầu.

### 1.4. Threats — hai cái anh nêu đúng, ba cái tôi thêm

| Đe doạ | Bằng chứng | Mức |
|---|---|---|
| Giants thêm demand feature **hoặc mua** startup nhỏ | 5 thương vụ/15 tháng: Koala→Cursor, Pocus→Apollo, Warmly→HubSpot, Common Room→Zoom ($266,8M, $198,8M goodwill), Trigify→HubSpot | **Cao** — xác suất bị mua/đè cao hơn xác suất bị copy |
| Free/open làm giảm WTP | Đúng, nhưng giảm WTP cho **truy cập dữ liệu**, không giảm cho **quyết định + xác minh**. SMB vẫn trả $19–99 cho tiện dụng, $5.000 cho done-for-you | **Trung bình** |
| Data privacy + anti-scraping chặt hơn | Product Hunt **cấm thương mại**; Voz `ai-train=no`; Reddit chết public API 3/2027 | **Cao** |
| Mệt mỏi "radar" | AI fatigue có thật; hệ quả là **giá và niềm tin** cùng giảm | **Trung bình** |
| **Nguồn bị cắt là rủi ro chết người** | GummySearch chết với **135.000 người dùng, $35k MRR**, vì *một* điều khoản | **Cao nhất** |
| **Định giá sụp ở băng dưới** | VN: 100k–2,69M₫/tháng; SMB Reddit tool $14–99; Apify bán "lead" $5–10/1.000 | **Cao** |
| **Bị hiểu là directory** | Hai chiều mà không có matching thật = danh bạ, và danh bạ không giữ được giá | **Cao** |

⚠ Ba chỗ trong SWOT của anh tôi hạ mức: "AI features mạnh" là table stakes; "ESG/green AI" gần như không liên quan với sản phẩm phần mềm (xem §3.5); "blue ocean tương đối rõ" **quá lạc quan** — xem §2.

---

## 2. Kiểm tra bốn giả định của mô hình hai chiều

Mô hình hai chiều là đòn bẩy mạnh nhất và cũng là chỗ chết phổ biến nhất. Bốn giả định phải kiểm trước khi đầu tư:

| Giả định | Thực tế cần kiểm | Nếu sai thì |
|---|---|---|
| Bên mua **sẽ công bố nhu cầu** | Phần lớn không, trừ khi bắt buộc: tender/RFP, hoặc đổi lấy shortlist im lặng | Xây quanh **nhu cầu công bố bắt buộc** + suy ra, thay vì xin buyer đăng bài |
| Bên bán **đủ nhiều và đủ trả tiền** | Bên bán AI đông (không khan) nhưng WTP thấp nếu chỉ được visibility | Bán **quyết định + lead có bằng chứng**, không bán listing |
| **Hai chiều tự nuôi nhau** | Chỉ đúng khi một bên có giá trị **dùng một mình** | Thiết kế để mỗi bên dùng được một mình trước |
| **Matching tạo giá trị hơn search** | Chỉ đúng khi matching có **dữ liệu riêng** (nhu cầu, outcome) | Nếu chỉ là filter → thành directory, giá về $0 |

**Kết luận:** hai chiều là **đích đến**, không phải điểm khởi đầu. Cách khởi động đúng là **nhu cầu suy ra/công bố → bán cho bên bán → mở phía mua sau khi có mật độ**. Không cần cả hai bên cùng lúc.

---

## 3. PESTEL — bản đặc thù, có ngày và có hệ quả

Bản của anh đúng về khung nhưng chung. Dưới đây chỉ giữ những lực **thực sự đổi được quyết định**, bỏ những mục không tác động.

### 3.1. Political
- **Việt Nam:** Luật Bảo vệ dữ liệu cá nhân (91/2025/QH15) + NĐ 356 hiệu lực **1/1/2026**: đồng thuận theo **từng mục đích**, im lặng **không** phải đồng ý, "dịch vụ xử lý dữ liệu cá nhân" thành ngành nghề có điều kiện, **cấm mua bán dữ liệu cá nhân**.
  → Hệ quả: mô hình "bán danh bạ" vừa mất chỗ dựa pháp lý tại VN; "không bán data" thành **điểm bán**. Nhưng chi phí tuân thủ tăng: cần ý kiến pháp lý **trước** khi thu thập nguồn Xám, không phải trước khi bán.
- **EU:** Garante phạt €2.000.000 (14/7/2026), buộc xoá dữ liệu, bác legitimate interest cho enriched contact → chuẩn de-facto cho toàn ngành; EU AI Act tăng nghĩa vụ minh bạch.
  → Hệ quả: nếu định bán ra ngoài VN, "no personal contact database" là điều kiện vào cửa, không phải lựa chọn.
- **Địa chính trị phân mảnh dữ liệu** (US–China, EU–US): radar "trung lập theo vùng" có chỗ — nhưng đó là cơ hội **cho một sản phẩm thứ hai**, không phải cho VN SMB.

### 3.2. Economic
- **VC 2026 chọn lọc**: tiền vào late-stage/proven revenue; corporate cắt chi phí, đòi ROI rõ → nhu cầu "biết chắc trước khi mua" tăng. Đây là lực **ủng hộ** luận điểm demand intelligence.
- **Trần giá Việt Nam thấp**: tool SMB VN bán được **100k–2,69M₫/tháng**; TDS đặt "phổ biến nhất" ở **2,69M₫**. Không có bằng chứng ai trả **$399/tháng** cho phần mềm Việt.
- **Chi phí dữ liệu là biến sống còn**: bình luận FB **$2,00/1.000**; gói $79 = $2,63/ngày doanh thu; một lượt 1.000 bình luận = **76% doanh thu một ngày**.
  → Hệ quả: định giá phải theo **số bản ghi bị chặn** + đơn vị "quyết định", không theo mention.

### 3.3. Social
- **Mệt mỏi AI + "evidence over opinion"**: người nhận nhận ra **khuôn** chứ không nhận ra AI (PNAS 2023: phát hiện AI chỉ 50–52%); chữ "AI" làm phản hồi **−36%**, xin cuộc họp **−44%**, offer thật **+28%**.
  → Hệ quả: sản phẩm phải bán **bằng chứng và cụ thể**, không bán "AI".
- **Việt Nam:** nơi người mua B2B thật sự nói chuyện là **nhóm Facebook, Zalo, diễn đàn ngành** — không phải LinkedIn. Đây là lý do cấu trúc để local-first, không phải sở thích.
- **Hai chiều được chấp nhận nếu trust + privacy giải quyết được** — nhưng người mua VN đặc biệt dị ứng bị bán hàng sau khi lộ nhu cầu.

### 3.4. Technological
- **LLM + agent + MCP thành hàng hoá**: Octolens/Syften/Brand24 đều ship MCP trong mọi gói → agent-native **không còn là khác biệt**, là parity.
- **Trích xuất thành hàng hoá**: Apify bán "lead" $5–10/1.000 → đừng đầu tư vào crawler như moat.
- **Hàng rào kỹ thuật giảm nhưng hàng rào pháp lý tăng** — đây là chỗ dịch chuyển giá trị: từ "ai crawl được" sang "ai được phép và ai đáng tin".
- **Hallucination**: bắt buộc evidence-linking; Disrupt Radar làm đúng điều này và đó là điểm đáng copy.

### 3.5. Environmental
Thành thật: **tác động gần bằng không** với một sản phẩm SaaS đọc dữ liệu công khai. Chỉ hai điểm biên:
- Corporate procurement ngày càng hỏi ESG/energy của nhà cung cấp AI → một dòng trong hồ sơ thầu là đủ.
- Chi phí inference/energy là **chi phí**, không phải định vị. Đừng làm "green AI radar" — không ai trả tiền cho nó ở phân khúc này.

### 3.6. Legal
- **Điều khoản nguồn là ràng buộc cứng, không phải lời khuyên**: Product Hunt cấm thương mại; Trendshift cấm phân phối lại; Voz `ai-train=no`; LinkedIn cấm cào; Reddit public API chết 3/2027.
  → Hệ quả: quyền dùng cho **AI training** là **thuộc tính của từng nguồn** (`ai_training_allowed`), không suy ra từ tầng Xanh/Xám.
- **Quyền sở hữu demand data**: nếu buyer công bố nhu cầu, ai sở hữu? Phải là **buyer**, và phải ghi trong hợp đồng trước khi mời họ vào.
- **Competition law**: chỉ thành vấn đề khi hai chiều đã lock-in; ở quy mô này **không phải ưu tiên** — đừng đưa vào kế hoạch.
- **Luật hợp đồng cho hai chiều**: nghĩa vụ "không bán lại nhu cầu của buyer", SLA, quyền rút dữ liệu — phải có trước, không phải sau.

---

## 4. Năm lựa chọn chiến lược — và khuyến nghị

| # | Lựa chọn | Ai trả tiền | Moat | Rủi ro chính | Đánh giá |
|---|---|---|---|---|---|
| **A** | Demand radar cho seller VN (RIGHTLY hiện tại: Radar free → Lens → Pipeline) | Seller SMB VN | Nguồn VN + vòng học + pháp lý | Trần giá 2,69M₫; TDS đã có | **Nên giữ** — là động cơ doanh thu |
| **B** | Marketplace hai chiều (buyer đăng nhu cầu, seller match), global AI | Cả hai bên | Network effect | Chicken-and-egg; buyer không muốn lộ nhu cầu | **Đích đến, không phải điểm khởi đầu** |
| **C** | **Demand ledger từ nhu cầu công bố** (gói thầu, RFP/RFI, mua sắm công) — VN trước, ĐNA sau | Seller (bán shortlist + theo dõi) | Dữ liệu bắt buộc công bố, hợp pháp, có ngân sách | Ít người biết dùng; cần adapter; chu kỳ thầu dài | **Wedge tốt nhất** — hợp pháp + chắc + chưa ai làm tốt |
| **D** | Buyer-side scouting (corporate/VC tìm giải pháp AI, hồ sơ vendor có bằng chứng) | Buyer | Xác minh + bằng chứng | Bán cho corporate chậm, cần trust | **Pha 2**, mở khi corpus đủ dày |
| **E** | Vertical index hẹp (AI agents, Physical AI…) như AIIStack | Buyer/seller trong ngách | Chuyên sâu | Ngách nhỏ, dễ bị copy | Chỉ dùng như **ngách thử**, không phải công ty |

**Khuyến nghị: C làm wedge → A làm động cơ doanh thu → B làm đích.**

Lý do:

1. **C giải quyết đúng chỗ hai chiều hay chết.** Nhu cầu công bố không cần thuyết phục ai; có ngân sách, có hạn, có người ra quyết định. Và nó **hợp pháp nhất** trong mọi loại nhu cầu.
2. **A trả tiền cho C.** Cùng một người mua (seller tìm cơ hội), cùng một hành động (theo dõi → chọn → hành động → đo). Không phải xây hai sản phẩm.
3. **B đến sau khi có mật độ.** Khi đã có ledger nhu cầu + hồ sơ người/tổ chức + outcome, phía buyer tự nhiên có giá trị ("ai đang giải bài toán này, ai đã thắng") mà **không cần buyer đăng bài**.
4. **D mở tự nhiên sau B.** Buyer-side monetization chỉ đáng làm khi đã có bằng chứng về chất lượng phán đoán.

---

## 5. Parity / Differentiation / Không xây — theo từng tầng

Đây là cách áp nguyên tắc của anh vào sản phẩm, thay vì rút lui.

| Tầng | **Parity** (làm đủ tốt, đừng đầu tư) | **Differentiation** (đầu tư không cân xứng) | **Không xây** (bất lợi cấu trúc) |
|---|---|---|---|
| **Radar (01)** | Feed, tìm kiếm, alert, sort, SEO cơ bản, MCP/API | **Làn cầu**: hội thoại VN + **ledger nhu cầu công bố** (thầu/RFP) · thẻ 2 dòng có bằng chứng · `coverage` trung thực · tiếng Việt + nguồn VN | Brand listening toàn cầu (YouNet/Brandwatch đã chiếm), dashboard PR |
| **Lens (02)** | Gộp người/tổ chức, chấm điểm | **`confidence` + `expires_at`** (0/13 đối thủ có) · lý do **đọc được bằng máy** · `supply_side_probability` (lọc nhà cung cấp đội lốt) · xác minh lời tuyên bố | Danh bạ email/SĐT (13/13 đối thủ thuê/sở hữu; ta cấm) |
| **Pipeline (03)** | NBA, soạn lời, notification | **Người dùng bấm gửi + không cần quyền ghi** · trần **cấp cộng đồng** (hiển thị) · **luật nơi đăng** (VN group/Zalo) · **vòng học outcome trước CRM** | CRM thay thế, gửi hàng loạt, chuỗi follow-up tự động |
| **Nền tảng** | Akamai-like: crawl, dedupe, lưu trữ | **Bản đồ quyền**: `ai_training_allowed` theo nguồn · trần **số bản ghi** · sống sót khi mất nguồn · trang "nguồn dữ liệu" công khai | Tự xây crawler làm moat (Apify $5–10/1.000 lead) |

---

## 6. Kinh tế hai chiều — ai trả, bao nhiêu, khi nào

| Nguồn thu | Đơn vị | Giá neo (từ khảo sát) | Khi nào | Ghi chú |
|---|---|---|---|---|
| Seller — quyết định/ngày | quyết định | $0,088/quyết định (chưa gồm dữ liệu) · AiSDR $1,50/người · 11x $36k/năm | GĐ3 | Định giá theo VND: 990k / 2.490k / 5.900k |
| Seller — theo dõi nhu cầu công bố (C) | gói thầu/RFP | chưa có đối thủ trực tiếp; dịch vụ VN 1–3M₫/dự án, 5k₫/sản phẩm | **Ngay** | Đây là chỗ có thể thu tiền **trước** khi có cấu trúc đầy đủ |
| Báo cáo một lần | báo cáo | Brand24 Insights $3.000–5.000 (quốc tế); VN 990k–2.490k₫ | GĐ2 | Cửa vào tự nhiên, không cần subscription |
| Buyer — scouting (D) | seat/kỳ | Crunchbase/PitchBook/Dealroom: enterprise | GĐ3+ | Chậm, cần trust |
| Done-for-you | dự án | 1–3M₫/dự án VN; $5–10k/tháng agency quốc tế | Ngay | **Bằng chứng WTP mạnh nhất** — nhưng đừng biến thành mô hình chính |

**Cảnh báo số học:** nếu một "quyết định" cần ~350 bình luận để tìm ra (ngân sách $0,71/ngày ở beta), chi phí dữ liệu/quyết định ≈ **$0,50–0,70** — cao hơn nhiều so với con số $0,088. Phải đo ở Cổng 0 trước khi cam kết giá.

---

## 7. Tiêu chí dừng (kill criteria) — đặt trước để không tự lừa mình

| # | Tiêu chí | Ngưỡng dừng/đổi hướng |
|---|---|---|
| 1 | Ledger nhu cầu công bố có đủ mật độ để dùng hằng ngày? | < 20 nhu cầu/ngày/ngách trong 60 ngày → C không đứng được một mình |
| 2 | Chi phí mỗi quyết định (gồm dữ liệu) | > $0,50 → phải cắt nguồn grey hoặc đổi đơn vị bán |
| 3 | Sống sót mất nguồn | Tắt Facebook → hàng đợi trống → **không được ra mắt** |
| 4 | WTP của seller VN | < 2,69M₫/tháng ở 10 design partner → trần giá thật thấp hơn giả thuyết |
| 5 | Chất lượng tiếng Việt so với TDS | Không hơn được ở 10 từ khoá test → moat ngôn ngữ không tồn tại |
| 6 | Vòng học có thật | Sau 90 ngày có outcome: weight đổi được thứ hạng? Không → chỉ là prior, không được bán là "học" |

---

## 8. 90 ngày tới — năm việc, theo thứ tự

1. **Xây ledger nhu cầu công bố (C) ở mức thử.** Adapter `muasamcong` + 2 portal RFP quốc tế; đo mật độ, phân loại ngành; chạy luật. Đây là việc vừa hợp pháp nhất vừa chưa ai làm tốt.
2. **Đo chi phí thật cho mỗi quyết định.** Spike 1 tuần với Apify: 1 ngách, 20 nhóm FB, TikTok, YouTube; tính USD/quyết định gồm mọi phí.
3. **Sửa tài liệu cho đúng sự thật** (không rút hướng): thêm TDS/D2/Base vào bảng đối thủ; đổi câu định vị thành "trước CRM"; `ai_training_allowed`; trần số bản ghi; định giá VND.
4. **Ship `confidence` + `expires_at`** — rẻ nhất, 0/13 đối thủ có, tạo cảm giác chuyên nghiệp ngay.
5. **Test 10 từ khoá tiếng Việt** trên TDS/Awario/Syften để định lượng moat ngôn ngữ thay vì tin vào tuyên bố.

---

## 9. Điều tôi không kiểm chứng được

1. **FalcoScan, StartupRadar, AIIStack, OpenPitch, MRRScout**: không xác minh được giá/tính năng (web search không khả dụng lúc phân tích). Mọi nhận định về chúng dựa trên mô tả của anh.
2. **Chưa có bằng chứng ai trả tiền cho "hai chiều"** ở bất kỳ thị trường nào; mọi mô hình hai chiều thành công gần nhất (G2, Capterra, Clutch) đều **bắt đầu một chiều**.
3. **Giá quote-only** (6sense, ZoomInfo, Demandbase, YouNet, vnSocial) chưa kiểm.
4. **Không có số liệu người mua thật** ở bất kỳ player nào — kể cả TDS. Tất cả là giá người bán đặt.
