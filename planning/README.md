# Planning: EPIC và Story

**Từ 06/12/2026 (CPO):** mọi việc làm theo EPIC và Story ghi ở thư mục này. Kế hoạch kỹ thuật chi tiết vẫn ở `kien-truc/`; nhật ký đã làm vẫn ở `ROADMAP.md` §7. Thư mục này trả lời: **đang làm gì, để người dùng có được gì, xong chưa.**

## Luật

1. **EPIC = một kết quả sản phẩm**, không phải báo cáo hay tài liệu. Viết dưới dạng "ai làm được gì trên app đang chạy". Mỗi EPIC có **bằng chứng nghiệm thu**: một kịch bản người thật làm trên bản đang chạy (demo hay bản thật), kèm ảnh chụp 390/1440/tối hoặc số liệu từ DB thật. Tài liệu, phân tích, review chỉ là Story phụ trợ, không bao giờ là đầu ra của EPIC.
2. **Story = lát nhỏ nhất tự ra được giá trị**, làm trong ≤ 1 phiên (≤ 2 giờ), có tiêu chí nghiệm thu kiểm được (test, ảnh, truy vấn). Story kỹ thuật thuần (migration, bộ kiểm) được, nhưng phải nằm trong EPIC có kết quả sản phẩm.
3. **Trạng thái** (chỉ 5 giá trị): `Chưa làm` · `Đang làm` · `Chặn: <ai/cái gì>` · `Xong <ngày> (<commit>)` · `Bỏ (<lý do>)`.
4. **Làm một Story:** worktree `../LeadGenTools-<story>`, test + typecheck + build, thử tay trên app localhost (`deploy/local/run.sh`, DB `data/local/rightly.db`), ảnh chụp nếu đổi giao diện; merge, chạy lại app localhost bằng bản mới (`deploy/local/run.sh stop`, `build`, `web`); đánh dấu Story `Xong` ở đây + một dòng `ROADMAP.md` §7 (AGENTS.md §1).
5. **EPIC xong** khi mọi Story bắt buộc xong **và** kịch bản nghiệm thu chạy được trên bản đang chạy. Story phát sinh thêm vào EPIC đang mở, không mở EPIC mới cho việc lặt vặt.
6. Quyết định sản phẩm (thứ tự, phạm vi, cách hiện) hỏi CPO trực tiếp; không chạy outside voice cho chúng.

## Quyết định của CPO (brainstorm 07/12/2026)

CPO đi qua từng việc của bản nháp và quyết từng cái. 25 quyết định dưới đây là nguồn của 4 EPIC; bản nháp cũ (E1–E10) đã xoá, lịch sử còn trong git và `ROADMAP.md` §7.

1. **Gửi số cho chuyên gia:** không làm. Gửi tin cá nhân hoá mỗi ngày qua bot và email dùng chung một lớp gửi, làm sau phần nền tảng.
2. **Cổng KILL/CONTINUE vẫn là 25/12, nhưng đo trên Radar công khai** (thay cho chuyên gia được mời). Chỉ số và điều kiện mở công khai chốt ở các câu tiếp theo.
3. **Chỉ số của cổng:** chỉ số chính là **người tự quay lại** (≥ 2 ngày khác nhau trong 7 ngày); chỉ số phụ là **người đăng ký nhận tin** (để lại email hay Telegram; lúc này chỉ thu, chưa gửi).
4. **Ngưỡng của cổng** (Claude đề xuất, CPO chọn):
   - **CONTINUE:** ≥ 25% người xem quay lại ở ≥ 2 ngày khác nhau **và** ≥ 30 người đăng ký;
   - **KILL:** < 10% quay lại **và** < 10 người đăng ký;
   - **ĐỔI HƯỚNG:** mọi kết quả nằm giữa hai mức trên;
   - **chưa đủ mẫu:** < 150 người xem khác nhau thì không kết luận, và không tính là đạt.
5. **Ngày mở Radar công khai:** CPO quyết sau. Điều kiện cứng:
   - CPO duyệt pháp lý ≥ 3 nguồn, kể cả bật lịch chạy;
   - có tên miền cố định;
   - muốn đo đủ 7 ngày quay lại thì phải mở chậm nhất khoảng 14/12.
