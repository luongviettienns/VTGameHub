# Bom Nổ · Mini game 02

**Né Lá Bom Nổ, gài bẫy bạn bè và trụ lại đến cuối ván!** Bạn vừa dùng Mắt cú và thấy một quả bom nằm ngay trên cùng. Rút từ đáy cho an toàn hơn, hay chuyển lượt để người kế tiếp thử vận may?

[Mở bàn chơi](index.html) trực tiếp bằng Chrome hoặc Edge, chọn 2–4 ghế rồi **Chơi với máy**. Nút **Bộ thẻ** cho xem 16 loại thẻ và 16 sự kiện, gồm cả những thẻ chưa rút. Nhấn thẻ trên tay để đọc luật và xác nhận hành động.

## Chơi cùng bạn

Từ thư mục VTGameHub, chạy `node games/ember/server.cjs`. Mở [bàn chơi cục bộ](http://127.0.0.1:4173), chọn **Chơi cùng bạn**, tạo phòng và gửi mã cho người chơi khác trên cùng máy. Dùng các cửa sổ độc lập. Để chơi trong mạng LAN tin cậy, chạy máy chủ bằng PowerShell như sau.

```powershell
$env:HOST = '0.0.0.0'
node games/ember/server.cjs
```

Trên máy khác mở địa chỉ IPv4 nội bộ của máy chủ ở cổng 4173 rồi nhập mã phòng. Máy chủ lưu phòng trong RAM, dọn phòng sau một giờ không hoạt động. Tải lại cùng tab để khôi phục ghế. Khi người điều khiển ghế mất kết nối 60 giây trong ván, máy chơi thay cho tới khi họ quay lại. Trước khi bắt đầu, nếu chủ phòng rời hẳn thì cần tạo phòng mới. Đây là bản thử HTTP trong mạng tin cậy, chưa triển khai dịch vụ Internet. Đồng bộ bằng truy vấn mỗi 650 ms.

## Luật

- **Mục tiêu** là trở thành người cuối cùng chưa bị loại. Mỗi người nhận 1 lá Gỡ Bom và 3 lá ngẫu nhiên. Máy chủ chọn ngẫu nhiên người đi đầu. Bàn 2, 3 hoặc 4 người lần lượt có 1, 2 hoặc 3 Lá Bom Nổ.
- **Đến lượt bạn**, hãy đánh bài tùy thích rồi rút. Mỗi lần rút an toàn, mức báo động tăng 1 vạch. Khi đủ 4 vạch hoặc có người đánh lá Kích hoạt, mức báo động về 0 và cả bàn mở 1 thẻ sự kiện. Sự kiện Dư chấn đưa mức báo động lên lại 2 vạch. Hết 16 sự kiện thì xáo lại bộ sự kiện.
- **Rút trúng Lá Bom Nổ?** Nếu còn lá Gỡ Bom, bạn tự động dùng 1 lá để thoát nạn rồi bí mật đặt bom trở lại chồng bài. Nếu không, bạn bị loại và quả bom đó cũng rời ván.
- **Tỷ lệ bom** bằng số Lá Bom Nổ còn trong chồng bài chia cho tổng số lá còn lại. Chỉ số này tạm ẩn khi người chơi đặt lại bom. Khi xem bài bằng Mắt cú, chỉ người xem thấy xác suất 0% hoặc 100% cho lá trên cùng.
- **Phải rút nhiều lá?** Bạn có thể đánh bài giữa các lần rút. Lối thoát giúp bỏ qua 1 lần rút. Thoát hiểm giúp bỏ qua tất cả. Chuyển lượt buộc người kế tiếp rút thay bạn số lá còn phải rút, cộng thêm 1 lá. Với Chỉ định, bạn được chọn đối thủ nhận lượt đó.
- **Bộ bài** có 1 bản mỗi lá đặc biệt gồm Xếp bẫy, Tráo đầu đuôi, Chỉ định và Thoát hiểm. Số bản của mỗi lá thường bằng số người chơi. Lá Gỡ Bom được chia riêng. Xem [danh sách thẻ và hiệu ứng](rules.js).

## Hình ảnh và kiểm tra

Bản này dùng [ảnh nền phòng chơi](../../docs/art/study-ember.jpg) dựng từ Blender với lựa chọn `ember` trong [room_study.py](../../tools/art-direction/room_study.py), bỏ giá thẻ và hình nhân thử. Bốn avatar lấy từ [Phố đêm](../../docs/decks/portraits.zip). [Minh họa vector](art.js) dùng mèo cam cho hành động và mèo tím cho sự kiện. Phòng là ảnh nền tĩnh. Chưa có rig bàn tay, hoạt cảnh 3D hoặc âm thanh.

Chạy `node --test games/ember/rules.test.cjs` để kiểm tra luật và 1.500 ván tự chơi. Chạy `python games/ember/smoke.py` với Playwright và Chrome để thử giao diện, hai máy khách trên cùng máy chủ và khôi phục ghế. Bot dùng lựa chọn ngẫu nhiên. Cần chơi thử với người thật để đánh giá cân bằng.
