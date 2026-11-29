# Revenue intelligence & vòng học: kiểm chứng giả thuyết "khoảng trống ở giữa"

**Ngày:** 29/11/2026 · **Người thực hiện:** phân tích chiến lược (nhánh `revenue-intel`)
**Phạm vi:** 18 sản phẩm/danh mục = 13 sản phẩm trong nhóm được giao + 4 sản phẩm tự nhận "closed-loop"/attribution + 1 mốc thị trường Việt Nam. Mỹ/EU là chính; VN chỉ kiểm một mốc.
**Câu hỏi trung tâm:** RIGHTLY nói *"không ai nối được vòng: tín hiệu → quyết định → hành động → outcome thật → học lại để lần sau chọn đúng hơn"*. Điều này có đúng trên thị trường ngày 29/11/2026?

**Phương pháp và quy ước bằng chứng** — mỗi khẳng định về giá/tính năng được gắn nhãn:

| Nhãn | Nghĩa |
|---|---|
| **[CHÍNH THỨC]** | Đọc trực tiếp trang/tài liệu của nhà cung cấp (trang sản phẩm, help center, thông cáo báo chí, hồ sơ SEC), có ngày cập nhật |
| **[TT-3]** | Nguồn thứ ba độc lập có ngày (review site, blog phân tích giá, dữ liệu Vendr) — **không phải** lời nhà cung cấp |
| **[MARKETING]** | Câu chữ của nhà cung cấp nhưng **không** có tài liệu cơ chế kèm theo; coi là tuyên bố, không phải bằng chứng tính năng |
| **[CHƯA KIỂM CHỨNG]** | Không mở được trang, không có nguồn, hoặc chỉ có lời kể |

Nguyên tắc: **doanh thu/giá chỉ nêu khi đọc được**; chỗ không công khai thì ghi "không công khai" thay vì đoán. Mọi URL truy cập ngày **29/11/2026**.

---

## 1. Kết luận về giả thuyết (đúng/sai/một phần + 10 dòng)

> **KẾT LUẬN: ĐÚNG MỘT PHẦN — và phần sai là phần nguy hiểm nhất cho định vị.**
>
> Giả thuyết đúng ở **hình dạng** của thị trường (công cụ tìm khách dừng ở tín hiệu/nháp; công cụ revenue intelligence mạnh ở đo, yếu ở hành động), nhưng **sai ở mức tuyệt đối "không ai"**: đến Q4/2026, ít nhất ba nhóm đã nối được *một phần* vòng, có tài liệu cơ chế, không chỉ dashboard. Cái chưa ai làm được — và là cửa thật của RIGHTLY — là nối vòng **ở tầng tín hiệu công khai trước CRM, cho người bán không có CRM, ở tiếng Việt**.

**10 dòng (kết luận trước, bằng chứng sau):**

1. **Sai ở vế "revenue intelligence không sinh hành động".** Clari + Salesloft (sáp nhập 12/2025, một thương hiệu từ 2/9/2026) đã nối forecast/deal insight → task + email AI ngay trong workflow (14/4/2026); Terret Nexus (15/7/2026) tự nhận "answer-to-action"; Gong Engage có AI Composer/AI Tasker; HubSpot Breeze và Salesforce Agentforce bán agent *tự làm* chứ không bán dashboard. [CHÍNH THỨC]
2. **Đúng ở vế "công cụ tìm khách dừng ở tín hiệu/nháp".** Octolens/Kite và nhóm SMB $14–99 trong Phụ lục A.1 của `PRD-PIPELINE.md` vẫn dừng ở phát hiện + nháp; không có sản phẩm nào trong nhóm này có vòng outcome → chấm lại.
3. **Nửa đúng ở vế "không ai học lại từ outcome".** Gong **công bố cơ chế** học từ outcome: base model huấn luyện trên vòng đời deal thắng/thua của *nhiều khách hàng*, rồi tinh chỉnh trên 2 năm deal đã đóng của từng khách, trọng số cập nhật **hằng ngày** theo "objective deal outcome data" (help.gong.io, 25/2/2026). Đây đúng là kiến trúc "prior chung × delta tenant" mà `KIEN-TRUC-PIPELINE.md` §4 mô tả — chỉ khác miền áp dụng. [CHÍNH THỨC]
4. **6sense cũng đã nối outcome → targeting**: model dự đoán "ai sắp mua, khi nào, nhắm ai" được huấn luyện trên **lịch sử CRM/MAP của chính khách** + mạng tín hiệu Signalverse. Tức vòng học ở tầng *chọn tài khoản* đã tồn tại — nhưng **bắt buộc có CRM lịch sử**. [CHÍNH THỨC, đọc qua cache tìm kiếm]
5. **HubSpot và Salesforce đều có vòng outcome → điểm**: AI lead-scoring của HubSpot suy ra luật điểm từ tỷ lệ chuyển đổi 90 ngày gần nhất kèm "confidence level" (KB 14/8/2026); Einstein Lead Scoring xây model riêng cho từng khách từ dữ liệu bán hàng lịch sử (datasheet chính thức). Cả hai **không** nối vòng đó vào agent soạn lời/đề xuất. [CHÍNH THỨC]
6. **Chưa ai công khai nối trọn 5 mắt xích cho tín hiệu công khai trước CRM.** Không sản phẩm nào trong danh sách nhận *tín hiệu công khai (group, diễn đàn, video, tuyển dụng, đấu thầu)* làm điểm vào, rồi tự ghi outcome ngoài CRM, rồi học lại để chọn người/kiểu mở lời. Đây là khoảng trống thật — nhưng hẹp hơn câu "không ai nối được vòng".
7. **Rủi ro lớn nhất không phải "không có đối thủ" mà là "đối thủ có CRM".** 2026 là năm consolidation: Salesforce mua Qualified (đóng 1/4/2026), Zoom mua Common Room (2/7/2026), Clari + Salesloft hợp nhất, People.ai đổi thành Backstory, BoostUp thành Terret, Drift bị công bố khai tử (3/2026). Các nền tảng đang hút tầng hành động về mình — và chúng có dữ liệu outcome miễn phí nhờ là hệ thống ghi nhận. [CHÍNH THỨC]
8. **Gartner đã đặt tên cho "khoảng giữa" là một category**: *Magic Quadrant for Revenue Action Orchestration* (13/10/2026, 13 vendor, 4 Leader) — định nghĩa "RAO serves as the primary system of seller action". Thị trường đã công nhận khoảng giữa; RIGHTLY không còn là người đầu tiên *phát hiện* nó, chỉ có thể là người đầu tiên *làm nó cho phân khúc chưa có CRM*. [CHÍNH THỨC]
9. **Bằng chứng nhu cầu vẫn đứng về phía RIGHTLY**: theo khảo sát của Salesloft (9/2026), 100% lãnh đạo doanh thu dùng AI ở đâu đó trong quy trình, nhưng **chỉ 20,6% (Mỹ) / 28,3% (Anh)** nói triển khai đã tạo outcome đo được. Khoảng cách "dùng AI" ↔ "ra kết quả" là thật. [CHÍNH THỨC — báo cáo do vendor tự công bố, cần đọc như marketing có số]
10. **Hệ quả chiến lược:** RIGHTLY nên **bỏ câu "không ai nối được vòng"** khỏi mọi tài liệu bán hàng. Thay bằng câu kiểm chứng được: *"Các vòng học đang tồn tại đều bắt đầu từ CRM và kết thúc ở dự báo. Chúng tôi đóng vòng ở nơi chưa có CRM: tín hiệu công khai → quyết định → hành động → phản hồi thật → chọn lại."* Vế sau đúng, bảo vệ được, và không bị một khách đang dùng Gong/Salesloft bắt lỗi.

**Vì sao "đúng một phần" là kết luận đúng, không phải né tránh:** có ba mệnh đề riêng trong một câu. Mệnh đề nào đúng/sai phải tách:
- *"Công cụ tìm khách dừng ở tín hiệu/nháp"* → **đúng** (nhóm discovery).
- *"Công cụ revenue intelligence đo được nhưng không sinh hành động"* → **sai** (tính đến 2026).
- *"Không ai nối outcome → học lại để chọn đúng hơn"* → **sai ở tầng deal forecasting/targeting có CRM, đúng ở tầng quyết định tiếp cận từ tín hiệu công khai**. Ghép ba mệnh đề thành một câu tuyệt đối là chỗ giả thuyết tự làm yếu mình.

---

## 2. Bảng tổng quan

> Giá: **"Không công khai"** = trang giá chỉ có form "Talk to Sales"/báo giá theo yêu cầu, không có bảng giá công bố. Số trong ngoặc là nguồn thứ ba, ghi rõ ngày. Trạng thái 2026 phản ánh các thương vụ M&A đã kiểm chứng.

