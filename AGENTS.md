# AGENTS.md — cách làm việc trong repo RIGHTLY

Tài liệu này dành cho agent (Claude Code, opencode). Người dùng là CPO; họ giao **việc**, agent tự đi hết quy trình dưới đây mà **không cần được nhắc từng bước** (outside voice, kiểm tra, commit, push, báo cáo). Chỉ hỏi lại ở các trường hợp ghi trong mục "Phải hỏi trước".

Bản đồ repo và quy ước tài liệu: [`README.md`](README.md). Sản phẩm: [`PRD.md`](PRD.md). Đang ở đâu: [`ROADMAP.md`](ROADMAP.md). Xây thế nào: [`KIEN-TRUC.md`](KIEN-TRUC.md).

---

## 1. Quy trình mặc định cho mọi việc

**Làm theo EPIC và Story (CPO, 06/12/2026):** mọi việc gắn với một Story trong [`planning/`](planning/README.md). EPIC là một kết quả sản phẩm người dùng làm được trên app đang chạy, không phải báo cáo. Việc mới chưa có Story thì thêm Story vào EPIC phù hợp trước khi làm; xong Story thì đánh `Xong <ngày> (<commit>)` trong file EPIC.

1. **Hiểu và làm.** Đọc đúng phần liên quan, làm luôn. Không hỏi lại điều đã có trong repo, trong tài liệu, hoặc có mặc định hợp lý.
2. **Kiểm bằng chứng, không đi tắt** (xem §3). Prototype thì phải có ảnh chụp màn hình; tài liệu thì phải đối chiếu từng câu với code hoặc nhật ký chạy.
3. **Cập nhật tài liệu đi kèm:**
   - trạng thái việc trong file EPIC ở `planning/` (danh sách ở `planning/README.md`);
   - dòng nhật ký trong `ROADMAP.md` §7;
   - mô tả prototype trong `README.md`, nếu hành vi thay đổi;
   - PRD hoặc hợp đồng liên quan, nếu đổi hành vi sản phẩm.

   Sau đó chạy `node scripts/docs-sync.mjs --check`.
4. **Outside voice** chỉ khi phản biện plan (§4); phiên thi công thì Claude tự kiểm (§4). Sửa mọi phát hiện P1/P2 đúng, ghi lại phát hiện bị bác và lý do.
5. **Commit và push lên `main`** khi mọi kiểm tra đã xanh (xem §5). Không cần hỏi.
6. **Dọn** mọi thứ việc này để lại (xem §10).
7. **Báo cáo ngắn** bằng tiếng Việt:
   - làm gì, kiểm thế nào (số thật);
   - outside voice nói gì, đã sửa gì;
   - commit nào;
   - đã dọn gì, còn gì chưa dọn (và vì sao);
   - còn gì chưa làm hoặc chưa kiểm được.

## 2. Ai làm gì

- **Claude điều phối.** Không spawn subagent Claude.
- **Việc nặng giao cho opencode:** viết lại nhiều tài liệu, viết code lớn. Claude viết brief chặt, bao gồm nguồn sự thật, phạm vi và tiêu chí nghiệm thu. Opencode chạy trong **git worktree riêng, nhánh riêng**, tối đa 2 giờ mỗi phiên (`timeout 7200`). Sau đó Claude tự đọc diff, tự chạy lại kiểm tra, sửa sai, rồi mới merge.
- **Báo cáo của opencode chỉ là lời khai, không phải bằng chứng.** Đối chiếu từng con số, tên và đường dẫn với code. Ví dụ ngày 01/12/2026: opencode khẳng định "không có redirect `#admin`" và "không có dòng lịch sử", nhưng cả hai đều có trong code.
- **Nếu opencode chậm,** để phiên đang chạy làm xong, rồi Claude tự làm phần tiếp theo. Tốc độ quan trọng, nhưng không bỏ bước kiểm.

Lệnh, luôn có `< /dev/null` (thiếu nó opencode treo vì chờ stdin):

```bash
# Viết / sửa (trong worktree)
timeout 7200 opencode run --model "console-neo-fci/DeepSeek-V4.1-Flash" "<brief>" < /dev/null
# Nếu model trên lỗi: opencode-go/hungerg-free
```

