# Kiến trúc Pipeline — phán đoán, NBA, vòng học

**Phiên bản:** 3.1 · **Ngày:** 29/11/2026 · **Trạng thái:** ✅ Có hiệu lực — 3.1 chỉ sửa phạm vi sản phẩm ở đầu file (phục vụ tầng 02 + 03), nội dung kiến trúc giữ nguyên
**Tách từ:** [`archive/08-kien-truc-2.2-gop.md`](archive/08-kien-truc-2.2-gop.md) (bản gộp 2.2) — Đợt 3, 29/11/2026.
**Sản phẩm:** **Lens** (tầng 02 — Customer Intelligence) + **Pipeline** (tầng 03 — Revenue Activation), Giai đoạn 3. Tài liệu này là **lõi dùng chung của hai tầng**: phán đoán (§2–§3) phục vụ Lens, NBA/soạn lời/outcome/vòng học (§3–§4) phục vụ Pipeline.
**Liên quan:** [`PRD-LENS.md`](PRD-LENS.md) + [`PRD-PIPELINE.md`](PRD-PIPELINE.md) (yêu cầu) · [`KIEN-TRUC-NEN-TANG.md`](KIEN-TRUC-NEN-TANG.md) (nền tảng — **đọc trước**)

**Tài liệu này sở hữu:** bảng riêng tenant (`decision`, `action`, `outcome`, `pipeline`, `weight`) · judgment (§3) · learning (§4) · API sản phẩm (§5) · quyết định còn mở (§6).

**Không sở hữu:** corpus, thu thập, enrichment, chi phí, triển khai, multi-tenancy, API nền tảng → [`KIEN-TRUC-NEN-TANG.md`](KIEN-TRUC-NEN-TANG.md).

> **Quy ước trích dẫn:** `§x` là **tự tham chiếu** tới tài liệu này. Trích dẫn chéo luôn ghi rõ tên file — `KIEN-TRUC-NEN-TANG §5.5`, ``PRD-LENS.md` §5`.

---

## 1. Phạm vi và quan hệ với nền tảng

Pipeline là sản phẩm trả phí ở **Giai đoạn 3** (`PRD-PIPELINE.md`). Nó **không** tự thu thập dữ liệu: mọi thứ về corpus, adapter, provider, enrichment, chi phí và vận hành nằm ở nền tảng.

| Pipeline dùng gì | Ở đâu |
|---|---|
| `thread`, `signal`, `party` (corpus) | `KIEN-TRUC-NEN-TANG.md` §2.2 |
| Nhãn khách quan (`enrichment`: người thật? bán gì? loại sự kiện?) | `KIEN-TRUC-NEN-TANG.md` §6 |
| Thu thập: adapter, provider, tầng Xám, capture | `KIEN-TRUC-NEN-TANG.md` §5 |
| Chi phí, trần ngân sách, phân bổ theo tenant | `KIEN-TRUC-NEN-TANG.md` §7 |
| Multi-tenancy và cô lập dữ liệu | `KIEN-TRUC-NEN-TANG.md` §9 |
| `tenant`, `project`, `query`, `source_config`, `cost_event` | `KIEN-TRUC-NEN-TANG.md` §2.2 |

Pipeline **sở hữu** phần phụ thuộc offer: phán đoán, xếp hạng, NBA, soạn lời, outcome và vòng học — đúng theo nguyên tắc 2 của nền tảng (*thu thập dùng chung, phán đoán riêng từng tenant*).

---

## 2. Lược đồ riêng tenant — phán đoán và học

