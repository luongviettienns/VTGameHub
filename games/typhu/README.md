# Tỷ Phú Phố Việt

Có thể chơi 2–4 người trong phòng chung, chuyền máy hoặc Đi thử để khám phá 64 ô. Các địa danh được bố trí theo bàn cờ, không theo tỷ lệ địa lý.

Chạy `npm start` ở thư mục gốc rồi [mở bản đồ](http://127.0.0.1:4173/games/typhu/). Có thể mở trực tiếp `games/typhu/index.html` trên Chrome có WebGL 2.

| Thao tác | Cách dùng |
| --- | --- |
| Xem điểm đến | Chạm vào ô, mô hình hoặc biển. Dùng ← và → để xem các ô kế bên |
| Thu phóng | Chụm hai ngón, lăn chuột hoặc dùng phím + và − |
| Góc nhìn | Bàn luôn hướng chính diện. Xoay ngang điện thoại để thấy rõ 64 ô. Kéo bản đồ khi đã phóng to |
| Trở về toàn cảnh | Nút tâm ngắm, Home hoặc đóng thẻ địa danh |
| Di chuyển | Nhấn Chọn xúc xắc hoặc Space, chọn số người rồi nhấn màu hoặc phím 1, 2, 3 để khóa và tung ngay |
| Sổ tay | Chạm quyển sách để xem luật, tài sản, danh hiệu và 32 hành động gần nhất. Mũi tên chuyển trang, loa bật/tắt âm thanh. Đồng hồ online tiếp tục chạy. |
| Đồ họa | Chạm biểu tượng cột để chuyển giữa Thấp, Vừa và Cao |

## Phòng online

Mở game trực tiếp trên máy chủ để **Tạo phòng** hoặc **Nhập mã** 6 ký tự. Có thể dán mã, gõ bàn phím hoặc chạm các phím trên bản đồ. Nếu chọn phòng từ Hub, game vào thẳng sảnh chờ. Người khác vào bằng mã phòng hoặc liên kết mời. Nút **Phòng** mở danh sách kết nối, chuyển game và quản lý ghế. Khi tất cả đã tải xong, chủ phòng bấm **Bắt đầu**. Mỗi người lần lượt chọn một nhân vật còn trống. Chạm vào ví vàng để xem tượng 3D, kéo ngang để xoay.

Máy chủ giữ lượt, tung xúc xắc, chia thẻ, xác nhận mục tiêu và quyết toán. Tải lại cùng tab để nối lại. Đồng hồ vẫn chạy khi mất kết nối. Hết giờ chọn tướng tự lấy nhân vật còn trống, hết giờ tung tự chọn Vít ga hoặc một viên thường khi Hóa gà. Bỏ qua lựa chọn dịch chuyển và kết thúc lượt quản lý khi hết thời gian. Chủ động rời ván sẽ xử thua. Nếu chủ phòng rời giữa ván, ghế còn lại đầu tiên nhận quyền chủ phòng.

## Chơi chuyền lượt

Bấm **Chọn xúc xắc**, chọn **2 người**, **3 người** hoặc **4 người**, rồi **Chọn nhân vật**. P1–P4 là các ghế. Mỗi người có một tượng trên bàn. Màu đế khớp với ví, số trên đầu đánh dấu lượt. Cờ là đất đã mua, nhà có viền vàng là đất đã xây. Chạm vào ô để xem chủ sở hữu khi không chọn mục tiêu. Mỗi người có 10 vàng. Người mở ván ngẫu nhiên, sau đó luân phiên mở vòng. Bàn 2 người chơi 14 vòng, các bàn khác chơi 12 vòng.

| Xúc xắc | Bàn 3–4 người | Bàn 2 người |
| --- | --- | --- |
| 1 · Đỏ, 1–6 ô | Cướp 1 vàng của người đầu tiên còn vàng trước mặt, 2 nếu dừng đúng vị trí đó, tối đa số vàng họ có. Ra 4–6 mà không gặp ai được 1 vàng | Cướp tối đa 1 vàng. Nếu khoảng cách ngắn nhất trước khi di chuyển từ 8 ô trở lên, ra 4–6 được 1 vàng |
| 2 · Xanh, 1–6 ô | Mua đất 1, thuê đất 0, thuê nhà 1 | Mua đất 1, thuê đất 0, thuê nhà 2 |
| 3 · Vàng, 2–12 ô | Đi bằng tổng hai viên. Thưởng 1 vàng khi tổng từ 10 | Thưởng 1 vàng khi hai viên giống nhau hoặc tổng từ 11, không cộng dồn |

Đi qua hoặc dừng tại Xuất phát được 2 vàng ở bàn 4 người, 3 vàng ở bàn khác. Ô 31 mất tối đa 2 vàng, ô 43 nhận 3 vàng. Qua đích theo chiều thuận chỉ được thưởng lại sau khi đi qua ô 33 theo chiều thuận. Dịch chuyển tức thời không kích hoạt thêm sự kiện.

- **Mua** lấy ô trống vừa dừng, thường giá 2. Có 40 ô được mua trên bàn.
- **Xây** rồi chạm vào một ô đất được đánh dấu để xây một nhà giá 2. Mỗi lượt xây tối đa một lần, kể cả trên đất vừa mua.
- Tiền thuê thông thường là 1 cho đất và 3 cho nhà. Thiếu vàng thì tự bán nhà trước, đất sau, thu 2 mỗi lần theo thứ tự ô. Không loại người chơi nếu vẫn thiếu.
- **Xong** chuyển lượt. Số trên bảng đầu màn hình là vàng khi chơi và tổng điểm khi hết ván. Điểm bằng vàng + 2 × số đất + 2 × số nhà. Bằng điểm thì so số đất rồi số nhà, nếu vẫn bằng thì đồng hạng.

## Kỹ năng và thẻ

Trước khi chọn màu, dùng tối đa một thẻ chủ động **hoặc** một kỹ năng. Có 2 lần dùng kỹ năng mỗi ván, mở lần lượt ở vòng 2 và 7. Hai lượt cá nhân liên tiếp không thể cùng dùng kỹ năng.

| Nhân vật | Hiệu ứng |
| --- | --- |
| Boy Phố | Đi lùi, miễn thuê, không thưởng qua đích. Thêm 3 vàng mỗi lần ở bàn 2, lần lượt 3 và 4 ở bàn 3, 4 mỗi lần ở bàn 4 |
| Streamer Khô Gà | Nhận 2 vàng, lấy tối đa 1 từ người giàu nhất. Ngân hàng bù thiếu và trả trọn lần hai ở bàn 2–3 |
| Tên Cướp 36 | Lấy tối đa 2 vàng từ người cách mình tối đa 10 ô theo đường ngắn hơn. Bàn 3–4 người phải đổi mục tiêu lần sau |
| Shark Water | Lấy miễn phí một đất trống trong 6 ô phía trước, từ lượt sau mới được xây trên đất đó |

Giữ tối đa 2 thẻ. Bàn 2 người nhận 2 thẻ lúc đầu, bốc thêm ở vòng 5 và 10 nếu còn chỗ. Bàn lớn hơn nhận 1 thẻ lúc đầu. Bốc thẻ ở ô 07, 16, 22, 37, 45, 47, 58, 64 và địa danh 63. Các ô 10, 17, 25, 27, 40, 49, 54 cộng hoặc trừ 1 vàng.

- **Bom** phá một nhà, giữ nguyên quyền sở hữu đất. **Hóa gà** buộc mục tiêu đi một viên thường ở lượt kế, khóa kỹ năng và thẻ chủ động.
- **Vỏ chuối** cách mọi quân ít nhất 2 ô. Người đầu tiên đi qua dừng tại đó. Bẫy biến mất khi đến lượt người đặt.
- **Đổi chỗ** hoán đổi hai vị trí. **Nam châm** kéo đối thủ về đất gần nhất của người dùng trong bán kính 6 ô, thu tối đa 1 vàng.
- **Khiên** tự chặn một lần phá, không cộng dồn với khiên ô 08. Sau hai lần bị phá thành công sẽ được bảo vệ đến lượt mình. Cướp 36 và xúc xắc đỏ không lấy tiền trực tiếp từ cùng một người trong cùng lượt.
- Ô 20 cho đổi chỗ, ô 33 cho bay đến một ô tự chọn, ô 55 bảo vệ đến lượt mình. Bay vẫn có thể mua đất hoặc trả tiền thuê.

## Chiếu Hoa

Ô 14 có hiệu lực từ vòng 2 khi dừng bằng xúc xắc. Sau khi mở, nghỉ hết vòng hiện tại và vòng kế tiếp. Chỉ dùng vàng ảo sẵn có, không bán tài sản để cược. Chơi cùng máy thì chuyền máy cho từng ghế khi có lựa chọn kín, không dùng đồng hồ.

1. Online có 8 giây chọn kín Xỉu (3–10), Tài (11–18) với 1–3 vàng hoặc bỏ qua. Một cửa duy nhất thì mỗi người chỉ cược 1. Không ai theo thì trả lượt về bàn.
2. Khớp phần mở theo tiền mỗi bên, giữ ít nhất 1 vàng mỗi người. Trong 12 giây, hai cửa luân phiên thêm 3 vàng. Dừng chỉ dừng tăng cho cá nhân. Khi hết giờ hoặc không còn ai đối ứng thì hoàn khoản +3 chưa khớp.
3. Sau khi khóa, tung ba viên và hé một viên chung. Trong 5 giây có thể giữ hoặc rút kín. Cược 1 tự giữ. Phí rút là nửa phần cược làm tròn xuống. Quá giờ tự giữ.
4. Tính theo tổng ba viên kể cả bộ ba giống nhau. Trả vốn người thắng và chia tiền thua cùng phí rút. Mỗi người thắng lãi ít nhất 1, tối đa bằng phần đã khớp. Ngân hàng bù phần thiếu cho mức tối thiểu. Chia phần còn lại theo số vàng cược vượt 1, ưu tiên phần dư lớn. Khi hòa phần dư, thứ tự chọn ngẫu nhiên từ lúc mở chiếu quyết định.

## Kiểm tra cân bằng

Chạy `node tools/typhu/full_balance.cjs 10000 86420` để thử cả kỹ năng, thẻ và Chiếu Hoa. Chạy `node tools/typhu/balance.cjs` từ gốc repo, mặc định 100.000 ván mỗi kịch bản. Hai tham số tùy chọn lần lượt là số ván và seed. R/B/Y là ba chiến thuật cố định, F chọn đỏ khi có đối thủ còn vàng ở 1–2 ô phía trước, nếu không thì chọn xanh khi ít nhất 4 trong 6 ô sắp tới là đất có thể mua hoặc đất của đối thủ, còn lại chọn vàng. Mô phỏng tự mua khi đủ tiền và tự xây theo ngưỡng vàng. Khi có nhiều ghế cùng chiến thuật, kết quả là tỷ lệ thắng trung bình mỗi ghế. Kết quả mô phỏng không bảo đảm tỷ lệ thắng của người chơi thực.

## Các điểm chính

| Ô | Địa điểm |
| --- | --- |
| 08 | Ly rau má giữa đồng quê Thanh Hóa |
| 20 | Cà phê đường tàu |
| 31 | Biển đường Trần Duy Hưng, Hà Nội |
| 43 | Tháp Rùa, Hồ Gươm |
| 55 | Lăng Bác, Ba Đình |
| 63 | Xe bánh mì phố cổ |

## Hoạt cảnh và ba mức đồ họa

Chạm biểu tượng cột ở góc trên để đổi mức. Trò chơi lưu lựa chọn trên thiết bị. Mức giảm chuyển động của hệ điều hành bỏ qua nhịp tung và nhảy, giữ nguyên luật và thời hạn. Trong Chiếu Hoa, người chơi chỉ thấy các viên đã được máy chủ công bố.

| Mức | Giới hạn vùng vẽ WebGL | FPS mục tiêu khi chuyển động / khi chờ trên bản đồ | Tam giác cảnh tung 2 viên | Tam giác khi hé bát |
| --- | --- | --- | --- | --- |
| Thấp | 1,05 triệu pixel | 30 / 0 | 1.426 | 3.314 |
| Vừa | 1,82 triệu pixel | 60 / 12 | 3.410 | 6.386 |
| Cao | 3,20 triệu pixel | 60 / 24 | 6.370 | 10.466 |

Số tam giác và lượt vẽ WebGL đo trong Chrome bằng `tools/typhu/check_cinema.py`. Các mức FPS là giới hạn đặt trong mã. Hiệu năng thực tế phụ thuộc máy. Cảnh tung, Chiếu Hoa và trao giải thay thế lượt vẽ bản đồ. Khi dừng ở khung hình tĩnh, cảnh chỉ cập nhật lại theo tương tác, đồng hồ hoặc trạng thái mới. Các biểu tượng và chữ vẫn được ghép từ ảnh dựng sẵn.

`cinema.js` dựng khay, bát, xúc xắc và bục bằng Three.js. Mặt trên mỗi viên khớp kết quả đã khóa. Đường nảy dùng quỹ đạo định sẵn với độ cao tiếp xúc theo góc xoay. `effects.js` chiếu hiệu ứng thẻ và giao dịch vào tọa độ ô trên bản đồ. `porcelain.js` chứa ảnh vật liệu và họa tiết dùng chung.

## Cập nhật bản đồ

`board.js` quy định các góc, bước đi, màu khu phố và vị trí địa danh. Mã dùng chỉ số từ 0, giao diện đánh số từ 1. Khi thay đổi đường đi, cập nhật cả các cụm công trình trong `tools/typhu/sculpt.cjs` và đường bờ nước trong `map.js`.

Các asset dựng sẵn được lưu cùng game. Trình duyệt chỉ cần bộ Three.js có sẵn trong repo. Mô hình đã tính sẵn ánh sáng và bóng. HUD lấy hình, chữ, nút và thẻ từ `stickers.webp` và `extras.webp`. Các biển gắn lên mô hình dùng một ảnh nhỏ riêng đóng gói trong `sprites.js`.

Để dựng lại asset trên Windows, dùng Node.js 24 trở lên, Python 3.13, Chrome và phông Segoe UI Black. Từ thư mục gốc chạy các lệnh sau trong môi trường Python riêng.

```powershell
python -m pip install numpy Pillow skia-python==144.1 embreex==4.4.0.post1 playwright
node tools/typhu/sculpt.cjs
python tools/typhu/light.py
python tools/typhu/cinema_art.py
python tools/typhu/portraits.py
python tools/typhu/paint.py
python tools/typhu/cover.py
npm test
python tools/check_typhu.py
python tools/typhu/check_cinema.py
python tools/typhu/check_table.py
```

Thêm `--video` cho `check_cinema.py` khi có FFmpeg để xuất bản xem thử 20 giây tại `build/typhu/pho-viet-cinema.mp4`. Các tình huống trong video được thiết lập sẵn, chạy qua bộ luật và trình kết xuất của game.

Bài kiểm thử bản đồ khởi động máy chủ tạm với dữ liệu trong bộ nhớ. Ảnh chụp nằm trong `build/typhu/`. Khi muốn thử đủ 48 lượt với bốn phiên Chrome độc lập, chạy `python tools/typhu/online.py http://127.0.0.1:4173/ --full` trên máy chủ thử nghiệm đang chạy.