6. **Bỏ phần "tin sai tự biến mất"** (kiểm lại tin mỗi giờ, tự Gỡ, đính chính). CPO: "Tin đã tổng hợp có thể sai nhưng không thể có resources để verify mỗi giờ được." Hệ quả: không có kiểm lại tin sau khi đăng, Gỡ chỉ làm bằng tay. Việc xoá thẻ theo DSAR đã xong ngày 06/12 nên code vẫn giữ.
7. **Bỏ luôn đường xoá chữ thô trong nhật ký agent.** CPO chọn "Bỏ luôn" sau khi được báo rõ rủi ro. Chữ thô LLM viết ra (`agent_action.raw_output_text`) vẫn **không xoá được**, nên không đúng điều không thể thương lượng #4 của `prd/06` §3 (thời hạn lưu, xoá ≤ 72 giờ). Đây là chỗ lệch đã biết và CPO chấp nhận.
8. **Phần đo cho CPO:** trước ngày mở làm đếm người quay lại, form nhận tin, `/admin` có số cổng và Gỡ khẩn, chia sẻ có mã giới thiệu. Bỏ số đo theo người được mời và khảo sát qua bot. Báo cáo nội dung và màn chấm tin làm sau 25/12.
9. **Giao diện và cách viết học AlphaSignal** (đã làm 07/12): giữ. CPO: "Hiện tại ổn dù chưa xuất sắc như tôi muốn. Giữ rồi refine sau."
10. **Số mỗi ngày trên web:** làm trước ngày mở. Khối "Số hôm nay" ở đầu Radar gồm tiêu đề số là một luận điểm, 3 câu mở và mục lục kèm phút đọc.
11. **"Ý chính" trên trang tin:** làm trước ngày mở (CPO chọn, Claude từng đề xuất để sau). 3–6 gạch đầu dòng, mỗi dòng có nguồn và qua bộ kiểm.
12. **Ô tìm ⌘K có tab:** làm trước ngày mở. Gồm tab Tất cả / Tin / Công ty / Chủ đề, mục "Đang nóng", và dán link nguồn để tìm tin.
13. **Đăng nhập bằng Google:** làm trước ngày mở. Cần tên miền cố định, và CPO tạo OAuth client Google (Claude viết hướng dẫn).
14. **"Tin nói về mình":** làm trước ngày mở. Người đọc khai 3 câu (bán gì, cho ai, đối thủ), rồi thấy câu nối riêng ở cuối Nhận định của tin liên quan. **Chỉ câu nối cá nhân được xưng "bạn"**; luật không xưng hô vẫn giữ cho mọi chữ khác.
15. **Bỏ nhãn "Đối thủ" / "Khách tiềm năng".** CPO: "Mục tiêu là làm ra các tin tức hữu ích còn việc đánh giá là đối thủ hay khách tiềm năng thì người dùng tự xác định. Học hỏi AlphaSignal." Từ đây thành **nguyên tắc:** RIGHTLY đưa tin hữu ích, không gán quan hệ thương mại thay người đọc.
16. **"Tin nói về mình" sửa theo nguyên tắc trên** (khoảng 1,5 phiên):
    - hồ sơ chỉ hỏi sản phẩm gì và bán cho ngành / nhóm khách nào;
    - có thêm tuỳ chọn "công ty quan tâm", chọn thì tự Theo dõi công ty đó;
    - câu nối chỉ nói tin chạm mảng nào, không gọi ai là đối thủ hay khách.