```sql
-- ============ RIÊNG TENANT: phán đoán ============
decision(
  id, tenant_id, project_id, party_id, entry_signal_id,
  lane,                         -- conversation | trigger
  relation_to_offer,            -- buyer | competitor | vendor_other | peer | unknown — THEO OFFER (pass 2)
  relevance bool, intent int NULL, fit int NULL,
  pain text, angle text, quote text,
  score numeric, score_breakdown jsonb,
  confidence numeric,           -- 0..1 (§3.3)
  risk jsonb,                   -- {mod_delete, community_sensitivity, overlap, outreach_quota}
  expected jsonb NULL,          -- {response_rate, n, source: prior|tenant}
  verdict,                      -- act | review | wait | skip
  reason text,                  -- sinh bằng code từ score_breakdown
  nba_type, nba_payload jsonb, alternatives jsonb,
  rank_segment_key,             -- persona|signal_kind|source_id|market (KHÔNG có opener_style)
  status,                       -- pending | served | accepted | skipped | expired | superseded
  review_confirmed_at NULL,     -- người dùng bấm "Tôi đã kiểm tra" cho verdict = review
  skip_reason_code NULL,        -- enum: wrong_person | competitor | not_relevant | too_old | risky | thread_cap | expired | other
  decided_at NULL,
  version int, is_current bool, -- tính lại khi có trả lời mới → version mới, bản cũ = superseded (giữ lịch sử)
  model_version, prompt_version, scoring_version, computed_at, expires_at,
  UNIQUE (project_id, entry_signal_id, version)
)

action(
  id, tenant_id, project_id, decision_id NULL,  -- NULL chỉ cho action dm/offline tạo khi ghi outcome tay
  channel,                      -- public_reply | own_channel_reply | dm | org_public_channel | offline
  opener_style,                 -- help_answer | resource_share | case_story | clarify_question | honest_pitch
  draft_text, variant, lang,
  expertise_refs uuid[],        -- mục kho chuyên môn được trích (PIP-007)
  tracked_link_id NULL,
  repetition jsonb,             -- {max_sim, question_ratio, help_ratio}
  status,                       -- suggested | accepted | posted | skipped
  edited_by_user bool, original_draft_text NULL,   -- "sửa rồi chấp nhận": lưu bản gốc để đo
  accepted_at, posted_at, posted_detected_by, -- auto_recheck | user_tap
  source_id, learn_segment_key, -- snapshot lúc accept: rank_segment_key + opener_style
  external_comment_id,
  survival_status, survival_checked_at,
  UNIQUE (decision_id, variant)
)

outcome(
  id, tenant_id, action_id NOT NULL, party_id,
  stage,                        -- posted | responded | clicked | call | deal | lost | wrong_person | no_response
  deal_value numeric, currency, reason_code,   -- enum, không free-text
  source,                       -- auto_recheck | tracked_link | calendar | timeout | user_tap
  match_confidence numeric NULL, -- với auto_recheck (§3.7)
  occurred_at, recorded_at,
  idempotency_key UNIQUE,       -- chống ghi trùng từ webhook/recheck
  UNIQUE (action_id, stage)
)

pipeline(                        -- view ghi được trên outcome
  tenant_id, party_id, stage, stage_changed_at, owner
)

-- ============ HỌC ============
weight(
  scope,                        -- global | tenant
  tenant_id NULL,
  segment_type,                 -- rank | learn
  segment_key,                  -- rank: persona|signal_kind|source_id|market · learn: rank + |opener_style
  n int, good int, deals int, wrong int,   -- đếm theo ACTION duy nhất đã chín (§4.1)
  posterior numeric,            -- §4
  weight numeric,               -- kẹp 0.3..1.6
  updated_at
)

```

## 3. Judgment — phán đoán theo tenant

### 3.1. Chấm điểm — hai làn