Model `console-neo-fci/DeepSeek-V4.1-Flash` phải viết đúng như trên, **không** thêm tiền tố `Alibaba:` (có tiền tố thì báo "Payment required"). opencode v2 không có cờ `--variant`.

## 3. Kiểm tra bắt buộc

| Loại thay đổi | Phải chạy |
|---|---|
| `prototype/rightly.html` | Tách từng `<script>` rồi chạy `node --check`. Mở bằng gstack browse (`$HOME/.claude/skills/gstack/browse/dist/browse`), chụp **390px**, **1440px**, và **chế độ tối**, đúng màn đã đổi. `console --errors` phải sạch. Thêm `?v=<mới>` vào URL để tránh cache. Chạy `node scripts/feed-check.mjs` (kiểm cả Cơ hội nhập tay: sửa ngày, hạn, link của tin CareerViet hay Cơ hội `xr…` mà lệch nhau là đỏ). |
| Tài liệu | `node scripts/docs-sync.mjs --check` → `✓ Tài liệu đồng bộ`. Mọi số, tên, ngày phải có nguồn trong code hoặc `data/<nguồn>/run-*.json`. |
| Script nguồn | Chạy `--dry` trước. Đọc input schema của actor (`/v2/actor-builds/<id>`) **trước** khi chạy thật. |

## 4. Khi nào gọi outside voice

Outside voice chỉ dùng để **phản biện plan** (CPO chốt 04/12/2026), không dùng cho phiên thi công.

**Dùng với (phản biện plan):**
- thay đổi PRD, hợp đồng (`prd/0x`) hoặc kiến trúc;
- kế hoạch thi công trước khi giao việc (ví dụ `kien-truc/05-lat-a0.md`);
- quyết định về dữ liệu thật mới (nguồn mới, cách lấy, pháp lý);
- quy tắc trong trang quản trị.

**Không dùng với phiên thi công** (code, script, prototype, nhập dữ liệu). Claude tự kiểm sau mỗi phiên, đủ mới được merge:
- chạy lại toàn bộ test, typecheck, smoke; kiểm trên Linux khi đụng thư viện native hay máy chủ;
- đọc diff, nhất là chỗ có tiền, pháp lý, xoá dữ liệu, bí mật;
- thử tay trên dữ liệu thật (DB tạm) và đối chiếu số với nguồn; ảnh chụp với prototype (§3);
- sửa lỗi tìm thấy, ghi lại trong nhật ký `ROADMAP.md` §7.

**Không cần với:** sửa chữ, sửa CSS, sửa lỗi nhỏ.

```bash
opencode run --model "console-neo-fci/DeepSeek-V4.1-Flash" --agent plan "<prompt>" < /dev/null
# dự phòng: opencode-go/hungerg-free (ghi rõ trong báo cáo là đã dùng dự phòng)
```

- Prompt luôn có câu "do not modify files", "do not spawn subagents", và giới hạn khoảng 1500 từ.
- Chạy từ gốc repo, chạy nền, **không** đặt `timeout 900`.
- Lần chạy lỗi thì báo là **thiếu phần review**, không bao giờ báo là đạt.

## 4.1. Đặt tên bằng tiếng Anh (CPO, 08/12/2026)

Mọi tên kỹ thuật đặt bằng **tiếng Anh**, không dùng tiếng Việt không dấu:
- đường dẫn trang và API (`/admin`, `/api/subscribe`, `/unsubscribe`; không viết `/quan-tri`, `/api/nhan-tin`);
- tham số URL, tên trường form, tên cookie, khoá localStorage;
- nhánh git và worktree (`gate-metrics`, `../LeadGenTools-gate-metrics`; không viết `do-cong`);
- tên file code, test, migration (`012_gate_metrics.sql`); tên bảng, cột, hàm, biến, lệnh CLI.

Chữ người dùng đọc (nhãn, nút, tiêu đề, thông báo) và tài liệu vẫn viết tiếng Việt. Chú thích trong code viết tiếng Việt như hiện nay.

