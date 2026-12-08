import type { Metadata } from 'next';
import { getDb } from '../../db/server.ts';
import { CompanyCell } from '../components/Browse.tsx';
import { loadSnapshot } from '../../reader/data.ts';
import { companyIndex } from '../../reader/browse.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Công ty' };

/** `/companies` (DESIGN v0.5 §6.10): mọi công ty có tin công khai, nhiều tin trong 30 ngày trước. */
export default function CompaniesPage() {
  const db = getDb();
  const companies = companyIndex(loadSnapshot(db).visible, new Date());
  return (
    <main className="wrap wide" data-page="companies">
      <header className="page-hero">
        <p className="eyebrow">Công ty</p>
        <h1 className="display">Ai đang có động tĩnh?</h1>
        <p className="hero-stats">
          <span>{companies.length} công ty có tin trên Radar</span>
          <span>Xếp theo số tin trong 30 ngày</span>
        </p>
      </header>
      {companies.length === 0 ? (
        <div className="empty">
          <p>Chưa có công ty nào có tin công khai.</p>
          <a href="/">Về Radar →</a>
        </div>
      ) : (
        <div className="cell-grid">
          {companies.map((company) => (
            <CompanyCell key={company.id} company={company} />
          ))}
        </div>
      )}
    </main>
  );
}