```ts
// Làn hội thoại (`PRD-LENS.md` §5.1)
score = intent
      * (1 + authority / 3)
      * heatWeight(branch_latest_at)          // 1.25 / 1.10 / 0.85 / 0.60 / 0.35 / 0.80
      * (unanswered ? 1.30 : reply_count < 3 ? 1.10 : 1.0)
      * (1 + 0.10 * Math.min(5, metoo_count))
      * (thread.ads_prohibited ? 0.85 : 1.0)  // cờ riêng, KHÔNG dùng rules_risk
      * learnWeight(rankSegment)              // §4, segment KHÔNG có opener_style; kẹp 0.30..1.60

partyScore = max(score) * (1 + 0.15 * Math.min(3, relatedCount - 1))

// Làn sự kiện (`PRD-LENS.md` §5.2)
orgScore = trigger_strength * fit
         * recencyWeight(created_at)          // ≤7d 1.2 · ≤30d 1.0 · ≤60d 0.6 · cũ hơn: loại
         * Math.min(1.45, 1 + 0.15 * otherEventsIn60d)   // sự kiện KHÁC, dedupe theo signal.event_key
         * learnWeight(rankSegment)
```

`score = 0` khi: `!is_human || is_promo || relation_to_offer ∈ {competitor, vendor_other} || !relevance || authorIsTenant`.
**Chủ bài (`is_op`) không bị loại**: ở nhóm FB, người hỏi thường chính là người đăng bài. `authorIsTenant` = tác giả là chính tenant (handle đã khai trong cấu hình own-channel).

**Ngưỡng (`verdictFromScore`, `PRD-LENS.md` §5.3, có `scoring_version`):**

```ts
function verdictFromScore(lane, s, confidence): Verdict {
  if (s === 0) return "skip"
  const act = lane === "conversation" ? s >= 2.0 : s >= 4.0
  if (!act) return "wait"
  return confidence < 0.5 ? "review" : "act"
}
```

**Ghép hàng đợi:** hai làn không trộn điểm. Pool chỉ gồm decision `verdict ∈ {act, review}`, chưa hết hạn, NBA khả thi. Số dòng mỗi làn = phần dư lớn nhất trên `project.lane_ratio` (chuẩn hoá về tổng 1; làn có tỉ lệ 0 thì bỏ). Làn thiếu thì nhường cho làn kia. Thứ hạng lúc hiển thị được ghi vào `decision_event` (`rank`), để "Top-10" tái lập được.

### 3.2. `reason` — sinh bằng code

Sinh từ `score_breakdown`, cùng ngôn ngữ với UI:

```
"Chưa ai trả lời câu hỏi về chi phí; nhánh còn nóng (2 giờ);
 họ tự nêu là chủ một công ty logistics 50 người → người quyết định."

"Công ty X tuyển 2 vị trí AI engineer trong 10 ngày; đã có gói thầu
 'chuyển đổi số' tháng trước → nhu cầu tự động hoá đang mở."
```

### 3.3. Độ tin cậy, rủi ro, kết quả kỳ vọng *(mới — LEN-012, LEN-013, LEN-014)*

```ts
// Hàm tất định, có version (scoring_version); giá trị khởi đầu, hiệu chuẩn ở Cổng 1
labelAgreement =                // pass 2 chạy 2 lần (nhiệt độ > 0) cho candidate có score ≥ ngưỡng act
    sameRelation && sameIntent        ? 1.0
  : sameRelation && |Δintent| === 1   ? 0.7
  :                                     0.4

dataCompleteness =              // 0.5..1.0
    0.5
  + 0.25 * (hasParentChain || lane === "trigger")   // có ngữ cảnh nhánh cha (capture thường thiếu)
  + 0.25 * (hasSelfStatedRole || lane === "trigger")

segmentEvidence = Math.min(1, 0.5 + nReal(rankSegment) / 40)   // nReal: không tính pseudo-count

confidence = labelAgreement * dataCompleteness * segmentEvidence     // 0.1..1.0
verdict    = verdictFromScore(lane, score, confidence)               // §3.1
```

**Hiệu chuẩn (Cổng 1):** trên bộ 300 tín hiệu gán nhãn tay, vẽ tỷ lệ "đáng hành động" theo dải confidence. Ngưỡng 0,5 chỉ giữ nếu dải < 0,5 có precision thấp hơn rõ rệt; đổi thì tăng `scoring_version`.

