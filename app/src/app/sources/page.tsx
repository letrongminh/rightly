import type { Metadata } from 'next';
import { getDb } from '../../db/server.ts';
import { loadSources } from '../../reader/data.ts';
import { demoPublicEnabled } from '../../reader/public.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Nguồn',
  description: 'Danh sách nguồn RIGHTLY Radar: cách lấy, tầng pháp lý và cờ hiển thị công khai.',
};

/** `/sources` — một dòng mỗi nguồn: cách lấy + cờ D11 (DESIGN §6.3). */
export default function SourcesPage() {
  const db = getDb();
  const sources = loadSources(db);
  const demo = demoPublicEnabled();

  return (
    <main className="wrap" data-page="sources">
      <div className="page-head">
        <h1>Nguồn</h1>
        <p className="sub">Cách RIGHTLY lấy tin, tầng pháp lý và cờ hiển thị công khai theo từng nguồn.</p>
      </div>

      {demo ? (
        <p className="draft-note">
          Bản demo cục bộ: <code>RIGHTLY_DEMO_PUBLIC=1</code> đang coi mọi nguồn là công khai. Không
          đặt biến này trên môi trường thật.
        </p>
      ) : null}

      {sources.length === 0 ? (
        <p className="note">Chưa có nguồn nào trong cơ sở dữ liệu. Chạy đồng bộ bản khai nguồn trước.</p>
      ) : (
        <ul className="source-list">
          {sources.map((source) => (
            <li key={source.id} id={source.id}>
              <h2>{source.name}</h2>
              <p className="how">
                Cách lấy: {source.connector ?? source.kind}
                {source.provider_ref ? ` · ${source.provider_ref}` : ''} · Tầng {source.tier}
                {source.lane ? ` · Làn ${source.lane}` : ''}
              </p>
              {source.legalPurpose ? <p className="how">{source.legalPurpose}</p> : null}
              <div className="flag-row">
                <span className={source.flags.publicDisplay ? 'flag on' : 'flag off'}>
                  Hiển thị công khai: {source.flags.publicDisplay ? 'Có' : 'Không'}
                </span>
                <span className={source.flags.publicIndex ? 'flag on' : 'flag off'}>
                  Cho lập chỉ mục: {source.flags.publicIndex ? 'Có' : 'Không'}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="note">
        Cờ <strong>hiển thị công khai</strong> và <strong>lập chỉ mục</strong> do CPO bật sau khi xem
        điều khoản từng nguồn (D11). Thiếu cờ nghĩa là tắt: khách chưa đăng nhập không thấy tin của
        nguồn đó.
      </p>
    </main>
  );
}