17. **Nguồn:** CPO "duyệt tất cả nguồn" (11 nguồn). Ghi nhận chính thức theo `prd/06` #3, #8: Claude soạn phiếu và điền sẵn khối `legal` cho từng nguồn, rồi **CPO tự chạy** `worker approve <nguồn> --by <tên>`. Agent không duyệt thay.
18. **Tần suất chạy từng nguồn là một cài đặt** (CPO: "Có cơ chế cho phép setting tần suất"). CPO đặt và đổi tần suất cho mỗi nguồn trên `/admin`, kèm ước chi phí Apify mỗi tháng và trần tháng. `admin.ts` vốn không cho agent tự điền `cadence` (điều #8). Ước tính lúc ghi: chạy cả 11 nguồn mỗi ngày tốn khoảng $29/tháng, tính từ các lần chạy thật trong `data/`.
19. **Không đóng băng trong lúc đo** (bỏ quyết định đóng băng 15/12 cũ). Mỗi lần đổi điều người xem thấy thì ghi ngày vào `ROADMAP.md` §7, để lúc đọc số của cổng biết trong thời gian đó đã có thay đổi gì.
20. **Tab "Cơ hội" đổi thành "market demand" (nhu cầu thị trường), làm sau 25/12.**
    - Gom các tín hiệu nhu cầu thành cụm: thị trường đang hỏi, mua hay tuyển gì; bao nhiêu tín hiệu; đang tăng hay giảm. Mỗi cụm có nguồn và câu trích.
    - Không chọn công ty làm "cơ hội" cho người bán, không soạn lời chào hàng, không có nút Mang đi.
    - Đúng nguyên tắc 15.
21. **"Đào sâu" đổi thành trang Công ty học giống hệt AlphaSignal** (`alphasignal.ai/company/anthropicai`), toàn bộ làm trước ngày mở (khoảng 2,5 phiên):
    - đoạn mô tả có nguồn đọc từ web;
    - link web / GitHub / X;
    - bấm một tháng để lọc tin;
    - sắp xếp;
    - bản `.md` cho agent.

    Không làm "góc mở lời", không lấy người giữ vai trò, không hiện số người theo dõi khi chưa có nguồn số thật.
22. **Theo dõi:** theo dõi chủ đề làm trước ngày mở; nhập danh sách công ty và tắt tiếng có hạn làm sau 25/12. Bỏ "đối thủ trong hồ sơ tự vào Theo dõi" (đã thay bằng mục 16) và bỏ "sự kiện thành ứng viên Cơ hội" (mục 20).
23. **Bỏ "Hỏi RIGHTLY" theo thiết kế hiện tại** (báo cáo khuôn Ủng hộ / Bác bỏ / Chưa đủ dữ liệu). CPO: "Cần brainstorm lại cách thiết kế RIGHTLY Agent, còn cách làm như hiện tại thì nên bỏ đi." Sẽ có một buổi brainstorm riêng cho RIGHTLY Agent.
24. **"RIGHTLY tự học" bỏ bản nháp** (gồm "Họ trả lời chưa?", khối "đã học được" và kiểm lại giả thuyết). Ý "học từ hành vi đọc để xếp tin hợp từng người" đưa vào buổi brainstorm RIGHTLY Agent.
25. **Gửi tin cá nhân hoá mỗi ngày** (một lớp dùng chung, hai kênh bot Telegram và email; khoảng 3 phiên):
    - làm **sau 25/12**, và chỉ khi cổng ra CONTINUE;
    - form nhận tin ghi rõ "Bắt đầu gửi từ tháng 1/2027";
    - nếu cổng ra KILL: báo cho người đã đăng ký và xoá dữ liệu của họ.

## EPIC (CPO duyệt 07/12/2026)

| EPIC: người dùng làm được gì | Khi nào | Trạng thái |
|---|---|---|
| [**Mở Radar công khai và đo cổng 25/12**](mo-radar-va-do-cong.md): ai cũng đọc được Radar, để lại email nhận tin; CPO thấy số cổng, Gỡ khẩn, đặt tần suất nguồn | Trước ngày mở (CPO chọn ngày) | Đang làm (7/8 việc xong; chặn: tên miền) |
| [**Đọc RIGHTLY như một sản phẩm tin AI**](doc-nhu-san-pham-tin-ai.md): Số hôm nay, Ý chính, ⌘K có tab, trang Công ty như AlphaSignal, theo dõi chủ đề | Trước ngày mở | Đang làm (10/11 việc xong; còn "chỉnh dần" chờ CPO chỉ chỗ) |
| [**Tin nói về mình**](tin-noi-ve-minh.md): đăng nhập Google, khai sản phẩm và ngành, câu nối riêng theo mảng | Trước ngày mở | Đang làm (2/3 việc xong; chặn: tên miền, OAuth Google) |
| [**Bài đọc sâu**](bai-doc-sau.md): bấm vào tin là đọc một bài thật kiểu AlphaSignal (Điểm chính, bảng thông số, các mục nói hệ quả, Vì sao quan trọng, Chưa rõ, nhiều nguồn) | Làm ngay (CPO 08/12/2026) | Xong 08/12/2026 (3/3 việc) |
| [**Nhu cầu thị trường**](nhu-cau-thi-truong.md): mục "Nhu cầu" gom tín hiệu thành cụm "thị trường đang hỏi, mua, tuyển gì", số tín hiệu, xu hướng, câu trích có nguồn | Làm ngay (CPO 08/12/2026) | Xong 08/12/2026 (3/3 việc) |
| [**Sau cổng 25/12**](sau-cong.md): gửi tin cá nhân hoá (nếu CONTINUE), nhu cầu thị trường, brainstorm RIGHTLY Agent, Theo dõi thêm | Sau 25/12 | Chưa làm |

Khối việc trước ngày mở khoảng 12 phiên (mỗi phiên ≤ 2 giờ).

## Để sau (chưa thành EPIC)

Thị trường nguồn riêng thứ hai (Nhật, Philippines, D13) · giao diện tiếng Anh (D12) · Pipeline GĐ3 · Lens.
