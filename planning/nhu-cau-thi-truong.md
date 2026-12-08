# Nhu cầu thị trường

**Người dùng làm được gì:** người làm sản phẩm AI/automation mở mục **"Nhu cầu"** và thấy thị trường đang **hỏi**, **mua** và **tuyển** gì. Mỗi nhu cầu là một cụm, ví dụ "Phần mềm số hoá dữ liệu cho cơ quan nhà nước" hay "Agent trả lời khách qua WhatsApp". Mỗi cụm có:
- số tín hiệu;
- xu hướng (đang tăng, đi ngang, giảm);
- các câu trích nguyên văn, mỗi câu có link nguồn.

Từ cụm, người đọc mở được từng tín hiệu gốc.

**Nghiệm thu** (trên app localhost với dữ liệu thật):
- ≥ 10 cụm, mỗi cụm ≥ 2 tín hiệu.
- Mọi câu trích có nguyên văn trong bản ghi nguồn và có link.
- Xu hướng tính đúng từ ngày của tín hiệu (test).
- Không cụm nào là "cơ hội bán cho công ty X" và không có lời chào hàng.
- Ảnh 390/1440 và chế độ tối.

**CPO:**
- 07/12/2026 (quyết định 20): đổi tab "Cơ hội" thành nhu cầu thị trường; không chọn công ty làm "cơ hội" cho người bán, không soạn lời chào hàng, không có nút Mang đi (nguyên tắc 15).
- 08/12/2026: "làm Nhu cầu thị trường tiếp theo đi" (kéo việc 2 của [Sau cổng 25/12](sau-cong.md) lên làm ngay).
- 08/12/2026: gom và xếp loại tự động bằng LLM, tự kiểm, không hàng chờ duyệt.

## Dữ liệu có sẵn (DB local, 08/12/2026)

| Loại nhu cầu | Kiểu sự kiện (`config/event_types.json`) | Nguồn | Số bản ghi |
|---|---|---|---|
| Đang hỏi / đang đau | `discussion`, `complaint`, một phần `social_post` | Reddit, G2, X | 84 + 30 + (trong 100) |
| Đang mua | `tender` | Mời thầu | 83 |
| Đang tuyển | `hiring` | VietnamWorks | 55 |

## Việc

| # | Việc | Nghiệm thu | Ước | Trạng thái |
|---|---|---|---|---|
| 1 | **Gán tín hiệu vào cụm** (`worker demand assign`, tự chạy sau mỗi lượt lấy dữ liệu). Với mỗi bản ghi nhu cầu mới, LLM:<br>- xếp loại hỏi, mua hay tuyển; bản ghi không phải nhu cầu thì bỏ;<br>- chọn một cụm có sẵn hoặc đặt cụm mới (nhãn ngắn, nói nhu cầu chứ không nói tên công ty);<br>- trích nguyên văn câu nói nhu cầu.<br>Bộ kiểm cố định:<br>- câu trích có trong bản ghi;<br>- nhãn cụm không chứa tên riêng của một công ty;<br>- không có lời chào hàng.<br>Lưu bằng migration `020_demand`. | Test bộ kiểm; chạy thật trên dữ liệu hiện có; số cụm, số tín hiệu, số bị loại kèm lý do | 1 | Xong 08/12/2026 (a4d1e7f, a924893, 793fc46): DB thật 415 bản ghi → 172 tín hiệu (ask 39 · buy 78 · hire 55); worker tự chạy sau mỗi lượt `records` |
| 2 | **Xu hướng và gộp cụm:**<br>- số tín hiệu theo tuần;<br>- "đang tăng" khi 14 ngày gần nhất có nhiều tín hiệu hơn 14 ngày trước đó theo ngưỡng cấu hình được;<br>- tự gộp các cụm trùng nghĩa (LLM đề xuất, bộ kiểm cố định xác nhận), có `audit_log`, tách lại được | Test xu hướng theo ngày giả; gộp hai cụm trùng nghĩa trên dữ liệu thật | 0,5 | Xong 08/12/2026 (a4d1e7f): DB thật tự gộp 4 cặp trùng nghĩa (27 tín hiệu chuyển); còn 54 cụm, 28 cụm ≥ 2 tín hiệu |
| 3 | **Trang `/demand`** (thanh mục "Nhu cầu", thay chỗ "Cơ hội" cũ):<br>- danh sách cụm theo loại (Tất cả / Đang hỏi / Đang mua / Đang tuyển), xếp theo số tín hiệu hoặc độ tăng;<br>- mỗi cụm: nhãn, số tín hiệu, mũi tên xu hướng, 2–3 câu trích có link, nguồn;<br>- trang cụm `/demand/<id>` liệt kê mọi tín hiệu, có biểu đồ theo tuần;<br>- bản `.md` cho agent | Ảnh 390/1440/tối; curl 200; không nút "Mang đi", không lời chào hàng | 1 | Xong 08/12/2026 (f581ba1): `/demand` trên app local 28 thẻ; ảnh 390/1440/sáng; ⌘K có nhóm Nhu cầu; `.md` cho agent |

Tổng khoảng 2,5 phiên.

## Để sau
- Gom cụm bằng embedding (sqlite-vec) khi số tín hiệu vượt vài nghìn.
- Theo dõi một nhu cầu (gom vào `/following`).
- Cụm chạm hồ sơ người đọc thì hiện câu nối riêng (EPIC Tin nói về mình).
