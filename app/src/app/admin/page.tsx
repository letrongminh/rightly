import type { Metadata } from 'next';
import { cookies } from 'next/headers.js';
import { notFound } from 'next/navigation';
import { adminReaderOfToken } from '../../admin/access.ts';
import { adminWorkerConfig } from '../../admin/config.ts';
import { loadAdminData } from '../../admin/data.ts';
import type { AdminSearchParams } from '../../admin/data.ts';
import { AdminView } from '../../admin/view.tsx';
import { getDb } from '../../db/server.ts';
import { SESSION_COOKIE } from '../../reader/session.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Trang không có trong thanh mục và không cho máy tìm; chỉ CPO thấy nội dung. */
export const metadata: Metadata = {
  title: 'Quản trị',
  robots: { index: false, follow: false, nocache: true },
};

/**
 * `/admin` — chỉ người đọc đã đăng nhập có `is_cpo = 1`. Người khác (kể cả
 * khách) nhận 404 như trang không tồn tại, không lộ chữ "quản trị" (việc 5).
 */
export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const db = getDb();
  const store = await cookies();
  const reader = adminReaderOfToken(db, store.get(SESSION_COOKIE)?.value);
  if (!reader) notFound();

  const params = await searchParams;
  const data = loadAdminData(db, adminWorkerConfig(), new Date(), params);
  return <AdminView data={data} />;
}
