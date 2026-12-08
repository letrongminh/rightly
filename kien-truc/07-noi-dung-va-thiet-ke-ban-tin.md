# Kiến trúc 07 — Dây chuyền nội dung và thiết kế bản tin (lát B)

**Phiên bản:** 0.7 · **Ngày:** 08/12/2026 · **Trạng thái:** đang dùng; template đang chạy `radar@v6` (§12).
**Đi kèm:** [`06-lat-b-ban-tin.md`](06-lat-b-ban-tin.md) (v0.5 sửa theo tài liệu này). **Nguồn:** prototype `prototype/rightly.html`, ảnh chụp 390 px và 1440 px ngày 05/12/2026, outside voice thiết kế (opencode `console-neo-fci/DeepSeek-V4.1-Flash`, 12 phát hiện F1–F12) và outside voice trên dây chuyền nội dung (cùng model, 13 phát hiện, xem §11), giọng `prd/00-brand.md` §6.2, bộ kiểm giọng `config/voice_lint.json`.

Mục tiêu của CPO cho lát B: bản tin **giữ được sự chú ý và cơn thèm thông tin** của chuyên gia. Thiết kế tốt là cần nhưng chưa đủ. Nội dung phải mạnh, có ảnh hưởng và giữ chân người đọc. Dây chuyền phải tự động tối đa: **tìm → tổng hợp → đăng → tối ưu**.

> **Đổi theo quyết định CPO 07/12/2026** ([`../planning/README.md`](../planning/README.md)):
> - **bỏ agent Biên tập sau đăng** (kiểm lại mỗi giờ, tự Gỡ, đính chính); Gỡ chỉ làm bằng tay. Các mục về Biên tập sau đăng bên dưới hết hiệu lực;
> - **không gửi số cho chuyên gia;** cổng 25/12 đo trên Radar công khai;
> - **câu nối cá nhân được xưng "bạn"** và chỉ nói tin chạm mảng nào của người đọc, không gọi ai là đối thủ hay khách.

## 0. Agentic first (CPO, 05/12/2026) — đè lên mọi mục bên dưới khi mâu thuẫn

Lời CPO: *"Bỏ qua cái gọi là gửi để duyệt đi. Hãy đi theo chiến lược Agentic first… AI ngày càng thông minh hơn, chiếm tỉ trọng cao hơn, luôn một lớp thông tin trước cho user thật hơn, sản phẩm phải tối ưu và kiến trúc hướng tới tương lai."*

### 0.1. Nguyên tắc