| # | Sản phẩm | Làm gì · phục vụ ai | Giá (29/11/2026) | Điểm vào dữ liệu | Vòng học (kết luận ngắn) | Trạng thái 2026 |
|---|---|---|---|---|---|---|
| 1 | **Gong** (Revenue AI) | Hội thoại + deal + forecast + engagement cho đội sales B2B từ trung đến lớn | Không công khai (per-user + platform fee; [TT-3] $108–250/user/tháng, 2/2026) | Cuộc gọi/email/meeting + CRM | **Có, hẹp**: outcome thắng/thua → điểm khả năng thắng deal, cập nhật hằng ngày. Không nối vào chọn người/soạn lời | Độc lập, Leader MQ RAO 2026 |
| 2 | **Clari** (Clari Forecast/Inspect/Copilot) | Forecast, pipeline inspection, conversation intelligence cho RevOps Fortune 500 | Không công khai; [TT-3] core ~$100–125/user/tháng, full stack >$200 | CRM + cuộc gọi | Chủ yếu **dự báo/giám sát**; học từ outcome không có tài liệu cơ chế | **Đã sáp nhập vào Salesloft** (12/2025); site cũ redirect 15/9/2026 |
| 3 | **Salesloft** (Cadence, Rhythm, Signals, CI) | Engagement + ưu tiên tín hiệu + forecast + thực thi cho đội sales | Không công khai (trang giá redirect "Talk to Sales", 29/11/2026) | 32 nguồn tín hiệu + CRM + cuộc gọi | **Nối gần nhất**: forecast insight → task/email; có tuyên bố "actions feed back into improving forecast accuracy"; chưa có tài liệu model học từ outcome tiếp cận | Một thương hiệu với Clari từ 2/9/2026; 4.000+ tổ chức |
| 4 | **Chorus** (ZoomInfo) | Conversation intelligence trong bộ ZoomInfo | Không công khai, thường bundle; [TT-3] ~$500–1.200/seat/năm (3/2026) | Cuộc gọi + dữ liệu ZoomInfo | **Báo cáo/coaching**, không có vòng học công khai | Một module của ZoomInfo từ 2021 |
| 5 | **People.ai → Backstory** | "Revenue answers": tự bắt tín hiệu email/call/meeting/CRM/intent/news, trả lời câu hỏi deal, deal risk | Không công khai (trang pricing là form) | Email/calendar/call + CRM + intent | **Outcome → insight/coaching** ("coaching built on your won deals"); không có vòng targeting công khai | Đổi tên 15/4/2026; Challenger MQ RAO 2026 |
| 6 | **BoostUp → Terret** | Forecast + pipeline + conversation intelligence + "Nexus" answer-to-action | Không công khai; POC 48 giờ | CRM/email/call/warehouse | **Tuyên bố mạnh, cơ chế chưa công khai**: "closes the loop between analysis and execution" (15/7/2026) | Rebrand 2025; Nexus GA 15/7/2026 |
| 7 | **Qualified** (Piper) | AI SDR inbound: chat/email/meeting, agentic nurture | Không công khai (3 gói, không số); [TT-3] median ACV ~$61k, TCO năm 1 $95–165k | Website/email + CRM (bắt buộc Salesforce) | **Signal → action → outcome (meeting)**; học từ outcome: chưa có tài liệu | **Salesforce mua lại, đóng 1/4/2026** |
| 8 | **Drift** | Conversational marketing | — | Website chat | Không | **Công bố sunset 3/2026**, chuyển khách sang 1mind |
| 9 | **6sense** | ABM/ABX + dự đoán buying stage + intent + quảng cáo | Không công khai; [TT-3] nền $60–100k/năm, mid-market $120–200k | Signalverse (1.000 tỷ tín hiệu/ngày) + CRM/MAP/intent | **Có, ở tầng tài khoản**: model dự đoán dùng lịch sử CRM của khách + prior chung | Độc lập, Leader ABM 6 năm |
| 10 | **Demandbase** | ABM/ABX + intent + quảng cáo + sales intelligence | Không công khai (platform fee + per-user, xác nhận trên trang giá) | Intent + CRM + web | **Ưu tiên/đo**, chưa có tài liệu học từ outcome | Độc lập; có agent marketing "Mojo" |
| 11 | **ZoomInfo Copilot** | Ưu tiên tài khoản, intent, talking points, workflow | Không công khai; [TT-3] Vendr median $33,5k/năm (2/2026); list $5k–21k | Mạng dữ liệu ZoomInfo + intent + CRM | **Fit score + intent**, không có vòng học outcome công khai | Mua Common Room (2/7/2026) |
| 12 | **HubSpot Breeze** | Agent prospecting/customer + copilot + AI scoring trong CRM | **Công khai theo outcome**: $1,00/lead được đề xuất; $0,50/cuộc hội thoại được xử lý (từ 14/4/2026) + credit | CRM + web + audience | **Hai nửa rời nhau**: AI lead-scoring học từ chuyển đổi 90 ngày; Prospecting Agent hành động nhưng không có tài liệu học từ outcome | Công khai giá agent theo kết quả |
| 13 | **Salesforce Agentforce / Einstein** | Nền tảng agent + AI dự đoán trong CRM | **Công bố credit** (số đọc qua [TT-3]): $500/100k credit; 20 credit ($0,10)/action; add-on $125/user | CRM + web + Data Cloud | **Einstein**: model riêng từng khách từ dữ liệu lịch sử; **Agentforce**: hành động. Chưa có tài liệu nối thành vòng | Mua Qualified; platform play |
| 14 | **Aviso** | Forecast + deal inspection + relationship graph + agent studio | Không công khai | CRM + email/call | **Tự nhận self-improving** (blog 8/2025; bài 5/2026 nói "mọi deal đóng/mất chảy ngược vào hệ thống") — không có tài liệu cơ chế | Có tên trong MQ RAO 2026 |
| 15 | **HockeyStack** | Attribution + account intelligence + "Odin" AI analyst | Không công khai (trang giá = form, 29/11/2026) | CRM + web + ads + warehouse | **Báo cáo/attribution**, không có vòng học | Độc lập |
| 16 | **Dreamdata** | "Agentic B2B attribution" | Free; [TT-3] Team ~$999/tháng, Business ~$1.999–2.499/tháng (7/2026) | CRM + web + ads | **Attribution/reporting** — báo cáo, không phải học | Độc lập |
| 17 | **Common Room → Zoom** | Buyer intelligence, enrichment, AI agent | Không công khai (theo Zoom) | Tín hiệu cộng đồng + CRM | Enrichment/activation; không có vòng học công khai | **Zoom mua 2/7/2026** |
| 18 | **MISA AMIS CRM** (mốc VN) | CRM + AI assistant AVA cho doanh nghiệp VN | **Công khai VND**: 55k/85k/120k/user/tháng (Starter/Standard/Enterprise) | CRM nội bộ, không thu tín hiệu công khai | **Không có vòng học**; AI là trợ lý phân tích/tóm tắt/sinh email | 350.000+ doanh nghiệp (tự công bố) |

**Đọc bảng này theo một câu:** cột "vòng học" có đúng 2 ô "có" (Gong, 6sense) và 1 ô "nối gần nhất" (Salesloft) — nhưng **tất cả** đều bắt đầu từ CRM/cuộc gọi, không từ tín hiệu công khai.

---

## 3. Phân tích từng sản phẩm

### 3.1. Gong — bằng chứng mạnh nhất rằng "vòng học" đã tồn tại (nhưng ở tầng dự báo deal)

**(a) Làm gì, phục vụ ai, giá.**
Gong bán "Revenue AI": conversation intelligence + deal management + forecast + engagement (Gong Engage). Khách: đội sales B2B từ trung đến lớn, 5.000+ khách hàng (thông cáo 16/10/2026). Giá **không công khai**: trang giá nói rõ mô hình "per-user license + platform fee", phần còn lại là form đề nghị báo giá. Nguồn thứ ba ước $108–250/user/tháng + platform fee $5k–50k/năm [TT-3, revenuegrid 2/2026] — **không dùng số này làm giá chính thức**.

**(b) Vòng học — có thật, có tài liệu.**
Tài liệu help center *"Under the hood of deal likelihood scores"* (cập nhật 25/2/2026, áp dụng cho Gong Forecast) mô tả 3 bước:
- **Bước 1 — base model:** "lab-trained on the complete life cycle and behavior of both won and lost deals, **across a large number of customers**"; học "billions of interactions".
- **Bước 2 — cá nhân hoá:** "looking **2 years back at all the deals closed in your company**" để học nhịp stage, mức hoạt động, thời điểm xuất hiện pricing/legal/procurement.
- **Bước 3 — chấm liên tục:** chạy cả hai model mỗi ngày; "our algorithms **tune the weighting daily based on objective deal outcome data**".

Đây là **học từ outcome thật** (thắng/thua), không phải dashboard. Nó khớp chính xác kiến trúc `prior chung (nhiều khách) × delta tenant (2 năm của khách) × co trọng số` trong `KIEN-TRUC-PIPELINE.md` §4 — chỉ khác nhãn: *deal won/lost* thay vì *reply/deal từ một action tiếp cận*.

**Giới hạn — và đây là chỗ RIGHTLY có cửa:** model này trả lời "deal này có thắng không", **không** trả lời "tuần này nên tiếp cận ai, bằng lời nào". Nó cần (i) CRM + (ii) cuộc gọi/email đã có, (iii) chu kỳ deal đủ dài để có nhãn. Ba điều kiện đó loại toàn bộ phân khúc người bán nhỏ chưa có pipeline.

**(c) Điểm vào:** cuộc gọi/email/meeting + CRM. Không có tín hiệu công khai trước liên hệ.

**(d) Bài học cho RIGHTLY.**
- **[PIP]** Đừng trình bày "prior chung × delta tenant" như phát minh. Nó là kiến trúc đã được công bố (Gong). Cách biện minh đúng: *"cùng kiến trúc, khác nhãn và khác điểm vào"*. Yêu cầu cụ thể: trong `PIP-021`, thêm một dòng "prior v0 seed từ đâu, version nào, N bằng bao nhiêu" và **hiển thị cho người dùng** (PIP-025).
- **[PIP]** Bắt chước cách Gong **công bố độ chính xác có phương pháp** (precision, test set, "no score is perfect") thay vì hứa "AI chính xác". RIGHTLY nên có một trang/khối "model card" nội bộ: prior version, N, precision trên holdout, ngày tái huấn luyện.
- **[LEN]** Gong tách rõ "tín hiệu hội thoại" (50%) và "hoạt động/lịch sử" (50%). Lens nên giữ trọng số hiển thị được giữa *nội dung nói gì* và *hành vi/ngữ cảnh*, thay vì một điểm đen. Gắn với `LEN-008` (lý do đọc được) và `LEN-014` (kết quả kỳ vọng).

**(e) URL:** https://help.gong.io/docs/explainer-under-the-hood-of-deal-likelihood-scores · https://www.gong.io/pricing · https://www.gong.io/platform/sales-engagement-software · https://www.gong.io/platform/revenue-forecasting-software · https://www.gong.io/press/gong-named-a-leader-in-2026-gartner-magic-quadrant-for-revenue-action-orchestration-for-second-consecutive-year — truy cập 29/11/2026.

---

### 3.2. Clari — "đo rất giỏi, hành động vừa phải", nay đã về Salesloft

**(a)** Clari là nền tảng revenue orchestration cho RevOps/CFO: forecast, inspect deal, Copilot (conversation intelligence), Groove (engagement), RevDB. Khách Fortune 500. Giá **không công khai**: `clari.com/pricing` hiện **redirect sang salesloft.com** (quan sát 29/11/2026). Trang cũ có banner "This page will redirect on 9/15/26". [TT-3] core ~$100–125/user/tháng, Copilot +$60–110, Groove +$50–80, full stack thường >$200 (toolchase, 8/2026).

