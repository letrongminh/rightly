import type { Db } from '../db/connect.ts';
import { insertAudit, upsertSource } from '../db/repo.ts';
import { legalHashOf, readSourceConfigs } from './common.ts';
import type { SourceTier } from './common.ts';

export interface SyncedSource {
  id: string;
  changed: boolean;
  legalHash: string;
}

export interface SyncResult {
  sources: SyncedSource[];
}

interface ExistingSource {
  id: string;
  config_json: string;
  legal_hash: string | null;
  provider_ref: string | null;
}

/**
 * Đồng bộ `config/sources/*.json` → bảng `source`.
 *
 * Chỉ ghi `source` (bản khai, tầng, kiểu kết nối, legal_hash) và `audit_log` khi
 * config_json hoặc legal_hash đổi. KHÔNG ghi `source_approval`, `source_health`;
 * `source_switch` chỉ được TẠO với mặc định khi còn thiếu, không sửa.
 */
export function syncSources(db: Db, configDir: string, now: Date): SyncResult {
  const configs = readSourceConfigs(configDir);
  const at = now.toISOString();

  const transaction = db.transaction((): SyncResult => {
    const sources: SyncedSource[] = [];

    for (const config of configs) {
      const existing = db
        .prepare('SELECT id, config_json, legal_hash, provider_ref FROM source WHERE id = ?')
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
              ? { legalHash: existing.legal_hash, config: existing.config_json }
              : null,
            after: { legalHash, config: configJson },
          },
        });
      }

      sources.push({ id: config.id, changed, legalHash });
    }

    return { sources };
  });

  return transaction.immediate();
}
