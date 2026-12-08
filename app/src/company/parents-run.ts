import type { Db } from '../db/connect.ts';
import { insertAudit } from '../db/repo.ts';
import { mergeEntityIntoParent, splitEntityFromParent, topCompanyId } from './lineage.ts';
import { decideByKnowledge, verifyOnWeb } from './knowledge.ts';
import type { KnowledgeDeps } from './knowledge.ts';
import { foldName, resolveEntity } from '../select/resolve.ts';
import {
  decideParent,
  entityOrgNames,
  entityRecordTexts,
  isParentDecision,
  knownCompanies,
  officialCompanyNames,
} from '../select/parent.ts';
import type { KnownCompany, RecordText } from '../select/parent.ts';

/**
 * Chạy bù việc gộp sản phẩm cho các thực thể đang có (`worker entity parents`).
 * `--dry` không ghi gì; `--apply` tạo công ty mẹ còn thiếu rồi gộp.
 */

export interface ParentMergeRow {
  productId: string;
  product: string;
  parentId: string | null;
  parent: string;
  rule: 'prefix' | 'quote' | 'knowledge' | 'knowledge+web';
  evidence: string;
  parentCreated: boolean;
}

export interface ParentKeepRow {
  id: string;
  name: string;
  reason: string;
}

export interface ParentsReport {
  merged: ParentMergeRow[];
  kept: ParentKeepRow[];
  createdParents: string[];
}

interface Candidate {
  id: string;
  name: string;
  orgNames: string[];
  records: RecordText[];
}

function candidateList(db: Db, onlyIds?: readonly string[]): Candidate[] {
  const rows = (
    db
      .prepare(
        `SELECT id, name FROM entity
          WHERE merged_into IS NULL AND parent_id IS NULL AND kind = 'company'
          ORDER BY name COLLATE NOCASE, id`,
      )
      .all() as { id: string; name: string }[]
  ).filter((row) => !onlyIds || onlyIds.includes(row.id));
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    orgNames: entityOrgNames(db, row.id),
    records: entityRecordTexts(db, row.id),
  }));
}

/** Tìm thực thể công ty còn dùng được theo tên đã gập; `null` khi chưa có. */
function findCompanyByName(db: Db, name: string): { id: string; name: string } | null {
  const folded = foldName(name);
  if (folded.length === 0) return null;
  const row = db
    .prepare(
      `SELECT e.id, e.name
         FROM entity_alias a JOIN entity e ON e.id = a.entity_id
        WHERE a.alias_folded = ?
          AND e.merged_into IS NULL AND e.parent_id IS NULL AND e.kind = 'company'
        ORDER BY a.id LIMIT 1`,
    )
    .get(folded) as { id: string; name: string } | undefined;
  return row ?? null;
}

function companiesFor(db: Db, candidate: Candidate, officialNames: readonly string[]): KnownCompany[] {
  return knownCompanies(db, {
    excludeId: candidate.id,
    orgNames: candidate.orgNames,
    officialNames,
  });
}

export async function runEntityParents(
  db: Db,
  options: {
    apply: boolean;
    now: Date;
    officialNames?: readonly string[];
    configRoot?: string;
    /** Tầng hiểu biết (LLM + kiểm web); thiếu thì chỉ chạy luật tên và câu nguồn. */
    knowledge?: KnowledgeDeps;
    /** Chỉ xét các thực thể này (worker sau mỗi lượt chọn tin). */
    onlyIds?: readonly string[];
  },
): Promise<ParentsReport> {
  const officialNames =
    options.officialNames ??
    (options.configRoot ? officialCompanyNames(options.configRoot) : []);
  const report: ParentsReport = { merged: [], kept: [], createdParents: [] };
  const candidates = candidateList(db, options.onlyIds);

  for (const candidate of candidates) {
    // Một thực thể có thể vừa được gộp ở vòng trước (khi tên nó là công ty mẹ
    // của thực thể khác); đọc lại trạng thái trước khi quyết.
    const current = db
      .prepare('SELECT kind, parent_id, merged_into FROM entity WHERE id = ?')
      .get(candidate.id) as
      | { kind: string; parent_id: string | null; merged_into: string | null }
      | undefined;
    if (!current || current.merged_into !== null || current.parent_id !== null) continue;

    const ruled = decideParent(
      candidate.name,
      companiesFor(db, candidate, officialNames),
      candidate.records,
    );
    let decision: { parentName: string; parentEntityId: string | null; rule: ParentMergeRow['rule']; evidence: string; parentDomain?: string };
    if (isParentDecision(ruled)) {
      decision = ruled;
    } else {
      const checked = db.prepare('SELECT parent_checked_at FROM entity WHERE id = ?').get(candidate.id) as
        | { parent_checked_at: string | null }
        | undefined;
      if (!options.knowledge || checked?.parent_checked_at) {
        report.kept.push({
          id: candidate.id,
          name: candidate.name,
          reason: checked?.parent_checked_at ? `${ruled.reason}; tầng hiểu biết đã xét trước đó` : ruled.reason,
        });
        continue;
      }
      const known = await decideByKnowledge(candidate.name, candidate.records, options.knowledge);
      if (options.apply) {
        db.prepare('UPDATE entity SET parent_checked_at = ? WHERE id = ?').run(options.now.toISOString(), candidate.id);
      }
      if (!known.merge) {
        report.kept.push({ id: candidate.id, name: candidate.name, reason: known.reason });
        continue;
      }
      decision = {
        parentName: known.parentName,
        parentEntityId: null,
        rule: known.rule,
        evidence: known.evidence,
        parentDomain: known.parentDomain,
      };
    }

    let parentId = decision.parentEntityId;
    let parentName = decision.parentName;
    let parentCreated = false;
    if (parentId === null) {
      const existing = findCompanyByName(db, decision.parentName);
      if (existing) {
        parentId = existing.id;
        parentName = existing.name;
      } else if (options.apply) {
        const created = resolveEntity(db, {
          name: decision.parentName,
          sourceId: null,
          now: options.now.toISOString(),
        });
        parentId = created.entityId;
        parentCreated = created.created;
        const row = db.prepare('SELECT name FROM entity WHERE id = ?').get(parentId) as
          | { name: string }
          | undefined;
        parentName = row?.name ?? decision.parentName;
        if (parentCreated) report.createdParents.push(parentName);
      }
    }
    // Miền công ty mẹ do tầng hiểu biết trả về (đã dùng để kiểm web): điền khi còn trống.
    if (parentId !== null && options.apply && decision.parentDomain) {
      db.prepare("UPDATE entity SET domain = ? WHERE id = ? AND (domain IS NULL OR domain = '')").run(
        decision.parentDomain,
        parentId,
      );
    }

    if (parentId !== null) {
      const top = topCompanyId(db, parentId);
      if (top !== candidate.id) {
        if (options.apply) {
          mergeEntityIntoParent(db, {
            productId: candidate.id,
            parentId: top,
            rule: decision.rule,
            evidence: decision.evidence,
            decidedBy: 'pipeline',
            now: options.now,
          });
        }
        report.merged.push({
          productId: candidate.id,
          product: candidate.name,
          parentId: top,
          parent: parentName,
          rule: decision.rule,
          evidence: decision.evidence,
          parentCreated,
        });
        continue;
      }
    }

    report.merged.push({
      productId: candidate.id,
      product: candidate.name,
      parentId: null,
      parent: parentName,
      rule: decision.rule,
      evidence: decision.evidence,
      parentCreated: false,
    });
  }

  return report;
}

