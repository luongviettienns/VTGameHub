# Triển khai XẠO!

Đọc GAME_DESIGN.md và dòng cuối PROGRESS.md trước khi sửa. Giữ thay đổi hiện có của các game khác. Mỗi giai đoạn ghi tệp, kiểm thử đã chạy, lỗi, việc tiếp theo. Không ghi đè tiến độ cũ.

1. Đặc tả luật và mốc hoạt cảnh. Đánh dấu rõ các giả định chưa xác nhận.
2. Engine độc lập trong games/xao. Kiểm tra 52 lá duy nhất, vòng theo ghế, bỏ, đối chất, về nhất, loại và ẩn bài. Bot nhận đúng dữ liệu được xem. Mô phỏng theo hạt giống cố định, gồm chiến thuật bỏ liên tục khi còn hai người.
3. Đồng hồ và phòng. Dùng shared/rooms.cjs, máy chủ chung, lưu SQLite, phiên ghế, đổi game không nhập lại mã. Thử hành động trùng, đua bắt, mất mạng và phục hồi.
4. Bàn chơi. Offline 1–3 bot và online. Điều khiển cảm ứng, bàn phím, chọn giá trị độc lập, lá cuối, thông báo chờ. Kiểm thử từ hub tới hết ván.
5. Diễn hoạt. Đối chiếu từng hàng bảng chuyển động với video thực tế. Làm lát cắt đối chất trước khi tinh chỉnh mọi ghế. Giữ khung hình ổn định, giảm chuyển động và âm thanh bật tắt được.
6. Kiểm định. Chạy npm test, mô phỏng, thử trình duyệt nhiều viewport, kiểm tra chuyển phòng cũ và phục hồi. Chơi thử với người thật để đánh giá nhịp. Không suy ra độ vui từ bot. Ghi lại giới hạn và chưa triển khai production khi chưa có yêu cầu.