**(b) Vòng học:** không tìm thấy tài liệu cơ chế nào cho "outcome → chấm lại". Clari mạnh ở **dự báo** (mô hình trên CRM + hoạt động) và **inspection** (cảnh báo deal trượt), tức *báo cáo có phán đoán*, không phải *học từ kết quả để chọn lại*. Sau sáp nhập, phần "action" được chuyển sang Salesloft (xem 3.3).

**(c)** CRM (bắt buộc) + cuộc gọi/email.

**(d) Bài học:** **[PIP]** Clari là ví dụ cho luận điểm "forecast hay ≠ vòng học". RIGHTLY không nên đi vào cuộc đua forecast — đó là cuộc chơi cần dữ liệu CRM 2 năm. Yêu cầu: giữ Pipeline ở "quyết định tuần này", không thêm màn hình dự báo doanh thu (đã đúng trong §12 ngoài phạm vi). **[RAD]** Ngược lại, Radar có thể học từ Clari cách đóng gói *"vì sao con số này đổi"* thành 1 câu — nhưng không copy dashboard.

**(e)** https://www.clari.com/pricing/ (redirect) · https://prod.clari.com/press/clari-salesloft-appoints-cro-and-cto/ · https://toolchase.com/tool/clari/ — 29/11/2026.

---

### 3.3. Salesloft (+ Clari) — ứng viên số 1 cho "đã nối gần đủ vòng", nhưng bằng CRM và cho enterprise

**(a)** Salesloft bán revenue orchestration: Cadence (engagement), Rhythm (hàng đợi ưu tiên theo tín hiệu), Signals (32 nguồn tín hiệu), Conversation Intelligence, Clari Forecast, Deals, Inspect. Khách: 4.000+ tổ chức (Adobe, 3M, IBM, Zoom — tự công bố). Giá **không công khai**: `salesloft.com/pricing` redirect sang trang "Talk to Sales" (quan sát 29/11/2026); [TT-3] theaiagentindex kiểm 28/10/2026 xác nhận "no published pricing of any kind".

**(b) Vòng học — tuyên bố rõ, cơ chế chỉ một phần.**
- Thông cáo **14/4/2026**: nối Clari forecast/inspect → Salesloft task + "AI follow-up emails" ngay trong workflow; thêm MCP Server cho AI ngoài. Câu quan trọng: *"those actions **feed back into improving forecast accuracy over time**"* — tức có vòng phản hồi, nhưng **đích học là độ chính xác dự báo**, không phải chọn người/soạn lời.
- Thông cáo **2/9/2026**: "Predictive Revenue System, connecting signals from across the revenue ecosystem with the actions that drive outcomes" — [MARKETING] ở tầng "học lại"; không có tài liệu model/feature mô tả cơ chế.
- Báo cáo benchmark 2026 của họ (cùng ngày): chỉ **20,6%** lãnh đạo Mỹ nói AI đã tạo outcome đo được trong production — chính vendor thừa nhận khoảng cách triển khai.

**(c)** 32 nguồn tín hiệu (6sense, Aircall, Apollo, Calendly, Chili Piper, Clearbit…), CRM, cuộc gọi. Vẫn là tín hiệu **trong hệ sinh thái khách**, không phải hội thoại công khai.

**(d) Bài học:** **[PIP]** Đây là đối thủ "đúng hướng" nhất và là lý do phải sửa câu định vị: họ đã bán "signals → prioritized action". RIGHTLY chỉ thắng nếu khác **điểm vào** (công khai, trước CRM) và **người mua** (SMB tự phục vụ). Yêu cầu cụ thể: trong mọi tài liệu Pipeline, cấm câu "không ai nối được vòng"; thay bằng bảng "họ nối ở đâu, chúng tôi nối ở đâu" (dùng §4 của file này). **[PIP]** Bắt chước mô hình MCP server: mở API để agent ngoài đọc quyết định — chi phí thấp, tăng khả năng được chọn làm "nguồn sự thật".

**(e)** https://www.salesloft.com/company/newsroom/clari-salesloft-forecasting-execution-mcp-server · https://www.salesloft.com/company/newsroom/salesloft-unveils-unified-brand-identity · https://www.salesloft.com/signals · https://www.salesloft.com/platform/sales-workflow-software · https://theaiagentindex.com/agents/salesloft — 29/11/2026.

---

### 3.4. Chorus (ZoomInfo) — conversation intelligence đã thành module, không phải vòng học

**(a)** Chorus là conversation intelligence (ghi âm, phân tích cuộc gọi, coaching) nằm trong bộ ZoomInfo từ 2021. Khách: đội sales dùng ZoomInfo. Giá **không công khai**, thường bundle với gói dữ liệu ZoomInfo; [TT-3] standalone ~$500–1.200/seat/năm (saasbluebook 11/3/2026; leadhaste 9/5/2026 cũng xác nhận quote-only).

**(b) Vòng học: không có bằng chứng.** Chorus chấm điểm/scorecard cuộc gọi, gắn với deal trong CRM — nhưng không có tài liệu nào cho thấy outcome quay lại cập nhật việc chọn người/soạn lời. Đây là **báo cáo + coaching**, đúng loại "dashboard báo cáo, không phải học".

**(c)** Cuộc gọi + dữ liệu ZoomInfo + CRM.

**(d) Bài học:** **[RAD]/[LEN]** Một module hội thoại không tự tạo vòng học; giá trị nằm ở việc nối nó với quyết định. RIGHTLY không có cuộc gọi — nhưng có *hội thoại công khai*, tương đương về vai trò "ngữ cảnh". Yêu cầu: Lens phải lưu **trích nguyên văn** (đã có `LEN-016`) và dùng nó làm biến học, không chỉ hiển thị.

**(e)** https://www.saasbluebook.com/tools/chorus/ · https://www.spotsaas.com/blog/gong-vs-chorus — 29/11/2026.

---

### 3.5. People.ai → Backstory — "revenue answers", học từ deal đã thắng để coach

**(a)** Backstory (tên mới từ **15/4/2026**) tự bắt tín hiệu từ email, cuộc gọi, meeting, CRM, intent, news rồi trả lời câu hỏi về deal (deal risk, stakeholder, account strategy). Khách: sales leader/RevOps enterprise. Giá **không công khai** (trang pricing là form). Challenger trong MQ RAO 2026 [CHÍNH THỨC].

**(b) Vòng học:** có dấu hiệu ở tầng coaching: "Sales Coaching **Built on Your Won Deals**" (menu sản phẩm) — tức lấy deal thắng làm chuẩn để so sánh hành vi. Nhưng không có tài liệu mô tả vòng outcome → chấm lại việc chọn tài khoản/soạn lời. Chủ yếu là **phán đoán + giải thích**, đúng chỗ mạnh của họ ("what's the backstory on this deal").

**(c)** Email/calendar/call + CRM + intent. Không có tín hiệu công khai.

**(d) Bài học:** **[PIP]** "Coaching built on won deals" là cách bán vòng học **mà không cần thừa nhận là ML**: chỉ cần so sánh với mẫu thắng. RIGHTLY có thể làm bản nhẹ: "kiểu mở lời của các action đã có phản hồi ở nhóm này" (PIP-025) — minh bạch, không cần model phức tạp. **[LEN]** Câu hỏi "vì sao deal này yếu" đáng copy về mặt UX: mỗi quyết định phải trả lời được "vì sao" bằng 1 câu, không phải 5 chỉ số.

**(e)** https://www.backstory.ai/newsroom/people-ai-becomes-backstory-redefining-how-revenue-teams-get-answers-about-their-deals · https://www.backstory.ai/pricing · https://www.backstory.ai/ — 29/11/2026.

---

### 3.6. BoostUp → Terret — "answer-to-action", tuyên bố mạnh nhất, bằng chứng mỏng nhất

**(a)** Terret (trước là BoostUp) bán forecast + pipeline + conversation intelligence + **Nexus** (GA 15/7/2026) tự nhận là "answer-to-action engine". Khách enterprise (Cloudflare, Mistral, Teradata — tự công bố). Giá **không công khai**; POC 48 giờ qua form.

**(b) Vòng học:** thông cáo có câu *"the only platform that **closes the loop between analysis and execution**"* và mô tả 3 lớp (Revenue Graph → AI Architects → AI Agents) với "updates pushed to the field in real time". Đây là **[MARKETING]**: không có tài liệu mô tả outcome được ghi thế nào, model cập nhật khi nào, prior lấy từ đâu. Cần phân biệt rõ: *đóng vòng analysis→action* (có sản phẩm) ≠ *đóng vòng outcome→học* (chưa có bằng chứng).

**(c)** CRM + email + call + warehouse. Lại là dữ liệu hệ thống ghi nhận.

**(d) Bài học:** **[PIP]** Đây là bài học ngược: **đừng** dùng ngôn ngữ "closed loop" mà không có model card — chính người mua enterprise đã quen bóc lời hứa này. RIGHTLY nên có 1 trang "vòng học của chúng tôi hoạt động thế nào" với sơ đồ + điều kiện + ngưỡng, thay vì slogan. **[PIP]** Ý tưởng "AI Architects cấu hình hệ thống rồi đẩy xuống field" đáng copy ở mức nhẹ: Pipeline có thể tự cập nhật *thứ tự hàng đợi* theo prior mà không cần người dùng chỉnh tay — nhưng phải hiện "vì sao thứ tự đổi".

**(e)** https://www.terret.ai/resources/nexus · https://terret.ai/ — 29/11/2026.

---

### 3.7. Qualified (Piper) — tín hiệu website → hành động → meeting, nay thuộc Salesforce

**(a)** Qualified bán AI SDR inbound: Piper chat trên website, email, đặt meeting, nurture, PLG. Khách: đội marketing/sales B2B có traffic inbound. Giá **không công khai**, 3 gói không số; [TT-3] median ACV ~$61k, TCO năm 1 $95–165k, **bắt buộc Salesforce** (naoma 25/6/2026; qualifyloop 28/9/2026). **Salesforce mua lại, đóng 1/4/2026** (thông cáo Qualified + hồ sơ SEC ngày 1/4/2026).

**(b) Vòng học:** vòng *signal → action → outcome* rõ (visitor → chat → meeting), và đây là vòng **ngắn nhất** trong nhóm. Nhưng "học lại" không có tài liệu: không có mô tả model dùng outcome (meeting đặt được) để chọn cách tiếp cận lần sau. Có thể có trong sản phẩm; công khai thì không. → **[CHƯA KIỂM CHỨNG]**.

