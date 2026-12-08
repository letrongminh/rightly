# Bài đọc sâu

**Người dùng làm được gì:** bấm vào một tin trên Radar và đọc một **bài thật**, không còn vài câu cụt. Bài theo khuôn AlphaSignal (ví dụ `alphasignal.ai/news/alibaba-s-qwen4-35b-a3b-packs-a-1m-token-window-into-one-gpu`, `…/openai-drops-dots-persistent-ai-agents-to-20-chatgpt-plus-worldwide`, `…/anthropic-brings-claude-to-apple-watch-before-chatgpt-gets-there`), dài theo lượng tư liệu (khoảng 300–1.200 từ). Thứ tự trong bài:

1. Tiêu đề kèm sapo có góc nhìn.
2. **Điểm chính** (Takeaways): 4–6 sự thật cụ thể.
3. Đoạn mở.
4. Bảng thông số, khi nguồn có.
5. 2–5 mục thân bài. Tiêu đề mục nói hệ quả, không viết "Tổng quan".
6. **Vì sao quan trọng với người làm AI/automation.**
7. **Chưa rõ**, khi có điều chưa công bố.
8. **N nguồn.**

Mỗi câu vẫn có nguồn và qua bộ kiểm.

**Nghiệm thu** (trên app localhost với dữ liệu thật):
- Mọi tin đã đăng có bài đọc sâu.
- Tin có từ 2 nguồn trở lên thì bài dài ≥ 500 từ.
- Không câu nào thiếu đoạn chứng.
- Lời công ty tự công bố ghi rõ là tự công bố.
- Tin ít tư liệu thì bài ngắn hơn và có mục "Chưa rõ", không độn chữ.
- Có ảnh chụp đặt cạnh bài AlphaSignal cùng loại tin, ở 390px, 1440px và chế độ tối.

**CPO 08/12/2026:**
- "Học hỏi cách alphasignal.ai và The Batch … thay đổi cách RIGHTLY đưa tin, không còn ngắn cụt … trở thành một bài đọc thật hay, sâu sắc và nhiều insight".
- Chọn **mọi tin, dài theo tư liệu**.
- Khuôn: "Tại sao không học như Takeaways của các tin của alphasignal?". Claude hiểu là dùng khuôn AlphaSignal có Takeaways, không làm kiểu "một số báo có thư mở đầu" của The Batch. Trang Số mỗi ngày dùng Takeaways của từng bài.

## Học được từ hai trang mẫu (Claude đọc ngày 08/12/2026)

- **AlphaSignal:**
  - Takeaways là 6 gạch, mỗi gạch có số hoặc tên cụ thể.
  - Bảng Specification / Plan / Component.
  - Tiêu đề mục nói hệ quả ("One-GPU claims meet memory math").
  - Ghi rõ lời tự công bố ("vendor-reported, so … still require tests").
  - Gom 5 nguồn ở cuối bài.
- **The Batch:**
  - Bài theo khuôn What's new / How it works / Performance / Behind the news / Why it matters / We're thinking.
  - Mục **Undisclosed** nói thẳng điều chưa công bố.
  - RIGHTLY lấy mục "Chưa rõ" và "Vì sao quan trọng" từ đây.
- **Ràng buộc dữ liệu của RIGHTLY:** 26/44 tin chỉ có dưới 800 ký tự chữ nguồn (tin thầu, tuyển dụng, Reddit). Vì vậy phải có bước **tìm thêm nguồn** trên web trước khi viết. Không bịa, không độn.

## Việc

| # | Việc | Nghiệm thu | Ước | Trạng thái |
|---|---|---|---|---|
| 1 | **Tìm thêm nguồn cho từng tin:**<br>- tìm cùng chuyện trên web (DuckDuckGo theo bản khai `web_research`);<br>- đọc tối đa 5 trang (robots, chặn IP nội bộ, bỏ trang diễn đàn);<br>- LLM so từng trang với tin để chỉ giữ trang nói đúng chuyện;<br>- lưu trang làm tư liệu của tin (migration `021`). | Test so trang; chạy thật trên 44 tin: số trang giữ/bỏ mỗi tin | 1 | Chưa làm |
| 2 | **Viết bài theo khuôn** (template mới `article`):<br>- Điểm chính, đoạn mở, bảng thông số, các mục, "Vì sao quan trọng", "Chưa rõ";<br>- độ dài theo tư liệu;<br>- mỗi câu qua bộ kiểm hiện có (số, tên, phủ định, thời gian, kiểm chéo Auditor) và luật lời tự nhận;<br>- câu trượt thì sửa (≤ 2 vòng) hoặc bỏ; mục còn dưới 1 câu thì bỏ mục.<br>Lệnh `card deepen <id>|--all`; worker tự viết sau khi đăng. | Test khuôn và bộ kiểm; chạy thật toàn bộ tin: số từ, số câu bỏ, token | 1,5 | Chưa làm |
| 3 | **Trang tin hiện bài đọc**:<br>- bố cục kiểu AlphaSignal: Điểm chính trong khung, bảng, tiêu đề mục, danh sách nguồn;<br>- đoạn chứng mở khi bấm, như Ý chính hiện nay;<br>- bản `.md`;<br>- trang Số mỗi ngày dùng Điểm chính của từng bài. | Ảnh 390/1440/tối cạnh AlphaSignal; curl 200 | 1 | Chưa làm |

Tổng khoảng 3,5 phiên. Chi phí ước tính 20–30 nghìn token LLM mỗi bài (FPT, $0). Trần viết 2 triệu token/ngày đủ cho khoảng 60 bài.
