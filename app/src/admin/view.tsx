import type { AdminCardRow, AdminData, AdminLogRow, AdminSourceRow } from './data.ts';
import type { GateVerdict } from '../metrics/gate.ts';
import type { SourceCadence } from '../worker/admin.ts';

/** Giao diện /admin: một cột, đọc được trên điện thoại 390 px. */

const VERDICT: Record<GateVerdict, { label: string; tone: string }> = {
  CONTINUE: { label: 'TIẾP TỤC (CONTINUE)', tone: 'ok' },
  DOI_HUONG: { label: 'ĐỔI HƯỚNG (DOI_HUONG)', tone: 'warn' },
  KILL: { label: 'DỪNG (KILL)', tone: 'bad' },
  CHUA_DU_MAU: { label: 'Chưa đủ mẫu (CHUA_DU_MAU)', tone: 'muted' },
};

const CADENCE_LABEL: Record<SourceCadence, string> = {
  daily: 'Mỗi ngày',
  weekly: 'Mỗi tuần (thứ Hai)',
  off: 'Tắt',
};

const TIER_LABEL: Record<string, string> = {
  green: 'Xanh',
  grey: 'Xám',
  capture: 'Thu thập',
};

const ACTION_LABEL: Record<string, string> = {
  card_remove: 'Gỡ tin',
  card_restore: 'Khôi phục tin',
  source_cadence: 'Đổi tần suất',
  source_switch: 'Đổi công tắc',
  source_approval: 'Duyệt nguồn',
  source_unpause: 'Bỏ tạm dừng',
  purge: 'Xoá dữ liệu quá hạn',
  job_retry: 'Thử lại việc',
  compose: 'Viết tin',
  verify: 'Kiểm tin',
  select: 'Chọn tin',
  publish: 'Đăng tin',
  issue: 'Chốt số',
  entity_parent_merge: 'Gộp sản phẩm',
  entity_split: 'Tách sản phẩm',
};

const VN_TIME = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

function vnTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return VN_TIME.format(date);
}

function usd(micro: number): string {
  return `$${(micro / 1_000_000).toFixed(2)}`;
}

function pct(rate: number): string {
  return `${(rate * 100).toFixed(1)}%`;
}

function CardLine({ card }: { card: AdminCardRow }) {
  return (
    <>
      #{card.id} · {card.title}
      <span className="admin-sub">{card.entity}</span>
    </>
  );
}