**(c)** Website/email + CRM Salesforce. Không có tín hiệu công khai.

**(d) Bài học:** **[PIP]** Qualified chứng minh một điều quan trọng: **vòng ngắn thắng vòng dài**. Meeting là outcome gần, đo trong ngày; deal won là outcome xa, đo trong quý. RIGHTLY nên chọn nhãn gần nhất có thể ("có phản hồi trong 14 ngày", `PRD-PIPELINE.md` §5.1) và coi đó là lợi thế tốc độ học, không phải nhược điểm. **[PIP]** Giá theo outcome (kiểu HubSpot) khả thi hơn với vòng ngắn.

**(e)** https://www.qualified.com/newsroom/salesforce-signs-definitive-agreement-to-acquire-qualified · https://qualifyloop.com/blog/qualified-pricing/ · https://naoma.ai/ky/blog/naoma-vs-qualified — 29/11/2026.

---

### 3.8. Drift — bài học về cái chết của "chatbot không có vòng"

**(a)** Drift là conversational marketing (chat website → đặt meeting). Không còn bán độc lập: **công bố sunset 3/2026**, Clari + Salesloft chọn 1mind làm đối tác chuyển tiếp (thông cáo/industry news 25/3/2026).

**(b) Vòng học:** không có; sản phẩm dừng ở "bắt khách inbound + đặt lịch". Đây là bằng chứng mạnh cho giả thuyết ở **nửa đầu**: công cụ chỉ làm một mắt xích (chat) đã bị hút vào nền tảng hoặc chết.

**(c)** Website chat + CRM.

**(d) Bài học:** **[PIP]** Một tính năng đơn lẻ (chat/soạn nháp/báo tín hiệu) không đủ sống — thị trường 2026 đã chứng minh. RIGHTLY phải giữ **vòng đầy đủ ở tầng quyết định**, không bán "AI trả lời bình luận" như một feature rời. **[RAD]** Radar miễn phí là phễu; nếu Radar chỉ là "feed tin" thì nó cũng là Drift của tầng tín hiệu.

**(e)** https://www.demandgenreport.com/industry-news/news-brief/clari-salesloft-1mind-partner-to-advance-revenue-orchestration/52221 — 29/11/2026.

---

### 3.9. 6sense — bằng chứng rõ nhất rằng "outcome → targeting" đã có, nhưng cần CRM lịch sử

**(a)** 6sense bán ABM/ABX: dự đoán buying stage, intent, deanonymize, quảng cáo, personalization. Khách: enterprise B2B marketing/sales. Giá **không công khai** (quote-only, trả năm); [TT-3] nền $60–100k/năm cho 5–10k account, mid-market tổng $120–200k (Vendr); theaiagentindex kiểm 24/10/2026 xác nhận "quote-only across every module".

**(b) Vòng học — có, ở tầng tài khoản, có mô tả cơ chế.**
Trang *Predictive Analytics* (đọc qua cache tìm kiếm 24/8/2026; trang gốc chặn 403): *"Our Predictive Models interpret buying signals across the Signalverse and **analyze your historical CRM, MAP, first-party, and third-party intent data to identify repeatable patterns that predict: which accounts are most likely to buy, when to engage them, who to target**."* Tức: nhãn = lịch sử CRM (đã mua/chưa mua), đặc trưng = tín hiệu; model học lại theo từng khách. Đây là **outcome → targeting** thật, không phải dashboard.
Nhưng: (i) cần CRM/MAP lịch sử — doanh nghiệp mới hoặc SMB không có; (ii) dừng ở "ai/khi nào", không soạn lời; (iii) prior chung đến từ mạng intent + "13+ năm dữ liệu mua" (theaiagentindex 24/10/2026), không phải prior về *hành vi tiếp cận*.

**(c)** Signalverse (tự công bố "hơn 1.000 tỷ tín hiệu/ngày") + CRM/MAP + first/third-party intent + web.

**(d) Bài học:** **[PIP]** 6sense là mô hình cold-start đáng copy nhất: **prior chung từ mạng dữ liệu + model riêng từ lịch sử khách**. Với RIGHTLY, "mạng dữ liệu" tương đương là **kho tín hiệu công khai dùng chung giữa các workspace** — nhưng nhãn phải là *phản hồi*, không phải *mua*. Yêu cầu: `PIP-021` nên tách rõ 2 tầng: prior hành vi (từ mạng dữ liệu RIGHTLY) và delta tenant (từ outcome của khách) — đừng trộn. **[LEN]** Hiển thị "buying stage"-like cho người: *đang tìm giải pháp / đang so sánh / đang hỏi giá* — Radar đã có taxonomy này (§9), hãy dùng nó làm biến phân khúc học thay vì chỉ hiển thị.

**(e)** https://6sense.com/platform/predictive-analytics/ (403 khi truy cập trực tiếp; đọc qua cache) · https://theaiagentindex.com/agents/sixsense · https://www.vendr.com/marketplace/6sense — 29/11/2026.

---

### 3.10. Demandbase — ABM đầy đủ, nhưng "học lại" không được công bố

**(a)** Demandbase bán account-based GTM: identify/prioritize account, advertising, sales intelligence, data, "Demandbase AI". Khách enterprise B2B. Giá **không công khai**; trang giá xác nhận mô hình **platform fee + flat fee per user**, không tách bán lẻ marketing/sales.

**(b) Vòng học:** "Demandbase AI: turn pipeline goals into action by prioritizing and improving performance" — [MARKETING]. Không có tài liệu cơ chế outcome→model. Có đo lường/attribution, không có học công khai.

**(c)** Intent + CRM + web + quảng cáo.

**(d) Bài học:** **[PIP]** Demandbase cho thấy mô hình giá "platform fee + per user" là chuẩn enterprise; RIGHTLY đi ngược (per decision/ngày, $79–399) — đúng cho SMB, nhưng phải chuẩn bị câu trả lời khi khách lớn hỏi "có SLA/seat không". Yêu cầu: giữ bảng giá §9 như giả thuyết, không hứa enterprise.

**(e)** https://www.demandbase.com/pricing/ · https://www.demandbase.com/ai/ — 29/11/2026.

---

### 3.11. ZoomInfo Copilot — dữ liệu mạng lưới khổng lồ, nhưng "học" chỉ ở mức fit score

**(a)** ZoomInfo bán dữ liệu B2B + Copilot (ưu tiên tài khoản, intent, talking points, workflow). Khách: sales/marketing B2B. Giá **không công khai** (trang giá không mở được 29/11/2026; [TT-3] xác nhận quote-only, Vendr median $33,5k/năm với 1.577 giao dịch, list $5k–21k/năm tùy gói Copilot Advanced/Enterprise, 2–10/2026).

**(b) Vòng học:** có "Account Fit Score" (fit ≠ outcome), buyer intent từ mạng dữ liệu, website visitor, champion tracking, job posting changes, workflow tự động. Không có tài liệu nào nói outcome (thắng/thua, phản hồi) cập nhật model chọn tài khoản. → **ưu tiên + báo cáo, chưa thấy học**.

**(c)** Mạng dữ liệu ZoomInfo (email/calendar của khách hàng — mô hình "dữ liệu cộng đồng" gây tranh cãi) + intent + CRM.

**(d) Bài học:** **[PIP]** ZoomInfo chứng minh giá trị của **prior chung quy mô lớn**: khách mới vẫn có intent/fit ngay ngày đầu vì dữ liệu đến từ mạng lưới. RIGHTLY không có mạng lưới đó, nên phải thay bằng *prior hành vi từ chính các workspace* + *tri thức ngách*. Yêu cầu: định nghĩa "prior v0" là **dữ liệu công khai + nhãn từ Cổng 1**, không phải "chờ đủ khách".

**(e)** https://www.zoominfo.com/pricing (không truy cập được) · https://www.articuler.ai/zh-CN/resources/compare/zoominfo-copilot/ · https://revexa.io/en/blog/zoominfo-pricing — 29/11/2026.

---

### 3.12. HubSpot Breeze — mô hình giá theo outcome công khai nhất, nhưng vòng học bị chẻ đôi

**(a)** HubSpot Breeze gồm Copilot + agent (Prospecting, Customer, Content, Social, Data) trong CRM. Khách: SMB/mid-market dùng HubSpot. Giá **công khai theo outcome từ 14/4/2026**: Breeze Customer Agent **$0,50/cuộc hội thoại được xử lý** (giảm từ $1), Breeze Prospecting Agent **$1,00/lead được đề xuất để tiếp cận**; chỉ Pro/Enterprise; trial 28 ngày (thông cáo chính thức 4/2026).

**(b) Vòng học — có hai nửa, không nối:**
- **Nửa học:** KB *"Use AI insights to score records based on high-impact events"* (14/8/2026): AI đề xuất luật điểm dựa trên **dữ liệu chuyển đổi 90 ngày gần nhất**, hiển thị **conversion rate + confidence level** và gợi ý điểm. Đây là outcome→scoring thật, có giải thích, và rất gần cách RIGHTLY nên làm prior v0.
- **Nửa hành động:** KB Prospecting Agent (16/11/2026): agent "monitors companies for **buying signals** using your configured audiences" rồi soạn outreach. Không có tài liệu nói agent học từ outcome (lead nào thành meeting) để chọn lead sau.
Kết luận: hai nửa nằm ở hai sản phẩm, không có tài liệu chứng minh chúng nối với nhau. **Đây chính là "khoảng giữa" — ngay trong một nền tảng lớn.**

**(c)** CRM + web + audience. Không có tín hiệu công khai ngoài web của chính khách.

**(d) Bài học:** **[PIP]** Copy mô hình giá outcome: RIGHTLY có thể bán "per NBA được chấp nhận" hoặc "per cuộc hội thoại thật" — giảm rủi ro cho khách khi prior còn yếu. **[LEN]** Copy cách trình bày "conversion rate + confidence" của HubSpot cho `LEN-014`: mỗi quyết định hiện "kiểu này ~x% phản hồi (n=..., tin cậy ...)" thay vì một điểm 0–100. **[PIP]** Bài học lớn: nếu ngay cả HubSpot cũng để hai nửa rời nhau, thì việc *nối chúng* là sản phẩm, không phải tính năng.

**(e)** https://www.hubspot.com/company-news/hubspots-customer-agent-and-prospecting-agent-now-you-pay-when-the-task-is-complete · https://knowledge.hubspot.com/scoring/score-leads-based-on-high-impact-events · https://knowledge.hubspot.com/prospecting/use-the-prospecting-agent — 29/11/2026.

