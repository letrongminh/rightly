import type { Db } from '../db/connect.ts';
import { mergeEntityIntoParent, topCompanyId } from './lineage.ts';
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
  rule: 'prefix' | 'quote';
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

function candidateList(db: Db): Candidate[] {
  const rows = db
    .prepare(
      `SELECT id, name FROM entity
        WHERE merged_into IS NULL AND parent_id IS NULL AND kind = 'company'
        ORDER BY name COLLATE NOCASE, id`,
    )
    .all() as { id: string; name: string }[];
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

export function runEntityParents(
  db: Db,
  options: { apply: boolean; now: Date; officialNames?: readonly string[]; configRoot?: string },
): ParentsReport {
  const officialNames =
    options.officialNames ??
    (options.configRoot ? officialCompanyNames(options.configRoot) : []);
  const report: ParentsReport = { merged: [], kept: [], createdParents: [] };
  const candidates = candidateList(db);

  for (const candidate of candidates) {
    // Một thực thể có thể vừa được gộp ở vòng trước (khi tên nó là công ty mẹ
    // của thực thể khác); đọc lại trạng thái trước khi quyết.
    const current = db
      .prepare('SELECT kind, parent_id, merged_into FROM entity WHERE id = ?')
      .get(candidate.id) as
      | { kind: string; parent_id: string | null; merged_into: string | null }
      | undefined;
    if (!current || current.merged_into !== null || current.parent_id !== null) continue;

    const decision = decideParent(
      candidate.name,
      companiesFor(db, candidate, officialNames),
      candidate.records,
    );
    if (!isParentDecision(decision)) {
      report.kept.push({ id: candidate.id, name: candidate.name, reason: decision.reason });
      continue;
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
