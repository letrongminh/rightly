import type { Db } from '../db/connect.ts';
import { insertAudit, upsertSource } from '../db/repo.ts';
import { legalHashOf, readSourceConfigs, redactConfigJson, redactSecrets } from './common.ts';
import type { RejectedSource, SourceTier } from './common.ts';

export interface SyncedSource {
  id: string;
  changed: boolean;
  legalHash: string;
}

export interface SyncResult {
  sources: SyncedSource[];
  /** Nguồn có trong DB nhưng không còn trong `config/sources/` (đã lưu trữ). */
  archived: string[];
  /** Bản khai bị từ chối vì có khoá đăng nhập; chỉ có đường dẫn khoá, không có nội dung. */
  rejected: RejectedSource[];
}

interface ExistingSource {
  id: string;
  config_json: string;
  legal_hash: string | null;
  provider_ref: string | null;
  archived_at: string | null;
}

/**
 * Đồng bộ `config/sources/*.json` → bảng `source`.
 *
 * Chỉ ghi `source` (bản khai, tầng, kiểu kết nối, legal_hash, archived_at) và
 * `audit_log` khi config_json/legal_hash đổi hoặc nguồn bị lưu trữ/gỡ lưu trữ.
 * KHÔNG ghi `source_approval`, `source_health`; `source_switch` chỉ được TẠO với
 * mặc định khi còn thiếu, không sửa.
 *
 * Nguồn không còn trong thư mục config KHÔNG bị xoá: đặt `archived_at` để cổng
 * và lịch bỏ qua; gỡ dấu khi bản khai quay lại. Bản khai có khoá đăng nhập bị
 * từ chối trước mọi lần ghi DB (điều #1), chỉ trả về đường dẫn khoá.
 */
export function syncSources(db: Db, configDir: string, now: Date): SyncResult {
  const { configs, rejected } = readSourceConfigs(configDir);
  const at = now.toISOString();

  const transaction = db.transaction((): SyncResult => {
    const sources: SyncedSource[] = [];
    const archived: string[] = [];
    const seen = new Set<string>();

    for (const config of configs) {
      seen.add(config.id);
      const existing = db
        .prepare(
          'SELECT id, config_json, legal_hash, provider_ref, archived_at FROM source WHERE id = ?',
        )
        .get(config.id) as ExistingSource | undefined;

      const legalHash = legalHashOf(config);
      const configJson = JSON.stringify(config);
      const providerRef = typeof config.spec.id === 'string' ? config.spec.id : null;

      upsertSource(db, {
        id: config.id,
        name: typeof config.spec.name === 'string' && config.spec.name.trim().length > 0
          ? config.spec.name
          : config.id,
        tier: config.spec.tier as SourceTier,
        kind: config.spec.connector as string,
        providerRef: existing?.provider_ref ?? providerRef,
        config: config,
        legalHash,
        now: at,
      });

      // Công tắc: chỉ tạo dòng mặc định khi thiếu; không bao giờ ghi đè lựa chọn của người.
      db.prepare(
        `INSERT INTO source_switch (source_id, collect, visible, auto_publish, updated_at)
         VALUES (?, 0, 1, 0, ?)
         ON CONFLICT (source_id) DO NOTHING`,
      ).run(config.id, at);

      if (existing?.archived_at !== null && existing !== undefined) {
        db.prepare('UPDATE source SET archived_at = NULL, updated_at = ? WHERE id = ?').run(
          at,
          config.id,
        );
        insertAudit(db, {
          ts: at,
          actor: 'system',
          action: 'source_unarchive',
          objectType: 'source',
          objectId: config.id,
          detail: { before: { archivedAt: existing.archived_at }, after: { archivedAt: null } },
        });
      }

      const changed =
        !existing || existing.config_json !== configJson || existing.legal_hash !== legalHash;

      if (changed) {
        insertAudit(db, {
          ts: at,
          actor: 'system',
          action: 'source_sync',
          objectType: 'source',
          objectId: config.id,
          detail: {
            before: existing
              ? { legalHash: existing.legal_hash, config: redactConfigJson(existing.config_json) }
              : null,
            after: { legalHash, config: redactSecrets(config) },
          },
        });
      }

      sources.push({ id: config.id, changed, legalHash });
    }

    const rows = db
      .prepare('SELECT id, archived_at FROM source ORDER BY id')
      .all() as { id: string; archived_at: string | null }[];
    for (const row of rows) {
      if (seen.has(row.id) || row.archived_at !== null) continue;
      db.prepare('UPDATE source SET archived_at = ?, updated_at = ? WHERE id = ?').run(
        at,
        at,
        row.id,
      );
      insertAudit(db, {
        ts: at,
        actor: 'system',
        action: 'source_archive',
        objectType: 'source',
        objectId: row.id,
        detail: { before: { archivedAt: null }, after: { archivedAt: at } },
      });
      archived.push(row.id);
    }

    return { sources, archived, rejected };
  });

  return transaction.immediate();
}