Ngày 08/12/2026 mọi đường dẫn cũ đã đổi sang tiếng Anh, không giữ redirect (CPO: chưa có người dùng thật): `/companies`, `/topics`, `/following`, `/saved`, `/search`, `/login`, `/privacy`, `/sources`, `/news/<id>`, `/issues/<số>`; API `/api/save`, `/api/feedback`, `/api/follow`, `/api/search`, `/api/login/demo`, `/api/logout`, `/api/delete-account`; tham số `sort=worth`, `view`, `page`, `partial=1`, `deleted=1`.

## 5. Commit và push

- Commit vào `main`, rồi push `origin main` ngay khi các kiểm tra ở §3 xanh. Việc nhiều bước làm trên nhánh hoặc worktree riêng thì merge fast-forward vào `main` rồi push.
- Message tiếng Việt, dòng đầu dạng `Prototype: …` / `Tài liệu: …` / `Nguồn: …`. Cuối message thêm dòng `Co-Authored-By:` theo hướng dẫn của công cụ đang dùng.
- Trước khi commit:
  - `git status` chỉ gồm file của việc này;
  - không có token: `grep -rIl 'apify_api_[A-Za-z0-9]\{20,\}'` phải rỗng;
  - `data/` không bị add.
- Không `push --force`, không sửa lịch sử đã push.

## 6. Phải hỏi trước (vẫn giữ)

- Xoá hoặc ghi đè thứ khó lấy lại (file người dùng, artifact, nhánh chưa merge).
- Một lần chạy làm **tổng chi Apify trong phiên vượt $1**, hoặc tổng tháng vượt $5 của gói Free.
- **Bật chạy theo lịch** cho bất kỳ nguồn nào. Đây là điều không thể thương lượng #3: phải có người duyệt pháp lý.
- Nguồn cần đăng nhập, cookie, nhóm kín, hoặc vượt reCAPTCHA. Câu trả lời là **không làm**; báo lại và đề xuất đường khác.
- Sửa `prd/00-brand.md` (brand đã khoá) hoặc đổi quyết định CPO đã chốt trong `ROADMAP.md` §6.
- Gửi bất cứ thứ gì ra ngoài repo (tin nhắn, publish artifact công khai).

## 7. Luật dữ liệu không thể bỏ qua

- **Chế độ dữ liệu thật** (mặc định của prototype):
  - mỗi tin có link kiểm chứng được và có ngày;
  - **không bịa** số, người, công ty, kết quả;
  - thiếu nguồn thì ẩn tính năng kèm ghi chú thật;
  - persona là chính RIGHTLY;
  - Cơ hội chỉ dành cho công ty trong nhóm khách đã khai.
- **Token Apify** nằm ở `~/.config/rightly/apify.env` (chmod 600) hoặc `$APIFY_TOKEN`. Không in ra, không dán vào chat, không đưa vào repo.
- Mười điều không thể thương lượng: [`prd/06-quan-tri-va-nguon-du-lieu.md`](prd/06-quan-tri-va-nguon-du-lieu.md) §3. Ngoài 10 điều đó, mọi giới hạn khác là mặc định cấu hình được, không tự đặt thêm giới hạn.

## 8. Thêm hoặc chạy lại một nguồn dữ liệu

```bash
node scripts/<nguồn>-fetch.mjs --dry      # xem truy vấn, không tốn tiền
node scripts/<nguồn>-fetch.mjs            # một lần chạy, ghi data/<nguồn>/ (gitignore)
node scripts/records.mjs <nguồn>          # bản ghi nguồn + sự kiện có kiểu, in số bị cách ly kèm lý do
# người (agent) sửa config/selection/<nguồn>.json: chỉ chọn mã bản ghi, nhãn thực thể, thư mời — không viết văn cho thẻ
node scripts/feed-build.mjs --dry && node scripts/feed-build.mjs && node scripts/feed-check.mjs
```

- Nguồn hiện có: `tender`, `vnw`, `reddit`, `g2`, `ads`, `x`, `hn`, `github`, `ph`, `unikorn` (X lấy bằng `x-apify-fetch.mjs`, nhập như các nguồn khác).
- Actor Apify: ghim build, đặt trần USD mỗi lần chạy, xoá dataset sau khi chạy (đã có sẵn trong `scripts/lib/apify.mjs`).
- Nguồn mới = một file `config/sources/<nguồn>.json` (bản khai, pháp lý, đường dự phòng, ánh xạ bản ghi → sự kiện, dòng thẻ) + thêm vào `SOURCES` trong `scripts/lib/pipeline.mjs`. Kiểu sự kiện mới = một mục trong `config/event_types.json`. Câu chữ thẻ sửa ở mẫu, rồi chạy lại `feed-build` (không lấy lại dữ liệu).