---

### 3.13. Salesforce Agentforce / Einstein — hạ tầng agent + model riêng từng khách, "vòng" do khách tự lắp

**(a)** Agentforce là nền tảng agent (Sales/Service/Marketing), tính theo **Flex Credits**: $500/100k credit, **20 credit ($0,10)/action tiêu chuẩn**, 30 credit ($0,15)/action thoại; add-on **$125/user** cho dùng agent không giới hạn với người đã có license; giá "Conversations" $2 không còn hiển thị trên trang giá (tổng hợp [TT-3] 2026; trang chính thức load không đủ nội dung qua công cụ đọc). Einstein là lớp AI dự đoán trong CRM.

**(b) Vòng học:** Einstein Lead Scoring *"uses AI to automatically analyze your **historical sales data** and discover the top factors that determine whether a lead is likely to convert"*; model **xây riêng cho từng khách** (datasheet chính thức). Tức outcome→score có thật. Agentforce thì *hành động* (qualify, book meeting, follow-up). Nhưng không có tài liệu mô tả vòng **outcome → chọn lại hành động**; đó là việc khách phải tự lắp (Data Cloud + prompt + flow). Cộng thêm Qualified (mua 1/4/2026) để có agent hội thoại inbound.

**(c)** CRM + web + Data Cloud. Không có tín hiệu công khai.

**(d) Bài học:** **[PIP]** Đây là đối thủ "nền tảng" — không cạnh tranh trực diện. Nhưng nó định hình kỳ vọng: người mua sẽ hỏi *"agent của bạn tự làm được gì, hay chỉ gợi ý?"*. RIGHTLY đã chọn "người dùng luôn bấm gửi" (§4.4) — đó là lựa chọn an toàn, nhưng phải bán bằng **tốc độ quyết định**, không bằng "tự động". **[PIP]** Copy giá theo action ($0,10/action) làm mốc tham chiếu khi định giá "per decision".

**(e)** https://www.salesforce.com/agentforce/pricing/ (nội dung không đọc đủ qua công cụ) · https://www.salesforce.com/content/dam/web/en_us/www/documents/datasheets/sales-cloud-einstein-leadscoring.pdf · https://www.jitendrazaa.com/blog/salesforce/salesforce-agentforce-credits-cost-model-complete-guide-2026/ — 29/11/2026.

---

### 3.14. Aviso — "self-improving" được nói, chưa được chứng minh

**(a)** Aviso bán forecast + deal inspection + relationship graph + Agent Studio cho RevOps enterprise. Giá **không công khai** [CHƯA KIỂM CHỨNG — không mở được trang giá]. Có tên trong MQ RAO 2026 (bản reprint của Gartner nhắc "large quantitative models for CRM-independent predictive forecasting" và "Sales Behavior Intelligence Score").

**(b) Vòng học:** tuyên bố mạnh: blog Aviso 8/2025 "AI agents that learn, evolve, scale"; bài 5/2026 (vendor-adjacent) nói *"every classification, every correction a rep makes, every deal that eventually closes (or doesn't) flows back into the system"* — [MARKETING]/[TT-3], **không có tài liệu cơ chế**. Cần coi là "chưa kiểm chứng".

**(c)** CRM + email/call + "Aviso Graph" quan hệ.

**(d) Bài học:** **[PIP]** "Self-improving" là từ ngữ đã bị lạm dụng; RIGHTLY nên **cấm** dùng nó trong tài liệu bán. Thay bằng mô tả cơ chế: "outcome nào được ghi, cửa sổ bao lâu, prior cập nhật khi nào, ai kiểm tra". Đây là khác biệt về sự trung thực — và là lợi thế với người mua đã bị hứa nhiều.

**(e)** https://www.aviso.com/blog/enterprise-ai-agents-that-learn-evolve-and-scale-with-your-business · https://www.gartner.com/doc/reprints?id=00ThR00000Mr0gYUAR&ct=261014&st=sb — 29/11/2026.

---

### 3.15. HockeyStack & 3.16. Dreamdata — "closed-loop" trong attribution nghĩa là *báo cáo khép kín*, không phải *học*

**HockeyStack:** attribution + account intelligence + "Odin" AI analyst. Giá **không công khai** (trang giá 29/11/2026 chỉ còn form "Get a Demo"; trước đây có bảng giá — [CHƯA KIỂM CHỨNG] mức cũ). Vòng: nối touchpoint → deal → báo cáo đa mô hình; **không sinh hành động**, không học để chọn người. Đây là ví dụ chuẩn của "closed-loop attribution" = khép vòng *đo lường*, không khép vòng *quyết định*.

**Dreamdata:** "agentic B2B attribution platform". Giá **công khai một phần**: Free $0; Advanced "custom pricing"; [TT-3] Team ~$999/tháng, Business ~$1.999–2.499/tháng (tomba.io 27/7/2026). Vòng: attribution đa touchpoint + audience activation. Có "Signals" và "Audience Hub" (hành động ở mức audience), nhưng không có học từ outcome tiếp cận.

**(d) Bài học:** **[PIP]/[RAD]** Đây là bằng chứng cho câu "báo cáo, không phải học" — và cũng là cảnh báo về ngôn ngữ: "closed-loop" trong ngành thường có nghĩa *đo cho khép*, không phải *học để chọn*. RIGHTLY phải định nghĩa lại từ này ngay trong tài liệu: **vòng học = outcome thay đổi thứ tự/điểm/lời ở lần sau, đo được bằng A/B hoặc cohort**.

**(e)** https://hockeystack.com/pricing · https://dreamdata.io/pricing · https://tomba.io/blog/dreamdata-pricing-reviews-pros-and-cons — 29/11/2026.

---

### 3.17. Common Room → Zoom: tín hiệu cộng đồng bị nền tảng hút

**(a)** Common Room: buyer intelligence từ tín hiệu cộng đồng + enrichment + AI agent. **Zoom mua 2/7/2026** (thông cáo chính thức Zoom IR). Giá không công khai.

**(b)** Vòng: tín hiệu → enrichment → activation. Không có tài liệu học từ outcome.

**(c)** Tín hiệu cộng đồng (gần nhất với RIGHTLY trong nhóm này!) + CRM.

**(d) Bài học:** **[RAD]** Đây là đối thủ gần Radar nhất về *nguồn* (tín hiệu cộng đồng) nhưng khác về *đích* (enrichment/activation, không phải quyết định tiếng Việt). Việc Zoom mua lại cho thấy tín hiệu cộng đồng có giá trị chiến lược — nhưng chỉ khi gắn với nơi làm việc (Zoom). RIGHTLY phải gắn tín hiệu với **hành động bán hàng**, không chỉ với "biết thêm về người".

**(e)** https://investors.zoom.us/news-releases/news-release-details/zoom-acquire-common-room-bringing-buyer-intelligence-its-ai — 29/11/2026.

---

### 3.18. Mốc Việt Nam — MISA AMIS CRM: tầng CRM rẻ, AI là trợ lý, không có vòng học

**(a)** MISA AMIS CRM: CRM cho doanh nghiệp VN (quản lý khách hàng, cơ hội, báo giá, đơn hàng, KPI), kèm trợ lý AI AVA. Giá **công khai**: Starter **55.000đ/user/tháng** (tổng 550.000đ/tháng cho 10 user), Standard 85.000đ, Enterprise 120.000đ; thanh toán tối thiểu 12 tháng; tự công bố 350.000+ doanh nghiệp.

**(b) Vòng học:** không có. AVA làm phân tích tình hình kinh doanh, phân tích khách tiềm năng, tóm tắt cuộc gọi, tạo báo cáo, tạo email chào hàng — **trợ lý sinh nội dung**, không có outcome → chọn lại. Không thu tín hiệu công khai.

**(c)** CRM nội bộ (dữ liệu do người dùng nhập).

**(d) Bài học:** **[RAD]/[PIP]** Đây là mốc quan trọng: **tầng CRM ở VN đã rẻ và có AI sinh nội dung**. RIGHTLY không thể thắng bằng "CRM + AI" — phải thắng bằng *dữ liệu mà CRM không có* (hội thoại công khai, sự kiện kích hoạt) và *quyết định mà CRM không đưa ra*. Yêu cầu: mọi tài liệu bán phải nói rõ "không thay CRM"; tích hợp chỉ để ghi outcome, không để nhập liệu. **[RAD]** Giá VND của MISA là mốc để định giá Pipeline: $79/tháng (1,49 triệu) đã cao hơn MISA Enterprise (1,2 triệu/tháng cho 10 user) — cần biện minh bằng kết quả, không bằng tính năng.

**(e)** https://amis.misa.vn/bang-gia-phan-mem-misa-amis-crm/ · https://amis.misa.vn/293039/bao-gia-phan-mem-amis-crm/ — 29/11/2026.

---

## 4. Bảng: ai đóng được vòng nào

Ký hiệu: **●** có bằng chứng công khai (tài liệu/press mô tả cơ chế) · **◐** có một phần / có tính năng nhưng thiếu tài liệu cơ chế · **○** không có · **?** không kiểm chứng được. Cột cuối là ghi chú quyết định.