| `risk` | Cách tính (dùng chung, ẩn danh, làm trơn) |
|---|---|
| `mod_delete` | `(xoá_c + 1·p_all) / (posted_c + 1)` với `p_all` = tỷ lệ bị xoá toàn hệ thống; `xoá_c`, `posted_c` = số lượt bị xoá / đã đăng trong cộng đồng c (từ `safety_incident` kind `mod_deleted`). Cộng thêm 0,2 nếu `rules_risk = high` |
| `community_sensitivity` | Như trên nhưng với mọi `safety_incident` (xoá, ban, báo cáo) trong 30 ngày |
| `overlap` | Số tenant đã `thread_claim` thread này |
| `outreach_quota` | Hạn mức `warm_outreach` còn lại trong ngày |

`expected = { response_rate, n, source }` = `good / n` của `rankSegment` (§4.1: `good` là số action có phản hồi). **Chỉ hiển thị khi `n` thật ≥ 20** (gộp prior + tenant, không tính pseudo-count). Dưới mức đó ghi "chưa đủ dữ liệu". LEN-014 là P1: tắt bằng cờ `decision.expected` ở beta.

### 3.4. Chọn NBA và rào chắn

NBA là **hàm tất định**, theo taxonomy đóng ở `PRD-PIPELINE.md` §8.1. LLM chỉ viết nội dung, không chọn loại.

```ts
function chooseNBA(d, ctx): NBA {
  if (d.verdict === "skip")                   return "skip"
  if (d.verdict === "wait")                   return "wait"
  // từ đây: verdict ∈ {act, review}; review vẫn có NBA nhưng accept cần review_confirmed
  if (d.lane === "trigger")
    return outreachAllowed(d, ctx) ? "warm_outreach" : "wait"
  if (ctx.thread.is_own_channel)              return "reply_own_channel"
  if (respondedBefore(ctx.tenant, ctx.party)) return "dm_after_reply"   // suy ra từ outcome của đúng tenant
  if (activeClaims(ctx.thread, { excluding: ctx.tenant }) >= ctx.cap)
                                              return "skip"             // PIP-008, skip_reason: thread_cap
  if (ctx.thread.ads_prohibited || !ctx.expertiseMatch)
                                              return "reply_help_only"
  if (ctx.signal.metoo_count >= 2)            return "reply_to_parent"
  if (ctx.enrichment.persona === "complainer"
      && mentionsCompetitor(ctx))             return "reply_switch"
  if (ctx.signal.unanswered && isHot(ctx))    return "reply_now"        // isHot: trả lời mới nhất ≤ 48 giờ
  return "wait"                               // mặc định an toàn, KHÔNG phải reply_now
}

function outreachAllowed(d, ctx): boolean {   // `PRD-PIPELINE.md` §8.1 — rào chắn warm_outreach
  return d.score >= 4.0                         // ngưỡng `PRD-LENS.md` §5.3
      && ctx.org.public_channels.length > 0
      && outreachReservedOrPostedToday(ctx.tenant) < 5   // tính cả reserved
      && !touchedOrgWithin(ctx.tenant, ctx.org, 30 /* ngày */)
      && ctx.trigger.verifiable                 // url nguồn còn sống
}
```

Có **bảng sự thật** (truth table) làm test cho đủ 9 NBA, gồm các ca biên: đã có trả lời nhưng chưa nguội → `wait`; `review` → vẫn sinh NBA nhưng `accept` bị chặn tới khi xác nhận.

**Thực thi rào chắn ở server, trong transaction:**

