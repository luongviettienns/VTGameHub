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

Bấm **Chọn xúc xắc**, chọn **2 người**, **3 người** hoặc **4 người**, rồi **Chọn nhân vật**. P1–P4 là các ghế. Mỗi người có một tượng trên bàn. Màu đế khớp với ví, nhãn trên đầu hiện tên người chơi. Cờ là đất đã mua, nhà là cấp 1, nhà có huy hiệu **2** vàng là cấp 2. Chạm vào ô để xem thông tin ô khi không chọn mục tiêu. Mỗi người khởi đầu **10tr** (VND, lưu số nguyên theo nghìn `k`, bước nhỏ nhất `500k`). Người mở ván ngẫu nhiên, sau đó luân phiên mở vòng. Mặc định **36 vòng** (chủ phòng chọn trong khoảng `12–60` vòng ở sảnh, preset `20 / 36 / 48 / 56`).

| Xúc xắc | Bàn 3–4 người | Bàn 2 người |
| --- | --- | --- |
| 1 · Đỏ, 4–9 ô (`1d6 + 3`) | Cướp 1tr của người đầu tiên còn tiền trước mặt (tối đa 9 ô), 2tr nếu dừng đúng vị trí đó. Ra 4–6 mà không gặp ai được 1tr | Cướp tối đa 1tr. Nếu khoảng cách ngắn nhất trước khi di chuyển từ 10 ô trở lên, ra 4–6 được 1tr |
| 2 · Xanh, 4–9 ô (`1d6 + 3`) | Mua đất 1tr, thuê đất 0đ, thuê nhà cấp 1 là 1tr, cấp 2 là 3tr | Mua đất 1tr, thuê đất 0đ, thuê nhà cấp 1 là 2tr, cấp 2 là 4tr |
| 3 · Vàng, 6–16 ô (`2d6 + 4`) | Đi tổng hai viên + 4 ô. Thưởng 2,5tr khi hai viên giống nhau hoặc tổng hai viên từ 11 | Giống bàn 3–4 người: thưởng 2,5tr khi trùng số hoặc tổng hai viên từ 11 |

Đi qua hoặc dừng tại Xuất phát được 2tr ở bàn 4 người, 3tr ở bàn khác. Ô 31 mất tối đa 2tr, ô 43 nhận 3tr. Qua đích theo chiều thuận chỉ được thưởng lại sau khi đi qua ô 33 theo chiều thuận. Dịch chuyển tức thời không kích hoạt thêm sự kiện.

- **Mua** lấy ô trống vừa dừng, thường giá 2tr. Có 40 ô được mua trên bàn.
- **Xây nhà** rồi chạm vào một ô đất được đánh dấu để xây cấp 1 (giá 2tr) hoặc nâng cấp 2 (giá 3tr). Mỗi lượt xây/nâng tối đa một lần.
- Tiền thuê thông thường là 1tr cho đất, 3tr cho nhà cấp 1 và 5tr cho nhà cấp 2. **Combo khu phố**: sở hữu từ 3/5 ô đất cùng một khu phố cộng thêm +1tr tiền thuê cho mọi ô thuộc khu đó (tối đa 6tr trên nhà cấp 2). Thiếu tiền thì tự bán nhà cấp 2 → cấp 1 → đất, thu 2tr mỗi bước theo thứ tự ô. Không loại người chơi nếu vẫn thiếu.
- **Xong** chuyển lượt. Khi hết lượt không còn ô nào mua/xây được, trò chơi tự chuyển tiếp sau 2,2 giây nếu bạn không mở Sổ tay hoặc chạm xem ô (có nút **Xong** kèm đếm ngược để bấm ngay). Số trên bảng đầu màn hình là tiền mặt khi chơi và tổng tài sản khi hết ván. Tổng tài sản bằng tiền mặt + 2tr × số đất + 2tr × tổng cấp nhà. Bằng tài sản thì so số đất rồi tổng cấp nhà, nếu vẫn bằng thì đồng hạng.

### Luật Phố (Biến số đầu ván)

Chủ phòng (hoặc người cầm máy ở bàn chuyền lượt) chọn **Luật Phố** ở sảnh trước khi bắt đầu:

- **Chuẩn**: luật gốc mặc định.
- **Khu Vàng**: đầu ván chọn ngẫu nhiên 1/8 khu phố; mọi ô đất trong khu đó cộng **+1tr** thuê (cộng dồn với Combo khu phố, vẫn giữ Xanh miễn thuê đất và Boy Phố đi lùi miễn thuê).
- **Chiêu Nhanh**: kỹ năng tướng mở ngay từ **vòng 1** và hồi lại sau mỗi **4 vòng**.
- **Săn Combo**: Combo khu phố (≥ 3/5 ô cùng khu) cộng **+2tr** tiền thuê thay vì +1tr.
- **Ngẫu nhiên**: hệ thống tự quay 1 trong 3 biến số trên lúc bắt đầu ván.

Phòng online hỗ trợ nút **Emote** (`Haha 😆`, `Cay cú 😤`, `Xin tha 🙏`, `Quá đỉnh 🔥`) có hồi 3 giây để thả phản ứng nhanh ngay dưới ví người chơi.