1. **Không có người trong vòng nội dung.** Không duyệt trước, không tin "Đã đăng N tin" kèm nút Gỡ cho CPO mỗi sáng. Chọn, viết, kiểm, đăng, gỡ, tối ưu đều do agent.
2. **Người đọc luôn thấy lớp AI trước.** Mỗi tin công khai có Tóm tắt và Nhận định do LLM viết, đã qua kiểm. **Chữ mẫu không bao giờ là chữ chính.** Dữ kiện dựng từ mẫu chỉ còn là khối "Dữ kiện từ nguồn" thu gọn dưới tin trên `/news/<thẻ>`.
3. **Tin chưa có lớp AI đạt kiểm thì chưa đăng**, không đăng bằng chữ mẫu. Agent viết lại; không được thì để lần chạy sau.
4. **Kiến trúc theo vai, không theo model.** Mỗi vai agent là một hợp đồng (đầu vào, đầu ra có kiểu, bộ kiểm, bộ đo). Đổi model hay nhà cung cấp là đổi cấu hình và chạy lại bộ đo, không đổi code.
5. **Người chỉ giữ những gì luật bắt buộc** (`prd/06` §3): bật pháp lý và lịch cho nguồn (#3, #8), bật cờ công khai theo nguồn (D11), DSAR. Còn lại agent làm, mọi hành động có nhật ký và đảo ngược được.

### 0.2. Các vai agent

| Vai | Làm gì | Đầu ra | Khi sai |
|---|---|---|---|
| **Chọn** (S5a, đã có) | chọn bản ghi đáng thành tin, gắn làn, thực thể | `selection_proposal` | cách ly |
| **Viết** (`compose`) | viết Tiêu đề, Tóm tắt, Nhận định theo template, có tham chiếu từng giá trị | `card` chữ `llm` | sang vai Sửa |
| **Kiểm** (máy §5 + LLM kiểm chéo §5.1) | đối chiếu từng câu với nguồn | đạt / danh sách lỗi có đoạn chứng | trả lỗi cho vai Viết |
| **Sửa** (vòng tự sửa) | Viết nhận lại lỗi cụ thể của Kiểm và viết lại, **tối đa 2 vòng** | chữ mới | không đạt: đề xuất chờ lần chạy sau (`compose_deferred`), không đăng |
| **Biên tập sau đăng** (`editor`) | mỗi giờ: kiểm chéo lại tin đã đăng khi nguồn đổi hay biến mất, đọc tín hiệu người đọc (Không hợp, bấm nguồn rồi thoát nhanh); **tự Gỡ** tin sai sự thật, đánh dấu tin yếu | `card.status='removed'` với `actor='agent:editor'` + lý do; hoặc hạ thứ tự | mọi lần Gỡ ghi `audit_log`, khôi phục được bằng lệnh |
| **Tối ưu** (`optimizer`) | đọc báo cáo tuần, viết phiên bản template mới, chạy `compose-bench`; tốt hơn bản đang chạy thì **tự áp** (template có version) | `config/content/templates/*@vN+1` | tệ hơn: không áp, giữ báo cáo |
| **Tổng biên tập số** (`issue`) | chọn tin chính và thứ tự, viết câu mở số | `issue`, `issue_card` | không có tin đạt: không gửi số hôm đó, báo vận hành |

### 0.3. Hệ quả cho thiết kế

- **Bỏ:** tin hằng ngày gửi CPO kèm nút Gỡ; trang "Đã đăng" để CPO rà. Thay bằng: Gỡ do agent biên tập; CPO vẫn có lệnh `worker card remove/restore` và nút Gỡ trong trang quản trị cho trường hợp khẩn, nhưng không phải quy trình hằng ngày.
- **Giữ Telegram cho người đọc** (gửi link ký, `/start`) và **cảnh báo vận hành** cho CPO (hệ thống hỏng: worker chết, API LLM lỗi kéo dài, sao lưu dừng, số hôm nay không gửi được). Cảnh báo vận hành không phải duyệt nội dung.
- **Không rơi về chữ mẫu:** mọi hàng "Rơi về bản template" ở §5 và §2 đọc là "trả lỗi cho vai Sửa; hết 2 vòng thì hoãn tin". API LLM lỗi tới 07:30 thì số đi với các tin đã có lớp AI; không có tin nào thì không gửi số hôm đó.
- **Đóng băng D10 vẫn áp cho Tối ưu:** từ 15/12 tới 25/12, Tối ưu chỉ viết đề xuất, không tự áp, để tuần đo không đổi.
- **Mỗi hành động agent là một dòng** `agent_action` (vai, đối tượng, quyết định, lý do, `model_version`, `prompt_version`, `template_version`, chi phí token, đảo ngược được không). Đây là nhật ký để đo agent theo thời gian và để huấn luyện vai sau (dữ liệu chọn, viết, sửa, gỡ).
- **Hướng tới tương lai:**
  - định tuyến model theo vai trong `config/ai-providers.json` (`roles.writer`, `roles.verifier`, `roles.editor`…), thêm model thứ hai là đổi cấu hình;
  - bộ đo theo vai (`select-bench`, `compose-bench`, `verify-bench` trên các ca sai đã biết) chạy mỗi lần đổi model hay template, làm cổng hồi quy;
  - nhãn sinh ra tự nhiên (Gỡ của agent, phản hồi người đọc, vòng sửa) đủ để sau này đánh giá và tinh chỉnh model riêng.

### 0.4. Rào kỹ thuật cho agentic first (outside voice 05/12/2026: 3 Critical, 6 High, 3 Medium; đã đưa hết vào plan)

1. **Kiểm có chứng bằng máy (Critical).** Kiểm chéo LLM phải trả, cho mỗi câu, các đoạn chứng là vị trí ký tự trong `record.text` của bản ghi được tham chiếu. Code kiểm: đoạn chứng là chuỗi con nguyên văn của đúng trường đó, và mọi số, mọi tên trong câu nằm trong một đoạn chứng. Không có đoạn chứng hợp lệ thì câu là `unsupported`. Nhãn của LLM không được tin một mình. Kiểm chéo chạy `temperature 0`, chỉ nhận câu hỏi từng ý, không nhận lý lẽ của vai Viết. `verify-bench` gồm các câu sai đã biết, phải bắt hết.
2. **Ngân sách chia cứng.** Một hàm tính trên `select_batch` + `compose_batch`; `select` ≤ trần − `compose.reserveTokens`, `compose` ≤ phần giữ. Trước khi viết một tin, giữ chỗ chi phí xấu nhất (viết + kiểm + 2 vòng sửa). Không đủ thì hoãn với lý do `budget`. Có test: `select` dùng hết phần của nó, `compose` vẫn đăng được.
3. **Hoãn là trạng thái thật (Critical).** Migration 008: `selection_proposal.status` thêm `compose_deferred`, cột `defer_count`, `next_retry_at`, `last_error_json`; `compose_batch.status` thêm `deferred`. Việc theo lịch `compose-retry` (`actor='agent:recovery'`) thử lại tối đa 3 lần với giãn cách, rồi lưu trữ và đếm vào báo cáo vận hành. Chọn lại cùng bản ghi không bị khoá chống trùng nuốt mất.
4. **Biên tập sau đăng chỉ Gỡ vì sự thật.** Chỉ Gỡ khi có bằng chứng sự thật:
   - nguồn trả 404 hay trường đã đổi, **hai lần kiểm liên tiếp**;
   - kiểm lại bằng máy thấy mâu thuẫn;
   - kiểm chéo mâu thuẫn có đoạn chứng hợp lệ.

   Các quy tắc đi kèm:
   - Tín hiệu người đọc (Không hợp, thoát nhanh) chỉ **hạ thứ tự**, không Gỡ; chỉ tính khi có ≥ 10 lượt mở và ≥ 30% người mở.
   - Tự khôi phục trong 72 giờ khi nguồn khớp lại. Agent khôi phục được chính hành động của mình (`undo_of`). Trần số lần Gỡ mỗi ngày; vượt trần thì cảnh báo vận hành.
   - Tin đã gửi trong số mà bị Gỡ: ghi `issue_correction`, bot nhắn **một tin đính chính** cho người đã nhận số đó.
5. **Tối ưu có tập giữ riêng.** Chia cố định theo hash lúc B1d2: tập dò (Tối ưu được xem) và tập giữ (không bao giờ xem). Chỉ áp phiên bản mới khi, trên tập giữ, **từng** kiểm không tệ hơn, tỷ lệ đạt trọn ≥ 70%, tỷ lệ câu không có chứng không tăng, N ≥ 30. Áp bằng con trỏ `template_active` trong DB, giữ con trỏ trước, không qua commit. Tự lùi khi tỷ lệ hoãn > 30% hay số tin đăng < 50% trung vị 7 ngày, hai ngày liền.
6. **Một đồng hồ đóng băng.** `content.templateFreeze { from: "2026-12-15", to: "2026-12-25" }` trong `config/worker.json`, kiểm trong hàm áp và CLI. 15–17/12 là nền trước tuần đo. Bỏ mọi mô tả đóng băng khác bằng chữ.
7. **Ngày không có số không đổ cho người đọc (Critical).** Mỗi ngày không gửi được số thì ghi `issue_skipped` (ngày, lý do, số tin đạt, số tin hoãn, token đã dùng). Báo cáo mốc 25/12 in kèm số số đã gửi trên số dự kiến. **Tuần thứ hai có dưới 3 số đã gửi vì lỗi hệ thống thì cửa sổ đo không hợp lệ**, phải đo lại, không bao giờ tự đạt hay tự trượt. Cảnh báo vận hành trước 07:45 khi số sắp rỗng.
8. **`agent_action` đủ để kiểm và để học.** Các cột:
   - vai, hành động, đối tượng;
   - `attempt` 0..2, `parent_id`, `undo_of`;
   - `decision_json`, `evidence_json` (value_refs, entity_refs, đoạn chứng);
   - `raw_output_text` cùng hash, `model_fingerprint`, `prompt_hash`, template id@version;
   - token, độ trễ, chi phí, đảo ngược được không;
   - `outcome`, `outcome_at`, `outcome_signal`.

   Bảng **chỉ thêm** (trigger như `audit_log`). Chữ thô giữ 90 ngày, sau đó chỉ còn hash. Không bao giờ lưu chữ tự do của hồ sơ người đọc, chỉ mã. Ứng viên bị loại và lỗi của vòng sửa đều được lưu, để sau này có cặp tốt/xấu mà tinh chỉnh.
9. **Đổi model phải qua bộ đo.** Có `model_binding(role, model_id, params_hash, eval_run_id, approved_at, metrics_json)`. Vai không chạy khi model và tham số hiện tại chưa có lần đo đạt. Ghi dấu vân tay nhà cung cấp lúc khởi động, để FPT đổi model ngầm thì thấy. `config/ai-providers.json` thêm khối `roles` (writer, verifier, editor, optimizer, issue) với tham số riêng mỗi vai.
10. **Câu nối cá nhân sinh sau khi chữ tin đã chốt**, ngân sách riêng, trần tổ hợp mỗi số. `personal_clause_miss` ghi lý do (`budget` hay `check_fail`).
11. **Hết việc tay trong đường cứu:** thử lại, khôi phục và hoãn đều là việc theo lịch với `actor='agent:recovery'`; CLI chỉ để can thiệp. Báo cáo vận hành hằng ngày gồm số tin bị bỏ, hoãn, Gỡ. Người chưa `/start` vẫn là việc của CPO khi mời, không phải mỗi số.
12. **Bỏ nhánh chữ mẫu khỏi đặc tả:** sơ đồ §2 và cột "Hệ quả" ở §5 đọc theo §0.3 (trả lỗi cho vai Sửa, hết vòng thì hoãn). `compose_batch.status='fallback'` và `card.text_origin='template'` chỉ còn cho dòng cũ, không sinh mới.

### 0.5. Radar Factory (CPO chốt 05/12/2026)

Dây chuyền dùng chung cho mọi tin cào về sau, không vá theo bộ dữ liệu hiện có.

| # | Quyết định | Chốt |
|---|---|---|
| F1 | Kiểm chéo chặt tới đâu | **Chặt sự thật, thả diễn đạt.** Mọi số và mọi tên trong câu phải có nguyên văn trong nguồn (ghép nhiều đoạn chứng được). Câu chỉ bị chặn khi kiểm chéo chỉ ra mâu thuẫn, hoặc thiếu chứng cho một số hay một tên. Câu diễn đạt lại bằng tiếng Việt được qua. Tiêu đề do bộ kiểm máy giữ, không qua kiểm chéo |
| F2 | Template | **Một template chuẩn hoá, mở rộng được, linh hoạt, đa hướng, ít file, không overfit theo nguồn** (thiết kế dưới) |
| F3 | Đăng bao nhiêu | **Radar hiện mọi tin đạt kiểm** (luồng liên tục); **bản tin 08:00 lấy tối đa 10 tin** do agent Tổng biên tập xếp hạng (độ mới, độ liên quan, đa dạng nguồn và làn) |
| F4 | Model kiểm chéo | **Vai Auditor dùng `Qwen3.8-27B`**, cùng API và key FPT với `gemma-4-31B-it` (vai Viết). Đã thử 05/12/2026: model có trên FPT; mặc định trả rỗng vì là model "thinking", phải gửi `chat_template_kwargs.enable_thinking=false` (hoặc bật suy nghĩ và tăng `max_tokens`, cấu hình được theo vai) |

**Template chuẩn hoá (F2).** Một file `config/content/template.json`, có `version`, thay cho 5 file hiện có:

```
template.json
├─ base        khung prompt, giọng (prd/00 §6.2), luật chung, khuôn ra có tham chiếu,
│              cụm rào, danh mục tên chung
├─ outputs     các khuôn đầu ra: item (tiêu đề ≤ 90, tóm tắt ≤ 220, nhận định ≤ 160),
│              lead (nhận định ≤ 280), issue_intro (≤ 160), personal_clause (≤ 100)
├─ roles       writer, editor, auditor, publisher, manager (CPO 05/12/2026): mỗi vai
│              một model và tham số riêng (temperature, thinking, max_tokens, timeout)
├─ facets[]    lớp phủ khai báo, mỗi lớp có `when` (event_type, lane, nguồn thuộc
│              nhóm nào, evidence, ngôn ngữ, thị trường) và chỉ thêm `rules`,
│              `output` ghi đè, `hedge`. Không lớp nào gắn với một nguồn cụ thể;
│              tin không khớp lớp nào vẫn chạy bằng base
└─ examples[]  kho ví dụ thật (có link), gắn nhãn facet; prompt lấy k ví dụ khớp
               facet nhất và đa dạng nhất, không lấy theo nguồn
```

- **Mở rộng:** nguồn mới, kiểu sự kiện mới chạy ngay bằng base. Cần cách viết riêng thì thêm một facet, không thêm file. Ngôn ngữ hay thị trường mới cũng là một facet (`when.language`, `when.market`), hợp với hướng toàn cầu (`market-worldwide`).
- **Không overfit:** `when` chỉ được dùng thuộc tính chung (kiểu sự kiện, làn, nhóm nguồn, evidence), không dùng mã nguồn hay mã tin. Bộ kiểm cấu hình từ chối facet vi phạm.
- **Tối ưu:** agent Tối ưu chỉ sửa `rules`, `facets`, `examples` và tăng `version`; con trỏ `template_active` trỏ vào phiên bản; áp theo tập giữ (§0.4 mục 5).
- **Kiểm cấu hình:** schema có test: mọi `when` dùng khoá hợp lệ, mọi ví dụ có `input_ref` trỏ được tới `data/` và có URL, giới hạn độ dài hợp lệ.

**Năm vai** (CPO 05/12/2026), thay tên các vai ở §0.2:

| Vai | Làm gì | Gộp từ §0.2 | Model mặc định |
|---|---|---|---|
| **Writer** | viết tiêu đề, tóm tắt, nhận định theo template | Viết | `gemma-4-31B-it` |
| **Editor** | sửa bản viết theo lỗi (vòng sửa ≤ 2); sau đăng kiểm lại mỗi giờ, tự Gỡ, đính chính | Sửa + Biên tập sau đăng | `gemma-4-31B-it` |
| **Auditor** | kiểm chéo từng câu với nguồn, trả đoạn chứng | Kiểm (phần LLM) | `Qwen3.8-27B`, thinking tắt |
| **Publisher** | đăng lên Radar, xếp hạng top 10, chốt số, gửi bản tin | Tổng biên tập số | tất định; LLM chỉ viết câu mở số |
| **Manager** | điều phối dây chuyền, ngân sách token, tối ưu template, cảnh báo vận hành | Tối ưu + điều phối | `gemma-4-31B-it` |

Vai Chọn (S5a) giữ nguyên tên kỹ thuật `select`. `agent_action.role` dùng đúng 5 tên trên cùng `select`.

**Rào thi công Radar Factory** (outside voice 05/12/2026: 3 Critical, 12 High, 7 Medium):

*Làm ngay, phiên B1d3:*
1. **Đoạn chứng là mảng.** Câu đạt khi mọi số và tên nằm trong **hợp** các đoạn chứng, có thể từ nhiều bản ghi. Có ca bench hai bản ghi.
2. **Tiêu đề không gửi Auditor.** Số trong tiêu đề phải xuất hiện ở một câu tóm tắt đã đạt; tên trong tiêu đề phải là thực thể của tin.
3. **Ngày nguyên văn trong chữ nguồn được chấp nhận** ("hạn nộp 20/12/2026"); vẫn cấm từ chỉ thời gian tương đối.
4. **Auditor là phụ thuộc bắt buộc theo vai:**
   - tham số vai `thinking:false`, `temperature 0`, timeout riêng;
   - lúc khởi động gọi thử một lần, trả rỗng thì báo lỗi hạ tầng;
   - **bỏ đường lùi** `verifierLlm ?? llm` và cờ `skipVerifier` khi chế độ là `llm`; tin chỉ được đăng khi có `audited_by`;
   - trả 0 phán quyết hay sai khuôn là **lỗi hạ tầng** (thử lại một lần, rồi hoãn với lý do `audit_infra`), không phải nội dung trượt.
5. **Chi phí theo model:** dòng chi phí của Auditor ghi đúng model Qwen; ngân sách giữ chỗ cho cả Viết lẫn Auditor.
6. **`template.json` và luật gộp facet:**
   - mỗi facet có `priority` nguyên; giá trị đơn lấy facet ưu tiên cao nhất; trùng ưu tiên mà xung đột là lỗi cấu hình;
   - `rules` nối thêm, trừ khi có `replace_rules`;
   - điều kiện tách `source_language`, `output_language`, `market`, có `unless`;
   - băm template đã gộp vào `prompt_version`.
7. **Ví dụ không rò tập giữ:** mỗi ví dụ mang khoá lựa chọn; khi đo trên tập giữ thì bỏ ví dụ thuộc tập giữ; giới hạn số ví dụ và số ký tự.
8. **Phiên bản bất biến:** mỗi phiên bản là một bản chụp theo hash nội dung, cộng con trỏ `template_active`; `agent_action` ghi `id@version#hash`. Không sửa đè file đang chạy.
9. **Kiểm khi agent Tối ưu sửa template:**
   - đúng schema; không khoá theo mã nguồn;
   - lint cấm luật nới bộ kiểm (như "số xấp xỉ được phép") và cấm chữ kiểu chỉ dẫn;
   - `verify-bench` bắt 100% câu sai; tôn trọng đóng băng;
   - lưu bản so sánh prompt.
10. **Test chuyển đổi:** dựng prompt cho 20 bản ghi thật từ 5 file cũ và từ `template.json`; hai bên phải tương đương (khác biệt có chủ ý thì ghi rõ). Chữ của vai Auditor và Biên tập không bao giờ lọt vào prompt của vai Viết.

*Phiên sau, ghi để không quên:*
- **B1b:** gộp trùng giữa các nguồn khi đăng (theo `story_id` + `same_cos`, một tin chính, các tin còn lại vào "Tin cùng chuyện").
- **B1c:**
  - trần hiển thị theo nguồn và làn, gộp tin trên Radar;
  - bộ xếp hạng tất định cho top 10 (độ mới, tầng nguồn, đa dạng nguồn và làn, độ mạnh của chuyện); chưa dùng tín hiệu người đọc khi n = 20–30;
  - kiểm chéo song song có giới hạn, chốt 07:15.
- **B1e hoặc sau:**
  - bảng bí danh thực thể (dạng có dấu và không dấu, tên viết tắt, tên tiếng Việt);
  - chuẩn hoá đơn vị và độ lớn tiền ($1.2M, 30 million, €2bn);
  - phân loại vị từ (nhân quả, ý định, so sánh) để đòi chứng cả khi câu không có số hay tên;
  - bộ ca khó cho trình đọc số bằng chữ ("trong năm công ty", "hàng trăm").

## 1. Quyết định (design review, 05/12/2026, CPO)

| # | Câu hỏi | Chốt |
|---|---|---|
| G1 | Màn đầu của Radar và của bản tin | **Tin chính lên đầu.** Thứ tự: tin chính → các tin của số hôm nay → "Liên quan" → chip làn và Chủ đề. Màn đầu (390 px) phải thấy tin chính, không thấy bộ lọc trước |
| G2 | "Vì sao đáng đọc" | **LLM viết theo template**, không có người duyệt từng dòng (G6 thay cho lựa chọn ban đầu "CPO duyệt") |
| G3 | Một tin gồm gì | **Tóm tắt AI + Nhận định + câu nối với người đọc**, cộng link nguồn. Ba lớp, xem §3 |
| G4 | Cá nhân hoá hiện thế nào | **Lồng vào nội dung tin**, không có nhãn hay khối thô "Liên quan tới bạn". Ví dụ: "…đúng mảng voicebot mà FPT.AI đang bán", không phải một ô riêng ghi "Liên quan tới bạn" |
| G5 | Câu chữ sinh ra từ đâu | **Template nội dung có phiên bản**, LLM đọc template để viết. Thiết kế từ đầu, không vá sau (§4) |
| G6 | Người đứng ở đâu trong dây chuyền | **Tự động hoàn toàn, đăng ngay.** Không có hàng chờ duyệt, không có cửa sổ phủ quyết. Lớp chặn trước khi đăng là bộ kiểm tự động (§5). Sau khi đăng: CPO nhận tin Telegram kèm nút Gỡ, mọi lần Gỡ và phản hồi thành dữ liệu tối ưu (§7) |
| G7 | Đầu trang (mặc định Claude chọn, CPO đổi được) | Logo chữ `RIGHTLY`; tên màn là "Radar" (G9), nên đầu trang không lặp "Radar". Không đặt tagline trên app (`prd/00` §6.1: app dùng product line + tên tầng). Ẩn chip "Prototype" ở bản công khai |
| G9 | Tên màn chính | **"Radar" thay "Hôm nay"** (CPO, 05/12/2026: "hay và thú vị hơn"). Trùng tên tầng 01 của brand (`prd/00` §4), đúng vai: màn này là Radar. Đường dẫn `/` giữ nguyên. Chữ "hôm nay" chỉ còn trong câu văn chỉ ngày |
| G8 | Nguồn gốc tin (mặc định Claude chọn) | Mỗi tin **một** dòng nguồn (tên nguồn · ngày · link), bấm mở trang `/sources` liệt kê nguồn, cách lấy, cờ D11. Bỏ băng cảnh báo lặp ở đầu mỗi làn |

**G6 đổi các quyết định trước (CPO chủ động đổi, ghi lại để không ai làm theo bản cũ):**
- bản ghi nhớ `docs/memos/ban-tin-chu-y-truoc.md` (đã xoá 08/12/2026) mục 4 ("tự đăng chỉ bật lại khi bộ đo đạt ngưỡng") và `06` D3 ("lớp bảo vệ: chỉ thẻ CPO duyệt mới lên");
- A0 §4.5 "LLM chỉ chọn và gắn nhãn, không viết chữ, không trả số" (`05-lat-a0.md`). Thay bằng: **LLM viết chữ theo template; số và tên trong chữ phải có trong dữ liệu đầu vào, máy kiểm** (§5). LLM vẫn không chấm điểm (nguyên tắc `prd/01` §8);
- trang duyệt `/duyet` và E4 "nhãn duyệt" (không còn duyệt). Nhãn học lấy từ Gỡ và phản hồi người đọc (§7).

**Rủi ro CPO đã nhận khi chọn G6.** Bộ đo S5a trên dữ liệu thật: LLM bắt được 58,2% tin người chọn, và **57,1% thẻ LLM đăng là tin người đã bỏ** (ROADMAP §7, 04/12/2026). Đăng ngay nghĩa là 20–30 chuyên gia trong đợt đo sẽ thấy cả các tin đó. Không thêm cổng người duyệt (CPO đã bác 6A, 6C). Thay vào đó B làm ba việc giảm hại, không chặn dây chuyền:
1. trần 3 thẻ mỗi lô (`maxPublishPerBatch`, đã có) và trần số tin mỗi số;
2. bộ kiểm tự động §5 chặn tin sai sự thật (số, tên, link). Tin không đáng đọc thì bộ kiểm không chặn được; việc đó để vòng tối ưu §7 lo;
3. ~~Gỡ một chạm từ Telegram~~ → agent Biên tập sau đăng tự Gỡ (§0.2).

## 2. Dây chuyền

```
06:00 VN  fetch → records → select (S5a: chọn id, làn, thực thể)            [đã có]
                                   │ proposal
                                   ▼
          compose (LLM + template theo section và event_type)   ── viết tom_tat, nhan_dinh, tieu_de
                                   │
                                   ▼
          check (máy, §5): khuôn có tham chiếu · độ dài · giọng · số · tên · phủ định
                                   │      · gán bản ghi · thời gian · mức chắc chắn · trích dẫn · link
                 ┌─────────────────┼──────────────────────────────┐
              đạt│           trượt lớp chữ                  trượt chọn (S5a)
                 ▼                 ▼                              ▼
             publish        publish bản template          quarantined (như S5a)
             (chữ LLM)      (renderCard, không chữ LLM;
                 │           ghi compose_failed + lý do)
                 └────────┬────────┘
                          ▼
          card published ── issue tự chốt sau lô cuối ── bot DM link ký cho từng người (§6.4)
                          │                               agent Biên tập: kiểm lại mỗi giờ, tự Gỡ (§0.2)
                          ▼
          lúc đọc: lấy câu nối cá nhân đã sinh sẵn lúc compose (§3.3); không có thì không hiện
                          ▼
          đo: mở · bấm · Đáng đọc/Không hợp · chia sẻ · Gỡ  ──► báo cáo theo template_version (§7)
```

- Trượt lớp chữ **không chặn** tin: tin vẫn lên bằng chữ dựng từ mẫu `config/event_types.json` như hiện nay. Mỗi tin lưu `text_origin` (`llm` hay `template`) để đo hai loại riêng.
- Lô `compose` lỗi mạng hay LLM từ chối: thử lại một lần, rồi rơi về bản template. Không có tin nào bị giữ chờ người.

## 3. Ba lớp của một tin

### 3.1. Khuôn (một tin trong số bản tin và trên Radar)

```
[làn] · [nguồn] · [ngày]                                  ← dòng meta, 13 px, muted
Tiêu đề: sự kiện là gì, chủ ngữ là thực thể               ← 18–20 px đậm, tối đa 2 dòng, không cắt giữa từ
Tóm tắt (≤ 220 ký tự): chuyện gì xảy ra, số liệu từ nguồn   ← 16 px
Nhận định (≤ 160 ký tự): vì sao người làm AI/automation nên để ý,
  câu nối cá nhân lồng ở cuối nếu khớp hồ sơ (§3.3)       ← 16 px, ink
Nguồn ↗ (link gốc) · Chia sẻ · Đáng đọc / Không hợp        ← hàng hành động, mục chạm ≥ 44 px
```

Tin chính (G1) dùng cùng khuôn, tiêu đề 24 px, nhận định được dài tới 280 ký tự.

### 3.2. Tóm tắt và Nhận định (dùng chung cho mọi người đọc)

- Sinh **một lần mỗi tin** lúc `compose`, lưu cùng thẻ, kèm `template_id@version`, `model_version`, `prompt_hash`.
- **Tóm tắt** chỉ nói lại điều nguồn nói. **Nhận định** được suy luận (vì sao quan trọng, nghĩa là gì cho người làm sản phẩm AI) nhưng không được đưa sự kiện mới: không số mới, không tên mới, không "theo nguồn tin" không có thật.
- Giọng: `prd/00-brand.md` §6.2 (ngắn, khẳng định, không cường điệu, người trong ngành nói với người trong ngành) và cụm cấm của `config/voice_lint.json`.

### 3.3. Câu nối cá nhân (lồng trong Nhận định)

- Chỉ có khi người đọc đã đăng nhập và có hồ sơ, **và** máy khớp được: thực thể hay tên trong thẻ khớp sản phẩm/đối thủ đã khai (gập tên như S5a `foldName`), hoặc nhãn `segment:*` khớp nhóm khách (luật cũ của "Liên quan tới bạn", `06` §7). Không khớp thì **không có câu nối**; không ép liên quan.
- Khớp được chuẩn hoá về **mã trong DB**: `entity_id` hay nhãn `segment:*`, kèm **vai trò** `own` (sản phẩm của người đọc), `competitor`, `segment`. Chữ tự do trong hồ sơ không bao giờ vào khoá cache hay vào prompt nguyên dạng.
- Khi khớp: LLM viết một mệnh đề ≤ 100 ký tự theo template `noi_ca_nhan`, chèn vào cuối Nhận định. Đầu vào chỉ gồm thẻ, **tên chuẩn của thực thể đã khớp** và vai trò. Bộ kiểm §5 chạy lại, cộng: không câu mệnh lệnh, không xưng "bạn/anh/chị" trực tiếp; trượt thì bỏ câu nối, giữ Nhận định chung.
- **Sinh trước lúc `compose`, không sinh lúc đọc:** với mỗi thẻ trong số, sinh câu cho mọi tổ hợp khớp đang có trong `reader_profile`. Trang không bao giờ chờ LLM; trượt cache thì không hiện câu nối và tăng bộ đếm `personal_clause_miss`.
- **Khoá cache `(card_id, template_version, model_version, vai trò, danh sách entity_id/segment đã sắp)`**, không theo người: hai người cùng khai "voicebot" là sản phẩm của mình dùng chung một câu; người khai voicebot là đối thủ nhận câu khác. Ở 100k người đọc, số lần gọi LLM tăng theo số tổ hợp khớp, không theo số người.
- Hồ sơ là dữ liệu cá nhân: ô hồ sơ ≤ 40 ký tự, không xuống dòng; khi đưa vào prompt thì escape và đặt trong khối DATA như bản ghi nguồn (`prd/06` §3 #6). `personal_clause` không chứa chữ tự do của người đọc nên không cần xoá theo DSAR, nhưng vẫn nằm trong bảng thời hạn lưu (xoá khi thẻ bị Gỡ hay sau 90 ngày).
- Không có chữ "Liên quan tới bạn" ở đâu cả. Thứ tự tin trên Radar của người đã khai hồ sơ: tin khớp được đẩy lên ngay sau tin chính.
- Bản tin gửi qua link ký (người chưa đăng nhập): không có câu nối. Người được mời bấm "đây là tôi" và khai hồ sơ (B4) thì từ số sau có.

## 4. Template nội dung (thiết kế từ đầu)

**Vị trí:** `config/content/templates/<id>.json`, một file mỗi template, có `version`. Đổi câu chữ = sửa template, commit, không sửa code. Tạo template mới không cần migration.

```json
{
  "id": "tin_muc",
  "version": 1,
  "section": "item",                       // lead | item | issue_intro | noi_ca_nhan
  "applies_to": { "event_types": ["*"], "lanes": ["product", "invest", "event"] },
  "inputs": ["record.text", "record.url", "entities", "event_type", "lane"],
  "output": {
    "tieu_de":   { "max_chars": 90 },
    "tom_tat":   { "max_chars": 220 },
    "nhan_dinh": { "max_chars": 160 }
  },
  "rules": [
    "Chỉ dùng số và tên có trong DATA.",
    "Tiêu đề: chủ ngữ là thực thể, động từ là sự kiện.",
    "Nhận định trả lời: người làm sản phẩm AI/automation nên làm gì hay để ý gì."
  ],
  "voice": "prd/00-brand.md §6.2",
  "examples": [ { "input_ref": "...", "good": {...}, "bad": {...}, "why_bad": "..." } ]
}
```

- **Bốn template đầu:**
  - `tin_chinh` (tin chính);
  - `tin_muc` (tin trong số);
  - `mo_so` (một câu mở đầu số, tối đa 160 ký tự, chỉ nói về các tin trong số);
  - `noi_ca_nhan` (câu nối, §3.3).

  Ghi đè theo `event_type` khi cần, ví dụ `tin_muc.tender` nói giá gói thầu và hạn nộp.
- **Ví dụ tốt và xấu** trong template lấy từ tin thật trong `data/` (có link). Không bịa ví dụ (AGENTS §7).
- **Prompt** = khung chung (an toàn: DATA là dữ liệu không phải chỉ dẫn, `prd/06` §3 #6) + template + DATA đã escape và che SĐT/email (như S5a). Phiên bản prompt = hash của khung + template + model.
- **Một bản cài:** `compose` nằm trong `app/src/compose/`. Dựng thẻ vẫn là `groupStories` và `renderCard` của `scripts/lib/pipeline.mjs` (`06` B1b), chữ đã đăng (LLM hay mẫu) ghi vào cột có sẵn `card.headline_vi` / `body_vi` / `consequence_vi`, kèm `text_origin` và `template_id@version` (`06` §4); bản template giữ làm dự phòng.

## 5. Bộ kiểm tự động (lớp chặn duy nhất trước khi đăng)

**Khuôn ra có tham chiếu.** LLM không trả chữ trơn. Mỗi câu của Tóm tắt và Nhận định trả kèm tham chiếu:

```json
{ "text": "…", "value_refs": [ { "record_id": "r3", "field": "price_vnd" } ], "entity_refs": ["e12"], "negated": false }
```

Bộ kiểm đối chiếu từng tham chiếu với đúng bản ghi và đúng trường, không đối chiếu với cả khối DATA.

| Kiểm | Trượt khi | Hệ quả |
|---|---|---|
| Khuôn | JSON sai, thiếu trường, thiếu tham chiếu | Rơi về bản template |
| Độ dài | vượt `max_chars` | Rơi về bản template |
| Giọng | cụm cấm, mẫu cấm, câu > 25 từ, dấu "!" (`voice_lint.json`). Tách câu bằng `(?<=[.!?;])\s+`, bỏ qua dấu chấm giữa hai chữ số và viết tắt (`TP.HCM`) | Rơi về bản template |
| Số | (a) mọi số trong câu, **kể cả số viết bằng chữ** (một…mười, trăm, nghìn, triệu, tỷ, "một nửa"), sau chuẩn hoá phải bằng đúng giá trị của một `value_refs` của chính câu đó; (b) tập số cho phép chỉ lấy từ **trường số và ngày có kiểu** của bản ghi, không lấy từ mã định danh (`notice_code`, `externalId`…) hay chữ tự do; (c) khớp nguyên token, không khớp chuỗi con; (d) cấm câu so sánh bội số hay tỷ lệ ("gấp ba", "tăng 40%") trừ khi giá trị đó là một trường có sẵn | Rơi về bản template |
| Tên | tên riêng trong câu phải là tên chuẩn hay bí danh của một `entity_refs` của câu, hoặc nằm nguyên văn trong `record.text` của bản ghi được tham chiếu. Danh mục tên chung được miễn (`AI`, `API`…) là file `config/content/generic_names.json` | Rơi về bản template |
| Phủ định | câu có từ phủ định ("không", "chưa", "chẳng", "bác bỏ", "huỷ") mà đoạn nguồn của bản ghi được tham chiếu không có phủ định tương ứng; hoặc `negated` khác với nguồn | Rơi về bản template |
| Gán nhầm bản ghi | một giá trị được gán cho thực thể hay kênh khác với bản ghi chứa nó (ví dụ tổng `n_ads` ba nền tảng mà câu nói "trên Facebook") | Rơi về bản template |
| Thời gian | có từ chỉ thời gian tương đối ("hôm qua", "tuần này", "vừa", "mới đây"); ngày tuyệt đối khác trường ngày có kiểu | Rơi về bản template |
| Mức chắc chắn | sự kiện có `evidence_class: secondary` (ví dụ `funding`, `leadership_change`) mà câu thiếu cụm rào ("theo …", "được cho là") của template | Rơi về bản template |
| Trích dẫn | có ngoặc kép hay lời dẫn mà đoạn trong ngoặc không phải nguyên văn `record.text` | Rơi về bản template |
| Link | có URL trong chữ | Rơi về bản template (link nguồn do code gắn) |
| Ngôn ngữ | tỷ lệ từ tiếng Việt quá thấp. Chỉ cảnh báo, không chặn: câu ngắn nhiều tên sản phẩm tiếng Anh dễ bị nhận nhầm | Ghi `compose_check`, vẫn đăng |

- **Cổng bật đường LLM:** `compose` chỉ được bật khi **mọi** kiểm trong bảng trên đã có và có test. Thiếu một kiểm thì cả số đi bằng chữ mẫu, và tin Telegram ghi rõ "số này dùng chữ mẫu". Bộ kiểm làm dở không được coi là cổng.
- **Tuổi tin:** `publish` không đăng sự kiện có `occurred_at` cũ hơn 14 ngày (cấu hình được). Chữ mẫu đang chèn `{observed_vn}` (ngày quan sát) vào tin `launch`/`repo_launch` phải đổi sang ngày xảy ra, có fixture bản ghi được quan sát lại.
- Mọi lần trượt ghi `compose_check` (thẻ, kiểm nào, đoạn vi phạm) và đếm trong `worker metrics`. Tỷ lệ rơi về chữ mẫu của một template > 30% trong ngày thì nhắn CPO: đó là dấu hiệu cổng hay template hỏng, không phải nội dung xấu.
- Bộ kiểm có test riêng từ tin thật: mỗi luật một ca đạt, một ca trượt, gồm ca phủ định, ca số viết bằng chữ, ca hai bản ghi cùng chuyện, ca bản ghi quan sát lại. `compose-bench` chạy `compose` trên các tin người đã chọn trong `config/selection/`, in tỷ lệ đạt của **từng** kiểm. Không phải cổng bật tắt (G6), chỉ để thấy.
- Bộ kiểm chặn **sai sự thật dễ bắt**, không chặn **nhạt** và không bắt được mọi sai. Phần còn lại do lượt LLM kiểm chéo (§5.1) và báo cáo tuần (§7).

### 5.1. Lượt LLM kiểm chéo (tự động, thay người đọc)

- Sau khi bộ kiểm máy đạt, một lần gọi LLM thứ hai nhận **đoạn nguồn của các bản ghi được tham chiếu** và chữ vừa viết, trả JSON: mỗi câu `supported` / `unsupported` / `contradicted` kèm đoạn nguồn làm chứng. Có câu không `supported` thì rơi về chữ mẫu, ghi `compose_check` kiểm `verifier`.
- Template riêng `kiem_cheo` (có phiên bản như mọi template). Không thấy chữ đã viết trước khi đọc nguồn: prompt đặt nguồn trước, chữ sau, và yêu cầu trích đoạn chứng.
- Chi phí: một lần gọi thêm mỗi tin (≤ 10 tin mỗi số), tính vào cùng trần token.
- Giới hạn đã biết: `config/ai-providers.json` hiện chỉ có một LLM (`fpt-gemma`), nên lượt này là model tự kiểm chính nó và bỏ sót lỗi giống nhau. Cấu hình `compose.verifierModel` có sẵn để đổi khi thêm model thứ hai; thêm model là việc ngoài B.
- Mỗi tuần, `content-report` chạy lượt kiểm chéo trên **toàn bộ** tin đã đăng của tuần và in số câu `unsupported` / `contradicted` lọt qua. Đây là con số chất lượng chính, thay cho việc người đọc 20 tin.

## 6. Thiết kế màn hình (B2a, B4)

### 6.1. Radar `/`

- Màn đầu 390 px: đầu trang (G7) → **tin chính** (§3.1) → 2–3 tin kế. Bộ lọc làn và Chủ đề xuống dưới các tin của số hôm nay (G1).
- Tin dạng **danh sách có đường kẻ**, không xếp chồng thẻ có bóng. Mỗi tin là `<article>` có tiêu đề là `<a href="/news/<card>">` (sửa F1: thẻ hiện là `role=button`). Link nguồn là link thứ hai, mở tab mới.
- Bỏ: nhãn "Mới" trên mọi tin, chip "+0", băng nguồn gốc lặp (G8), chip "Prototype" (G7).
- Làn chưa có nguồn ("Nỗi đau đang lên"): một dòng "Chưa có nguồn cho làn này", không hiện khung rỗng.

### 6.2. Trang tin `/news/<card>`

Khuôn §3.1 đầy đủ (không cắt tiêu đề) + trích nguyên văn ngắn từ nguồn nếu cờ D11 cho phép + "Tin cùng chuyện" (theo `story_id`) + nút Chia sẻ. Thẻ bị Gỡ: 410, "Tin đã được gỡ" kèm link về Radar.

### 6.3. Bản tin `/issues/<số>`

```
RIGHTLY Radar — Số 7 · Thứ Hai 14/12/2026
[mo_so: một câu nói số hôm nay có gì]
━ Tin chính (khuôn lớn)
━ 3–9 tin (khuôn §3.1), xếp theo làn
━ cuối trang: "Chia sẻ số này" · "Nhận vào Telegram" · link Radar
```

Đọc trọn trong 2–3 phút ở 390 px. Không cần đăng nhập. Mở bằng link ký thì đếm theo người (D9).

### 6.4. Gửi số (tự động, G6)

- Người được mời bấm link `t.me/<bot>?start=<mã mời>` (CPO gửi một lần). Bot ghi `chat_id` cho `invitee` đó.
- Sau lô cuối buổi sáng, worker tự chốt số rồi **bot nhắn riêng từng người** link ký `/issues/<số>?r=<mã>`. Đây là cách giữ phép đo theo người (D9) mà không cần CPO gửi tay. Người chưa bấm `/start` thì `worker issue send` in link để CPO gửi qua kênh khác.
- Mã `r` ký theo **(người, số)**, không dùng lại giữa các số. Trang `/issues/` gửi `Referrer-Policy: no-referrer` để mã không lộ khi bấm sang nguồn. Mỗi lần gửi thành công ghi `delivered_at` theo người và theo số.
- Đếm "mở" chỉ khi beacon báo trang hiện thật (tab đang xem, ≥ 5 giây). Lượt chạm thô ghi riêng một cột. Link bị chuyển tiếp vào nhóm thì nhiều người mở cùng một mã: báo số trình duyệt khác nhau theo mã để thấy.
- Giờ gửi và nhịp do CPO chốt (`06` §8). Số không có tin nào thì không chốt, không gửi.

### 6.5. Kiểu chữ, khoảng cách, khả năng tiếp cận

- **Chữ:** nội dung 16 px (prototype 15 px), dòng meta 13 px, không dưới 13 px cho chữ đọc (F6). Độ dài dòng 60–70 ký tự trên màn rộng (`max-width: 68ch`, F6: hiện ~85ch).
- **Thứ bậc (F5):** sự kiện là tiêu đề đậm; tên thực thể nằm trong tiêu đề, không tách thành dòng đậm riêng phía trên.
- **Mục chạm:** ≥ 44 px mọi nơi (hiện `.btn.sm` 36 px, `.seg` 38 px, `.u-rel-set` 32 px).
- **Màu:** giữ token prototype (`--bg #F4F6FB`, `--ink #151A2D`, `--muted #5F6980`, `--accent #2F45D8`, màu làn, chế độ tối). Tương phản hiện đạt (muted trên nền ≈ 5,1:1).
- **Tiêu điểm:** giữ vòng `:focus-visible` 3 px. Link phải là `<a>` (F1).
- **Chữ số:** số có nhãn ("12 người theo dõi", không "12" trơn); trích dẫn cắt ở ranh giới câu, không giữa mệnh đề (F12).

### 6.6. Trạng thái

| Màn | Đang tải | Rỗng | Lỗi | Khác |
|---|---|---|---|---|
| Radar | SSR, không skeleton | "Chưa có tin mới hôm nay. Số gần nhất: …" + link | Nguồn lỗi: không hiện cho người đọc; CPO nhận Telegram | Làn không nguồn: một dòng |
| `/news/<card>` | SSR | — | 404 | Gỡ: 410 |
| `/issues/<số>` | SSR | Không có số rỗng | Số chưa chốt: 404 | Tin bị Gỡ: "1 tin đã được gỡ" |
| Hồ sơ | — | Chưa khai: một dòng mời khai sau tin chính, không chặn đọc | Lưu lỗi: giữ chữ đã nhập, báo lỗi | — |
| Cookie (D8) | — | — | — | Banner một dòng ở đáy, không che tin chính |

### 6.7. Hành trình người đọc mới (từ link chia sẻ)

| Bước | Thấy | Cần cảm thấy |
|---|---|---|
| 1. Mở `/news/<card>?s=` | Tin đầy đủ, nguồn rõ | "Tin này có thật, viết gọn" |
| 2. Cuộn | Tin cùng chuyện, 3 tin chính của hôm nay | "Còn nhiều thứ như vậy" |
| 3. Bấm "Nhận mỗi sáng" | Đăng nhập Google, hồ sơ 3 ô (sản phẩm, đối thủ, nhóm khách), bỏ qua được | Không bị ép (F4: hiện đòi đăng nhập trước) |
| 4. Số sau | Nhận định có câu nối với sản phẩm của họ | "Cái này viết cho mình" |

## 7. Vòng tối ưu

- **Tín hiệu theo tin:** mở, bấm nguồn, Đáng đọc / Không hợp (E2), chia sẻ (E3), CPO Gỡ, `text_origin`, `template_id@version`.
- **Báo cáo hằng tuần** `worker content-report`, bản trung thực với 20–30 người:
  - **số đếm thô kèm mẫu số**: đã gửi, đã nhận (`delivered_at`), đã mở, bấm nguồn theo tin, Đáng đọc / Không hợp, Gỡ;
  - bảng trượt kiểm theo lý do và theo template;
  - **kiểm chéo lại toàn bộ tin đã đăng trong tuần** (§5.1, tự động), số câu không có chứng lọt qua, kèm đoạn vi phạm. Với cỡ mẫu này, đây là con số chất lượng chính;
  - một dòng cố định: "Chưa đủ mẫu để so phiên bản template hay so `llm` với `template` trước 25/12." So `llm` với `template` không ngẫu nhiên (chữ mẫu rơi vào tin khó và lúc LLM lỗi), nên không dùng để kết luận.
- **Ai đổi template:** `content-report --propose` để LLM đọc báo cáo và các đoạn vi phạm, viết đề xuất sửa template vào `data/content-proposals/` (không tự áp dụng). Agent áp dụng bằng commit khi lỗi lặp lại hoặc một kiểm trượt > 30%. Lý do ghi là phán đoán biên tập, không ghi là "số liệu cho thấy". Mỗi thay đổi là một `version` mới.
- **Đóng băng (D10):** đổi template được tới hết 15/12. Tuần đo thứ hai (18–24/12) giữ nguyên template, chỉ sửa lỗi bộ kiểm.
- **A/B tự động** (chia người đọc giữa hai phiên bản) để sau B: 20–30 người không đủ mẫu.

## 8. Phát hiện của design review và cách xử lý

| # | Phát hiện | Xử lý |
|---|---|---|
| F1 | Thẻ là `role=button`, không phải link | §6.1: tiêu đề là `<a>` |
| F2 | Màn đầu không có tin (tin đầu ở ~900 px) | G1, §6.1 |
| F3 | Cơ hội chỉ có một trạng thái | Ngoài B (Cơ hội hoãn) |
| F4 | Đăng ký nhận digest đòi đăng nhập trước | §6.7 bước 3; đọc không cần đăng nhập (D3) |
| F5 | Thứ bậc ngược (thực thể đậm, sự kiện 13 px) | §6.5 |
| F6 | Chữ 15/13/11 px, dòng ~85ch | §6.5 |
| F7 | Băng nguồn gốc lặp, không có bảng nguồn | G8, trang `/sources` |
| F8 | Gợi ý theo dõi không liên quan, ba nút tắt tiếng đồng nghĩa | Ngoài B (Theo dõi hoãn) |
| F9 | Chip "Prototype" ở đầu trang công khai | G7 |
| F10 | Không có dòng thương hiệu | G7 |
| F11 | "Theo dõi" mang ba nghĩa | Ngoài B; khi làm Theo dõi: tab "Theo dõi", hành động "Bật thông báo" |
| F12 | Số không nhãn, trích dẫn cắt giữa câu | §6.5 |

[`DESIGN.md`](../DESIGN.md) v0.1 (05/12/2026) đã viết từ token prototype và §6; B2a **làm theo** file đó, không viết lại.

## 9. Ảnh hưởng tới plan B (`06` v0.5)

- **B1a:** bỏ duyệt/bỏ/sửa nhãn và tin "N đề xuất chờ duyệt". Thay bằng Gỡ một chạm từ Telegram, tin "Đã đăng N tin". Thêm `invitee.telegram_chat_id`, lệnh `/start <mã>`.
- **B1b:** `publish` chạy tự động sau `select` (không chờ `approved`).
- **B1d1 (mới, 07/12):** bộ viết `compose` trọn một đường, template, khuôn ra có tham chiếu, kiểm khuôn/độ dài/giọng/link/ngôn ngữ, tuổi tin, ngân sách token chung. Sửa tách câu `voiceLint`, `{observed_vn}`, định dạng số `renderParts` thuộc B1b (phiên duy nhất sửa `pipeline.mjs`).
- **B1d2 (mới, 08/12):** kiểm số (cả số bằng chữ), tên, phủ định, gán nhầm bản ghi, thời gian, mức chắc chắn, trích dẫn; lượt kiểm chéo §5.1; `compose-bench`. **Bật đường LLM trước số thử 09/12: chữ LLM từ số đầu** (CPO, 05/12/2026).
- **B1c:** issue tự chốt sau lô cuối; bot DM link ký.
- **B2a:** §6.1–6.3, 6.5, 6.6, `DESIGN.md`, `/sources`.
- **B2b:** trang duyệt bỏ; còn trang "Đã đăng" (Gỡ, đổi tin chính), số liệu, màn chấm RAD-056.
- **B4:** câu nối cá nhân §3.3 thay khối "Liên quan tới bạn", sinh trước lúc `compose`.
- **B6:** thay `select-bench --labels` bằng `worker content-report` (§7) cộng nhãn Gỡ và phản hồi.

## 10. Không làm trong B

A/B tự động; câu nối cho người chưa đăng nhập; tự sửa template không qua commit; dịch tự động; Cơ hội, Hỏi RIGHTLY, Theo dõi (F3, F8, F11).

## 11. Outside voice trên dây chuyền nội dung (05/12/2026)

opencode `console-neo-fci/DeepSeek-V4.1-Flash`, chế độ plan: 5 P1, 8 P2, vài P3. VERDICT: FINDINGS.

| # | Phát hiện | Xử lý |
|---|---|---|
| 1 | Kiểm số chỉ là "có mặt trong DATA": khớp chuỗi con trong mã định danh, không thấy số viết bằng chữ | §5 hàng Số |
| 2 | Không kiểm phủ định, không gắn giá trị với bản ghi | §5 khuôn ra có tham chiếu, hàng Phủ định, Gán nhầm |
| 3 | Cắt một phần B1d thì đường LLM chạy với cổng dở | §5 "Cổng bật đường LLM"; tách B1d1/B1d2, cả hai xong trước số thử 09/12 (`06` v0.6) |
| 4 | `voiceLint` tách câu ở mọi dấu chấm (`1.000.000`, `TP.HCM`) | §5 hàng Giọng, B1d1 |
| 5 | DSAR và khoá cache có thể chứa chữ tự do của hồ sơ | §3.3: khoá chỉ gồm mã DB |
| 6 | Khoá cache thiếu `model_version` và vai trò khớp | §3.3 |
| 7 | Hồ sơ người đọc là đường prompt injection vào câu dùng chung | §3.3 |
| 8 | Sinh câu nối lúc đọc làm chậm trang đúng giờ gửi | §3.3: sinh trước, trượt cache thì không hiện |
| 9 | Không kiểm thời gian tương đối; `{observed_vn}` làm tin cũ trông mới | §5 hàng Thời gian, tuổi tin |
| 10 | Tin đồn đăng như sự thật | §5 hàng Mức chắc chắn |
| 11 | Tiêu chí "Rất tiếc ≥ 40%" tính trên mọi người được mời gần như không đạt được nếu ít người trả lời | **Không đổi ngưỡng** (CPO đã chốt ở bản ghi nhớ và D9). `06` §5 thêm: báo cả tỷ lệ trên người trả lời bên cạnh, để CPO đọc khi quyết |
| 12 | Phép đo trộn "không nhận được" với "không đọc"; mã ký bị chuyển tiếp; lượt chạm tính là đọc | §6.4: mã theo (người, số), `delivered_at`, no-referrer, đếm khi trang hiện ≥ 5 giây. Mẫu số D9 giữ nguyên (CPO chốt); tỷ lệ đã nhận báo bên cạnh |
| 13 | Không có cửa sổ đo trước khi đóng băng; báo cáo template sẽ khớp nhiễu | §7 bản báo cáo trung thực |
| P3 | Danh mục tên chung chưa có file; nhận dạng ngôn ngữ dễ sai; `renderParts` định dạng số sai | §5 (`generic_names.json`, ngôn ngữ chỉ cảnh báo), B1d1 |


## 12. Học cách viết của AlphaSignal (template v6, 07/12/2026)

CPO giao ngày 07/12/2026: "học cả cách alphasignal viết nội dung" ([`planning/doc-nhu-san-pham-tin-ai.md`](../planning/doc-nhu-san-pham-tin-ai.md) S6). Mẫu đọc trực tiếp ngày 07/12/2026 gồm:
- 13 thẻ trên feed;
- 2 trang tin, đọc bản `.md`;
- 2 số email: số ngày thường 07/12 và số Chủ nhật 06/12.

Hồ sơ sản phẩm của AlphaSignal ở [`research/R10`](../research/R10-alphasignal.md).

### 12.1. Họ viết thế nào

| Lớp | Cách viết | Ví dụ của họ |
|---|---|---|
| Tiêu đề tin | Thực thể (thường dạng "X's Y") + **động từ hành động** (Brings, Packs, Drops, Cracks, Turns … Into, Squeezes) + **chi tiết cụ thể nhất** (giá, số, nền tảng) + nếu có, **điểm khác biệt** ở cuối | "Anthropic Brings Claude to Apple Watch Before ChatGPT Gets There"; "Alibaba's Qwen4-35B-A3B Packs a 1M-Token Window Into One GPU"; "OpenAI Drops Dots Persistent AI Agents to $20 ChatGPT Plus Worldwide" |
| Tóm tắt thẻ | **Một câu**, mở bằng thực thể, gói 2–3 chi tiết (cái gì, cho ai, điều kiện); giữ giới hạn nguồn nêu | "…a quantum algorithm that asymptotically weakens the math behind ML-KEM and ML-DSA **at impractical key sizes**." |
| Takeaways trang tin | 6 gạch đầu dòng, mỗi dòng một sự thật kèm số; dòng cuối là bối cảnh cạnh tranh | "Beats OpenAI to the wrist, which still has no native ChatGPT watchOS app." |
| Thân bài | Tiêu đề mục là một mệnh đề ("Voice chat takes the main screen"); bảng thông số; một đoạn **giới hạn** ("Those comparisons are vendor-reported, so replacement decisions still require tests"); hệ quả cho người làm ("Teams should account for that shared state…") | — |
| Mục Top trong email | Giải thích bằng ví dụ đời thường ("Think of it like a huge team…"); **"What this opens up for you"** 3 gạch, mỗi gạch mở bằng động từ; chi tiết dùng ngay (lệnh cài, cấu hình máy); một câu "one catch" | — |
| Mở số email | Tiêu đề số là **luận điểm** ("35B model fits $300 GPU — the AI stack is collapsing fast") + dòng phụ liệt kê 4 tin; "Hey," + 3 ví dụ có số; **"The pattern?"** một câu gọi tên mẫu hình; một câu ý kiến | — |
| Signals | Danh sách đánh số, mỗi tin **một dòng tiêu đề** | — |

### 12.2. RIGHTLY lấy gì vào template v6

1. **Tiêu đề:** thực thể + động từ cụ thể + chi tiết cụ thể nhất có trong DATA. Tránh "ra mắt", "cung cấp", "giới thiệu" khi DATA cho phép động từ rõ hơn. Điểm khác biệt chỉ đặt cuối tiêu đề khi DATA nói ra.
2. **Tóm tắt:** mở bằng thực thể, gói 2–3 chi tiết. Giữ giới hạn hay điều kiện nguồn nêu.
3. **Nhận định = "tin này mở ra gì":** nêu một quyết định cụ thể người làm hay người bán sản phẩm AI có thể đổi (thử, so sánh, chào bán, định giá, tránh). Không mở bằng khuôn "Việc … giúp …": lần đo đầu của v6 cho thấy cả 6 nhận định đạt kiểm đều mở như vậy.
4. **Số tự công bố:** số liệu do chính công ty công bố thì ghi rõ là tự công bố. Đây là bản nhỏ của câu "vendor-reported" của họ.
5. Năm ví dụ `good` trong `config/content/template.json` viết lại theo các luật trên. Ví dụ vẫn chỉ dùng điều có trong nguồn.

### 12.3. Không lấy, có lý do

| Của họ | Vì sao không |
|---|---|
| Gọi người đọc là "you" ("What this opens up for you", "Hey,") | Luật template "không xưng bạn/anh/chị, không câu mệnh lệnh" vẫn giữ. Muốn đổi thì CPO quyết, vì nó chạm giọng thương hiệu (`prd/00` §6.2) |
| Giải thích thuật ngữ bằng ví dụ ngoài nguồn ("Think of it like…") | Câu không có trong nguồn sẽ trượt vai Kiểm (mỗi câu phải có đoạn chứng) |
| Tiêu đề viết hoa mọi chữ đầu | Tiếng Việt viết hoa chữ đầu câu và tên riêng |
| Câu ý kiến cuối đoạn mở ("Worth paying attention to.") | Chưa có chỗ trong khuôn; xem ở E10-S5 cùng câu mở số |

### 12.4. Phần còn lại

- **Takeaways có kiểm trên trang tin.** Cần một trường ra mới, kiểm từng dòng, và cột mới trong `card`. Làm thành Story riêng, không gộp vào S6.
- **Tiêu đề số là luận điểm và câu mở theo mẫu hình.** Làm cùng E10-S5, vì cần chỗ hiện trên `/issues/<số>` và có thể cần cột `issue.title_vi`.