| Rào chắn | Lúc nào | Cách chống vượt khi đồng thời |
|---|---|---|
| **Trần thread (PIP-008)** | Khi **impression** (`POST /queue/impressions`, idempotent): `thread_claim` = `reserved`, hết hạn 24 giờ. Accept → `active`. Skip/hết hạn → `released` | `SELECT … FOR UPDATE` trên thread (hoặc advisory lock theo `thread_id`); đếm `reserved + active`; `UNIQUE (thread_id, tenant_id)` |
| **Slot ngày (PIP-006)** | Khi **accept**: `rate_limit_counter.reserved++`; khi posted: `posted++`; huỷ: `reserved--` | Advisory lock theo `(tenant, platform, day)`; vượt trần → API trả **429** kèm thời điểm mở lại |
| **Quota outreach (PIP-009)** | Khi **accept**: `outreach_ledger` = `reserved`; posted → `posted`; huỷ/hết hạn 48 giờ → `released` | Lock theo `(tenant, day)`; đếm `reserved + posted` |
| **Chấp nhận hợp lệ** | `POST /accept` | Chỉ nhận `verdict = act`, hoặc `review` đã có `review_confirmed_at`; NBA ∈ {wait, skip} → **422** |

### 3.5. Soạn lời *(mới — PIP-001, PIP-007)*

1. Truy xuất (RAG) top-k `expertise_item` theo `pain` + `angle`.
2. Sinh 2–3 phương án, mỗi phương án **một `opener_style`** khác nhau. Ở beta, thứ tự hiển thị cố định theo trung bình tốt nhất; bandit (§4.2) là P1, bật bằng cờ.
3. **Kiểm tra grounding (PIP-007):**
   - `case_story`, `resource_share`, `honest_pitch` **bắt buộc** có ≥ 1 `expertise_refs`; câu trích phải khớp nội dung mục đó. Không có mục phù hợp → không sinh 3 kiểu này.
   - `help_answer`, `clarify_question` **không được nhắc sản phẩm/dịch vụ**: kiểm bằng danh sách tên sản phẩm + LLM; vi phạm thì sinh lại, không chỉ đổi nhãn.
4. Kiểm tra lặp khuôn so với **mọi action đã posted của workspace** (PIP-003), cùng tỷ lệ kết thúc bằng câu hỏi và tỷ lệ giúp/chào.
5. Có nhắc sản phẩm thì bắt buộc có câu tự nhận là người làm ra nó (PIP-004). Kiểm bằng code + LLM.
6. Tracked link (tuỳ chọn) chỉ chèn khi cộng đồng không cấm link.

### 3.6. Hạn dùng và xếp hạng lại

- `decision.expires_at` theo dải heat của `branch_latest_at` (cùng bảng `w_heat` `PRD-LENS.md` §5.1): **nóng** ≤ 2 ngày → 72 giờ; **ấm** ≤ 7 ngày → 7 ngày; cũ hơn → `verdict = wait` (không vào hàng đợi); làn sự kiện → 30 ngày.
- Queue là **view tính lại mỗi lần đọc**, không phải bảng materialized.
- Party đã được tiếp cận (có action `posted`) thì **tạm** không vào hàng đợi **30 ngày**, trừ NBA `dm_after_reply`. Sau 30 ngày, party quay lại nếu có tín hiệu mới hoặc sự kiện kích hoạt mới (đúng với cửa sổ 30 ngày của `warm_outreach`).
- Thread có trả lời mới → tính lại score của các decision trong thread, tạo **bản ghi version mới** (`version + 1`, `is_current = true`), bản cũ chuyển `superseded`; đặt lại `expires_at`. Decision đã `accepted` không bị tính lại.

### 3.7. Outcome: phát hiện, gán nguồn, pipeline *(mới ở 2.1)*

**Ma trận phủ tự phát hiện** (đo độ chính xác ở Cổng 1; nguồn dưới ngưỡng thì dùng nút bấm):