## Kỹ năng và thẻ

Trước khi chọn màu, dùng tối đa một thẻ chủ động **hoặc** một kỹ năng. Kỹ năng mở từ **vòng 2** và hồi lại sau mỗi **6 vòng** tính từ lượt vừa dùng.

| Nhân vật | Hiệu ứng |
| --- | --- |
| Boy Phố | Đi lùi, miễn thuê (kể cả nhà cấp 2), không thưởng qua đích. Thêm luân phiên 3tr (lần lẻ) và 2tr (lần chẵn) |
| Streamer Khô Gà | Nhận 2tr; ở lần lẻ (bàn 3–4 người) hoặc lần đầu (bàn 2 người) lấy thêm 1tr từ người giàu nhất nếu không bị Khiên chặn |
| Tên Cướp 36 | Lấy tối đa 3tr (bàn 2 người: 2tr) từ người cách mình tối đa 12 ô theo đường ngắn hơn. Bàn 3–4 người phải đổi mục tiêu lần sau |
| Shark Water | Lấy miễn phí một đất trống trong 9 ô phía trước; nếu 9 ô phía trước đã kín đất thì nâng miễn phí 1 cấp cho một ô đất của mình (từ lượt sau mới được xây tiếp trên ô đó) |
| Trần Tiger | Hù đối thủ trong phạm vi 12 ô (Khiên chặn, bàn 3–4 người không lặp mục tiêu): đẩy lùi 3 ô, rơi 2tr (bàn 2 người: 1tr) và nhận thêm 1tr tiên tri |
| Jack J97 | Nhận 2tr quỹ Đom Đóm; lần trả tiền thuê nhà tiếp theo (>1tr) đến lượt kế tiếp bị khóa trần tối đa 1tr |
| Huấn Hoa Hồng | Nhận 1tr và giảm 2tr khi xây/nâng nhà hoặc 1tr khi mua đất trong lượt (1 lần); lượt lẻ (bàn 2 người: lần đầu) thu thêm 1tr từ đối thủ ít tài sản hơn |
| Bà Tân Vlog | Bày Mâm Siêu To 1 vòng trên 1 ô đất của mình và nhận 1tr; đối thủ đầu tiên đi qua nộp 2tr (bàn 2 người: 1tr + 1tr thưởng view, Khiên chặn; dừng đúng nhà của bà còn 1tr). Chưa có đất thì nhận 2tr |
| Cảnh Sát GT | Thổi Nồng Độ: áp giải đối thủ trong phạm vi 12 ô vào Nhà tù Hỏa Lò (Khiên chặn; lượt lẻ hoặc lần đầu bàn 2 người thu nóng 1tr). Nội tại: dừng Ô 49 nhận +2tr thay vì đi tù, hưởng +1tr mỗi khi có người nộp phạt hoặc trượt vượt ngục, và tự ra tù miễn phí |

Giữ tối đa 2 thẻ. Bàn 2 người nhận 2 thẻ lúc đầu, bốc thêm định kỳ mỗi 6 vòng nếu còn chỗ. Bàn lớn hơn nhận 1 thẻ lúc đầu. Bốc thẻ ở 5 ô chia đều vòng: ô 07, 16, 22, 47 và địa danh 63. Bảy ô sự kiện VND (không nổ hũ) gồm: ô 10 Sầm Sơn (±1,5tr), ô 17 Ga Hà Nội (+1tr/−500k), ô 25 Điểm đón xe (±500k), ô 37 Vé may mắn (cào tự động: 30% trượt 0đ · 40% +500k · 20% +1,5tr · 10% +2,5tr), ô 45 Bưu điện Bờ Hồ (50% bưu phẩm +1tr trích 500k từ người giàu tiền mặt nhất + 500k ngân hàng, nếu giàu nhất nhận +500k · 50% đơn COD −500k giảm 1 vòng hồi chiêu tướng, chiêu sẵn hoàn 0đ), ô 58 Hàng Mã (50% Lồng đèn +500k & giảm 2tr xây nhà lượt này hoặc +1tr nếu chưa có nhà xây · 50% Mặt nạ Tễu +500k & giảm 1 vòng hồi chiêu hoặc +1tr nếu chiêu sẵn), ô 64 Ống heo (đập heo +500k, ví đang ≤ 4tr cộng thêm +1tr thành +1,5tr). Ô 49 là **Chốt CSGT** đưa vào **Nhà tù Hỏa Lò** (Khiên chặn được).