export interface RecheckRow {
  productId: string;
  product: string;
  parentId: string;
  outcome: 'confirmed' | 'split' | 'still_unverified';
  detail: string;
}

/**
 * Kiểm lại các lần gộp theo hiểu biết của LLM chưa kiểm được web (luật `knowledge`).
 * Web xác nhận → nâng thành `knowledge+web`; web đọc được mà không thấy → agent tự tách
 * (decided_by 'pipeline', có audit_log); web vẫn không tới → để nguyên, lượt sau kiểm tiếp.
 */
export async function recheckKnowledgeParents(
  db: Db,
  options: { now: Date; knowledge: Pick<KnowledgeDeps, 'limits' | 'search' | 'crawl' | 'log'>; apply: boolean },
): Promise<RecheckRow[]> {
  const rows = db
    .prepare(
      `SELECT p.id, p.name, p.parent_id, c.name AS parent_name, c.domain AS parent_domain
         FROM entity p JOIN entity c ON c.id = p.parent_id
        WHERE p.parent_rule = 'knowledge'`,
    )
    .all() as { id: string; name: string; parent_id: string; parent_name: string; parent_domain: string | null }[];
  const out: RecheckRow[] = [];
  for (const row of rows) {
    if (!row.parent_domain) {
      out.push({ productId: row.id, product: row.name, parentId: row.parent_id, outcome: 'still_unverified', detail: 'công ty mẹ chưa có miền' });
      continue;
    }
    const check = await verifyOnWeb(row.name, row.parent_name, row.parent_domain, options.knowledge);
    if (check.status === 'confirmed') {
      if (options.apply) {
        db.prepare(
          `UPDATE entity SET parent_rule = 'knowledge+web', parent_evidence = ?, parent_decided_at = ? WHERE id = ?`,
        ).run(`${check.url}: "${check.quote}"`, options.now.toISOString(), row.id);
        insertAudit(db, {
          ts: options.now.toISOString(),
          actor: 'pipeline',
          action: 'entity_parent_verified',
          objectType: 'entity',
          objectId: row.id,
          detail: { parent_id: row.parent_id, rule: 'knowledge+web', url: check.url, quote: check.quote },
        });
      }
      out.push({ productId: row.id, product: row.name, parentId: row.parent_id, outcome: 'confirmed', detail: check.detail });
    } else if (check.status === 'not_found') {
      if (options.apply) splitEntityFromParent(db, row.id, 'pipeline', options.now);
      out.push({ productId: row.id, product: row.name, parentId: row.parent_id, outcome: 'split', detail: check.detail });
    } else {
      out.push({ productId: row.id, product: row.name, parentId: row.parent_id, outcome: 'still_unverified', detail: check.detail });
    }
  }
  return out;
}

/**
 * Chạy sau mỗi lượt chọn tin (worker và `worker pipeline`): xét các thực thể của đề
 * xuất trong lượt `runId` chưa qua tầng hiểu biết. Tự gộp ngay, không chờ duyệt.
 */
export async function parentPassForRun(
  db: Db,
  runId: string,
  options: { now: Date; configRoot: string; knowledge?: KnowledgeDeps },
): Promise<ParentsReport> {
  const ids = (
    db
      .prepare(
        `SELECT DISTINCT e.id FROM selection_proposal sp JOIN entity e ON e.id = sp.entity_id
          WHERE sp.run_id = ? AND e.kind = 'company' AND e.parent_id IS NULL AND e.merged_into IS NULL
            AND e.parent_checked_at IS NULL`,
      )
      .all(runId) as { id: string }[]
  ).map((row) => row.id);
  if (ids.length === 0) return { merged: [], kept: [], createdParents: [] };
  return runEntityParents(db, { apply: true, now: options.now, configRoot: options.configRoot, knowledge: options.knowledge, onlyIds: ids });
}