## 9. Ghi chú kỹ thuật về prototype

- `prototype/rightly.html` là một file nhiều lớp script: Radar → Cơ hội (PL) → UX2/UX3 → Hỏi RIGHTLY (ASK) → Quản trị (QT) → Nỗi đau thật (RT) → băng dữ liệu thật → khởi động. Sửa hành vi bằng cách bọc hàm (`fn = (base => function(){…})(fn)`) ở lớp sau, không sửa lớp gốc nếu không cần.
- Khối dữ liệu tự sinh: `RIGHTLY_X` và `RIGHTLY_EXT`. Không sửa tay; chạy script nhập.
- Khoá localStorage: `rightly-data-mode` và các khoá `-real-v1` / bản minh hoạ. Thêm khoá mới thì thêm vào danh sách reset của nút Prototype.

## 10. Dọn sau mỗi việc

Một việc chỉ xong khi đã dọn. Dọn ngay khi việc xong, không để tới phiên sau. **Chỉ xoá thứ vô dụng**: trước khi xoá phải chứng minh nó không còn dùng (đã có bản ở chỗ khác, không tài liệu nào dẫn tới, là đồ tạm của chính việc này). Không chứng minh được thì giữ và ghi vào báo cáo.

Bài học ngày 03/12/2026, sau ba ngày thử:
- 4 thư mục `../LeadGenTools-*` còn sót, chỉ chứa log browse;
- 2 browse server và 2 `python -m http.server` (cổng 8977, 8766) chạy trong worktree đã xoá;
- khoảng 30 file rời trong `/tmp`;
- trên Apify: 42 dataset, 136 kho key-value, 27 request queue chưa đặt tên, từ các lần chạy thử 27–28/11 (`demand_signal_agent_v3.html`) và từ việc script chỉ xoá dataset;
- 56 phiên opencode đã xong của repo này, 80 MB snapshot opencode.

### 10.1. Danh sách dọn