- **Bom** hạ 1 cấp nhà (cấp 2 → cấp 1 → đất trống), giữ nguyên quyền sở hữu đất. **Hóa gà** buộc mục tiêu đi một viên thường (1–6 ô) ở lượt kế, khóa kỹ năng và thẻ chủ động.
- **Vỏ chuối** cách mọi quân ít nhất 2 ô. Người đầu tiên đi qua dừng tại đó. Bẫy biến mất khi đến lượt người đặt.
- **Đổi chỗ** hoán đổi hai vị trí. **Nam châm** kéo đối thủ về đất gần nhất của người dùng trong bán kính 6 ô, thu tối đa 1tr. **Còng Số 8** áp giải 1 đối thủ vào Nhà tù Hỏa Lò (Khiên chặn được).
- **Nhà tù Hỏa Lò**: người bị giam không được dùng thẻ/kỹ năng; đến lượt có thể nộp phạt 2tr để ra tù và đi bình thường (Cảnh Sát GT ra miễn phí), hoặc tung 1 viên vượt ngục — ra 5–6 thì thoát và đi số ô đó, ra 1–4 ở lại hết lượt (tối đa bị giam 2 lượt).
- **Khiên** tự chặn một lần phá, không cộng dồn với khiên ô 08. Sau hai lần bị phá thành công sẽ được bảo vệ đến lượt mình. Cướp 36 và xúc xắc đỏ không lấy tiền trực tiếp từ cùng một người trong cùng lượt.
- Ô 20 cho đổi chỗ, ô 33 cho bay đến một ô tự chọn, ô 55 bảo vệ đến lượt mình. Bay vẫn có thể mua đất hoặc trả tiền thuê.

## Đụng độ · Kéo Búa Bao

Khi dừng chân chung ô với đối thủ (trừ Xuất phát ở vòng 1, Chiếu Hoa hoặc khi đang ở Hỏa Lò), hai bên bước vào màn đụng độ **Kéo Búa Bao** chọn kín trước khi mở tay:

- Mức cược cơ bản là **1tr**; mỗi bên có thể cược thêm `+0đ / +1tr / +2tr` trong giới hạn tiền đang có, hệ thống khớp theo phần cược thêm thấp hơn của hai người.
- Người thắng nhận tiền từ đối thủ theo mức đã khớp; nếu **hòa**, ngân hàng thưởng cả hai mỗi bên **+1tr**.
- Online có 10 giây chọn kín; hết giờ tự chọn ngẫu nhiên với cược thêm `+0đ`. Chơi cùng máy có màn hình che giữa hai lượt chọn.

## Chiếu Hoa

4 ô hoa đỏ (Ô 14, 27, 40, 54) có hiệu lực ngay từ vòng 1 khi dừng bằng xúc xắc. Sau khi mở, nghỉ hết vòng hiện tại và vòng kế tiếp. Chỉ dùng tiền mặt sẵn có, không bán tài sản để cược. Chơi cùng máy thì chuyền máy cho từng ghế khi có lựa chọn kín, không dùng đồng hồ.

1. Online có 15 giây chọn kín Xỉu (3–10), Tài (11–18) với 1–3tr hoặc bỏ qua. Một cửa duy nhất thì mỗi người chỉ cược 1tr. Không ai theo thì trả lượt về bàn.
2. Khớp phần mở theo tiền mỗi bên, giữ ít nhất 1tr mỗi người. Trong 20 giây, hai cửa luân phiên thêm 3tr. Dừng chỉ dừng tăng cho cá nhân. Khi hết giờ hoặc không còn ai đối ứng thì hoàn khoản +3tr chưa khớp.
3. Sau khi khóa, tung ba viên và hé một viên chung. Trong 12 giây có thể giữ hoặc rút kín. Cược 1tr tự giữ. Phí rút là nửa phần cược làm tròn xuống bội `500k`. Quá giờ tự giữ.
4. Tính theo tổng ba viên kể cả bộ ba giống nhau. Trả vốn người thắng và chia tiền thua cùng phí rút (bội `500k`). Mỗi người thắng lãi ít nhất 1tr, tối đa bằng phần đã khớp. Ngân hàng bù phần thiếu cho mức tối thiểu. Chia phần còn lại theo số tiền cược vượt 1tr, ưu tiên phần dư lớn. Khi hòa phần dư, thứ tự chọn ngẫu nhiên từ lúc mở chiếu quyết định.

## Kiểm tra cân bằng

Chạy `node tools/typhu/full_balance.cjs 10000 86420` để thử cả kỹ năng, thẻ và Chiếu Hoa. Chạy `node tools/typhu/balance.cjs` từ gốc repo, mặc định 100.000 ván mỗi kịch bản. Hai tham số tùy chọn lần lượt là số ván và seed. R/B/Y là ba chiến thuật cố định, F chọn đỏ khi có đối thủ còn vàng ở 1–2 ô phía trước, nếu không thì chọn xanh khi ít nhất 4 trong 6 ô sắp tới là đất có thể mua hoặc đất của đối thủ, còn lại chọn vàng. Mô phỏng tự mua khi đủ tiền và tự xây theo ngưỡng vàng. Khi có nhiều ghế cùng chiến thuật, kết quả là tỷ lệ thắng trung bình mỗi ghế. Kết quả mô phỏng không bảo đảm tỷ lệ thắng của người chơi thực.

## Các điểm chính

| Ô | Địa điểm |
| --- | --- |
| 08 | Ly rau má giữa đồng quê Thanh Hóa |
| 20 | Cà phê đường tàu |
| 31 | Biển đường Trần Duy Hưng, Hà Nội |
| 43 | Tháp Rùa, Hồ Gươm |
| 49 | Chốt CSGT · Nhà tù Hỏa Lò |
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
