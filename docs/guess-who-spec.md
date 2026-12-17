# Guess Who? (2–4 người) — Đặc tả Logic & UI

## 1. Thông tin chung
- **Số người chơi**: 2–4 người/phòng.
- **Chế độ**: Online realtime qua mã phòng / link mời.

## 2. Luật chơi cốt lõi
1. **Chia nhân vật**: Khi bắt đầu ván, hệ thống chọn ngẫu nhiên cho mỗi người **1 nhân vật bí mật** (chỉ mình thấy) từ cùng một bảng nhân vật chung của phòng.
2. **Đoán theo vòng**:
   - Người chơi xếp theo vòng tròn (ví dụ `A → B → C → D → A`).
   - Mỗi người có nhiệm vụ đoán nhân vật bí mật của **người kế tiếp** mình theo chiều vòng.
3. **Trong lượt chơi**:
   - Người tới lượt gửi **1 câu hỏi Có/Không** cho người kế tiếp, hoặc chọn **Đoán nhân vật**.
   - Người được hỏi bấm **Có** hoặc **Không**.
   - Mỗi người tự **lật úp / mở lại** các thẻ nhân vật trên bảng cá nhân của mình (chỉ mình thấy).
4. **Đoán nhân vật & Loại trực tiếp**:
   - **Đoán đúng**: Thắng ván ngay lập tức.
   - **Đoán sai**: Bị loại ngay lập tức. Người đang nhắm vào người bị loại sẽ tự động chuyển mục tiêu sang người kế tiếp trong vòng.
   - Nếu chỉ còn **1 người** chưa bị loại → người đó thắng.

## 3. Bộ đề nhân vật (Decks)
- **3 bộ đề hệ thống**: Sẽ chốt chủ đề cụ thể sau, mỗi bộ gồm danh sách nhân vật và thuộc tính chuẩn.
- **Chế độ Custom**:
  - Trước khi bắt đầu ván, mỗi người chơi trong phòng tự thêm **1 nhân vật tùy chọn (Ảnh + Tên nhân vật)** để tạo bảng nhân vật của ván đấu.
  - Tính công bằng và độ chính xác khi trả lời câu hỏi dựa trên sự tự giác tuân thủ của người chơi.
  - **Lưu ý UI**: Hiển thị thông báo nhắc nhở quy tắc tự giác này cho cả phòng trước khi bấm Bắt đầu ván.

## 4. Thiết kế UI (các màn hình chính)
1. **Trang Hub (`/`)**: Ô nhập Nickname (lưu tạm `localStorage`) + danh sách Card các game.
2. **Trang Guess Who? (`/guess-who`)**:
   - **Tạo phòng**: Chọn bộ đề (3 bộ hệ thống hoặc Custom), chọn số người tối đa (2–4).
   - **Vào phòng**: Nhập mã phòng 4–6 ký tự.
3. **Phòng chờ (`/guess-who/room/[code]`)**:
   - Mã phòng + nút Copy link mời.
   - Danh sách người chơi (2–4 slot) + trạng thái Ready.
   - *(Mode Custom)*: Khung upload Ảnh + Tên nhân vật cho từng người + thông báo lưu ý tự giác.
4. **Trong trận (Game Board)**:
   - **Thanh trên**: Thứ tự vòng đoán (`A → B → C → A`), người đang tới lượt, thẻ nhân vật bí mật của bản thân (có nút ẩn/hiện).
   - **Bảng nhân vật (giữa)**: Lưới thẻ (6x4 desktop, 4x6 mobile), click để lật úp/mở lại.
   - **Khung tương tác**: Lịch sử hỏi đáp, ô nhập câu hỏi / nút Đoán nhân vật (kèm cảnh báo đoán sai bị loại ngay), và nút **CÓ / KHÔNG** khi được hỏi.
5. **Kết thúc ván**: Công bố người thắng, mở toàn bộ nhân vật bí mật của mọi người, nút **Chơi lại** / **Về Hub**.
