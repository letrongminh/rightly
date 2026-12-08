-- 013_admin — tần suất chạy và trần tháng riêng từng nguồn, đặt trên trang /admin
-- (planning/mo-radar-va-do-cong.md việc 6, CPO 07/12/2026).
--
--  * Có dòng ở đây thì quyết định lịch của nguồn: daily | weekly | off.
--    Không có dòng thì scheduler giữ hành vi cũ (nhịp "Hằng ngày" trong bản khai).
--  * Đổi tần suất KHÔNG thay việc duyệt pháp lý: `checkGates` vẫn chặn nguồn
--    chưa duyệt cho legal_hash hiện tại.
--  * month_cap_usd (USD, REAL) thay `spec.capMonth` khi có; NULL = dùng bản khai.
--    Trường `updated_by` là tên người thật (điều #8), có audit_log đi kèm.

CREATE TABLE source_cadence (
  source_id     TEXT PRIMARY KEY REFERENCES source(id),
  cadence       TEXT NOT NULL CHECK (cadence IN ('daily', 'weekly', 'off')),
  month_cap_usd REAL NULL,
  updated_by    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
);
