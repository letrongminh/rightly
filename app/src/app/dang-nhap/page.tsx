import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Đăng nhập',
};

/** `/dang-nhap` — chỗ đứng của B2b; B2a chưa có OAuth. */
export default function LoginPage() {
  return (
    <main className="wrap" data-page="login">
      <div className="page-head">
        <h1>Đăng nhập</h1>
      </div>
      <div className="prose">
        <p>Đăng nhập Google sẽ mở sớm.</p>
        <p>
          Khi mở, tài khoản cho bạn phản hồi tin (Đáng đọc / Không hợp) và khai sản phẩm để Radar nói
          rõ tin nào chạm tới bạn. Đọc Radar hiện không cần đăng nhập.
        </p>
        <p>
          <a href="/">Về Radar →</a>
        </p>
      </div>
    </main>
  );
}
