# Nhật ký XẠO!

Nếu phiên bị ngắt, đọc mục cuối, kiểm tra git status và chạy lại test liên quan. Các thay đổi có sẵn ở Bom Nổ và Guess Who cần được giữ.

## 01 · Đã viết đặc tả
GAME_DESIGN.md chứa luật, giả định và tiêu chí hoạt cảnh. IMPLEMENTATION_PLAN.md ghi thứ tự triển khai. Tiếp theo viết engine và kiểm thử độc lập trong games/xao. Chưa có mã game ở mốc này.

## 02 · Engine và mô phỏng
games/xao/rules.js, rules.test.cjs, balance.cjs và npm test. 7/7 test riêng đạt. node games/xao/balance.cjs 33334 chạy 100.002 ván, kiểm kê đủ 52 lá sau mỗi bước, 0 ván chạm 500 bước. Theo phòng 2/3/4, người mở đầu thắng 17585/11587/9241 trên 33334. Thắng hết bài 92/393/970. Bot hiện bắt nhiều, đa số ván thắng sinh tồn. Chưa dùng các con số này để thay luật. Mô phỏng dùng cùng chiến thuật bot, chưa đo thời gian người thật. Tiếp theo tích hợp shared/rooms.cjs và server chung.

## 03 · Phòng chung
Đã nối máy chủ games/ember/server.cjs, shared/rooms.cjs, shared/online.js, profile.js, index.html và hub.css. Host dùng menu mã phòng để vào XẠO! từ game khác. npm test đạt 48/48 gồm room.test.cjs. Chưa thử trên trình duyệt. Tiếp theo tạo index.html, game.css, game.js và stage.js trong games/xao. Cần kiểm tra chuyển game, mạng và cinematic thực tế.

## 04 · Giao diện và luồng chơi
Đã viết games/xao/index.html, game.css, game.js, node --check game.js đạt. Còn thiếu stage.js nên chưa thể chơi ở mốc này. Cần nối XaoStage.draw(view,event,ms,reduced), xem ảnh Chrome và thử thật qua hub.

## 05 · Bản chơi thử 3D
stage.js dựng mèo 3D nguyên bản bằng Three.js có sẵn. Đã có chia bài, đánh, bốc, lật, hai người đối chất, mất mạng và gục. python -X utf8 tools/check_xao.py đạt với Chrome offline, phòng thật 2 client, chuyển XẠO! → Bom Nổ → XẠO!. python -X utf8 tools/check_hub.py đạt. Ảnh thử lưu tại build/xao. Đã sửa nhãn đè lên mặt khi đối chất. Tiếp theo xem điểm chạm và lúc gục, thử reconnect, kiểm tra UI sau hết ván và sai lệch so với bảng tiêu chí.

## 06 · Kiểm định bản chơi thử
- npm test đạt 51/51 sau định dạng. Đã thêm kiểm tra loại từ 3 xuống 2, không hồi bài người gục, lá cuối còn một mạng và nhận lại quyền sau AFK.
- python -X utf8 tools/check_xao.py đạt. Chrome kiểm tra chia, chọn, tuyên bố, đối chất, tình huống lá cuối không bị bắt, thắng và chơi lại. Có dùng trạng thái dựng sẵn cho một số cảnh offline. Hai trình duyệt cùng phòng kiểm chứng bài riêng, bắt xạo, ngắt và nối lại giữ nguyên bài, chuyển giữa XẠO! và Bom Nổ giữ mã phòng. Kiểm thử hub cũ đã đạt ở bước 05.
- Chỉnh khoảng trống giữa các lá trên màn hình hẹp vì điểm chạm giữa lá bị lá kế che. Chỉnh tư thế tay, góc máy, đổ bóng bài, xào hai nửa và xếp lại tay. Ảnh build/xao/desk.jpg, view360.jpg, view844.jpg, pose2780.jpg và pose4250.jpg do bài thử tạo. Ảnh pose dùng tư thế dựng kiểm tra ở mốc chỉ định, không phải video đo thời gian thực.
- Điều chỉnh bot giảm bắt ngay khi ghế mở tự chọn giá trị. Chạy lại node games/xao/balance.cjs 33334. Mỗi cỡ bàn 33.334 ván. Lần lượt 2 / 3 / 4 ghế có 11.963 / 19.955 / 24.535 ván thắng bằng hết bài, người mở đầu thắng 17.238 / 11.627 / 8.719. Không ván nào chạm ngưỡng 500 bước. Mô phỏng cuối dùng một loại bot và xét lần lượt đối thủ lá cuối, không mô phỏng tốc độ mạng. Không loại trừ vòng lặp cố tình khi còn 3–4 người.
- Chạy thử qua npm start tại 127.0.0.1 cổng 4173 với ROOM_DB đặt trong RAM. Kiểm tra HTTP 200. Lần chạy thông thường dùng SQLite theo server chung. Chưa deploy.

