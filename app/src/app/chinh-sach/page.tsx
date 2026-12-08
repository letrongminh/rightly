import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Chính sách riêng tư',
  description: 'RIGHTLY giữ dữ liệu đọc trong bao lâu và dùng cookie nào.',
};

/** `/chinh-sach` — bản nháp, câu chữ chờ CPO duyệt (kien-truc/06 §4). */
export default function PrivacyPage() {
  return (
    <main className="wrap" data-page="privacy">
      <div className="page-head">
        <h1>Chính sách riêng tư</h1>
        <p className="sub">Bản nháp · câu chữ chờ CPO duyệt</p>
      </div>
      <p className="draft-note">Bản nháp, CPO duyệt câu chữ.</p>

      <div className="prose">
        <h2>RIGHTLY đo gì</h2>
        <p>
          RIGHTLY ghi lượt mở số, lượt mở một tin và lượt bấm sang nguồn để biết bản tin có được đọc
          không. Không ghi nội dung bạn đọc, không dựng hồ sơ quảng cáo, không bán dữ liệu.
        </p>
        <p>
          Khách chưa đăng nhập: mặc định chỉ đếm gộp số lượt xem. Nếu bấm <strong>Đồng ý</strong> ở
          banner cookie, RIGHTLY đặt một mã ngẫu nhiên (<code>anon_id</code>) và đếm ngày bạn quay
          lại bằng mã ẩn danh đó, chỉ để tính tỷ lệ người quay lại. Không đồng ý thì RIGHTLY chỉ đếm
          gộp số lượt xem, không có mã trình duyệt.
        </p>

        <h2>Cookie RIGHTLY đặt</h2>
        <ul>
          <li>
            <code>rightly_consent</code>: lựa chọn đồng ý hoặc không đồng ý, giữ 1 năm.
          </li>
          <li>
            <code>anon_id</code>: mã ngẫu nhiên cho trình duyệt đã đồng ý, giữ 90 ngày.
          </li>
          <li>
            <code>rightly_sub</code>: mã huỷ đăng ký nhận tin của trình duyệt này, giữ 400 ngày;
            máy chủ chỉ giữ bản băm.
          </li>
          <li>
            <code>rightly-theme</code>: chế độ sáng/tối bạn chọn, lưu trong trình duyệt (localStorage).
          </li>
          <li>
            <code>rightly-saved-v1</code>: các tin bạn bấm &quot;Lưu&quot; khi chưa đăng nhập, tối đa 200, chỉ trong
            trình duyệt (localStorage). Khi bạn đăng nhập, danh sách này được chuyển vào tài khoản rồi xoá khỏi trình
            duyệt.
          </li>
          <li>
            <code>rightly-read-v1</code>: các tin bạn đã mở, tối đa 500, để làm mờ tin đã đọc; chỉ trong trình duyệt,
            không gửi về máy chủ. Nếu bạn chọn &quot;Không&quot; ở thông báo cookie, danh sách này chỉ giữ tới khi đóng
            tab (sessionStorage).
          </li>
        </ul>

        <h2>Thời hạn lưu</h2>
        <ul>
          <li>Lượt đọc (<code>read_event</code>) và cookie <code>anon_id</code>: 90 ngày.</li>
          <li>Câu nối cá nhân sinh sẵn: tới khi tin bị gỡ, tối đa 90 ngày.</li>
          <li>Bản ghi gửi số và cập nhật Telegram: 90 ngày.</li>
          <li>Phiên đăng nhập: tới khi hết hạn hoặc bị thu hồi, rồi xoá.</li>
          <li>
            Tin đã Lưu và công ty đang Theo dõi (khi đã đăng nhập): giữ tới khi bạn bỏ Lưu, bỏ theo dõi hoặc xoá tài
            khoản.
          </li>
          <li>Câu trả lời khảo sát: 12 tháng.</li>
          <li>
            Tài khoản, hồ sơ, phản hồi tin và liên kết chia sẻ: tới khi bạn xoá tài khoản hoặc gửi
            yêu cầu xoá dữ liệu.
          </li>
          <li>Bản sao lưu Litestream: 30 ngày.</li>
        </ul>

        <h2>Nhận tin mỗi ngày</h2>
        <p>Địa chỉ email hoặc tên Telegram nhận tin chỉ dùng để gửi tin. Huỷ nhận tin là xoá địa chỉ.</p>

        <h2>Xoá dữ liệu</h2>
        <p>
          Yêu cầu xoá dữ liệu được xử lý trong vòng 72 giờ và xoá cứng khỏi các bảng liên quan. Bản
          đã xoá có thể còn trong bản sao lưu tối đa 30 ngày.
        </p>

        <h2>Liên hệ</h2>
        <p>RIGHTLY sẽ công bố địa chỉ liên hệ chính thức trước khi mở đăng nhập cho người đọc.</p>
      </div>
    </main>
  );
}
