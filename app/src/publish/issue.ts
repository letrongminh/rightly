import type { Db } from '../db/connect.ts';
import { insertAudit } from '../db/repo.ts';
import type { WorkerConfig } from '../worker/config.ts';
import { atVnTime, vnDay } from '../worker/time.ts';

/**
 * Vai Publisher, phần tất định (kien-truc/06 B1c, 07 §0.5 F3):
 *  - Radar hiện MỌI thẻ đã đạt; số bản tin lấy top `issue.maxCards` (mặc định 10).
 *  - Tự chốt số ở `issue.closeAt` (07:45 giờ VN). Còn việc `running` thì chờ vòng
 *    sau; từ `issue.closeDeadline` (08:30) chốt với những gì đã đăng.
 *  - Một số mỗi ngày VN (`uq_issue_day`): chạy lại không tạo số thứ hai. Số đã chốt
 *    bất biến. Không có thẻ thì ghi `issue_skipped`, không chốt số rỗng.
 *  - Thẻ chỉ vào MỘT số; thẻ đã Gỡ (bia mộ) và thẻ chữ mẫu không vào số.
 *
 * Bộ xếp hạng tất định (07 §0.5 mục B1c): điểm chuyện (`card.score`, đã gồm tầng
 * nguồn và độ mới của chuyện) cộng độ mới theo ngày của nguồn, rồi chọn tham lam
 * có trần theo nguồn và theo làn để số không bị một nguồn chiếm. Chưa dùng tín
 * hiệu người đọc (n = 20–30 quá nhỏ).
 */

export interface IssueCandidate {
  id: number;
  score: number;
  lane: string | null;
  sourceId: string;
  sourceDate: string | null;
  publishedAt: string | null;
}

export interface RankOptions {
  maxCards: number;
  now: Date;
  /** Tối đa số thẻ cùng một nguồn trong một số. */
  maxPerSource?: number;
  /** Tối đa số thẻ cùng một làn trong một số. */
  maxPerLane?: number;
}

export interface RankedCard extends IssueCandidate {
  rank: number;
  freshness: number;
  total: number;
}

const DAY_MS = 86_400_000;

/** Độ mới theo ngày của nguồn: 0 ngày = 20 điểm, giảm 2 điểm mỗi ngày, tối thiểu 0. */
export function freshnessPoints(sourceDate: string | null, now: Date): number {
  if (!sourceDate) return 0;
  const at = Date.parse(sourceDate);
  if (!Number.isFinite(at)) return 0;
  const days = Math.max(0, Math.floor((now.getTime() - at) / DAY_MS));
  return Math.max(0, 20 - days * 2);
}

/** Xếp hạng tất định: cùng đầu vào luôn ra cùng thứ tự. */
export function rankIssueCards(candidates: IssueCandidate[], options: RankOptions): RankedCard[] {
  const maxPerSource = options.maxPerSource ?? Math.max(1, Math.ceil(options.maxCards * 0.4));
  const maxPerLane = options.maxPerLane ?? Math.max(1, Math.ceil(options.maxCards * 0.5));
  const scored = candidates
    .map((card) => {
      const freshness = freshnessPoints(card.sourceDate ?? card.publishedAt, options.now);
      return { ...card, freshness, total: (Number.isFinite(card.score) ? card.score : 0) + freshness };
    })
    .sort(
      (a, b) =>
        b.total - a.total ||
        String(b.sourceDate ?? '').localeCompare(String(a.sourceDate ?? '')) ||
        a.id - b.id,
    );

  const picked: typeof scored = [];
  const perSource = new Map<string, number>();
  const perLane = new Map<string, number>();
  // Lượt 1 giữ trần nguồn/làn; lượt 2 lấp chỗ trống nếu không đủ tin đa dạng.
  for (const pass of [0, 1]) {
    for (const card of scored) {
      if (picked.length >= options.maxCards) break;
      if (picked.includes(card)) continue;
      const laneKey = card.lane ?? '';
      if (pass === 0) {
        if ((perSource.get(card.sourceId) ?? 0) >= maxPerSource) continue;
        if ((perLane.get(laneKey) ?? 0) >= maxPerLane) continue;
      }
      picked.push(card);
      perSource.set(card.sourceId, (perSource.get(card.sourceId) ?? 0) + 1);
      perLane.set(laneKey, (perLane.get(laneKey) ?? 0) + 1);
    }
  }
  // Tin chính (vị trí 1) là tin điểm cao nhất; phần còn lại giữ thứ tự điểm.
  picked.sort((a, b) => b.total - a.total || a.id - b.id);
  return picked.map((card, index) => ({ ...card, rank: index + 1 }));
}