| Nguồn | `posted` | `responded` | Cách khớp |
|---|---|---|---|
| Fanpage của khách (Graph API) | ✅ | ✅ | ID bình luận từ API; tác giả là Page/handle đã khai |
| YouTube API | ✅ | ✅ | Tìm theo channel ID người dùng khai, trong thread đã accept |
| FB nhóm/fanpage qua provider (🟠) | ⚠️ cần đo | ⚠️ cần đo | Handle khai báo + độ giống văn bản với lời đã soạn; handle có thể không ổn định khi không đăng nhập (Kiến trúc KIEN-TRUC-NEN-TANG §13 #4) |
| Capture, tuyển dụng, `warm_outreach` | ❌ | ❌ | Nút bấm tay |

**Thuật toán khớp `posted`:** trong lần recheck của thread đã accept, tìm node mới có `author_handle` = handle người dùng khai **và** độ giống ≥ 0,6 với một phương án của action (sau khi người dùng có thể đã sửa). `match_confidence ≥ 0,8` thì ghi tự động; 0,6–0,8 thì hỏi người dùng xác nhận 1 chạm; dưới 0,6 thì bỏ.
**`responded`:** node có `parent_id` = node đã khớp `posted`, **tác giả = `decision.party`** (chính người được tiếp cận), trong 14 ngày. Với `warm_outreach` và tin nhắn riêng: chỉ ghi khi người dùng xác nhận hoặc tin đến từ kênh đã xác minh (fanpage của khách). Trả lời của người khác ghi `other_engagement` trong `nba_payload`, **không** tính là phản hồi, không vào North Star hay learning.

**Thứ tự và tính nhất quán của outcome:**
- `call` hoặc `deal` mà chưa có `responded` → tự thêm `responded` (`source = implied`), vì không thể có cuộc gọi mà chưa có phản hồi.
- `no_response` ghi ở cuối cửa sổ 14 ngày là **tạm**. Phản hồi đến muộn hơn: cập nhật pipeline (`Đang trao đổi`) nhưng **không** đổi kết quả learning của cohort đó (đã chốt ở ngày 14).
- `deal`, `lost` là trạng thái cuối; outcome đến sau trạng thái cuối bị từ chối (409) trừ khi người dùng mở lại.

**Gán nguồn (attribution):** mọi outcome có `action_id` NOT NULL. Ghi tay ở kênh riêng tư mà chưa có action → tạo action `channel = dm | offline` gắn party. Một party có nhiều action thì outcome gán cho action **mới nhất đã posted trước `occurred_at`** trong cùng dự án, trừ khi người dùng chọn action khác.

**Cửa sổ chín (cohort):** action chỉ được đếm vào learning khi đã qua **đủ 14 ngày** kể từ `posted_at`, **kể cả khi đã có phản hồi sớm**. Kết quả được chốt ở ngày 14. Đếm sớm các action thành công sẽ đẩy tỷ lệ lên cao một cách giả tạo.

**Chuyển trạng thái pipeline** (không lùi; trạng thái cuối là `Deal`, `Mất`, `Đóng`):

| Outcome | Pipeline |
|---|---|
| (decision `accepted`) | `Mới` |
| `posted` | `Đã tiếp cận` |
| `responded` | `Đang trao đổi` |
| `clicked` | (không đổi) |
| `call` | `Cuộc gọi` |
| `deal` | `Deal` |
| `lost` | `Mất` |
| `wrong_person`, `no_response` | `Đóng` (không tính là `Mất`) |

**Sự cố an toàn:** `safety_incident` do người dùng khai (beta) hoặc từ kiểm tra còn sống (PIP-010, P1). Tỷ lệ trên 30 ngày, tối thiểu 20 lượt posted; vượt 5% thì tắt `warm_outreach` và thông báo nóng của workspace.

---

## 4. Learning — prior chung × delta tenant (công thức chuẩn duy nhất)

Đây là **bản chuẩn duy nhất** cho PRD PIP-021/PIP-022. Mọi chỗ khác chỉ tham chiếu tới đây.

### 4.1. Đơn vị đếm

- **Mẫu = một action duy nhất** đã `posted` và **đã đủ 14 ngày** (cohort cố định, §3.7). Không đếm theo số dòng outcome, không đếm sớm action đã có phản hồi.
- `good` = số action có **ít nhất một** outcome ∈ {responded, call, deal}. Vì `call` và `deal` đều đi sau phản hồi, `good` cũng chính là số action có phản hồi; `expected.response_rate` (§3.3) dùng đúng biến này. Luôn `0 ≤ good ≤ n`. `deal` được đếm riêng cho báo cáo, không vào trọng số.
- Hai loại segment:
  - **`rank`** = `persona | signal_kind | source_id | market` — dùng khi **chấm điểm** (lúc này chưa có lời).
  - **`learn`** = `rank | opener_style` — dùng sau khi có action (bandit, báo cáo kiểu mở lời).

### 4.2. Trọng số xếp hạng (PIP-021)

```
-- prior chung, LOẠI dữ liệu của chính tenant (leave-one-tenant-out)
p_g(seg, −t)  = (good_g(seg) − good_t(seg) + 1) / (n_g(seg) − n_t(seg) + 2)

-- tỷ lệ của tenant ở segment, co về prior
p_t(seg)      = (good_t(seg) + α · p_g(seg, −t)) / (n_t(seg) + α)          α = 10

-- tỷ lệ nền của tenant (mọi segment), làm trơn, có dự phòng
p_g_all(−t)   = (good_g_all − good_t_all + 1) / (n_g_all − n_t_all + 2)
p_ref(t)      = (good_t_all + β · p_g_all(−t)) / (n_t_all + β)              β = 20

weight(seg)   = clamp( p_t(seg) / p_ref(t), 0.30, 1.60 )
```

- **Tenant mới** (`n_t = 0`): `p_t = p_g(seg)` và `p_ref = p_g_all`, nên `weight = p_g(seg) / p_g_all`. Không có chia cho 0, và prior chung có tác dụng ngay ngày đầu.
- **Tenant không opt-in:** thay `p_g` bằng bộ tham số **seed cố định** (tính từ dữ liệu Cổng 1, có version), không đọc dữ liệu tenant khác. Dữ liệu của tenant đó cũng **không** đóng góp vào prior.
- `weight(seg)` ứng với `w_learn` / `learnWeight(rankSegment)` ở §3.1. Đây là cách hiểu chính xác của "`global_prior × tenant_delta`" trong PRD: `tenant_delta` = độ lệch của tenant so với prior, thể hiện qua phép co.

**Ràng buộc riêng tư:** `weight(scope=global)` chỉ chứa số đếm theo segment. Segment có < 3 tenant đóng góp thì không dùng làm prior (chống suy ngược), rơi về segment cha (bỏ dần `market`, rồi `source_id`).

**Golden test bắt buộc:** một bộ `(n, good)` cố định cho 3 tenant × 4 segment, kết quả `weight` được commit vào repo.

### 4.3. Thử nghiệm kiểu mở lời (PIP-023, P1 — tắt bằng cờ `learning.bandit` ở beta)

Với mỗi decision có ≥ 2 phương án:
- **80%** lượt: phương án có trung bình hậu nghiệm cao nhất lên đầu.
- **20%** lượt: chọn theo Thompson sampling trên `Beta(1 + good + α·p_g, 1 + (n − good) + α·(1 − p_g))` theo `learn` segment.

Trần khám phá 20% vì vậy là **cứng**. Ghi `assignment` vào `nba_payload` (phương án nào hiện đầu, nhánh 80/20) để đo. Mẫu số của bandit là **số lần hiển thị**; mẫu số của learning là **số action posted**; hai số không dùng lẫn.

### 4.4. Học từ dữ liệu âm (PIP-024)

`skip_reason_code` và `wrong_person` cập nhật bộ đếm riêng `skip_rate` theo `rank` segment, dùng để **hạ prefilter/score**, không trộn vào `good/n`.

---

## 5. API — endpoint Pipeline

Endpoint của sản phẩm Pipeline. Mọi endpoint tenant-scoped qua auth.

```
# Dự án
CRUD   /v1/projects

# Hàng đợi và quyết định
GET    /v1/queue?project=&lane=&source=&market=&limit=   # chỉ đọc, không có tác dụng phụ
POST   /v1/queue/impressions                body: {session_id, items: [{decision_id, rank}]}   # idempotent: served + giữ suất
POST   /v1/events                           body: {decision_id, event_type: opened, session_id}  # idempotent
GET    /v1/decisions/:id
GET    /v1/decisions/:id/context            # nhánh hội thoại / chuỗi sự kiện + lịch sử
POST   /v1/decisions/:id/confirm-review     # verdict = review → cho phép accept
POST   /v1/decisions/:id/accept             body: {action_id}   # 422 nếu verdict/NBA không hợp lệ; 429 nếu vượt slot/quota
POST   /v1/decisions/:id/skip               body: {skip_reason_code}

# Hành động
GET    /v1/decisions/:id/actions            # 2–3 phương án đã soạn khi mở (tạo nếu chưa có)
PATCH  /v1/actions/:id                      body: {draft_text}   # đặt edited_by_user, giữ original_draft_text
POST   /v1/actions/:id/regenerate
POST   /v1/actions/:id/check-repetition
POST   /v1/actions/:id/posted               body: {external_comment_id?}   # dự phòng khi không tự phát hiện được

# Kết quả, CRM, báo cáo
POST   /v1/outcomes                         body: {action_id | {party_id, channel: dm|offline}, stage, occurred_at,
                                                   deal_value?, currency?, reason_code?, idempotency_key}
POST   /v1/outcomes/:id/confirm             # xác nhận khớp tự động có match_confidence 0,6–0,8
POST   /v1/safety-incidents                 body: {action_id, kind}
GET    /v1/pipeline
GET    /v1/parties/:id
GET    /v1/views/weekly
GET    /v1/views/cost-efficiency?project=   # PIP-018: chi phí mỗi cuộc hội thoại vs channel_benchmarks; ROI khi có deal
GET    /v1/views/gtm-knowledge?market=&segment=

# Webhooks (không qua auth tenant; xác thực chữ ký)
POST   /hooks/telegram · /hooks/zalo-oa · /hooks/fb-page · /hooks/calendar
GET    /l/:code                             # tracked link

```


---

## 6. Quyết định còn mở và giới hạn

### 6.1. Quyết định còn mở liên quan trực tiếp Pipeline

Danh sách đầy đủ (gồm cả nền tảng): `KIEN-TRUC-NEN-TANG.md` §13.

| # | Câu hỏi | Lựa chọn | Khi nào chốt |
|---|---|---|---|
| 4 | Phát hiện "posted" bằng author match có tin cậy với nguồn Xám (handle có ổn định khi không đăng nhập)? | Đo ở Cổng 1; tỷ lệ thấp thì dùng nút bấm tay + tracked link | Cổng 1 |
| 5a | Ngưỡng `act` (2,0 / 4,0), α = 10, β = 20, cửa sổ chín 14 ngày | Giá trị khởi đầu; tinh chỉnh bằng dữ liệu Cổng 1, ghi `scoring_version` | Hết Cổng 1 |
| 6 | Phân quyền người dùng cho agency (nhiều khách trong một workspace) | **Đa dự án đã chốt** (`project`); còn mở: vai trò, quyền xem pipeline giữa người dùng | Trước gói Team |

### 6.2. Giới hạn cứng

Các điều **không** được làm (không tự đăng, không tự gửi, không tìm email/SĐT, không để agent ghi outcome…) áp dụng cho toàn hệ thống và nằm ở `KIEN-TRUC-NEN-TANG.md` §14. Pipeline không có ngoại lệ.