## Điểm tiếp tục
Đã chơi được bản đầu. Chưa nghiệm thu điện ảnh. Ưu tiên quay video 30/60 fps ở hai chiều, đủ 3 POV, đo sai số âm và điểm chạm thực. Đối chiếu từng dòng GAME_DESIGN.md. Chuyển động đang dùng rig hình học, còn cần đầu tư ngón tay kẹp bài và tay POV, hiệu ứng lật riêng khi nhận bài, cử chỉ chỉ tay, nét mặt, tóc/phụ kiện, bài tuột khi gục và chuyển máy mượt. Âm thanh tổng hợp. Chưa đo FPS trên điện thoại thật, kiểm thử phòng online 3–4 người, SQLite khôi phục riêng XẠO! khi đang pause, đánh giá người thật và nhiều kiểu bot. Không tự đổi luật khi chỉnh bot. Chạy lại npm test, node games/xao/balance.cjs 33334, python -X utf8 tools/check_xao.py và python -X utf8 tools/check_hub.py sau thay đổi.

## 07 · Dàn cảnh đối chất
Tách cảnh người hô, máy hạ xuống, lật đúng cạnh dài, cận mặt và về ghế. Giữ hình lá thu nhỏ và lời tuyên bố riêng trên HUD. Thêm tools/xao_cinema.py để dựng lại theo thời gian. Xem ảnh 640×360, phát hiện đầu ghế đã gục che lá lật ở 1500 ms, đã tách khỏi cảnh cận và chụp kiểm tra lại. Tiếp theo chỉnh khớp tay, phản ứng, bài rơi và âm thanh.

## 08 · Chuyển động nhân vật
stage.js có giải khớp hai đoạn theo đích ở má, đập tay và chỉ, nhíu mắt, đồng tử nhìn đối phương, mồ hôi, co vai, nén 6,5%, giữ 65 ms, đầu bật 20,6°, vai trễ 75 ms, mũ/tóc trễ 100 ms. Tách phản ứng ôm má và gục, cho bài úp trượt khi bị loại. Kiểm tra 350/545/2220/2495/2780/3380/4210 ms và nhánh còn mạng. Đã sửa sương khiến mặt tối khi camera lùi trên màn hình dọc, kiểm tra lại 360×800 từ ghế đã gục. Tiếp theo chỉnh bay bài, tay POV, âm thanh và xuất video. Chưa đo khoảng cách giao tay hoặc hiệu năng thiết bị.

## 09 · Bay bài và góc nhìn người chơi
Thêm bàn tay, ngón kẹp và ống tay POV. Chuyển điểm đến từ tọa độ cố định sang tâm ô bài DOM, dùng mặt bài của chính người nhận trong phần cuối đường bay. Sửa trường hợp điểm giao nằm dưới mặt bàn khi dựng 760×440. Đã nhìn thấy lá đang lật vào đúng vị trí tại 1615 ms. Tách động tác rút, úp, thả, trượt, đổ bóng mềm, xếp trong 550 ms cuối. tools/xao_cinema.py hỗ trợ --action deal/play/pass. Kiểm thử Chrome thông qua lượt chơi, nối lại và chuyển phòng. Tiếp theo đồng bộ âm, kiểm tra lại video và các kích thước.

## 10 · Âm thanh và bản dựng
Đã chuyển từ phát theo lần vẽ sang đặt trước âm thanh Web Audio theo thời gian còn lại. Hủy nguồn cũ khi đổi sự kiện, tắt tiếng hoặc pause. Có tiếng đập tay, giấy, nhịp, lấy đà, tát, gục và 3 giây cuối. tools/xao_cinema.py xuất MP4 với chính âm thanh của game qua OfflineAudioContext. Đo tín hiệu PCM tại 350,12 / 2760,00 / 4200,12 ms. Đây là phép đo tín hiệu dựng, chưa tính trễ loa. Đã xuất nhánh gục 60 fps từ ghế thua, còn mạng 30 fps chiều đảo từ ghế thắng, gục 30 fps dọc từ người đã loại. ffprobe thấy 288 hình trong 4,8 giây ở bản 60. Tiếp theo kiểm tra cạnh lá khi lật, video chậm, các viewport và hồi quy.