/** Thẻ đủ điều kiện vào số: đã đăng, chữ LLM, chưa Gỡ, chưa nằm trong số nào. */
export function issueCandidates(db: Db): IssueCandidate[] {
  const rows = db
    .prepare(
      `SELECT c.id, c.score, c.lane, c.record_ids_json, c.published_at
         FROM card c
        WHERE c.status = 'published'
          AND c.removed_at IS NULL
          AND c.text_origin = 'llm'
          AND c.owner_key = ''
          AND NOT EXISTS (SELECT 1 FROM issue_card ic WHERE ic.card_id = c.id)
        ORDER BY c.id`,
    )
    .all() as {
    id: number;
    score: number | null;
    lane: string | null;
    record_ids_json: string;
    published_at: string | null;
  }[];
  const recordDate = db.prepare('SELECT source_id, published_at FROM source_record WHERE record_id = ?');
  return rows.map((row) => {
    let firstId: string | null = null;
    try {
      const ids = JSON.parse(row.record_ids_json) as unknown;
      if (Array.isArray(ids) && typeof ids[0] === 'string') firstId = ids[0];
    } catch {
      firstId = null;
    }
    const record = firstId
      ? (recordDate.get(firstId) as { source_id: string; published_at: string | null } | undefined)
      : undefined;
    return {
      id: row.id,
      score: row.score ?? 0,
      lane: row.lane,
      sourceId: record?.source_id ?? (firstId ? firstId.split(':')[0] ?? '' : ''),
      sourceDate: record?.published_at ?? null,
      publishedAt: row.published_at,
    };
  });
}

export type CloseStatus = 'closed' | 'exists' | 'skipped' | 'wait' | 'early';

export interface CloseResult {
  status: CloseStatus;
  day: string;
  issueNo: number | null;
  cardIds: number[];
  reason: string | null;
}

export interface CloseOptions {
  /** Bỏ qua giờ chốt và việc đang chạy (lệnh tay `worker issue close --force`). */
  force?: boolean;
  actor?: string;
}

function runningJobs(db: Db): number {
  return (db.prepare("SELECT COUNT(*) AS n FROM job WHERE status = 'running'").get() as { n: number }).n;
}

/**
 * Chốt số của ngày VN chứa `now`. Gọi được nhiều lần: trước giờ chốt → `early`;
 * đã có số → `exists`; đã ghi bỏ qua → `skipped`; còn việc chạy trước hạn chót → `wait`.
 */
export function closeIssue(db: Db, cfg: WorkerConfig, now: Date, options: CloseOptions = {}): CloseResult {
  const day = vnDay(now, cfg.timezone);
  const base = { day, issueNo: null, cardIds: [] as number[] };
  const existing = db.prepare('SELECT issue_no FROM issue WHERE day_vn = ?').get(day) as
    | { issue_no: number }
    | undefined;
  if (existing) {
    const cardIds = (
      db.prepare('SELECT card_id FROM issue_card WHERE issue_no = ? ORDER BY position').all(existing.issue_no) as {
        card_id: number;
      }[]
    ).map((row) => row.card_id);
    return { ...base, status: 'exists', issueNo: existing.issue_no, cardIds, reason: null };
  }
  const skipped = db.prepare('SELECT reason FROM issue_skipped WHERE day_vn = ? LIMIT 1').get(day) as
    | { reason: string }
    | undefined;
  if (skipped && !options.force) return { ...base, status: 'skipped', reason: skipped.reason };

  if (!options.force) {
    const closeAt = atVnTime(day, cfg.issue.closeAt, cfg.timezone);
    if (now.getTime() < closeAt.getTime()) return { ...base, status: 'early', reason: null };
    const deadline = atVnTime(day, cfg.issue.closeDeadline, cfg.timezone);
    const running = runningJobs(db);
    if (running > 0 && now.getTime() < deadline.getTime()) {
      return { ...base, status: 'wait', reason: `${running} việc đang chạy; chờ tới ${cfg.issue.closeDeadline}` };
    }
  }

  const ranked = rankIssueCards(issueCandidates(db), { maxCards: cfg.issue.maxCards, now });
  const nowIso = now.toISOString();
  if (ranked.length === 0) {
    db.prepare(
      `INSERT INTO issue_skipped (day_vn, reason, cards_ok, cards_deferred, tokens_used, created_at)
       VALUES (?, 'no_cards', 0, ?, 0, ?)
       ON CONFLICT (day_vn, reason) DO NOTHING`,
    ).run(
      day,
      (db.prepare("SELECT COUNT(*) AS n FROM selection_proposal WHERE status = 'compose_deferred'").get() as { n: number }).n,
      nowIso,
    );
    return { ...base, status: 'skipped', reason: 'no_cards' };
  }

  let issueNo = 0;
  db.transaction(() => {
    issueNo =
      ((db.prepare('SELECT MAX(issue_no) AS n FROM issue').get() as { n: number | null }).n ?? 0) + 1;
    db.prepare(
      'INSERT INTO issue (issue_no, day_vn, closed_at, sent_at, created_at) VALUES (?, ?, ?, NULL, ?)',
    ).run(issueNo, day, nowIso, nowIso);
    const insert = db.prepare('INSERT INTO issue_card (issue_no, card_id, position) VALUES (?, ?, ?)');
    for (const card of ranked) insert.run(issueNo, card.id, card.rank);
    insertAudit(db, {
      ts: nowIso,
      actor: options.actor ?? 'publisher',
      action: 'issue_close',
      objectType: 'issue',
      objectId: String(issueNo),
      detail: { day, cards: ranked.map((card) => card.id), forced: options.force === true },
    });
  }).immediate();
  return { ...base, status: 'closed', issueNo, cardIds: ranked.map((card) => card.id), reason: null };
}