| Thứ cần dọn | Cách dọn | Kiểm bằng |
|---|---|---|
| Worktree và nhánh | Worktree luôn đặt tên `../LeadGenTools-<việc>`; không dùng tên khác hay thư mục scratchpad. Sau khi merge: `git worktree remove ../LeadGenTools-<việc>` rồi `git branch -d <nhánh>` | `git worktree list` chỉ còn repo chính; `git worktree prune -n -v` rỗng; `git branch` chỉ còn `main` và nhánh đang làm |
| Nhánh trên remote | Không push nhánh phụ; lỡ push thì xoá sau khi merge | `git ls-remote --heads origin` chỉ còn `main` |
| Thư mục anh em `../LeadGenTools-*` | gstack browse ghi `.gstack/` vào thư mục nó được khởi động, kể cả sau khi thư mục bị xoá (nó tạo lại). Luôn chạy browse từ gốc repo chính, chép HTML của worktree sang `/tmp/rightly-ui/<việc>/` để mở. Chạy `$B stop` **trước** khi xoá worktree. Thư mục còn sót mà chỉ có `.gstack/` thì xoá được | `ls -d ../LeadGenTools-*` rỗng |
| File tạm trong repo | Xoá `review-*.diff`, symlink `data` trong worktree, file nháp trước khi commit | `git status --short` chỉ còn file của việc; `git status --short --ignored` chỉ còn `.DS_Store`, `.gstack/`, `data/` |
| Browse server | `$B stop` khi chụp xong | `ps -axo pid,command \| grep gstack/browse/src` không còn server của repo này; xem thư mục chạy bằng `lsof -a -p <pid> -d cwd` |
| Server cục bộ (`python -m http.server`, `node` dev) | Dừng ngay khi xem xong. Ưu tiên mở file bằng browse, không cần server | `lsof -nP -iTCP -sTCP:LISTEN`, rồi `lsof -a -p <pid> -d cwd`: không còn server chạy trong repo hay worktree này |
| Lần chạy opencode | Lần chạy xong tự dừng. CLI bị dừng giữa chừng thì phiên vẫn chạy trên `opencode serve`: `opencode session list` rồi `opencode session delete <id>` | `ps -axo pid,etime,command \| grep "opencode run"` không còn lần chạy của repo này. **Không đụng** lần chạy của dự án khác (kiểm thư mục bằng `lsof`) |
| Lịch sử phiên opencode đã xong | Kết quả đã chép vào báo cáo hoặc ROADMAP thì phiên là vô dụng: `opencode session delete <id>` cho phiên của repo này (thư mục `LeadGenTools` hay `LeadGenTools-*`). Lệnh này có thể bị chặn bởi chế độ quyền; khi đó báo người dùng, không tìm đường vòng | `opencode session list` từ gốc repo |
| File tạm ngoài repo | Mọi file tạm (bản chép HTML, ảnh chụp, diff, kết quả outside voice, script chạy nền) để trong `/tmp/rightly-ui/<việc>/`; đọc xong và đã ghi vào báo cáo thì xoá cả thư mục. Không để file rời `/tmp/rightly-*` | `ls -d /tmp/rightly* /tmp/*rightly*` chỉ còn thư mục của việc đang chạy |
| Apify | `scripts/lib/apify.mjs` xoá dataset, kho key-value và request queue mặc định của mỗi run sau khi đọc (từ 03/12/2026). Bản ghi run giữ lại (lịch sử chi phí). Cuối mỗi phiên có chạy nguồn, kiểm qua API. Kho chưa đặt tên mà run đã có `run-<id>.json` ở `data/` là vô dụng, xoá được; kho có dữ liệu chưa có bản ở máy thì hỏi trước (§6) | `/v2/actor-runs?status=RUNNING` = 0; `/v2/schedules` = 0; `/v2/datasets?unnamed=true`, `/v2/key-value-stores?unnamed=true`, `/v2/request-queues?unnamed=true` = 0; `/v2/actor-tasks`, `/v2/webhooks`, `/v2/acts?my=true` không có thứ lạ |
| Lệnh chạy nền của agent | Lệnh nền (Bash chạy nền, Monitor) xong việc thì dừng | Không còn lệnh nền của việc này |
| Sidecar llama.cpp | `scripts/lib/sidecar.mjs` tự giết sidecar khi script thoát. Script bị giết bằng SIGKILL thì sidecar có thể sót: dừng bằng `kill <pid>` | `pgrep -x llama-server` không ra gì; `lsof -nP -iTCP:8781 -iTCP:8782 -sTCP:LISTEN` rỗng (dùng `pgrep -x`, vì `grep` thường khớp cả dòng lệnh của tiến trình khác có chữ llama-server) |
| Model và llama.cpp | Đổi bản trong `config/local-models.json` rồi chạy `node scripts/llama-setup.mjs`: tự xoá bản cũ, model cũ, file tải dở. Không tải model ngoài bản kê vào `runtime/` | `node scripts/llama-setup.mjs --dry` báo `runtime/: không có gì thừa` |
| Khoá localStorage mới | Thêm vào danh sách reset của nút Prototype (§9) | Bấm reset rồi xem `Object.keys(localStorage)` |

### 10.2. Không xoá

- `data/`: dữ liệu chạy thật, gitignore, cần cho `feed-check` và là nguồn của mọi con số.
- `.gstack/` trong repo chính: log browse, gitignore. `browse-reports/` có 38 ảnh chụp đối thủ (29–30/11/2026) chưa có bản trong `research/assets`.
- `demand_signal_agent_v3.html`, `conversation-worker/`: tham chiếu, sổ §4.3 dẫn làm bằng chứng.
- `~/.config/rightly/*.env`: token, chmod 600.
- `runtime/`: llama.cpp và model đang ghim trong `config/local-models.json` (gitignore, khoảng 0,95 GB).
- Bản ghi run trên Apify.
- Snapshot opencode (`~/.local/share/opencode/snapshot/<project>`): công cụ dùng để hoàn tác, tự quản lý.
- Mọi thứ của dự án khác chạy trên cùng máy (opencode, server, `~/.gstack/projects/<dự án khác>`).