## 11 · Nghiệm thu bản dựng và hồi quy
- Đã bổ sung cạnh mỏng khi lá đứng vuông góc, nhãn +1 ở ghế đối thủ, giữ riêng nhãn yêu cầu và số/chất vừa lật. Xem khung hình ở 360×800, 844×390, 1366×768, 1920×1080, thêm chế độ giảm chuyển động dọc. Tín hiệu đối chất chỉ hiện lá thu nhỏ từ 1450 ms, khóa nút bắt đến hết hoạt cảnh.
- python -X utf8 tools/xao_cinema.py --action deal --size 1920x1080 --handoff kiểm tra tâm 13 lá WebGL tại 1 ms trước khi tới so với ô HUD. Lệch tối đa 0,16 px CSS. Kiểm thử 360×800 --pov 3 --reverse --handoff lệch tối đa 0,08 px. Đây là phép đo điểm chuyển sang HUD, không phải độ khít từng ngón tay.
- Video dựng từ Chrome và âm thanh tổng hợp thật của mã game nằm dưới build/xao/. Dùng python -X utf8 tools/xao_cinema.py kèm --fps 60 để tạo out0-960x540/out0-960x540-60.mp4, --first --reverse --pov 2 --fps 30 cho first2-960x540/first2-960x540-30.mp4, --reverse --pov 3 --size 360x800 --fps 30 cho out3-360x800/out3-360x800-30.mp4, --action deal --fps 30 cho deal-out0-960x540/deal-out0-960x540-30.mp4. Đã kiểm tra khung hình quay chậm 0,25× ở slow.mp4 (không tiếng). Video là mẫu dựng theo đồng hồ kiểm thử, không phải đo FPS thực. Thư mục build được bỏ qua bởi Git.
- npm test 51/51, python -X utf8 tools/check_xao.py và python -X utf8 tools/check_hub.py đều đạt. Không thay đổi luật hay thời gian máy chủ. Server thử nghiệm 127.0.0.1:4173 đang phục vụ stage.js mới ở thời điểm kiểm tra.

## Điểm tiếp tục sau cinematic
Bản chỉnh chuyển động đã tích hợp. Nếu làm tiếp, kiểm tra trực tiếp trên điện thoại thật có loa và màn hình cảm ứng, đo FPS, độ trễ nghe nhìn, thử 3–4 máy cùng phòng khi rớt mạng giữa lúc lật, đo lại khi thiết bị yếu. Chưa xác nhận các chỉ tiêu phần cứng này. Mèo là rig hình học, các ngón kẹp và tiếp xúc mô phỏng theo mốc, chưa kiểm va chạm từng bề mặt. Không cần thay đổi luật. Chưa deploy.

## 12 · Ba mức đồ họa và đo draw call
tools/xao_draws.py đo trực tiếp lệnh WebGL ở bàn 4 ghế với các mốc thống nhất. Trước sửa đạt đỉnh 344/243/320 lệnh khi chia/đối chất/chờ. Gom mesh lặp bằng InstancedMesh, giữ khớp gốc làm nguồn biến đổi. Sau bước đầu còn 76/62/67. Đổi Thấp/Vừa/Cao tại chỗ và lưu lựa chọn. Tiếp theo nâng cấp bối cảnh, dựng HUD bằng asset và đo lại.

## 13 · Phòng chơi mới
games/xao/salon.js tạo vật liệu nỉ dệt có vòng trang trí, viền đồng, gỗ, cửa vòm nhìn ra thành phố ban đêm, đèn và kệ chai 3D. Đã sửa hướng logo, chỉ giữ một mặt trăng và hạ số đa giác của đinh viền sau ảnh 1366×768. Dùng chung hình học cho thân và cổ chai. Tiếp theo thay phần hiển thị HUD.

