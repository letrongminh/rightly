import type { Metadata } from 'next';
import { getDb } from '../../db/server.ts';
import { currentReader } from '../components/Chrome.tsx';
import {
  SEGMENT_OPTIONS,
  loadReaderProfile,
  profileCompanyOptions,
  profileIsEmpty,
} from '../../reader/profile.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Hồ sơ người đọc',
  robots: { index: false, follow: false },
};

/**
 * `/profile` — hộp hồ sơ người đọc (planning/tin-noi-ve-minh.md việc 2).
 * Khai sản phẩm, nhóm khách/ngành và tuỳ chọn công ty quan tâm; bỏ qua được, sửa lại được.
 * Không hỏi "đối thủ" (CPO 07/12/2026).
 */
export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const reader = await currentReader();
  const query = await searchParams;
  if (!reader) {
    return (
      <main className="wrap" data-page="profile">
        <div className="page-head">
          <h1>Hồ sơ người đọc</h1>
        </div>
        <div className="empty">
          <p>Đăng nhập để khai hồ sơ và chọn công ty quan tâm.</p>
          <a href="/login?next=/profile">Đăng nhập →</a>
        </div>
      </main>
    );
  }

  const db = getDb();
  const profile = loadReaderProfile(db, reader.id);
  const options = profileCompanyOptions(db);
  const selected = new Set(profile.companies.map((company) => company.id));
  const segmentChoices = [
    ...profile.segments,
    ...SEGMENT_OPTIONS.filter(
      (option) => !profile.segments.some((segment) => segment.toLowerCase() === option.toLowerCase()),
    ),
  ];
  const shared = new Set(profile.segments.map((segment) => segment.toLowerCase()));
  const savedFlag = query.saved === '1';

  return (
    <main className="wrap" data-page="profile">
      <div className="page-head">
        <h1>Hồ sơ người đọc</h1>
        <p className="sub">
          {profileIsEmpty(profile)
            ? 'Chưa khai. Bỏ qua được; khai để Radar chọn tin hợp hơn.'
            : `Đã khai${profile.updatedAt ? `, cập nhật ${new Date(profile.updatedAt).toLocaleDateString('vi-VN')}` : ''}. Sửa lúc nào cũng được.`}
        </p>
      </div>
      {savedFlag ? (
        <p className="note" role="status">
          Đã lưu hồ sơ.
        </p>
      ) : null}

      <form className="profile-form" method="post" action="/api/profile">
        <section className="panel" aria-labelledby="profile-product">
          <h2 className="panel-title" id="profile-product">
            Sản phẩm
          </h2>
          <label className="field">
            <span>Sản phẩm đang làm</span>
            <input
              className="search-input"
              type="text"
              name="product"
              maxLength={200}
              defaultValue={profile.product ?? ''}
              placeholder="Một dòng: ví dụ, trợ lý chăm sóc khách hàng cho ngân hàng"
            />
          </label>
        </section>

        <section className="panel" aria-labelledby="profile-segments">
          <h2 className="panel-title" id="profile-segments">
            Nhóm khách / ngành
          </h2>
          <div className="check-chips">
            {segmentChoices.map((segment) => (
              <label key={segment} className="check-chip">
                <input
                  type="checkbox"
                  name="segments"
                  value={segment}
                  defaultChecked={shared.has(segment.toLowerCase())}
                />
                <span>{segment}</span>
              </label>
            ))}
          </div>
          <label className="field">
            <span>Thêm nhóm khác (cách nhau bằng dấu phẩy)</span>
            <input
              className="search-input"
              type="text"
              name="segments_extra"
              maxLength={200}
              placeholder="Ví dụ: chuỗi bán lẻ, đại lý bảo hiểm"
            />
          </label>
        </section>

        <section className="panel" aria-labelledby="profile-companies">
          <h2 className="panel-title" id="profile-companies">
            Công ty quan tâm <span className="panel-sub">tuỳ chọn</span>
          </h2>
          <p className="note">
            Chọn công ty để tự theo dõi. Bỏ chọn chỉ bỏ theo dõi do hồ sơ tạo, không bỏ công ty tự
            theo dõi.
          </p>
          <ul className="profile-selected" data-profile-selected>
            {profile.companies.map((company) => (
              <li key={company.id}>
                <label className="check-chip">
                  <input type="checkbox" name="companies" value={company.id} defaultChecked />
                  <span>{company.name}</span>
                </label>
              </li>
            ))}
          </ul>
          <label className="field">
            <span>Thêm công ty</span>
            <input
              className="search-input"
              type="text"
              name="company_add"
              list="profile-company-options"
              placeholder="Gõ tên công ty"
              autoComplete="off"
              data-profile-company-search
            />
          </label>
          <datalist id="profile-company-options">
            {options.map((company) => (
              <option key={company.id} value={company.name}>
                {company.id}
              </option>
            ))}
          </datalist>
          <div className="profile-suggest" data-profile-suggest hidden />
        </section>

        <div className="form-actions">
          <button className="btn primary" type="submit">
            Lưu hồ sơ
          </button>
          <a className="btn" href={selected.size > 0 ? '/following' : '/'}>
            Để sau
          </a>
        </div>
      </form>
    </main>
  );
}
