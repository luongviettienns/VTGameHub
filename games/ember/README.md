# Bom Nổ · Mini game 02

**Né Lá Bom Nổ, gài bẫy bạn bè và trụ lại đến cuối ván!** Bạn vừa dùng Mắt cú và thấy một quả bom nằm ngay trên cùng. Rút từ đáy cho an toàn hơn, hay chuyển lượt để người kế tiếp thử vận may?

[Mở bàn chơi](index.html) trực tiếp bằng Chrome hoặc Edge, chọn 2–4 ghế rồi **Chơi với máy**. Nút **Bộ thẻ** cho xem 23 loại thẻ và 16 sự kiện, gồm cả những thẻ chưa rút. Nhấn thẻ trên tay để đọc luật và xác nhận hành động.

## Chơi cùng bạn

Dùng Node.js 24 trở lên. Từ thư mục VTGameHub, chạy `npm ci` lần đầu rồi `npm start`. Mở [bàn chơi cục bộ](http://127.0.0.1:4173/games/ember/), chọn **Chơi cùng bạn**, tạo phòng và gửi mã cho người chơi khác trên cùng máy. Dùng các cửa sổ độc lập. Để chơi trong mạng LAN tin cậy, chạy máy chủ bằng PowerShell như sau.

```powershell
$env:HOST = '0.0.0.0'
node games/ember/server.cjs
```

Trên máy khác mở địa chỉ IPv4 nội bộ của máy chủ ở cổng 4173 rồi nhập mã phòng. Máy chủ lưu phòng trong RAM và SQLite, dọn phòng sau một giờ không hoạt động. Tải lại cùng tab để khôi phục ghế. Khi người điều khiển ghế mất kết nối 60 giây trong ván, máy chơi thay cho tới khi họ quay lại. Trong sảnh chờ, ghế được trả ngay khi bấm Rời bàn hoặc sau 60 giây mất kết nối. Nếu chủ phòng rời sảnh, quyền chủ phòng chuyển cho người tiếp theo. Bản LAN dùng HTTP và WebSocket trong mạng tin cậy. Xem [hướng dẫn triển khai Internet](../../docs/production.md) để cấu hình HTTPS và WSS. Máy chủ kiểm tra thời gian chờ trước khi nhận thao tác tiếp theo, kể cả sau khi tải lại trang.

## Luật

- **Mục tiêu** là trở thành người cuối cùng chưa bị loại. Mỗi người nhận 1 Gỡ Bom, 1 Mắt cú, 1 Lối thoát và 1 lá ngẫu nhiên trong nhóm Quay gót, Gây nhiễu và Đào sâu. Máy chủ chọn ngẫu nhiên người đi đầu. Số Lá Bom Nổ ban đầu bằng số người chơi. Bom đã phát nổ rời ván, không được bù tự động.
- **Đến lượt bạn**, hãy đánh bài tùy thích rồi rút. Mỗi lần rút an toàn, mức báo động tăng 1 vạch. Khi đủ 4 vạch hoặc có người đánh lá Kích hoạt, mức báo động về 0 và cả bàn mở 1 thẻ sự kiện. Sự kiện Dư chấn đưa mức báo động lên lại 2 vạch. Hết 16 sự kiện thì xáo lại bộ sự kiện.
- **Rút trúng Lá Bom Nổ?** Đánh Gỡ Bom trong 10 giây rồi đặt bom trở lại chồng bài. Khi không có cách cứu hợp lệ, bạn bị loại.
- **Giữ Bom** dùng khi rút trúng bom, còn ít nhất một lá khác và chồng rút vẫn còn bom. Thay lá Giữ Bom bằng chính Lá Bom Nổ vừa rút. Mỗi người giữ tối đa một quả. Không có dấu hiệu giữ bom trên ghế hay lịch sử lượt. Trong lượt mình bạn có thể dùng Gỡ Bom để đặt lại quả đang giữ mà vẫn phải rút như thường.
- **Chuyển bom** qua Cướp bài, Giao Dịch Ngầm hoặc sự kiện chuyền, đổi và xoay tay bài. Có thể góp bom úp vào chồng. Người nhận không cần lá Giữ Bom. Chỉ còn bom trên tay thì nổ. Nếu nhận hai quả qua chuyển bài, tự dùng một Gỡ Bom để xáo một quả trở lại chồng, rồi kiểm tra tay còn lại. Không gỡ được thì bị loại. Khi ai đó rút quả cuối cùng trong chồng, quả giữ lâu nhất tự trở lại chồng và được xáo kín.
- **Giao Dịch Ngầm** cần còn ít nhất một lá sau khi đánh. Chọn đối thủ còn bài. Họ có thể dùng Cửa sắt để chặn. Nếu chấp nhận, hai bên cùng có 10 giây để chọn một lá của mình, có thể là bom hoặc Gỡ Bom. Chạm là khóa, không đổi lại. Hết giờ, máy chọn ngẫu nhiên cho bên chưa khóa. Hai lá đổi chỗ cùng lúc. Người ngoài chỉ thấy lưng bài, người nhận thấy lá của mình trừ khi đang bị Mù.
- **Mù** úp toàn bộ tay bài của mục tiêu suốt lượt kế tiếp, kể cả các lần rút cộng dồn. Bạn có thể đánh theo trí nhớ. Nếu lá cần mục tiêu, máy chọn người kế tiếp hợp lệ. Nếu lá không đánh được, bạn phải rút. Gặp bom khi bị Mù, chỉ có một lần chọn đúng Gỡ Bom. Chọn sai sẽ nổ, lá chọn nhầm không phát tác.
- **Rút +2** chuyển 2 lần rút sang người kế. Mỗi lần đánh nối cộng 2 vào số còn nợ, không giới hạn.
- **[Cướp bài](steal.jpg)** cho phép chọn một lá úp của mục tiêu sau khi đối thủ bỏ qua cơ hội chặn bằng Cửa sắt. Hàng bài của bạn được thay bằng lưng bài của họ. Chọn một lá, hàng bài của bạn trở lại kèm lá mới. Bạn cũng có thể lấy Gỡ Bom.
- **Góp bài** yêu cầu mỗi người còn bài chọn một lá để úp xuống. Người hết bài được bỏ qua. Sau lựa chọn cuối, toàn bộ số lá góp được xáo vào chồng rút.
- **[Thanh nguy hiểm](preview.jpg)** nằm dưới chồng bài trên PC và chạy dọc mép trái trên điện thoại ngang, cho biết mức nguy hiểm tối đa (≤) dựa trên số bom còn trong ván, kể cả những quả được giữ kín. Mỗi đoạn màu biểu thị một khoảng nguy cơ. Xanh đến 10%, vàng trên 10% đến 20%, cam trên 20% đến 35%, đỏ trên 35% đến 50%, đỏ đậm trên 50%. Chỉ khi biết chính xác lá đầu là bom, biểu tượng đầu lâu mới báo chắc chắn rút trúng bom. Nếu bật âm thanh, bạn sẽ nghe một tiếng cảnh báo khi kim đi từ vùng an toàn hơn vào vùng đỏ. Chạm thanh để xem số liệu.
- **Thông tin riêng**. Sau Mắt cú hoặc Xếp bẫy, nếu biết lá đầu, bạn sẽ thấy 0% hoặc 100%. Khi đổi thứ tự trong Xếp bẫy, kim phản ánh ngay thứ tự dự kiến. Khi bài bị xáo hoặc người khác bí mật xếp lại, kim quay về mức ước tính tối đa. Thanh tạm ẩn lúc đặt lại bom.
- **[Đọc thẻ](reading.jpg)**. Lá bạn đánh bay thẳng xuống bàn. Người khác được đọc thẻ vừa đánh. Bạn vẫn xem thẻ mình rút và sự kiện. Ở sảnh, chủ phòng chọn Nhanh 1,2 giây, Chuẩn 2,5 giây hoặc Chậm 4 giây. Thời gian này tính sau khi thẻ hiện ra. Trong phòng mạng, vạch dưới màn hình cho biết thời gian chờ cả bàn. Đồng hồ lượt không trừ thời gian xem thẻ.
- **Chiều lượt**. Tám mũi tên đồng trên mặt bàn chỉ chiều chuyền lượt. Khi đảo chiều, chúng đổi hướng và sáng lên. Đồ họa Tối thiểu dừng chuyển động liên tục, vẫn giữ hướng mũi tên.
- **Chọn nhân vật** ở [VTGameHub](../../index.html) hoặc trong sảnh Bom Nổ. [Mai](../../docs/art/mai.md) dùng chung bộ xương với các nhân vật còn lại.
- **[Hiệu ứng bạn nhận](impact.jpg)**. Khi đối thủ chọn bạn, bàn hiện tên người đánh và tác dụng cụ thể. Ví dụ, nếu Linh đánh Chỉ định, bạn sẽ thấy số lần mình cần rút. Ô nhỏ bên phải hiện đầy đủ mặt lá công khai gần nhất và tên người đánh, cập nhật ngay cả khi lượt chưa kết thúc. Chạm lá thu nhỏ để xem chi tiết. Rút bài, Giữ Bom và đổi bài úp không làm lộ mặt lá riêng.
- **Phải rút nhiều lá?** Bạn có thể đánh bài giữa các lần rút. Lối thoát giúp bỏ qua 1 lần rút. Thoát hiểm giúp bỏ qua tất cả. Chuyển lượt buộc người kế tiếp rút thay bạn số lá còn phải rút, cộng thêm 1 lá. Với Chỉ định, bạn được chọn đối thủ nhận lượt đó.
- **[Bom chùm](cluster.jpg)** cho phép chèn thêm 3 Lá Bom Nổ. Chọn khoảng tính từ trên cùng, ví dụ 2–4. Ba quả bom chiếm đúng vị trí 2, 3, 4 và đẩy các lá cũ xuống. Bạn cũng có thể đặt ở đầu hoặc cuối chồng. Chỉ người đặt biết vị trí, mọi người đều biết có thêm 3 quả. Thao tác này giữ nguyên lượt và số lần bạn phải rút. Các lần xáo, đổi, xếp hoặc rút bài sau đó có thể tách cụm bom.
- **Xáo bài** trộn toàn bộ chồng rút và giữ nguyên báo động. Gây nhiễu cũng xáo nhưng tăng báo động 1 vạch. Cả hai xóa thông tin đã biết về lá đầu.
- **[Người bị loại](eliminated.jpg)** chuyển sang theo dõi cho tới hết ván. Cả bàn thấy [cảnh nổ trong game](elimination.mp4). Sau khi khói tan, nhân vật ngồi rũ vai, mặt lấm than đến hết ván. Tên bị gạch và có biểu tượng đầu lâu bên cạnh.

## Thời gian và phản ứng

Mỗi lần rút có 30 giây để quyết định. Đánh bài không làm mới thời gian. Sau khi hoàn thành hoặc bỏ qua một lần rút, nếu còn nợ bài, bạn có thêm 30 giây cho lần kế tiếp. Máy chủ tạm dừng đồng hồ chính trong thời gian trình diễn thẻ và khi có quyết định phụ. Kết nối lại giữ nguyên thời hạn của phòng.

| Quyết định | Giây | Khi hết giờ |
|---|---:|---|
| Lượt thường | 30 | Rút lá đầu |
| Xem trước | 10 | Đóng phần xem |
| Chặn Cướp bài | 10 | Cho lấy bài |
| Chọn lá để cướp hoặc góp | 10 | Chọn ngẫu nhiên |
| Chọn lá đổi úp | 10 | Tự chọn ngẫu nhiên cho mỗi bên còn thiếu |
| Gỡ hoặc giữ bom | 10 | Bom nổ |
| Xếp bẫy | 15 | Giữ thứ tự cũ |
| Đặt lại bom hoặc chèn Bom chùm | 15 | Chọn ngẫu nhiên một vị trí hợp lệ |

Cướp bài có thể lấy cả Gỡ Bom. Chỉ người mất thấy cảnh báo mất khiên. Cả bàn được báo khi chèn Bom chùm. Vị trí vẫn được giữ kín.

Nên xoay ngang điện thoại để nhìn rõ cả bàn. Khi có ba người, hai đối thủ ngồi chếch về phía đối diện. Trên [điện thoại ngang](landscape.jpg), vuốt ngang để xem thêm, chạm thẻ để đọc, vuốt lên để đánh. Khi [cần phản ứng](reaction.jpg), Cửa sắt trên tay được đưa vào tầm nhìn nếu có. Trên PC, di chuột để đọc mô tả hoặc mở quạt và cuộn bằng con lăn.

## Phân phối sau khi chia

Mỗi người có sẵn một cách gỡ bom, một cách xem trước và một cách né rút. Nhóm lá thứ tư được trộn từ số bản bằng nhau của mỗi loại, mỗi ghế rút một lá và toàn bộ số còn lại được đưa vào chồng chung. Người đi đầu được chọn độc lập. Chồng chung được xáo đều, không ấn định lượt xuất hiện của bom.

| Thành phần trong chồng rút | 2 người | 3 người | 4 người |
|---|---:|---:|---:|
| Quay gót, Gây nhiễu và Đào sâu cộng lại | 4 | 6 | 8 |
| Chuyển lượt, Kích hoạt và Báo yên, mỗi loại | 2 | 3 | 4 |
| Cướp bài và Cửa sắt, mỗi loại | 1 | 2 | 2 |
| Mắt cú và Lối thoát, mỗi loại | 1 | 1 | 2 |
| Bom chùm, Xáo bài, Chỉ định, Xếp bẫy, Thoát hiểm và Tráo đầu đuôi, mỗi loại | 1 | 1 | 1 |
| Rút +2 | 2 | 3 | 4 |
| Giao Dịch Ngầm | 1 | 2 | 3 |
| Giữ Bom | 1 | 2 | 2 |
| Mù và Góp bài, mỗi loại | 1 | 1 | 1 |
| Lá Bom Nổ | 2 | 3 | 4 |
| Gỡ Bom | 1 | 1 | 2 |
| **Tổng số lá trong chồng rút** | **29** | **40** | **51** |

Mỗi người có một Gỡ Bom ban đầu. Chồng chung có thêm một lá ở bàn 2–3 người và hai lá ở bàn 4 người. Bộ 16 sự kiện tách riêng. Chạy `node games/ember/balance.cjs` để mô phỏng 20.000 ván mỗi cỡ bàn với cùng chiến thuật máy ở mọi ghế. Kết quả phản ánh chiến thuật này, có thể khác khi người thật chơi.

## Hình ảnh 3D thời gian thực, hoạt ảnh và kiểm tra

Bàn chơi sử dụng **Three.js thời gian thực** (`three-bundle.min.js`, `stage3d.js`) nạp trực tiếp gói cảnh 3D liền khối nhúng sẵn (`assets3d.js`, dựng từ [build_ember_glb.py](../../tools/art-direction/build_ember_glb.py) bằng Blender 5.3) nên chạy được cả qua `file://` lẫn máy chủ LAN mà không lỗi CORS:

- **Cảnh nổ** dùng hai hoạt ảnh Blender đồng bộ ở 30 khung hình/giây. `BlastReact` điều khiển cơ thể, `PowderBurst` điều khiển quả bom, chớp lửa, khói và tàn lửa. Mặt `AshMask` dùng chung xương đầu. Bản Tối thiểu giảm một nửa số cụm khói và bỏ tàn lửa. Chạy `blender -b --factory-startup -P tools/art-direction/build_ember_glb.py -- export` từ thư mục gốc để xuất lại gói cảnh và tệp chỉnh sửa `build/ember-reaction.blend`.
- **Chuyển động**. [Xem video chuyển động bản trước, 9,5 giây](card-flight.mp4) quay trong game bằng một ván dựng sẵn, không kèm tiếng. Nhân vật giữ bài theo tư thế IdleHold, chớp mắt, nhìn theo bài và phản ứng với đối thủ. Các động tác vươn tay cũ vẫn còn trong tệp 3D nhưng không được phát khi chơi.
- **Mô tả trên lá**. Mỗi loại thẻ có hai dòng ngắn dùng chung trên HUD và bề mặt thẻ 3D. Chạm thẻ để đọc luật đầy đủ. Với tay bài dài, vuốt ngang hoặc mở rộng bằng nút hình quạt.
- **Lá bài bay**. Đường bay nối chồng bài, vị trí cầm bài và ô thực tế trên HUD. Lá mới lật mặt về phía người rút. Máy khác chỉ nhận loại thao tác khi rút an toàn và hiển thị lưng bài. Khi đổi bài hoặc chuyền tay, các lá di chuyển úp mặt. Âm thanh giấy, tiếng đáp và tiếng nổ dùng chung nút âm báo.
- **Rút và đánh bài**. Khi đến lượt, chạm vào chồng bài có vòng sáng để rút. Số lá còn lại và tỷ lệ bom nằm bên dưới. Kéo lá từ tay ra giữa bàn để đánh, hoặc chạm vào lá để xem tác dụng rồi xác nhận. Với Chỉ định, Cướp bài và Giao Dịch Ngầm, thả lên nhân vật hoặc chọn tên đối thủ đang sáng. Trên màn hình hẹp, dùng nhãn tên để chọn người ngoài khung hình.
- **Theo dõi bàn chơi**. Viền vàng đánh dấu người có lượt hoặc đang cần phản hồi. Bên phải, ô **Cần rút** hiện khi bạn còn phải rút bài và chuyển đỏ từ 2 lá. Mũi tên chỉ chiều chơi. Nút hình quạt mở rộng bài trên tay. Chạm đèn báo động để xem mức hiện tại. Góc trên bên phải có âm báo lượt và đồng hồ. Bàn không có nhật ký hay nút xem lại sự kiện. Âm báo mặc định tắt.
- **Mắt cú & Xếp bẫy 3D thực tế**: 1–3 lá trên cùng nhấc khỏi chồng bài 3D và lật ngửa 180° về phía người chơi (hiển thị đúng hình mèo từng lá; chạm trực tiếp 2 lá 3D để tráo thứ tự khi dùng *Xếp bẫy*, rồi lật úp đặt lại chồng bài). Khi đối thủ soi bài, 3 lá chỉ nghiêng về phía mắt họ (người khác chỉ thấy mặt lưng đỏ–vàng).
- Trong ván, mở menu góc trái để xem luật, bộ thẻ, đổi đồ họa hoặc rời bàn. Nút **Đồ họa Cao / Tối thiểu** lưu vào `localStorage`. Chế độ **Cao** bật đổ bóng mềm 2048px, lửa lò sưởi/mèo ngủ sống động, hạt hiệu ứng Canvas riêng cho 23 loại thẻ và 16 sự kiện (`fx.js`). Chế độ **Tối thiểu** giảm DPR về 1x, tắt bóng đổ/hạt lửa/Canvas phụ và dùng đường bay đơn giản cùng viền cảnh báo nhẹ. Cả hai chế độ giữ nguyên tốc độ và thời lượng đọc thẻ. Bàn có ảnh dự phòng `scene-4p.jpg` / `scene-low.jpg` (đồng bộ `docs/art/study-ember.jpg`).
- Chạy `node --test games/ember/rules.test.cjs` (kiểm tra luật, quyền riêng tư và 1.500 ván mô phỏng) và `python games/ember/smoke.py` (Playwright Chrome kiểm tra WebGL `Stage3D`, tư thế cầm bài và chuyển động lá bài, `Mắt cú` 3D, xòe bài, kéo thả, chọn nhân vật, xếp bài, đặt lại bom, chạm trên màn hình mô phỏng điện thoại, đồ họa Cao/Tối thiểu, LAN 2 máy khách và khôi phục ghế).
