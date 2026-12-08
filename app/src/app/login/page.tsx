import type { Metadata } from 'next';
import { currentReaderName } from '../components/Chrome.tsx';
import { demoLoginEnabled } from '../../reader/session.ts';
import { safeNext } from '../../reader/session-http.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Đăng nhập',
};

/**
 * `/login` — tài khoản người đọc. Google OAuth là B2b; bản demo có mật khẩu
 * cho vào bằng tài khoản demo (CPO 05/12/2026).
 */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const rawNext = (await searchParams).next;
  // Đăng nhập xong quay về đúng tin/trang đang đọc (chỉ đường dẫn nội bộ, xem safeNext).
  const next = safeNext(Array.isArray(rawNext) ? rawNext[0] : rawNext);
  const name = await currentReaderName();
  if (name) {
    return (
      <main className="wrap" data-page="login">
        <div className="page-head">
          <h1>Tài khoản</h1>
        </div>
        <div className="prose">
          {next !== '/' ? (
            <p>
              <a className="btn primary" href={next}>
                Quay lại trang đang đọc
              </a>
            </p>
          ) : null}
          <p>
            Bạn đang đăng nhập là <strong>{name}</strong>. Bấm “Đáng đọc” hay “Không hợp” trên từng tin để
            Radar biết tin nào hợp với bạn.
          </p>
          <p>
            <a className="btn primary" href="/profile">
              Hồ sơ người đọc
            </a>
          </p>
          <form method="post" action="/api/logout">
            <button className="btn" type="submit">
              Đăng xuất
            </button>
          </form>
          <h2>Xoá tài khoản</h2>
          <p>
            Xoá ngay tài khoản và mọi dữ liệu gắn với nó: phiên đăng nhập, phản hồi, tin đã lưu, công ty đang theo dõi, hồ sơ, lượt đọc.
            Không khôi phục được.
          </p>
          <form method="post" action="/api/delete-account" data-confirm="Xoá tài khoản và mọi dữ liệu? Không khôi phục được.">
            <button className="btn" type="submit">
              Xoá tài khoản và dữ liệu
            </button>
          </form>
          <p>
            <a href="/">Về Radar →</a>
          </p>
        </div>
      </main>
    );
  }
  return (
    <main className="wrap" data-page="login">
      <div className="page-head">
        <h1>Đăng nhập</h1>
      </div>
      <div className="prose">
        {demoLoginEnabled() ? (
          <>
            <p>Bản demo: vào bằng tài khoản demo để dùng Radar như người đọc có tài khoản.</p>
            <form method="post" action="/api/login/demo">
              <input type="hidden" name="next" value={next} />
              <button className="btn primary" type="submit">
                Vào bằng tài khoản demo
              </button>
            </form>
          </>
        ) : (
          <p>Đăng nhập Google sẽ mở sớm.</p>
        )}
        <p>
          Tài khoản cho bạn phản hồi tin (Đáng đọc / Không hợp) và khai sản phẩm để Radar nói rõ tin
          nào chạm tới bạn. Đọc Radar không cần đăng nhập.
        </p>
        <p>
          <a href="/">Về Radar →</a>
        </p>
      </div>
    </main>
  );
}