| Sản phẩm | Thu tín hiệu | Phán đoán | Hành động | Đo outcome | Học lại | Ghi chú |
|---|---|---|---|---|---|---|
| Gong | ◐ (call/email/CRM) | ● (deal likelihood) | ● (Engage task + AI composer) | ● (deal won/lost) | ◐ (chỉ cho forecast; không cho chọn người/lời) | **Mạnh nhất về cơ chế học**, hẹp về miền |
| Clari | ◐ | ● (forecast/inspect) | ◐ (sau sáp nhập chuyển sang Salesloft) | ● | ○ (không có tài liệu) | Nay thuộc Salesloft |
| Salesloft | ● (32 nguồn) | ● (Rhythm/Inspect) | ● (task, email AI) | ● (CRM) | ◐ (tuyên bố "feed back into forecast accuracy") | **Nối gần nhất**, nhưng học để *dự báo*, không để *chọn* |
| Chorus | ◐ (call) | ◐ (scorecard) | ○ | ◐ (CRM) | ○ | Module báo cáo/coaching |
| Backstory (People.ai) | ● (email/call/CRM/intent/news) | ● (deal risk/answers) | ◐ (next steps, MCP) | ● | ◐ (coaching từ won deals) | Mạnh "vì sao", yếu "làm gì" |
| Terret (BoostUp) | ● (CRM/call/warehouse) | ● | ● (tuyên bố) | ● | ? | "Closed loop" là marketing, chưa có model card |
| Qualified (Salesforce) | ◐ (web/email) | ◐ (qualification) | ● (chat/email/meeting) | ● (meeting) | ? | **Vòng ngắn nhất**; nay thuộc Salesforce |
| Drift | ◐ | ◐ | ● | ◐ | ○ | **Đã chết 3/2026** |
| 6sense | ● (Signalverse + intent) | ● (buying stage/account) | ◐ (ads/plays, không soạn lời) | ● (CRM) | ● (model dùng lịch sử CRM) | **Bằng chứng outcome→targeting rõ nhất**; cần CRM |
| Demandbase | ● | ● | ◐ (ads) | ● | ? | Không có tài liệu học lại |
| ZoomInfo Copilot | ● (mạng dữ liệu) | ● (fit/intent) | ◐ (workflow, talking points) | ◐ | ○ (fit ≠ outcome) | Prior mạnh nhờ mạng lưới |
| HubSpot Breeze | ◐ (CRM/web) | ● (AI lead scoring) | ● (prospecting/customer agent) | ● (reply/meeting/deal) | ◐ (scoring học; agent không) | **Hai nửa rời nhau — đúng "khoảng giữa"** |
| Salesforce Agentforce/Einstein | ◐ | ● (Einstein) | ● (agent) | ● | ◐ (model riêng từng khách; vòng do khách lắp) | Nền tảng, không phải sản phẩm vòng |
| Aviso | ◐ | ● | ◐ | ● | ? (tự nhận self-improving) | Chưa kiểm chứng |
| HockeyStack | ● | ◐ (attribution) | ○ | ● | ○ | Báo cáo |
| Dreamdata | ● | ◐ | ◐ (audience) | ● | ○ | Báo cáo |
| Common Room → Zoom | ● (cộng đồng) | ◐ | ◐ | ○ | ○ | Bị Zoom hút |
| MISA AMIS (VN) | ○ (chỉ CRM nội bộ) | ◐ (AI phân tích) | ◐ (AI sinh email) | ◐ (người dùng nhập) | ○ | Mốc giá VN, không có vòng |

**Cột "Học lại":** hai ô **●** (Gong — forecast; 6sense — targeting tài khoản) và hai ô **◐** (HubSpot, Salesforce — scoring nhưng không nối vào action). **Không ô nào** ở nhóm tín hiệu công khai. Đó chính là toạ độ của RIGHTLY.

**Đọc ngược bảng:** nếu RIGHTLY chỉ làm 5 cột này cho *tín hiệu công khai trước CRM*, thì nó không cạnh tranh với Gong/Salesloft/6sense — nó làm một việc họ **không thể** làm vì cấu trúc dữ liệu của họ bắt đầu từ CRM. Nhưng nếu RIGHTLY nói "không ai làm được", người mua sẽ chỉ vào Gong Forecast và 6sense. Vì vậy câu định vị phải kèm **điều kiện**: "cho người bán chưa có CRM, bắt đầu từ hội thoại công khai".

---

## 5. Bài học + rủi ro cold-start

### 5.1. Bài học lớn nhất: "khoảng giữa" đã được đặt tên, nhưng chưa được phục vụ

Ba phát hiện định hình lại chiến lược:

1. **Gartner đã tạo category "Revenue Action Orchestration" (13/10/2026)** — 13 vendor, 4 Leader. Định nghĩa: *"RAO serves as the primary system of seller action and a single source of truth for sales interactions"*. Nghĩa là "hành động" không còn là khoảng trống vô chủ; nó là một thị trường có người chấm điểm. RIGHTLY không thể định vị "chúng tôi phát hiện ra khoảng trống" nữa.
2. **Thị trường đang consolidation mạnh** (Salesforce–Qualified, Zoom–Common Room, Clari–Salesloft, People.ai→Backstory, BoostUp→Terret, Drift sunset). Điều này vừa là cơ hội (point tool đơn lẻ chết; người mua mệt mỏi với nền tảng nặng) vừa là rủi ro (nền tảng có CRM miễn phí outcome).
3. **"Vòng học" trong ngành hiện được hiểu là "forecast accuracy"**, không phải "chọn đúng người/lời lần sau". Ngay cả Salesloft — người nối gần nhất — cũng nói "actions feed back into improving *forecast accuracy*". RIGHTLY đang nói về một **nhãn khác** (phản hồi/hội thoại), **chu kỳ khác** (14 ngày vs quý), **đơn vị khác** (action tiếp cận vs deal). Đây là lợi thế tốc độ học, và là điểm cần nói rõ trong mọi tài liệu.

**Bài học hành động, gắn tầng:**

| # | Bài học | Tầng | Yêu cầu cụ thể |
|---|---|---|---|
| 1 | **Cấm câu "không ai nối được vòng"** trong PRD, brand, sales deck. Sai với Gong/6sense/Salesloft 2026, dễ bị bắt lỗi. | Toàn bộ | Rà `BRAND-FOUNDATION.md` và mọi deck: dùng câu có điều kiện "cho tín hiệu trước CRM" + bảng §4 |
| 2 | **Định nghĩa lại "vòng học" bằng phép đo**, không bằng slogan: outcome nào, cửa sổ nào, thay đổi gì ở lần sau, đo bằng gì. | PIP | Thêm vào `PRD-PIPELINE.md` §4 hoặc §7.C một định nghĩa 3 dòng + tiêu chí nghiệm thu: "thay đổi thứ hạng/lời ở cohort sau, có A/B hoặc so cohort trước/sau" |
| 3 | **Bắt chước Gong: công bố model card + độ chính xác có phương pháp** thay vì hứa "AI chính xác". | PIP | Tạo "prior card": version, N, precision trên holdout, ngày cập nhật; hiển thị trong app (gắn `PIP-025`) |
| 4 | **Bắt chước HubSpot: hiển thị conversion rate + confidence cho từng loại tín hiệu** thay vì một điểm 0–100. | LEN | Sửa `LEN-014` thành "~x% phản hồi (n=..., độ tin cậy ...)" và `LEN-012` hiển thị khoảng, không chỉ mức |
| 5 | **Vòng ngắn là lợi thế, không phải nhược điểm.** Nhãn "phản hồi trong 14 ngày" học nhanh hơn "deal won trong quý". | PIP | Giữ cohort 14 ngày (`PRD-PIPELINE.md` §5.1); thêm chỉ số "số vòng học đã hoàn thành" (số cohort đã chín) vào báo cáo |
| 6 | **Đo outcome tự động ngoài CRM là tài sản chiến lược**, không chỉ là tính năng. | PIP | Ưu tiên `PIP-012`, `PIP-013` (tự phát hiện đã đăng/phản hồi) lên trước mọi tính năng "AI hay"; đây là dữ liệu không đối thủ nào có |
| 7 | **Không bán "tự động"** — bán "tốc độ quyết định". Người dùng luôn bấm gửi (`PRD-PIPELINE.md` §4.4) là điểm tin cậy, đừng né. | PIP | Giữ nguyên; thêm chỉ số TTD < 90 giây làm chỉ số bán hàng chính, ngang hit rate |
| 8 | **Đừng đối đầu CRM ở VN** (MISA 55–120k/user/tháng đã có AI). | RAD/PIP | Mọi tài liệu: "không thay CRM"; tích hợp chỉ để ghi outcome (PIP-017/020) |
| 9 | **Giá theo outcome là mô hình đã được thị trường xác nhận** (HubSpot $1/lead, $0,50/resolution) — RIGHTLY có thể thử "per NBA được chấp nhận". | PIP | Thêm lựa chọn giá vào §9 (giả thuyết): gói Solo có thể tính per quyết định thay vì per ngày |
| 10 | **Tín hiệu cộng đồng có giá trị chiến lược** (Zoom mua Common Room) nhưng phải gắn hành động bán hàng. | RAD | Radar phải luôn dẫn tới "xem N người đang hỏi" (RAD-042) và CTA sang Pipeline, không chỉ đọc tin |

### 5.2. Rủi ro cold-start — trả lời thẳng

**Sự thật:** với **0 khách trả tiền**, vòng học **không thể chạy** theo đúng nghĩa đã định nghĩa. Không có outcome → không có nhãn → không có prior tenant → `PIP-021` và `PIP-022` chỉ là code chưa có dữ liệu. Nếu Pipeline bán "vòng học" làm lợi ích chính trong 6 tháng đầu, đó là **bán một lời hứa có điều kiện mà khách không kiểm được** — và tuần thứ 4 sẽ là lúc khách phát hiện.

**Pipeline phải bán bằng gì trước khi có dữ liệu? Bốn thứ, theo thứ tự:**

1. **Bán "quyết định" (giá trị không cần outcome):** hàng đợi ngắn + lý do + độ tin cậy + hạn dùng. Giá trị đo được ngay trong phiên: thời gian tới quyết định (TTD < 90 giây), tỷ lệ mở-không-quyết (≤ 30%), số quyết định đạt chuẩn/tuần (≥ 15). Không cần một outcome nào. Đây là thứ Radar miễn phí *không* cho được (Radar = tổng hợp; Pipeline = từng người + hành động).
2. **Bán "đo lường" (cần outcome yếu, có trong 14–30 ngày):** chi phí mỗi cuộc hội thoại so với kênh khác (PIP-018). Chỉ cần: tự phát hiện "đã đăng"/"họ phản hồi" (PIP-012/013) + 1 cú bấm cho phần còn lại (PIP-016) + link theo dõi (PIP-014). Trong 2 tuần đầu đã có số. **Đây là lý do Pipeline phải build auto-outcome trước model.**
3. **Bán "prior v0 minh bạch" (không cần khách trả tiền):** prior seed từ **tenant 0 (chính team bán tư vấn AI) + 3 design partner (Cổng 1) + 300 tín hiệu gán tay + 100 câu trả lời đã chấm**. Công bố: "prior v0, N=..., version ..., độ chính xác trên holdout ...". Không gọi là "AI học"; gọi là "kinh nghiệm đóng gói". Khi prior chưa tốt hơn rule chuyên gia trên holdout → **tắt prior, dùng rule tay** (fallback bắt buộc). Đây là yêu cầu kỹ thuật, không phải marketing.
4. **Bán "quyền sở hữu dữ liệu" (dài hạn):** mỗi outcome khách ghi là tài sản của khách (export được) và là phần đóng góp vào prior chung (opt-in). Khách mua vì "càng dùng càng đúng" — nhưng điều khoản phải nói rõ: đóng góp ẩn danh, có thể tắt, và **không tính dữ liệu của chính khách vào prior của khách** (đã có trong §4.2, leave-one-tenant-out).

