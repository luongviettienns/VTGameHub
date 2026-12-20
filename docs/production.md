# VTGameHub · Kiểm tra trước khi mở cho bạn bè

Mục tiêu là nhóm 2–4 người mỗi phòng, một tiến trình Node.js quản lý tất cả phòng. Mở HTML trực tiếp vẫn chơi với máy. Bản Internet dùng HTTPS và WSS qua reverse proxy.

## Railway

1. Chọn workspace còn hạn mức [Free](https://docs.railway.com/pricing/free-plan). Giữ một dịch vụ Node và một replica. Kiểm tra dung lượng còn lại nếu đã có cơ sở dữ liệu trong dự án. Không gỡ ổ của dịch vụ khác để lấy chỗ.
2. Tạo dịch vụ từ GitHub `luongviettienns/VTGameHub`, nhánh `codex/railway-free`. Đặt thư mục gốc ở gốc repo. Railway đọc [railway.json](../railway.json), khởi động trực tiếp bằng Node và kiểm tra `/healthz`. Dùng Node 24 trở lên. Tránh tự cập nhật trong lúc chơi.
3. Trong Networking, chọn Generate Domain. Giữ cổng do nền tảng cấp. Khi có [biến Railway](https://docs.railway.com/variables/reference), server lắng nghe trên mọi giao diện và kiểm tra Origin theo HTTPS của `RAILWAY_PUBLIC_DOMAIN`. Triển khai lại sau khi tạo tên miền nếu cần. Với tên miền riêng đặt `PUBLIC_ORIGIN=https://game.example.org`, thay bằng tên thật và không thêm dấu gạch cuối. Chỉ dùng một tên miền khi mời bạn.
4. Nếu còn hạn mức, gắn volume riêng tại `/data`. Server lưu `rooms.sqlite` trong `RAILWAY_VOLUME_MOUNT_PATH`. Để trống `ROOM_DB` vì biến này ưu tiên cao hơn. Nếu chỉ có ổ tạm, cảnh báo **Lưu tạm** xuất hiện tại `/status`. Các phòng có thể mất sau khi máy chủ ngủ, khởi động lại hoặc được triển khai lại.
5. Kiểm tra `/status` và tạo phòng thử bằng hai trình duyệt. Đổi qua cả ba game, tải lại tab khách, kiểm tra kết nối WebSocket. Giới hạn tần suất trên Railway tính theo địa chỉ proxy kết nối tới Node, nên nhiều khách có thể dùng chung hạn mức. Chỉ chia sẻ đường dẫn với nhóm và khóa phòng sau khi đủ người.

### Theo dõi khi chơi

- Mở `/status` trên cùng tên miền. Trang lấy số liệu tổng hợp công khai từ `/healthz`, không hiển thị tên, mã phòng, bài hay khóa phiên. Phòng đang lưu có thể bao gồm phòng vừa rời. Thời gian phản hồi bao gồm đường truyền từ thiết bị đang xem. Đóng tab khi không cần để dịch vụ có thể ngủ.
- Nếu mất phản hồi, kiểm tra mạng và đo lại sau khi dịch vụ thức dậy. Khi lỗi máy chủ tăng hoặc ghi SQLite lỗi, dừng tạo phòng và xem Logs. Nếu chỉ tăng số yêu cầu bị từ chối, kiểm tra mã phòng, Origin và giới hạn tần suất.
- Xem lịch sử CPU, RAM và băng thông trong [Railway Metrics](https://docs.railway.com/observability/metrics). Theo dõi hạn mức trong Usage. [Healthcheck](https://docs.railway.com/deployments/healthchecks) kiểm tra lúc triển khai. Trang trạng thái chỉ đo khi mở, không gửi cảnh báo nền. Nếu bản mới lỗi, chọn bản hoạt động trước đó trong Deployments để khôi phục sau khi nhóm ngừng chơi.

## Những thay đổi đã có

| Hạng mục | Hành vi và cách kiểm tra |
|---|---|
| Đồng bộ | Tạo và tham gia qua HTTP. WebSocket `/live` báo khi phòng đổi trạng thái. Mỗi ghế yêu cầu bản cập nhật riêng theo khóa phiên. HTTP dự phòng khi WebSocket gián đoạn. |
| Kết nối lại | Thử lại sau 1, 2, 4 rồi tối đa 8 giây. Đồng bộ khi mở lại tab. Menu mã phòng hiển thị thời gian khứ hồi. Bộ đếm trừ ước tính nửa thời gian khứ hồi, quyền quyết định thuộc server. |
| Thao tác lặp | Mỗi hành động có mã riêng. Khi mất phản hồi, mã đó đi cùng yêu cầu dự phòng. Máy chủ đối chiếu ván, phiên bản trạng thái và mã hành động gần nhất của ghế. |
| Tải và đổi game | Hiển thị tên bàn đang chuyển. Sẵn sàng tự động khi game tải xong, với Bom Nổ chờ cảnh 3D hoặc chế độ dự phòng. Bắt đầu cần ít nhất hai người đang kết nối và tất cả ghế đã sẵn sàng. |
| Quản lý | Bấm mã phòng để xem trạng thái, khóa hoặc mở phòng và mời người ra khi đang ở sảnh. Chủ phòng có thể đưa nhóm về sảnh từ kết quả. Khóa phòng trước khi mời ra để tránh người đó vào lại. |
| Phục hồi | SQLite lưu thay đổi và ghi lại trạng thái định kỳ. Phòng hết hạn sau một giờ không hoạt động. Không chia sẻ file giữa nhiều tiến trình chạy đồng thời. Giữ cơ sở dữ liệu và các file WAL ngoài thư mục công khai. |
| Tải trang | Gzip, ETag và phản hồi 304 cho file không đổi. Preload hai gói 3D trên trang Bom Nổ. Tài nguyên được giữ trong RAM khi chạy production, cần khởi động lại tiến trình khi cập nhật. |
| Đồ họa | Bom Nổ trên HTTP(S) tự giảm đồ họa khi đo dưới 24 khung hình/giây trong cửa sổ 6 giây ở bàn chơi. Lựa chọn thủ công đã lưu được ưu tiên. |
| Vận hành | Giới hạn số phòng, kết nối, kích thước tin và tần suất theo IP. Kiểm tra Origin của WebSocket. Theo dõi `/healthz` và log tiến trình. SIGTERM ngừng nhận kết nối và đóng SQLite, trình duyệt tự nối lại. |

## Kiểm tra trải nghiệm

- **KGS-01** Kết thúc ván rồi cho chủ phòng rời bàn. Kiểm tra các ghế còn lại về sảnh, mã giữ nguyên và người kế tiếp có quyền chủ phòng. Nếu mất mạng thay vì bấm rời, giữ ghế 60 giây.
- **KGS-02** Ngắt mạng khi tạo phòng Guess Who. Thông báo hướng dẫn thử lại bằng nút tạo hoặc tham gia. Tự kết nối lại áp dụng cho phiên đã có.
- **KGS-03** Chờ 20 giây ở câu hỏi. Người được hỏi thấy lời nhắc trả lời. Người khác thấy tên người đang được chờ.
- **KGS-04** Cuối ván Guess Who, kiểm tra không còn viền lượt. Kết quả ghi lần đoán cuối nếu có và mở từng chân dung, tôn trọng tùy chọn giảm chuyển động.
- **Tính nhất quán** Kiểm tra nhãn BOT trong ván offline, thông báo đổi bàn, ghế mất kết nối, menu mã phòng ở cả ba game và hiệu ứng lật chân dung cuối ván. Trong ván Bom Nổ, mở menu góc trái để tìm mã phòng.

- **XẠO!** Thử bàn 2, 3 và 4 người ở cả ba mức đồ họa. Kiểm tra đủ 52 lá, quyền bắt lá cuối trong 5 giây, hoạt cảnh đối chất, gục và giữ kín bài khi bị loại. Khi mọi ghế còn sống cùng hết hạn, kết quả phải là hòa. Host rời giữa ván thì người kế tiếp được xem kết quả và đưa cả nhóm về sảnh.
- **Mạng yếu** Làm mất phản hồi sau khi vào phòng, thử lại phải giữ nguyên ghế. Thử RTT 1,7 giây, xác nhận bàn vẫn cập nhật. Thử ngắt mạng trong lúc hô XẠO! và kết nối lại trong quỹ 30 giây.
- **Lưu trữ** Trên máy thử riêng, mô phỏng lỗi ghi SQLite. Kiểm tra /healthz trả 503 và từ chối tạo hoặc vào phòng. Phòng đang chạy có thể tiếp tục trong RAM nhưng thay đổi chưa lưu có thể mất khi khởi động lại. Chờ lưu thành công và storageReady trở lại true trước khi cập nhật. Theo dõi errors riêng với rejected và connectionErrors.
- **Tải hỗn hợp** Chế độ --mixed tải tài nguyên 3D, đổi bàn, thực hiện lượt cả ba game và nối lại một phần máy khách. Theo dõi cpu tích lũy, rss, p95 và số lỗi. Mốc đạt là 100 kết nối sau mỗi vòng, đủ cả ba game có hành động, không có lỗi máy chủ. Phòng được tạo sẵn. Cần thử riêng việc tạo phòng từ nhiều mạng.

## Kiểm thử từ thư mục gốc

Dùng Node.js 24 trở lên, npm và Chrome. Các bài kiểm tra giao diện dùng Python Playwright. Bài kiểm tra khôi phục và tải tạo cơ sở dữ liệu tạm độc lập.

```sh
npm ci
npm test
python tools/check_hub.py
python tools/check_xao.py
python tools/check_recovery.py
python games/ember/smoke.py
python tools/decks/check_gallery.py
node tools/check_load.cjs
node tools/check_load.cjs --mixed
```

Bài tải ngắn mở 100 kết nối cho 25 phòng Guess Who đã tạo sẵn. Nó kiểm tra đồng bộ và dữ liệu riêng với các lượt hỏi, trả lời, gập thẻ. p95 tính trên thời gian nhận phản hồi của từng yêu cầu ở máy local. Khi chạy dài, lấy mẫu 20.000 yêu cầu gần nhất. Để chạy 24 giờ trên máy thử, dùng PowerShell bên dưới. Ghi lại số kết nối, lỗi, RSS và xu hướng sử dụng bộ nhớ mỗi phút. Chạy riêng bài thử tải tài nguyên lạnh và máy khách 3D.

```powershell
$env:SOAK_SECONDS = '86400'
node tools/check_load.cjs --mixed
Remove-Item Env:SOAK_SECONDS
```

## Triển khai một máy Linux

1. Cài Node.js và Caddy. Trỏ DNS về máy chủ, mở cổng 80 và 443. Giữ Node ở `127.0.0.1:4173`. Không công khai cổng ứng dụng.
2. Đặt trọn bản phát hành trong `/opt/vtgamehub/current`, gồm thư mục shared, games, docs/art, tools/decks và tài nguyên. Chạy `npm ci --omit=dev` ở đó. Chỉ triển khai bản đã kiểm tra từ bản sao sạch.
3. Dùng [unit systemd](../deploy/vtgamehub.service) với đường dẫn Node đúng trên máy. Tạo `/etc/vtgamehub.env` có dòng `PUBLIC_ORIGIN=https://game.example.org`, thay bằng tên miền thật, không có dấu gạch cuối. Unit dùng `/var/lib/vtgamehub/rooms.sqlite` độc lập với thư mục phát hành. Bảo vệ quyền đọc vì file có khóa phiên và bài riêng.
4. Dùng [Caddyfile](../deploy/Caddyfile) với biến môi trường **của Caddy** `VT_DOMAIN=game.example.org` trùng với host ở trên. Caddy phải thay header X-Real-IP bằng địa chỉ người kết nối. Mẫu giả định Caddy nhận kết nối trực tiếp. Xem [HTTPS tự động](https://caddyserver.com/docs/automatic-https) và [reverse proxy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy).
5. Kiểm tra cấu hình rồi khởi động dịch vụ. Kiểm tra HTTPS, WSS, kết nối lại và truy vấn `/healthz` từ ngoài máy chủ. Cảnh báo khi endpoint không phản hồi hoặc số lỗi tăng liên tục. Không ghi payload, khóa phiên hay bài vào log.
6. Trước cập nhật, sao lưu SQLite bằng công cụ hỗ trợ WAL. Giữ bản phát hành cũ. Đổi sang bản mới rồi restart dịch vụ, kiểm tra ghế và đồng hồ. Với thay đổi giao thức hoặc luật không tương thích, đợi các ván hiện tại kết thúc. Nếu lỗi, quay lại bản tương thích với dữ liệu. Restart một tiến trình vẫn có khoảng ngắt ngắn.

## Điều kiện còn phải nghiệm thu trên môi trường thật

- [ ] HTTPS hợp lệ, WSS kết nối được, không truy cập trực tiếp cổng 4173. Thử sao lưu, phục hồi và quay lại bản cũ.
- [ ] Dùng điện thoại thật để đổi Wi-Fi/4G, khóa màn hình, mở lại khi đang trả lời và chuyển game trong lúc một máy tải chậm.
- [ ] Đo p95 theo mạng mục tiêu. Mốc đề xuất là RTT dưới 100 ms, chuyển hành động tới màn hình đối thủ dưới 200 ms, khôi phục dưới 5 giây khi mạng ổn định trở lại.
- [ ] Đo tải lần đầu dưới 5 giây và tải lại dưới 2 giây với cấu hình mạng được ghi rõ. Đo 60 FPS trên PC và 30 FPS trên điện thoại khi có nhiều hiệu ứng.
- [ ] Kiểm tra 24 giờ và kiểm tra tải hỗn hợp ba game, bao gồm tạo phòng từ nhiều mạng, tải tệp 3D và chuyển bàn.
- [ ] Chơi cùng 2–4 người thật, xác nhận tên BOT, trạng thái mất kết nối, màn hình kết quả và menu phòng dễ nhận biết.