export function AdminView({ data }: { data: AdminData }) {
  const { gate } = data;
  const verdict = VERDICT[gate.verdict];
  return (
    <main className="wrap admin" data-page="admin">
      <div className="page-head">
        <h1>Quản trị</h1>
        <p className="sub">Chỉ CPO. Mọi thao tác dưới đây ghi nhật ký.</p>
      </div>

      {data.flash ? (
        <p className={`admin-flash ${data.flash.kind}`} role="status">
          {data.flash.message}
        </p>
      ) : null}

      <section className="admin-block" aria-labelledby="admin-gate">
        <h2 id="admin-gate">Số của cổng</h2>
        <p className="admin-line">
          <strong>Bắt đầu đo:</strong> {gate.start}{' '}
          {gate.startFromEnv
            ? '(RIGHTLY_GATE_START)'
            : gate.hasData
              ? '(chưa đặt ngày mở — tính từ ngày nhỏ nhất có dữ liệu)'
              : '(chưa đặt ngày mở; chưa có dữ liệu)'}
        </p>
        <div className="admin-stats">
          <div>
            <span className="admin-stat-label">Người xem khác nhau</span>
            <span className="admin-stat-value">{gate.viewers}</span>
          </div>
          <div>
            <span className="admin-stat-label">Quay lại</span>
            <span className="admin-stat-value">
              {gate.returners} · {pct(gate.returnRate)}
            </span>
          </div>
          <div>
            <span className="admin-stat-label">Đăng ký nhận tin</span>
            <span className="admin-stat-value">{gate.signups}</span>
          </div>
          <div>
            <span className="admin-stat-label">Đang chờ</span>
            <span className="admin-stat-value">{gate.pending}</span>
          </div>
        </div>
        <div className={`admin-verdict ${verdict.tone}`}>
          <span>Kết luận hiện tại</span>
          <strong>{verdict.label}</strong>
        </div>
        <p className="note">
          Ngưỡng: ≥ {gate.thresholds.minViewers} người xem; quay lại ≥{' '}
          {pct(gate.thresholds.continueReturnRate)} và ≥ {gate.thresholds.continueSignups} đăng ký
          → CONTINUE; quay lại &lt; {pct(gate.thresholds.killReturnRate)} và &lt;{' '}
          {gate.thresholds.killSignups} đăng ký → KILL.
        </p>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Ngày</th>
                <th>Lượt xem gộp</th>
                <th>Người xem</th>
                <th>Người mới</th>
                <th>Quay lại</th>
                <th>Đăng ký</th>
              </tr>
            </thead>
            <tbody>
              {gate.daily.map((day) => (
                <tr key={day.day}>
                  <td>{day.day}</td>
                  <td>{day.views}</td>
                  <td>{day.viewers}</td>
                  <td>{day.newViewers}</td>
                  <td>{day.returners}</td>
                  <td>{day.signups}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note">
          Chỉ đếm người đã bấm Đồng ý cookie; lượt xem gộp gồm mọi người.
        </p>
      </section>

      <section className="admin-block" id="go" aria-labelledby="admin-go">
        <h2 id="admin-go">Gỡ khẩn</h2>
        <form
          className="admin-form"
          method="post"
          action="/api/admin/cards"
          data-confirm="Gỡ tin này khỏi Radar?"
        >
          <input type="hidden" name="action" value="remove" />
          <label>
            Mã tin hoặc link <code>/news/&lt;id&gt;</code>
            <input name="card" required placeholder="12 hoặc /news/12" />
          </label>
          <label>
            Lý do (bắt buộc)
            <input name="reason" required placeholder="Vì sao gỡ tin này" />
          </label>
          <button className="btn" type="submit" data-confirm="Gỡ tin này khỏi Radar?">
            Gỡ
          </button>
        </form>

        <h3>20 tin đăng gần nhất</h3>
        {data.published.length === 0 ? (
          <p className="note">Chưa có tin đăng.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table admin-table-cards">
              <thead>
                <tr>
                  <th>Tin</th>
                  <th>Đăng lúc</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.published.map((card) => (
                  <tr key={card.id}>
                    <td>
                      <CardLine card={card} />
                    </td>
                    <td>{card.at ? vnTime(card.at) : '—'}</td>
                    <td>
                      <form method="post" action="/api/admin/cards" className="admin-inline-form">
                        <input type="hidden" name="action" value="remove" />
                        <input type="hidden" name="card" value={card.id} />
                        <input
                          name="reason"
                          required
                          placeholder="Lý do"
                          aria-label={`Lý do gỡ tin ${card.id}`}
                          className="admin-reason"
                        />
                        <button className="act" type="submit" data-confirm="Gỡ tin này khỏi Radar?">
                          Gỡ
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <h3>Tin đã Gỡ gần đây</h3>
        {data.removed.length === 0 ? (
          <p className="note">Chưa có tin nào bị Gỡ.</p>
        ) : (
          <ul className="admin-removed">
            {data.removed.map((card) => (
              <li key={card.id}>
                <span>
                  <CardLine card={card} />
                </span>
                <form method="post" action="/api/admin/cards" className="admin-inline-form">
                  <input type="hidden" name="action" value="restore" />
                  <input type="hidden" name="card" value={card.id} />
                  <button className="act" type="submit">
                    Khôi phục
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="admin-block" aria-labelledby="admin-log">
        <h2 id="admin-log">Nhật ký</h2>
        <p className="note">50 dòng mới nhất, giờ Việt Nam. Không hiện nội dung thô của agent.</p>
        {data.logs.length === 0 ? (
          <p className="note">Chưa có dòng nhật ký.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Lúc</th>
                  <th>Ai / vai</th>
                  <th>Việc</th>
                  <th>Đối tượng</th>
                </tr>
              </thead>
              <tbody>
                {data.logs.map((row: AdminLogRow) => (
                  <tr key={row.key}>
                    <td>{vnTime(row.at)}</td>
                    <td>{row.actor}</td>
                    <td>{ACTION_LABEL[row.action] ?? row.action}</td>
                    <td>{row.object || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="admin-block" aria-labelledby="admin-sources">
        <h2 id="admin-sources">Nguồn</h2>
        <p className="admin-line">
          <strong>Ước chi một tháng, mọi nguồn:</strong> {usd(data.estimateTotalMicro)}
        </p>
        <p className="note">
          Đổi tần suất không thay việc duyệt pháp lý. Nguồn chưa duyệt vẫn bị cổng chặn.
        </p>
        {data.sources.map((source: AdminSourceRow) => (
          <div className={`admin-source${source.reachedCap ? ' warn' : ''}`} key={source.id}>
            <div className="admin-source-head">
              <strong>{source.id}</strong>
              <span>{source.name}</span>
              <span className={`admin-badge tier-${source.tier}`}>
                {TIER_LABEL[source.tier] ?? source.tier}
              </span>
              <span className={`admin-badge ${source.legalApproved ? 'ok' : 'bad'}`}>
                {source.legalApproved ? 'đã duyệt pháp lý' : 'chưa duyệt pháp lý'}
              </span>
            </div>
            <dl className="admin-facts">
              <div>
                <dt>Công tắc collect</dt>
                <dd>{source.collect ? 'Bật' : 'Tắt'}</dd>
              </div>
              <div>
                <dt>Tần suất hiện tại</dt>
                <dd>
                  {CADENCE_LABEL[source.cadence]}
                  {source.cadenceSource === 'declared' ? ' (theo bản khai)' : ''}
                </dd>
              </div>
              <div>
                <dt>Chi tháng này</dt>
                <dd>{usd(source.monthSpentMicro)}</dd>
              </div>
              <div>
                <dt>Ước chi một tháng</dt>
                <dd>{usd(source.estimateMonthMicro)}</dd>
              </div>
              <div>
                <dt>Trần tháng</dt>
                <dd>
                  {source.monthCapMicro > 0 ? usd(source.monthCapMicro) : 'không đặt trần'}
                  {source.capExplicit ? ' (đặt trên web)' : ''}
                </dd>
              </div>
            </dl>
            {source.reachedCap ? (
              <p className="admin-warn">đã chạm trần tháng, dừng tới tháng sau</p>
            ) : null}
            {!source.legalApproved ? (
              <p className="note">
                chưa duyệt pháp lý: tần suất chỉ có hiệu lực sau khi CPO chạy{' '}
                <code>worker approve</code>.
              </p>
            ) : null}
            <form className="admin-form admin-form-inline" method="post" action="/api/admin/sources">
              <input type="hidden" name="source_id" value={source.id} />
              <label>
                Tần suất
                <select name="cadence" defaultValue={source.cadence}>
                  <option value="daily">Mỗi ngày</option>
                  <option value="weekly">Mỗi tuần (thứ Hai)</option>
                  <option value="off">Tắt</option>
                </select>
              </label>
              <label>
                Trần tháng (USD)
                <input
                  name="month_cap_usd"
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={
                    source.capExplicit ? String(source.monthCapMicro / 1_000_000) : ''
                  }
                  placeholder={
                    source.monthCapMicro > 0
                      ? `${(source.monthCapMicro / 1_000_000).toFixed(2)} (bản khai)`
                      : 'theo bản khai'
                  }
                />
              </label>
              <button className="btn" type="submit">
                Lưu
              </button>
            </form>
          </div>
        ))}
      </section>

      <section className="admin-block" aria-labelledby="admin-parents">
        <h2 id="admin-parents">Sản phẩm đã gộp</h2>
        <p className="note">
          Sản phẩm trỏ về công ty mẹ; tin của sản phẩm hiện trên trang công ty. Tách để trả tin
          về sản phẩm như một công ty riêng.
        </p>
        {data.parents.length === 0 ? (
          <p className="note">Chưa có sản phẩm nào được gộp.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Sản phẩm</th>
                  <th>Công ty mẹ</th>
                  <th>Luật</th>
                  <th>Bằng chứng</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.parents.map((row) => (
                  <tr key={row.id}>
                    <td>{row.name}</td>
                    <td>
                      <a href={`/companies/${encodeURIComponent(row.parentId)}`}>{row.parentName}</a>
                    </td>
                    <td>{row.rule ?? '—'}</td>
                    <td className="admin-evidence">{row.evidence ?? '—'}</td>
                    <td>
                      <form className="admin-inline-form" method="post" action="/api/admin/entities">
                        <input type="hidden" name="action" value="split" />
                        <input type="hidden" name="entity_id" value={row.id} />
                        <button className="btn" type="submit">
                          Tách
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="admin-block" aria-labelledby="admin-share">
        <h2 id="admin-share">Chia sẻ</h2>
        <p className="note">Số người xem khác nhau đến từ mỗi mã giới thiệu (20 mã nhiều nhất).</p>
        {data.share.length === 0 ? (
          <p className="note">Chưa có lượt xem nào qua mã giới thiệu.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Mã giới thiệu</th>
                  <th>Người xem khác nhau</th>
                </tr>
              </thead>
              <tbody>
                {data.share.map((row) => (
                  <tr key={row.code}>
                    <td>
                      <code>{row.code}</code>
                    </td>
                    <td>{row.viewers}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