**Ngưỡng "được phép nói đến học":** chỉ nói "vòng học đang chạy" khi (i) ≥ 3 segment có ≥ 3 outcome mỗi segment, (ii) cohort đã đủ 14 ngày, (iii) weight đã thực sự thay đổi thứ hạng ít nhất một lần so với prior, (iv) có bằng chứng hit rate của cohort sau ≥ cohort trước (không cần lớn, chỉ cần không tệ hơn). Trước 4 điều kiện đó: **gọi là "prior", không gọi là "học"**.

**Rủi ro ngược cần ghi vào PRD:** prior chung ở giai đoạn ít tenant có thể **tệ hơn** rule chuyên gia (nhiễu, selection bias theo ngách hẹp). Vì vậy `PIP-021` cần cờ `learning.enabled` + tiêu chí tắt tự động (giống `learning.bandit` của PIP-023), và một bài test holdout bắt buộc trước khi bật.

### 5.3. Vì sao RIGHTLY vẫn có cửa (câu 2 của đề)

Nếu Gong/6sense/Salesloft đã nối được vòng, tại sao vẫn có cửa? Vì bốn khác biệt **cấu trúc**, không phải khác biệt tính năng:

| Khác biệt | Họ | RIGHTLY | Hệ quả |
|---|---|---|---|
| **Điểm vào dữ liệu** | CRM + cuộc gọi/email đã có (phải có trước khi dùng) | Hội thoại công khai + sự kiện kích hoạt (có trước khi có CRM) | Họ không thấy người chưa vào pipeline; RIGHTLY thấy trước khi có pipeline |
| **Nhãn học** | Deal won/lost (chu kỳ quý, thưa, do CRM quyết định) | Phản hồi trong 14 ngày (chu kỳ tuần, dày hơn) | RIGHTLY quay vòng học nhanh hơn — nếu có mật độ |
| **Người mua** | RevOps/CRO enterprise, hợp đồng năm, implementation 2–4 tháng | Người bán mua-cân-nhắc, tự phục vụ, $79–399/tháng | Họ không thể hạ giá/đơn giản hoá vì kênh bán |
| **Thị trường/ngôn ngữ** | Mỹ/EU, tiếng Anh, nguồn LinkedIn/email | VN, tiếng Việt, FB/YouTube/TikTok/Zalo/tuyển dụng/đấu thầu | Nguồn local là hào kỹ thuật + pháp lý, không phải tính năng copy được |

**Nhưng cửa này hẹp dần:** Salesforce/HubSpot đã có agent tự làm; ZoomInfo/6sense đã có mạng tín hiệu; mọi nền tảng đều đang mở MCP/API để agent ngoài cắm vào. RIGHTLY có khoảng 12–24 tháng trước khi "agent tự trị + CRM" phủ tới SMB VN. Vì vậy: **phải chiếm được dữ liệu outcome của phân khúc trước CRM trước khi nền tảng làm được** — đó là lý do auto-outcome (PIP-012/013) là P0 chiến lược, không chỉ P0 kỹ thuật.

### 5.4. Các mô hình cold-start copy được (câu 4 của đề)

| Mô hình | Cách họ làm | Copy được cho RIGHTLY? | Điều kiện |
|---|---|---|---|
| **Gong: base model + fine-tune** | Pre-train trên nhiều khách (won/lost) → fine-tune 2 năm của khách → tune hằng ngày | **Có, một phần** | Cần prior chung đủ lớn; RIGHTLY thay "won/lost" bằng "reply/no-reply"; nhưng prior v0 nhỏ → phải có fallback rule |
| **6sense: mạng tín hiệu + model riêng từng khách** | Signalverse (1.000 tỷ tín hiệu/ngày) + lịch sử CRM của khách → model dự đoán tài khoản | **Có, một phần** | RIGHTLY thay "Signalverse" bằng kho tín hiệu công khai dùng chung; nhãn vẫn phải là outcome của khách |
| **ZoomInfo: prior từ mạng lưới khách hàng** | Dữ liệu email/calendar/intent từ mạng khách → fit/intent ngay ngày đầu | **Không copy được** (không có mạng lưới, và không nên copy cách này vì rủi ro pháp lý) | Thay bằng prior từ Cổng 1 + tri thức ngách |
| **HubSpot: AI rules từ dữ liệu chuyển đổi 90 ngày + confidence** | Đề xuất luật điểm dựa trên conversion rate + confidence, người dùng duyệt | **Có, rất phù hợp** | Đây là prior v0 "giải thích được", không cần ML phức tạp; dùng đúng cho `LEN-014` |
| **HubSpot/Salesforce: giá theo outcome/action** | $1/lead, $0,50/resolution; $0,10/action | **Có, thử được** | Cần đo được "lead được đề xuất"/"hội thoại thật" — phụ thuộc PIP-012/013 |
| **Salesloft: 32 nguồn tín hiệu + MCP** | Gom tín hiệu từ nhiều công cụ, mở dữ liệu cho AI ngoài | **Có, một phần** | RIGHTLY chỉ nên mở API quyết định (không mở dữ liệu thô) để tránh rò rỉ nguồn Xám |
| **Benchmark ngành (Salesloft Revenue Benchmark, Gong Labs)** | Khảo sát/nghiên cứu công bố làm mốc so sánh | **Có** | Dùng làm prior phụ + content marketing; không thay dữ liệu outcome |

**Một mô hình không copy được và không nên thử:** "mua dữ liệu/network của người khác để có prior" (kiểu ZoomInfo/6sense). Ở VN, chi phí + rủi ro pháp lý về dữ liệu cá nhân (cần luật sư xác nhận văn bản áp dụng — xem Cổng 0a của Pipeline) lớn hơn lợi ích, và PRD đã cấm lấy email/SĐT cá nhân (`LEN-007`).

---

## 6. Điều chưa kiểm chứng

Ghi rõ để không ai trích file này như bằng chứng tuyệt đối:

1. **Giá của Gong, Clari, Salesloft, Chorus, ZoomInfo, 6sense, Demandbase, Backstory, Terret, Qualified, Aviso, HockeyStack** đều không công khai; mọi con số $ trong file là nguồn thứ ba có ngày, **không phải** bảng giá chính thức. Riêng trang `zoominfo.com/pricing` không truy cập được (lỗi fetch 3 lần), `6sense.com` trả 403 (Cloudflare).
2. **6sense:** trang predictive-analytics đọc qua **cache kết quả tìm kiếm** (24/8/2026), không đọc trực tiếp được. Câu trích có thể thiếu ngữ cảnh.
3. **Salesforce Agentforce:** trang giá chính thức không render đủ nội dung qua công cụ; số credit ($500/100k, 20 credit/action, $125/user) lấy từ bài tổng hợp [TT-3] 2026, chưa đối chiếu được bảng giá gốc.
4. **"Vòng học" của Salesloft, Terret, Aviso, Qualified, Backstory:** chỉ có tuyên bố marketing hoặc suy luận từ mô tả sản phẩm; **không có tài liệu cơ chế** (model gì, nhãn gì, cập nhật khi nào). Cần thử sản phẩm hoặc đọc docs nội bộ mới xác nhận.
5. **Gartner MQ RAO 2026:** chỉ đọc được bản reprint qua URL công khai và các thông cáo trích dẫn; không có quyền đọc toàn văn báo cáo. Các nhận định về tiêu chí "prescriptive action and closed-loop measurement" lấy từ một blog vendor [TT-3] — **chưa kiểm chứng tài liệu Gartner gốc**.
6. **HubSpot Breeze Prospecting Agent** có học từ outcome hay không: KB chỉ mô tả "monitors companies for buying signals" và soạn outreach; **không** nói có học. Có thể có cơ chế nội bộ chưa công bố.
7. **Số liệu "20,6% / 28,3%"** là khảo sát do Salesloft tự công bố (9/2026) — có thể có bias chọn mẫu; dùng như chỉ báo, không như sự thật thị trường.
8. **HockeyStack:** mức giá cũ không còn công khai (trang giá nay là form); không xác nhận được giá hiện tại.
9. **Aviso:** không mở được trang giá; tuyên bố "mọi correction/deal chảy ngược vào hệ thống" lấy từ bài đăng LinkedIn 5/2026 (người liên quan tới vendor), không phải tài liệu Aviso.
10. **Thị trường VN:** chỉ kiểm 1 mốc (MISA AMIS CRM). Các sản phẩm VN khác (Base.vn, GetFly, Haravan, vnSocial) **chưa kiểm** trong file này; không kết luận gì về họ.
11. **Định nghĩa "outcome thật"** khác nhau giữa các vendor (deal won vs meeting vs reply). Bảng §4 so sánh theo nghĩa rộng; không nên đọc là "cùng một thước đo".
12. **Số khách hàng/khách hàng tiêu biểu** (Gong 5.000+, Salesloft 4.000+, MISA 350.000+) là tự công bố, chưa kiểm toán.

---

## 7. Nguồn

### 7.1. Nguồn chính thức (đọc trực tiếp)

**Gong**
- https://help.gong.io/docs/explainer-under-the-hood-of-deal-likelihood-scores — *Under the hood of deal likelihood scores*, cập nhật 25/2/2026 (base model + fine-tune 2 năm + tune hằng ngày theo outcome).
- https://help.gong.io/docs/plans-and-seats — *Plans and seats*, 8/1/2026 (cấu trúc gói: Foundation + Enable/Forecast/Engage/Data Cloud).
- https://www.gong.io/pricing — mô hình per-user + platform fee, không công bố giá (29/11/2026).
- https://www.gong.io/platform/revenue-forecasting-software — Gong Forecast (AI Revenue Predictor, AI Deal Reviewer).
- https://www.gong.io/platform/sales-engagement-software — Gong Engage (AI Composer, AI Tasker, Flows, next-best action).
- https://www.gong.io/press/gong-named-a-leader-in-2026-gartner-magic-quadrant-for-revenue-action-orchestration-for-second-consecutive-year — 16/10/2026 (MQ RAO 2026; trích Gartner 13/10/2026; 5.000+ khách).