## 14 · HUD tài sản đồ họa
games/xao/hud.js vẽ thẻ tên, số bài, tim, bảng vòng, bài cá nhân, đồng hồ, nút và thông báo bằng sprite Canvas. Bỏ bảng tên và thông tin dạng thẻ HTML. Giữ các điểm chạm, nhãn trợ năng và vùng cuộn trong suốt, không dùng chúng để hiển thị đồ họa trên bàn. tools/check_xao.py đạt online và offline. Ảnh 844×390 phát hiện thẻ ghế hơi chồng, cần chỉnh và kiểm tra thêm hộp chọn, kết quả.

## 15 · Thu gọn theo ảnh người chơi và nghiệm thu đồ họa
Bỏ nền đặc, viền và đinh quanh thông tin ghế. Vòng/bốc, tên, số lá và tim một dòng, cao 21 px ở màn hẹp. Gom đồ họa, âm thanh, luật và đổi game vào nút tùy chỉnh. Làm dịu ánh sáng tường. Với màn rất thấp, chuyển thông báo sang bên khi có chỗ để tránh đè lá vừa đánh. Picker và kết quả vẽ bằng Canvas. Giữ HTML cho điều hướng, phòng, trợ năng và thao tác. Ảnh xem lại trong build/xao/compact844.jpg, compact360.jpg và play-out0-932x320/440.jpg.
- tools/xao_draws.py với cùng mốc đo ở 1366×768. Đỉnh lệnh WebGL lúc chia/đối chất/chờ ở Thấp 32/19/23, Vừa 33/20/24, Cao 34/21/25. Trước 344/243/320. Không tính chi phí Canvas 2D. Đỉnh tam giác khi chia 27.580 / 48.460 / 76.332. Mức Thấp giới hạn 30 fps, hai mức còn lại 60 khi diễn hoạt. Mặc định Vừa cho con trỏ thô và Cao cho thiết bị khác. Chưa tự dò GPU.
- npm test 51/51, tools/check_hub.py và tools/check_xao.py đạt, thử đổi cấu hình giữa ván, lưu sau reload. Sai số giao lá ở 1080p tối đa 0,16 px. Kiểm tra riêng khung 932×320 sau chỉnh cuối. Server thử 127.0.0.1:4173, lưu RAM. Chưa đo hiệu năng trên điện thoại thật. Video trong mốc 11 là bản trước nâng cấp bàn.

## 16 · Sửa 9 mục Ponytail Audit
- Phòng chung kiểm tra game và phiên khi rời, khóa theo trạng thái đích, giữ màn kết quả khi khách rời. SQLite ghi thời điểm lưu. Tách nhịp xử lý ván 100 ms khỏi kiểm tra ghế 1 giây.
- XẠO! ưu tiên hành động trên đồng bộ nền, bỏ phản hồi cũ, cho thử tạo hoặc vào lại phòng sau lỗi mạng. Hoạt cảnh dùng số mạng trước đối chất. README cập nhật ba game.
- Kiểm thử đạt 54/54 với npm test. Chrome đạt tools/check_xao.py (giữ phản hồi sync khi hô XẠO!), tools/check_hub.py, games/ember/smoke.py, tools/check_recovery.py. Kiểm tra riêng cả hai nút thử lại sau khi chặn mạng và khôi phục. tools/check_load.cjs trên localhost với 25 phòng, 100 kết nối, 1.350 yêu cầu cho p95 21,7 ms. Chưa đo tải production hoặc máy di động thật.

## 17 · Audit trước phát hành lần 2
- Chống cấp ghế trùng khi thử lại trong cùng trang. Heartbeat không chặn đồng bộ. SQLite ghi định kỳ trong transaction, báo 503 khi lỗi, mở lại sau lần lưu toàn bộ thành công. Tách lỗi người dùng và lỗi vận hành.
- XẠO! hòa nếu tất cả ghế còn sống cùng hết quỹ kết nối. Người kế tiếp giữ kết quả khi host rời giữa trận. Cả ba game dùng điều kiện sẵn sàng chung khi chơi lại.
- Bản sao sạch từ Git index cài được bằng npm ci --omit=dev. 59/59 test, Chrome check_hub, check_xao, check_recovery, smoke Bom Nổ đạt. Bài --mixed chạy cùng Chrome trên localhost đạt 100 kết nối, 25 phòng, 2.312 yêu cầu, p95 64,5 ms, không lỗi. Bài ngắn dùng phòng tạo sẵn. Chưa chạy 24 giờ, HTTPS/WSS thật hoặc chuyển mạng trên thiết bị thật.