**Clari / Salesloft**
- https://prod.clari.com/press/clari-salesloft-appoints-cro-and-cto/ — 13/5/2026 (sáp nhập 12/2025; Predictive Revenue System).
- https://www.salesloft.com/company/newsroom/clari-salesloft-forecasting-execution-mcp-server — 14/4/2026 (forecast→execution; MCP; "actions feed back into improving forecast accuracy over time"). **Bằng chứng chính cho vòng phản hồi.**
- https://www.salesloft.com/company/newsroom/salesloft-unveils-unified-brand-identity — 2/9/2026 (một thương hiệu; benchmark 20,6%/28,3%).
- https://www.salesloft.com/signals — 32 nguồn tín hiệu.
- https://www.salesloft.com/platform/sales-workflow-software — Rhythm (ưu tiên theo tín hiệu).
- https://www.salesloft.com/pricing → redirect "Talk to Sales" (không công bố giá), 29/11/2026.

**HubSpot**
- https://www.hubspot.com/company-news/hubspots-customer-agent-and-prospecting-agent-now-you-pay-when-the-task-is-complete — 4/2026 ($1,00/lead; $0,50/resolved conversation; Pro/Enterprise; trial 28 ngày).
- https://knowledge.hubspot.com/scoring/score-leads-based-on-high-impact-events — 14/8/2026 (AI rules từ 90 ngày chuyển đổi; conversion rate + confidence).
- https://knowledge.hubspot.com/prospecting/use-the-prospecting-agent — 16/11/2026 (agent theo dõi buying signals, soạn outreach).

**Salesforce / Qualified**
- https://www.salesforce.com/content/dam/web/en_us/www/documents/datasheets/sales-cloud-einstein-leadscoring.pdf — Einstein Lead Scoring (model riêng từng khách từ dữ liệu lịch sử).
- https://www.qualified.com/newsroom/salesforce-signs-definitive-agreement-to-acquire-qualified — 17/12/2025 ký; hoàn tất 1/4/2026.
- SEC Form S-8 exhibit (Qualified.com) — 1/4/2026: hoàn tất merger. https://content-archive.fast-edgar.com/20260401/AKZ2G22C7222M2Z2222B22ZHDBIQY22I3282/ex51-qualifiedlegalopinion.htm
- https://www.salesforce.com/agentforce/pricing/ — trang giá (không render đủ nội dung qua công cụ, 29/11/2026).

**Backstory (People.ai)**
- https://www.backstory.ai/newsroom/people-ai-becomes-backstory-redefining-how-revenue-teams-get-answers-about-their-deals — 15/4/2026.
- https://www.backstory.ai/ — menu sản phẩm "Sales Coaching Built on Your Won Deals"; MQ RAO 2026 Challenger.
- https://www.backstory.ai/pricing — form báo giá (không công bố giá).

**Terret (BoostUp)**
- https://www.terret.ai/resources/nexus — 15/7/2026 (Nexus GA; "closes the loop between analysis and execution"; POC 48 giờ).
- https://www.terret.ai/ — rebrand BoostUp → Terret.

**6sense / Demandbase / ZoomInfo**
- https://6sense.com/platform/predictive-analytics/ — đọc qua cache 24/8/2026 (Predictive Models dùng lịch sử CRM/MAP + Signalverse; "which accounts, when, who"). Trang trả 403 khi truy cập trực tiếp.
- https://www.demandbase.com/pricing/ — platform fee + per-user, không công bố số.
- https://www.demandbase.com/ai/ — Demandbase AI.
- https://www.zoominfo.com/pricing — không truy cập được 29/11/2026.

**Zoom / Common Room, Drift**
- https://investors.zoom.us/news-releases/news-release-details/zoom-acquire-common-room-bringing-buyer-intelligence-its-ai — 2/7/2026.
- https://www.demandgenreport.com/industry-news/news-brief/clari-salesloft-1mind-partner-to-advance-revenue-orchestration/52221 — 25/3/2026 (Drift sunset, 1mind).

**MISA (VN)**
- https://amis.misa.vn/bang-gia-phan-mem-misa-amis-crm/ — bảng giá 55k/85k/120k VND/user/tháng.
- https://amis.misa.vn/293039/bao-gia-phan-mem-amis-crm/ — báo giá chi tiết 2026.

**Dreamdata / HockeyStack**
- https://dreamdata.io/pricing — Free + Advanced custom.
- https://hockeystack.com/pricing — form demo (29/11/2026).

### 7.2. Nguồn thứ ba có ngày (dùng cho giá/khẳng định không có trong trang chính thức)

- revenuegrid.com — *Gong Pricing 2026* (22/2/2026): $108–250/user/tháng + platform fee.
- toolchase.com/tool/clari/ — *Clari Review 2026* (31/8/2026): ~$100–125/user/tháng core; full stack >$200.
- theaiagentindex.com/agents/sixsense — kiểm 24/10/2026: quote-only; Signalverse + 13+ năm dữ liệu mua.
- vendr.com/marketplace/6sense — nền $60–100k/năm; mid-market $120–200k.
- theaiagentindex.com/agents/salesloft — kiểm 28/10/2026: không có giá công khai.
- theaiagentindex.com/agents/clari-copilot — kiểm 3/11/2026: không có giá công khai.
- revexa.io/en/blog/zoominfo-pricing (15/10/2026, cập nhật 9/11/2026) + articuler.ai (19/10/2026): ZoomInfo quote-only; Vendr median $33,5k/năm.
- saasbluebook.com/tools/chorus/ (11/3/2026) + leadhaste.com/blog/chorus-pricing-2026 (8/2026): Chorus ~$500–1.200/seat/năm.
- qualifyloop.com/blog/qualified-pricing/ (28/9/2026) + naoma.ai (25/6/2026): Qualified median ACV ~$61k; TCO $95–165k; Salesforce bắt buộc.
- jitendrazaa.com — *Agentforce Credits & Cost Model 2026* (14/3/2026, cập nhật): $500/100k credit; 20 credit/action; $125/user add-on.
- tomba.io/blog/dreamdata-pricing (27/7/2026): Dreamdata Team ~$999/tháng, Business ~$1.999–2.499/tháng.
- gartner.com/doc/reprints?id=00ThR00000Mr0gYUAR&ct=261014&st=sb — bản reprint MQ RAO 2026 (đọc một phần; có nhắc Aviso "CRM-independent predictive forecasting", "Sales Behavior Intelligence Score").
- pipelance.com/blog/revenue-intelligence-to-action (18/4/2026) — [TT-3] nói Gartner 2026 Market Guide đổi tiêu chí sang "prescriptive action and closed-loop measurement"; **chưa kiểm chứng tài liệu gốc**, chỉ dùng làm chỉ báo.
- thegtmdirectory.com/compare/actively-ai-vs-artisan (26/6/2026) — [TT-3] tuyên bố của Actively AI về "custom model training on your closed/lost history"; dùng làm ví dụ "AI SDR tự nhận học", không xác nhận.
- aviso.com/blog/enterprise-ai-agents-that-learn-evolve-and-scale-with-your-business (8/2025) + LinkedIn 5/2026 — [MARKETING]/[TT-3] "self-improving".
- spotsaas.com/blog/gong-vs-chorus (9/9/2026) — bối cảnh Chorus trong ZoomInfo.

### 7.3. Nguồn nội bộ (đối chiếu định nghĩa, không dùng làm bằng chứng thị trường)

- `PRD-PIPELINE.md` §1, §3.3, §5.1, §7.C, §9, §11, Phụ lục A.1 — vòng học, prior, rủi ro, giá giả thuyết, đối thủ trực tiếp.
- `KIEN-TRUC-PIPELINE.md` §3.7, §4 (công thức `prior chung × delta tenant`, α=10, β=20, kẹp 0,3–1,6), §6.2 giới hạn cứng.
- `PRD-LENS.md` §5 (chấm điểm), `LEN-008`, `LEN-012`, `LEN-013`, `LEN-014`, `LEN-015` (độ tin cậy, rủi ro, kết quả kỳ vọng, hạn dùng).
- `PRD.md` §4 (nguyên tắc Radar), §9 (taxonomy nhu cầu), `RAD-042` (N người đang hỏi), §11 (kiếm tiền).
- `BRAND-FOUNDATION.md` — cần rà lại ngôn ngữ "không ai nối được vòng" (xem §5.1 bài học 1).

---

### Phụ lục: ba câu trả lời ngắn để dùng ngay

**1) Giả thuyết đúng/sai/một phần?**
Đúng một phần. Đúng: công cụ discovery dừng ở tín hiệu/nháp; khoảng giữa là thật; chưa ai phục vụ tín hiệu công khai trước CRM. Sai: "revenue intelligence không sinh hành động" (Salesloft 14/4/2026, Terret Nexus 15/7/2026, Agentforce/Breeze) và "không ai học từ outcome" (Gong 25/2/2026, 6sense, HubSpot AI scoring, Einstein).

**2) Ba bài học quan trọng nhất?**
(a) Bỏ câu "không ai nối được vòng" — thay bằng "vòng học cho tín hiệu trước CRM"; (b) bán *quyết định + đo lường* trước, *học* sau, với prior v0 công bố minh bạch và fallback rule chuyên gia; (c) auto-outcome ngoài CRM (PIP-012/013) là tài sản chiến lược — nó cho nhãn nhanh hơn deal-won của đối thủ và là dữ liệu họ không có.

**3) Cold-start: Pipeline bán bằng gì khi chưa có dữ liệu?**
Bán (i) tốc độ/độ ngắn của hàng đợi quyết định, (ii) chi phí mỗi cuộc hội thoại so với kênh khác — đo được trong 14–30 ngày nhờ auto-outcome + 1 cú bấm, (iii) prior v0 từ tenant 0 + 3 design partner + 300 tín hiệu gán tay, công bố version/N/độ chính xác và tắt prior nếu thua rule tay, (iv) quyền sở hữu dữ liệu (export + opt-in prior). Chỉ gọi là "vòng học đang chạy" khi ≥3 segment × ≥3 outcome, cohort đủ 14 ngày, weight đã đổi thứ hạng và hit rate không tệ hơn cohort trước.

---

*Hết file. Mọi số liệu không có nhãn [CHÍNH THỨC] đều là nguồn thứ ba hoặc chưa kiểm chứng — xem §6 trước khi trích.*
