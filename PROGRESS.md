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

## 18 · Đồng bộ thời gian cinematic hai lần thua
- Dùng chung mốc thời gian trong Xao.duel cho khóa lượt, camera, HUD, tiếng tát và tiếng chạm bàn. Còn mạng 4.300 ms, bị loại 5.800 ms. Chỉ POV thua có ù tai nhẹ và chớp tối, bỏ mờ hình ở mức Thấp. Cập nhật công cụ đo âm thanh. Chờ nghiệm thu sau khi dựng xong hai góc máy.

## 19 · Dựng hình và chuyển động
- Hai hướng đánh theo mắt còn lành, cổ tay mở, tai và mũ trễ, lắc đầu và đưa tay xin tha. Tách camera người thua từ 2.290 ms. Dùng cánh tay 3D ở gần camera, quạt bài úp, cú đổ có gia tốc, nảy và chuyển về góc xem tại ghế cũ. Người thắng cúi nhìn và phủi tay. Đang kiểm tra khung hình và khoảng chạm.

## 20 · Rà khung hình trên Chrome
- Kiểm tra người thua, người thắng, người hô sai và người đánh sai. Thu nhỏ bằng chứng lá bài sau khi lật, dời thông báo xuống đáy, sửa tay áo bị cụt và kéo tay lấy đà vào khung dọc. Giữ góc xem khi hết khóa, hạ đầu xuống mép dưới và tách tay ra hai bên. Đã thêm --truth vào tools/xao_cinema.py để tái hiện cú tát ngược.

## 21 · Nghiệm thu đối chất
- Đã cập nhật GAME_DESIGN.md, kiểm tra mốc khóa 4.300 / 5.800 ms, hai kết quả đối chất, tạm dừng và phục hồi giữa cảnh. npm test 60/60. Chrome tools/check_xao.py đạt offline, online, nối lại và chuyển phòng. Đã khởi động lại localhost:4173 khi không có phòng.
- Đã xem khung 512×288, 360×800, 844×390 giảm chuyển động. Gỡ lỗi giữ khung 3D cũ khi chuyển từ hoạt cảnh sang chờ. Đỉnh draw call WebGL khi đối chất trên mẫu tools/xao_draws.py lần lượt 23 / 24 / 25 ở Thấp / Vừa / Cao.
- Video có tiếng build/xao/duel-review.mp4 (960×540, 30 fps, 15,9 giây) gồm hai POV thua rồi góc người thắng khi bị bắt sai. build/xao/truth-out1-844x390/truth-out1-844x390-60.mp4 là POV người hô sai. OfflineAudioContext đo tiếng tát tại 2.750 và 2.800 ms, tiếng chạm bàn tại 4.650,12 ms. Đây là thời gian âm thanh kết xuất, chưa đo độ trễ loa, FPS thực và trải nghiệm trên máy di động thật. File video nằm trong build, không đưa vào Git.

## 22 · Bộ ảnh HUD cho Bom Nổ và Guess Who?
- Đã xuất 25 file WebP và SVG vào `games/ember/hud` và `games/guess/hud`. Bom Nổ dùng khung đồng, đèn, kim báo, mặt lưng, 22 hình thẻ và 16 hình sự kiện. Guess Who? có bàn nỉ, khung gỗ, hồ sơ giấy và 3 bộ 24 chân dung. Sảnh chỉ tải ảnh mẫu. Chữ, dữ liệu ván, tiêu điểm và điều khiển cảm ứng vẫn do trình duyệt quản lý.
- Công cụ xuất ảnh nằm tại `tools/art-direction/bake_hud.py`. Đã thêm đường dẫn tĩnh và MIME WebP vào `games/ember/server.cjs`. Cách xuất lại ghi trong README.md. Không đổi luật hoặc dữ liệu phòng.

## 23 · Thu gọn HUD trên điện thoại và kiểm tra PC
- Bom Nổ gom các chỉ báo trên tay bài, chuyển cảnh báo lên góc trái và đặt tên ghế ngang hàng khi màn thấp. Chọn đối thủ tạm khóa rút bài, hủy chọn khôi phục thao tác. Guess Who? đặt Gửi cạnh câu hỏi và cho mở Gợi ý khi cần trên màn nhỏ. Bảng dọc trên máy tính bảng dùng hết bề ngang. XẠO! đặt lời nhắc mở vòng cạnh Đánh, chỉ vị trí cuộn tay bài và trở về đầu bộ bài sau khi chia.
- Kiểm tra `python tools/check_hud.py --capture` trên Chrome đạt 36 bố cục của ba game ở 12 kích thước từ 320×568 đến 1920×1080 và 3 trạng thái bổ sung khi chọn mục tiêu, chặn cướp và đối chất. Ở 320×568, diện tích khung bao của đầu trang, thanh lượt và khung hỏi Guess Who? giảm từ 58,4% còn 35,8% trong lượt hỏi hai người. Cả 24 chân dung nằm trong màn hình. Phép đo dùng khung giao diện, không suy ra FPS hoặc cảm giác người dùng.
- `npm test` đạt 60/60. `tools/check_hub.py`, `games/ember/smoke.py` và `tools/check_xao.py` đạt. Đã xác minh 72 ảnh đối chiếu tại `build/hud/review.html` trong thư mục build cục bộ. Có kiểm tra thao tác chạm mô phỏng, chưa đo trên thiết bị di động thật.

## 24 · Bom Nổ — xáo bài, vụ nổ và ăn mừng
- Bộ bài 3D tách đôi, nhả lá xen kẽ rồi gom lại. Máy quay giữ cả hai xấp trong khung dọc. Tạm ẩn nhãn ghế và chỉ báo chồng rút khi xáo. Các lá vẫn úp.
- Cảnh nổ dài 2,65 giây. Ngòi cháy, mắt mở to, tiếng nổ tại 400 ms trùng khung 13 của Blender, sóng xung kích và khói tản ra để lộ mặt ám muội và sao quay. Nếu ván còn tiếp tục, trả góc nhìn về bàn. Nếu đã có người thắng, cắt sang đúng ghế người thắng.
- Clip xương `VictoryTease` dài 3 giây. Người thắng ưỡn ngực, giơ hai tay vẫy ngón, lè lưỡi trêu, nháy mắt và giơ chữ V khi vương miện hạ xuống. Nút chơi lại hoạt động ngay khi hết khóa của lượt. Chế độ giảm chuyển động bỏ rung máy, chớp sáng và giấy màu, chuyển thẳng sang tư thế kết màn. Vào lại trận đã kết thúc cũng dùng tư thế cuối.
- Mẫu nhân vật và chuyển động do `tools/art-direction/build_ember_glb.py` xuất qua Blender 5.3 với đối số `-- game`. `games/ember/cinema.js` gắn đạo cụ chung vào xương đầu và dùng một InstancedMesh cho các mảnh văng hoặc giấy màu. Đã kiểm tra 4 kiểu nhân vật và 4 vị trí ghế.

## 25 · Kiểm thử và video Bom Nổ
- `npm test` đạt 60/60. `python games/ember/smoke.py` đạt cả kiểm tra xáo bài, chơi lại giữa cảnh thắng, dọn cảnh khi sang ván mới và giảm chuyển động ở 320×568. `python tools/check_hub.py` và 39 bố cục của `python tools/check_hud.py` đều đạt.
- Dựng lại bằng `python tools/ember_cinema.py --video --size 1280x720` và `python tools/ember_cinema.py --video --size 360x800 --winner 1 --style 3 --low`. Hai bản `preview.mp4` dưới `build/ember-cinema/duel-*` có 270 khung hình H.264 và âm thanh AAC, cùng dài 9 giây. `python tools/ember_cinema.py --size 320x568 --reduced --low` kiểm tra bản ít chuyển động.
- Video dùng bài đặt trước, bỏ qua thời gian đọc lá và ghi theo bước cố định 30 khung hình/giây. Kiểm thử trên Chrome với kích thước màn hình mô phỏng. Chưa đo tốc độ khung hình trên điện thoại thật.

## 26 · Đóng gói và sửa 7 mục kiểm tra trước phát hành
- Đưa cinema.js và đủ 25 tệp HUD vào Git. Khi khởi động bản production, máy chủ kiểm tra tệp rỗng hoặc thiếu. Trình duyệt vẫn có thể chơi Bom Nổ ở chế độ dự phòng nếu mạng làm mất cinema.js.
- Guess Who chờ giải mã ảnh của bộ đang chọn trước khi chơi với máy hoặc báo sẵn sàng. Đổi bộ đề xóa trạng thái sẵn sàng của cả phòng. Nếu ảnh lỗi, người chơi có thể thử lại.
- Bom Nổ gom bài úp vào InstancedMesh, chờ xáo xong mới hiện sự kiện khi chơi Gió với máy, đồng bộ cảnh thắng sau khi tab bị ngắt và giữ nút chọn mục tiêu trong màn hình máy tính bảng. Khi xáo 44 lá, lần đo trên Chrome giảm từ 887 xuống 371 lệnh vẽ ở mức cao và từ 447 xuống 189 ở mức thấp. Mô phỏng gián đoạn 12 giây đã vào thẳng tư thế kết màn, không phát lại âm thanh đã qua.

## 27 · Bản kiểm thử sạch và vận hành
- Xuất Git index ra thư mục sạch, cài bằng npm ci. Qua 62 kiểm thử Node, smoke.py, check_hub.py, check_hud.py (39 bố cục), check_xao.py, check_recovery.py, xao_draws.py và check_gallery.py. Bài tải cục bộ hỗn hợp có 25 phòng, 100 kết nối, 2.302 yêu cầu, 0 lỗi và p95 khoảng 35 ms. Chưa đo trên máy chủ Internet.
- railway.json khởi động một tiến trình Node, kiểm tra /healthz. /status theo dõi kết nối, phòng, CPU, RAM, phản hồi và lỗi khi mở tab. Đã thử mất kết nối và phục hồi trên trình duyệt, thử Origin HTTPS và ổ SQLite bằng biến môi trường Railway giả lập. Xem docs/production.md.
- Chờ Railway cho phép triển khai miễn phí. Không dùng chung ổ dữ liệu của dịch vụ khác. Khi được phép, kết nối nhánh codex/railway-free, tạo tên miền, kiểm tra lại /status và thử hai trình duyệt trên HTTPS và WSS.

## 28 · Ba mức đồ họa và kiểm tra lại
- Bom Nổ giới hạn hoạt cảnh ở 30/60/60 FPS, bàn tĩnh ở 0/15/24 FPS theo mức Thấp/Vừa/Cao. Chuẩn bị trước hiệu ứng nổ, HUD XẠO! và giảm dung lượng ảnh WebP. Sảnh giảm từ khoảng 1.592 KB xuống 274 KB trong lần đo đầu.
- Sau khi đồng bộ các thay đổi mới, npm test đạt 62/62. Lần đo lại Chrome giả lập 390×844 CPU chậm 4 lần ở mức Vừa vẫn khựng, trung bình 18 FPS khi xáo, 48 FPS khi nổ và thắng. Cần xác minh trên điện thoại thật trước khi kết luận.

## 29 · Tỷ Phú Phố Việt, bản đồ 3D
- Mở rộng từ 28 lên 64 ô theo phác thảo, một vòng có hai phần nhô lên và hai phần nhô xuống. Chia thành 8 nhóm màu. Sắp đặt mô phỏng cho bàn cờ, không theo bản đồ địa lý.
- Dựng Lăng Bác, Tháp Rùa, phố cà phê đường tàu, ruộng và ly rau má xứ Thanh, đường Trần Duy Hưng có biển xanh chữ trắng trên cột ven đường. Thêm xe bánh mì để cân đầu phố bên trái. Có tàu, thuyền đạp vịt và quân heo đội nón lá.
- Bộ 197 hình HUD, 6 biển trên mô hình, ánh sáng và bóng đổ được dựng trước. Toàn cảnh dùng 6 lệnh vẽ WebGL trong Chrome, chưa tính lớp Canvas 2D. Bản đồ có 3 mức đồ họa và hỗ trợ giảm chuyển động. Mã nguồn dựng asset nằm trong tools/typhu.

## 30 · Khám phá và kiểm thử bàn 64 ô
- Đã mở bản thử từ sảnh, /games/typhu/ và tệp HTML. Chạm địa danh để nhìn chính diện, kéo, xoay và thu phóng. Đổ hai viên xúc xắc, chọn một viên hoặc tổng, di chuyển qua ô cuối về ô đầu.
- tools/check_typhu.py chạy trên Chrome với máy chủ ở chế độ production. 19 kích thước × 4 hướng × 64 tâm ô đều nhận đúng thao tác. Đã thử sáu địa điểm, thẻ trước/sau, đóng thẻ, chọn mức đồ họa, đổ xúc xắc và quay về sảnh. Qua 62 kiểm thử Node, check_hub.py và 39 bố cục trong check_hud.py của các game đã có. Chưa đo trên điện thoại thật.
- Phạm vi hiện tại là bản đồ chơi thử một người. Chưa làm giao dịch, tiền thuê, thắng thua hay phòng nhiều người. Xem games/typhu/README.md để dựng lại bản đồ và chạy kiểm thử.

## 31 · Khóa xúc xắc và chơi chuyền lượt Tỷ Phú Phố Việt
- Chọn màu trước khi sinh hai kết quả. Cả Đi thử và bàn 2–4 người đều tự đi sau khi tung. Chế độ chơi chung một máy có mua đất, xây nhà, tiền thuê, thanh lý, luân phiên người đi đầu và xếp hạng. HUD dùng sprite dựng sẵn.
- games/typhu/rules.js dùng chung cách tính với tools/typhu/balance.cjs. Đã đối chiếu 27 kịch bản, mỗi kịch bản 100.000 ván với seed 5738921. Bàn RBYF đạt 21,22% / 19,42% / 20,99% / 38,38%. Kết quả chỉ áp dụng cho mô hình chiến thuật đã nêu trong games/typhu/README.md.
- npm test đạt 68/68. tools/check_typhu.py kiểm tra 76 góc nhìn và chơi hết ván 2, 3, 4 người trên Chrome. Chưa có phòng online, thẻ, nhân vật riêng, Chiếu Hoa hay các hiệu ứng địa danh ngoài ô 01, 31, 43.

## 32 · Nhân vật, thẻ và địa danh
- Đã thêm lượt chọn tướng không trùng, 4 kỹ năng, 6 thẻ, giới hạn tấn công, bán kính mục tiêu và di chuyển theo từng ô trong games/typhu/game.js. Nam châm chọn đất hợp lệ gần nhất. Bảy ô sự kiện dùng thay đổi ±1 vàng.
- Đã thêm kiểm thử lượt, khiên, đảo chiều, thẻ và dịch chuyển. Phần chọn trên màn hình và phòng online sẽ nối sau khi hoàn thành Chiếu Hoa và mô hình nhân vật.

## 33 · Chiếu Hoa
- Đã làm ô 14 duy nhất, nghỉ một vòng trọn vẹn, khóa lựa chọn kín, đối ứng +3, hoàn tiền chờ, hé một viên, rút/giữ và chia thưởng bằng số nguyên. Trạng thái gửi từng ghế chỉ chứa thông tin đã mở.
- Node qua 15/15 bài của Tỷ Phú, gồm cả ván tự chạy hết giờ sau khi tuần tự hóa. Chưa kiểm tra qua mạng ở giai đoạn này.

## 34 · Bộ tượng 3D
- Dựng tay bốn tượng trong tools/typhu/heroes.cjs. Boy Phố đi xe độ có vành nan, đèn và dép tổ ong. Khô Gà có tai nghe mèo, mic và gói đồ ăn. Cướp 36 có mặt nạ, đồng xu và túi số 36. Shark Water mặc vest, cầm cặp.
- Đã tính ánh sáng, xuất city.js và kiểm tra 4 chân dung bằng Chrome. Mỗi tượng gồm 10.852–23.308 tam giác, một mesh. tools/typhu/portraits.py kết xuất lại chân dung từ cùng mô hình.

## 35 · Máy chủ phòng chung
- Thêm typhu vào sảnh, HTTP, WebSocket, đồng hồ tự chuyển lượt và phục hồi thời hạn sau khi mở lại dữ liệu SQLite. Lựa chọn kín ghi riêng, không phát tín hiệu cho cả phòng trước khi chốt.
- Đã kiểm thử qua shared/rooms.cjs với hai ghế, từ Bom Nổ vào Tỷ Phú và sang XẠO! giữ mã, kiểm tra gửi lặp, sai lượt và ẩn bài. Chưa mở qua hai trình duyệt ở giai đoạn này.

## 36 · Tạo hình Khô Gà theo ba ảnh tham khảo
- Thay mẫu cũ bằng tóc đen vuốt cao, đầu tạo từ mặt cắt riêng, ánh mắt lệch, nốt ruồi, áo ba lỗ đen và quần trắng. Hạ tai nghe xuống cổ, giữ đũa và gói khô gà. Đã xem ảnh kết xuất, sửa mí và chân mày rồi dựng lại mô hình và chân dung.

## 37 · HUD, chơi tại chỗ và trực tuyến
- Tạo atlas extras.webp với chân dung, thẻ, bát úp, xúc xắc và các nút. HUD ghép sprite trên canvas. Trên máy chung có màn chuyền máy khi đặt và rút kín. Phòng online tự đồng bộ khi người khác đi.
- 78/78 kiểm thử Node đạt. tools/check_typhu.py qua 76 góc nhìn, ván chung máy 2, 3, 4 người. tools/typhu/online.py đã chạy hai phiên Chrome độc lập, vào từ Hub, chọn tướng, tải lại, xác nhận chỉ thấy thẻ của mình, đi và đổi sang XẠO! giữ mã. Đã xem ảnh Chiếu Hoa, tăng, hé bát và kết quả trên khổ điện thoại giả lập.

## 38 · Xem cận cảnh 3D và thời gian Chiếu Hoa
- Chạm ví của một ghế để xem mô hình, kéo xoay và đổi nhân vật bằng hai mũi tên. Màn này dùng lại bộ đệm hình học sẵn có và dừng vẽ bản đồ. Đã xem Khô Gà ở màn dọc 446 × 690 và ngang 720 × 375.
- Tách hoạt cảnh đến ô khỏi 8 giây đặt cửa online. Kiểm thử xác nhận đi 12 ô vẫn còn đủ 8 giây. Bộ kiểm thử Tỷ Phú hiện qua 17 bài.

## 39 · Kiểm thử toàn ván và phục hồi
- npm test đạt 80/80. Thêm kiểm thử đóng và mở lại SQLite khi đã có phiếu kín, còn đúng thời gian, không lộ lựa chọn và chỉ cộng tiền một lần. tools/check_hub.py qua các luồng phòng cũ.
- tools/check_typhu.py chạy cấu hình production, đạt 76 góc nhìn, các ván cùng máy 2–4 người, thao tác cả bốn kỹ năng, Hóa gà, Chiếu Hoa, xoay tượng và hai phiên online. Đo được 6 draw call cho bản đồ và 2 ở chế độ xem tượng.
- Đã chạy hai ván bằng tools/typhu/online.py --full với bốn phiên Chrome riêng. Mỗi ván đủ 48 lượt, có một lần Chiếu Hoa, cả bốn ví cuối khớp nhau trên bốn máy khách, chuyển sang XẠO! giữ mã. Đã cập nhật hướng dẫn và khởi động lại máy chủ local cổng 4173 với SQLite.
- Chưa thử trên điện thoại vật lý hoặc mạng Internet thực. Chưa đo lại tỷ lệ thắng khi bật đầy đủ thẻ, nhân vật và Chiếu Hoa.

## 40 · Xúc xắc 3D
- Thêm khay nỉ, vân sen, khảm vàng và ba loại xúc xắc bo cạnh. Góc xoay cuối phụ thuộc vào kết quả đã khóa. Hai nhịp nảy thấp dần, bóng tiếp xúc theo độ cao. Đã kiểm tra khung hình đang nảy và khi dừng trên Chrome.
- Tách dữ liệu đã hiển thị của lượt trước khỏi dữ liệu mới cả trên máy chung. Giữ tiền, quyền sở hữu và bẫy trên bàn đến khi quân đến ô. Loại bỏ đổi mặt giả theo chỉ số thời gian âm. Mức giảm chuyển động vẫn bỏ qua hoạt cảnh.

## 41 · Chiếu Hoa 3D
- Thay bát và ba viên minh họa bằng đĩa sứ, bát úp hoa sen men lam, bóng tiếp xúc và xúc xắc 3D. Camera theo từng giai đoạn lắc, hé và mở. Vàng bay theo phần cược hiển thị công khai và tiền lãi. Chỉ dựng mặt xúc xắc đã công bố.
- Đã kiểm tra hình ảnh ở 390 × 770, 358 × 570 và 640 × 320. Đã căn lại mép bát để che hai viên cho đến khi mở. Phần lắc trước khi nhận cược online dài thêm 780 ms, giữ nguyên thời gian chọn cửa, tăng và rút. Chưa chạy lại kiểm thử toàn ván ở giai đoạn này.

## 42 · Hiệu ứng thẻ và đất
- Thêm hình động cho 6 thẻ theo mục tiêu đã được xác nhận, bao gồm nổ phá mái, đổi chỗ hai người, nam châm kéo người và khiên chặn. Mua đất có tiền bay từ ví, cờ cắm xuống đúng ô. Xây nhà dựng tường rồi đặt mái.
- Đã xem lại các nhịp va chạm ở 380 × 632, giảm khói che mục tiêu và đưa khói xuống dưới lớp nhà. npm test đạt 80/80. Chưa xác nhận mọi hoạt cảnh trong phòng 4 người ở giai đoạn này.

## 43 · Lễ chiến thắng
- Tượng người thắng xoay vào sân khấu, nhún trên bục, nhận vương miện giữa hai dải pháo giấy. Đồng hạng có nhiều tượng kèm số ghế. Dùng lại mô hình đã nạp.
- Đã xem khung dọc 375 × 686 và ngang 640 × 320. tools/check_typhu.py chạy qua 76 góc bản đồ, các ván 2–4 người, chuyển phòng và chơi bằng tệp HTML. Cần kiểm tra thêm từng mặt xúc xắc và từng mức đồ họa khi bật hoạt cảnh.

## 44 · Ba mức đồ họa và kiểm thử cinematic
- Tái sử dụng renderer và vật liệu, nạp trước khi chọn tướng hoặc xúc xắc. Không vẽ bản đồ phía sau cảnh 3D toàn màn hình. Khi chỉ có hiệu ứng HUD, giới hạn nhịp vẽ lại bản đồ theo mức đồ họa. Đã sửa nút Chơi lại bị cắt ở khổ gần vuông.
- tools/typhu/check_cinema.py kiểm tra 6 mặt, xúc xắc thường, ví trước khi đến ô, 6 hiệu ứng thẻ, tương tác ở 8 khổ màn hình và 3 mức đồ họa. Đo trên Chrome, tung đôi 4 draw call với 1.426 / 3.410 / 6.370 tam giác, hé bát 4 draw call với 3.314 / 6.386 / 10.466 tam giác, mở cả ba viên 5 draw call. Chưa đo FPS trên điện thoại vật lý.
- npm test 80/80. tools/check_typhu.py qua 76 góc nhìn và hai máy khách. tools/typhu/online.py --full đã hoàn tất 48 lượt với bốn phiên Chrome, Chiếu Hoa ở lượt 5, các ví cuối trùng khớp. Kiểm tra trực tiếp cổng 4173 với chuyển động bật, bốn người cùng máy đặt kín, tăng, hé bát, quyết toán và sang lượt sau thành công.
- Xuất build/typhu/pho-viet-cinema.mp4 từ kịch bản trong game, 540 × 960, 600 khung hình, 30 fps, 20 giây không âm thanh. Máy chủ local đang chạy, chưa triển khai công khai.

## 45 · Tỷ Phú — cân bằng và lịch sử công khai
- Bổ sung 32 hành động gần nhất, thay đổi vàng và thống kê từng ghế. Chỉ ghi Chiếu Hoa khi đã công bố kết quả.
- Chỉnh Bốc đầu, Donate, thưởng đỏ/vàng bàn 3–4. npm test không lỗi. Chạy full_balance.cjs 10000 86420, mỗi kịch bản 10.000 ván có kỹ năng, thẻ và Chiếu Hoa. Bốn ghế linh hoạt đạt 24,01 / 25,88 / 24,55 / 25,57% theo thứ tự nhân vật. Đỏ / xanh / vàng / linh hoạt đạt 24,85 / 24,55 / 21,98 / 28,62%. Đây là mô phỏng theo chiến thuật cố định.

## 46 · Sổ tay, ví và danh tính
- Dựng lại extras.webp từ paint.py. Avatar Hub, tên rút gọn, ví theo màu ghế, tên người thắng, sổ tay luật theo số ghế, tài sản, danh hiệu và lịch sử đều trên canvas. Đổi vị trí nút xoay vào sổ khi đang chơi.
- Kiểm tra Chrome 360×640 với bốn tên dài ngắn khác nhau. Đã sửa lỗi khởi tạo luật trước trạng thái và hàm vẽ số dư. Ảnh kiểm tra trong build/typhu/onlineNow.jpg và guideNow.jpg.

## 47 · Chuyển động và âm thanh
- Bốn dáng di chuyển và hiệu ứng kỹ năng, khóa theo tùy chọn giảm chuyển động. Dùng mốc tung của máy chủ để bỏ qua phần đã trôi qua khi nhận chậm. Web Audio tạo âm theo hành động, có tắt tiếng lưu tại máy.
- check_cinema.py đạt cả ba mức, kiểm tra mặt xúc xắc, thẻ, nút bấm và chuyển cảnh. Chưa đánh giá chất âm qua loa điện thoại.

## 48 · Phòng chung và khôi phục kết nối
- Chuyển quyền chủ phòng khi chủ rời Tỷ Phú giữa ván, giữ chỉ số ghế đến khi về sảnh. Đồng bộ lại mốc di chuyển sau khi tải bản lưu. Kiểm tra sáu lần chuyển game, thao tác lặp/cũ và không lộ cược qua lịch sử.
- Chrome bốn phiên rớt kết nối trong lúc tung, kết nối lại đủ lịch sử và đúng bài riêng. Chạy đủ 48 lượt qua hai Chiếu Hoa, số dư cuối đồng nhất và sang XẠO! cùng mã. check_typhu.py đạt 64 ô ở 76 góc nhìn, hai phiên online và bản mở trực tiếp.

## 49 · Nghiệm thu trên Chrome
- Nhật ký ghi cả đất và nhà thay đổi khi mua, xây, phá hoặc bán trả tô. Bù nửa thời gian khứ hồi cho đồng hồ và hoạt cảnh. README cập nhật cách chơi và các lệnh thử.
- 84/84 kiểm thử Node đạt. Chạy lại 40.000 ván mô phỏng, check_hub.py, check_typhu.py, check_cinema.py, check_table.py và online.py --full đều đạt. Thử ngắt mạng chỉ cho phép lỗi HTTP mất kết nối dự kiến của đúng phiên và API trong lúc bị ngắt.
- Thử sổ tay và âm thanh ở 320×568, 568×320, 390×844, 1280×720. Đo Chrome máy tính ở 390×844 khi tung và đi 12 ô, ba mức đạt khoảng 30/60/60 FPS, 6 draw call ở khung bàn cuối. Sau 4 rồi thêm 20 chu kỳ dựng bàn và kết thúc, 13 geometry, 2 texture, JS heap sau thu gom khoảng 5,22 → 5,23 MiB. Đã thử nhận trạng thái muộn 4,7 giây.
- ADB không thấy điện thoại. Chưa đo FPS, RAM, nhiệt hay nghe loa trên máy thật. Máy chủ thử cục bộ đã khởi động lại tại http://127.0.0.1:4173. Không thêm bot offline.

## 50 · Góc nhìn chính diện và điện thoại ngang
- Cố định góc camera như ảnh tham khảo cả khi đổi hướng thiết bị, xem ô và trở về toàn cảnh. Bỏ nút xoay bàn và phím R. Vẫn kéo, thu phóng và xoay tượng trong màn xem nhân vật.
- Dựng biển gợi ý xoay ngang bằng asset canvas trên điện thoại dọc. Tự ẩn khi xoay ngang, không chặn lượt online.
- check_typhu.py đạt 64 ô ở 19 kích thước, hai phiên online, tải lại và đổi game. check_table.py đạt cả ba mức đồ họa. Kiểm tra hình ảnh trên Chrome mô phỏng 360×740 và 740×360.

## 51 · Sửa review 2–5, phòng và nhật ký
- Tính lại ghế chủ khi trả kết quả về sảnh. Sổ tay dùng số ghế hiện tại trong sảnh (tối thiểu hai), sau khi bắt đầu dùng số người của ván.
- Tách hành động gốc và ghế dùng Khiên. Ghi từng nhà, đất thu hồi khi rời ván và hiển thị tổng trong sổ.
- Bổ sung kiểm thử chủ kế nhiệm, Khiên chặn thẻ/kỹ năng và thu hồi tài sản. npm test đạt 87/87.

## 52 · Sửa review 1 và 6, vùng chạm của bàn online
- Camera và HUD dùng chung kích thước thực của hàng ví, chừa khoảng cho nút phòng, đồng hồ và nút chức năng. Ví 4 ghế vừa một hàng ở 568×320 khi không có tai thỏ. Khi phải xuống hàng, camera dành thêm chiều cao.
- Thêm kiểm tra tâm từng ô hợp lệ khi bay, xây, đặt chuối, ném Bom và chốt đất ở 7 kích thước trong phòng 4 phiên Chrome. Dựng trạng thái tạm trên trình duyệt phòng thật trước ván để kiểm tra thao tác, không ghi vào máy chủ. Đọc trực tiếp nội dung canvas để đối chiếu luật sảnh 2/3/4 người.
- check_typhu.py đạt 19 kích thước, check_table.py đạt cả ba mức. Ảnh kiểm tra 568×320 ở build/typhu/hudCheck.jpg.

- Chạy lại sau khi thu gọn hàng ví ở 568×320. Tất cả ô hợp lệ đạt kiểm tra ở 5 thao tác × 7 kích thước, ván online 48 lượt đồng nhất số dư, mất mạng và chuyển game thành công. Máy chủ local đã nạp bản sửa.

## 53 · Mèo Nổ
- HUD tại chồng bỏ dùng minh họa lá công khai cuối lượt trước, không lưu lựa chọn riêng. Nếu chỉ rút thì ẩn. Thêm 1 Gỡ Bom vào chồng 29/37/45 lá, giữ nguyên bài tay ban đầu.
- Mô phỏng 5.000 ván mỗi cỡ 2/3/4 với 0/1/2 lá thêm. Bàn 4 trung bình 94,42/100,11/105,38 thao tác. Chọn 1 để giữ nhịp. 29 kiểm thử luật và smoke.py Chrome đạt.

## 54 · XẠO! chọn ghế
- Chọn ghế trống, đề nghị đổi ghế, đồng ý hoặc từ chối tại sảnh. Chốt thứ tự các ghế có người khi chia bài. Chỉ số phiên không đổi, chủ phòng và dữ liệu riêng vẫn thuộc người ban đầu.
- Kiểm tra phòng 3 người và Chrome 2 người, khóa ghế từ lúc chia, kết nối lại, đối chất và chuyển game. npm test 89/89, check_xao.py đạt.

## 55 · Lối vào Tỷ Phú
- Menu trực tiếp trên canvas, dùng asset và bàn phím mã 0–9/A–F, hỗ trợ nhập từ bàn phím và dán. Tạo, vào phòng, chơi chuyền máy, luật và khám phá. Phiên từ Hub đi thẳng vào phòng, file offline vẫn vào bản đồ.
- check_typhu.py đạt với hai phiên tạo và nhập mã trực tiếp, tải lại, bảo mật tay, chuyển game và 19 kích thước.

## 56 · Bốn tượng và quyền sở hữu
- Hiện cả 2–4 model 3D với đế theo màu ghế, xếp lệch khi trùng ô. Thấp tắt nhịp chờ, Vừa có nhịp chờ nhẹ, Cao có phản ứng. Camera giữ chính diện.
- Bổ sung cờ đánh số, nhà và viền màu, hiệu ứng nhận đất/dựng nhà, bảng tên và số ô. Chạm đất khi không chọn mục tiêu để xem chủ. Kiểm tra 48 lượt 4 người, 5 thao tác × 7 kích thước, ba mức cinematic, 19 kích thước bản đồ. Chrome 390×844 đo 30/60/60 FPS với 9 lượt vẽ ở khung cuối, 13 geometry/2 texture sau 20 chu kỳ.
- Thu gọn sảnh chọn ghế XẠO! ở điện thoại ngang để nút bắt đầu không phải cuộn. Đã kiểm tra ảnh ở 640×360 và 390×844.

## 57 · Kiểm thử tích hợp
- 89/89 kiểm thử Node, check_hub.py và 39 bố cục check_hud.py đạt. Chạy thêm 4 trình duyệt XẠO!, đổi ghế 1 và 2, xác nhận 52 lá riêng biệt và đúng lượt sau khi mở. Chỉnh khoảng cách bảng tên khi xây nhà để không che mái, kiểm tra ở 740×360.
- Server local đã dùng bản mới. Chưa đo trên thiết bị di động vật lý.

## 58 · Giới hạn nhà trong ô đất
- Kích thước nền, cờ và nhà theo chiều cao ô sau khi chiếu lên màn hình. Thu nhỏ dấu nhà khi có quân đứng cùng ô. Tường, mái và bụi xây dựng được giới hạn trong ô, thông báo chuyển xuống hàng trạng thái.
- check_typhu.py đạt 19 kích thước. check_cinema.py so sánh ảnh ngoài ô ở 7 thời điểm, có và không có quân, trên 568×320, 390×844, 1366×768 có phóng to. Chạy 3 lần liên tiếp đạt sau khi đợi trình duyệt hoàn tất resize. Ảnh xem thử trong build/typhu/houseFit.jpg và houseFitClose.jpg.

## 59 · Mèo Nổ — Giữ Bom và Giao Dịch Ngầm
- Bom được giữ thành lá thật trong tay. Hỗ trợ cướp, chuyển tay, góp bài, gỡ chủ động, xử lý hai bom và thu hồi quả giữ lâu nhất. Cửa sắt chặn được đổi bài. Hai người khóa lá riêng, chỉ đổi sau khi đủ hai lựa chọn.
- Chồng rút 2/3/4 người có 29/40/51 lá, gồm 2/3/4 bom, 1/1/2 Gỡ Bom bổ sung, 1/2/2 Giữ Bom và 1/2/3 Giao Dịch Ngầm.
- 32 kiểm thử luật đạt, gồm mô phỏng 1.500 ván và so sánh dữ liệu ba góc nhìn. Tiếp theo là đồng hồ phòng, giao diện và hoạt họa.

## 60 · Đồng bộ phòng và thao tác đổi úp
- Phòng dùng chung một mốc 10 giây. Lựa chọn đầu không tăng phiên bản, không gia hạn và được lưu cho người chọn. Hết giờ tự bù một hoặc cả hai lá. Chuyển phòng cũ từ cờ giữ bom sang lá bài khi khôi phục.
- Đã nối chọn mục tiêu, chặn, khóa lá trên tay, bot và hướng dẫn. Bỏ huy hiệu giữ bom trên ghế, hiển thị trần nguy cơ khi chưa biết lá đầu.
- Kiểm thử API phòng với đồng hồ giả đạt cả hai tình huống hết giờ. Tiếp theo là minh họa và hoạt họa.

## 61 · Minh họa và hoạt họa chuyển bài kín
- Vẽ hai mèo đeo mặt nạ trao phong thư, in cùng bộ 23 lá và 16 sự kiện. Bản mở trực tiếp bằng file dùng hình gốc cho WebGL để tránh ô đen do trình duyệt chặn ảnh cục bộ.
- Hai lưng bài bay từ ghế, giao nhau, tách ra và chỉ lật mặt cho bên nhận. Có tiếng lướt, chạm, dây cháy và rung riêng khi nhận bom. Giảm hạt ở mức Vừa, bỏ hạt ở mức Thấp và giảm chuyển động theo cài đặt hệ thống.
- Xem thử trên Chrome 390×844 và 812×375. Sau khi sửa WebGL đã kiểm tra lại hình trên mặt bàn và xác nhận người xem nhận 0 mặt bài. Tiếp theo kiểm tra hồi quy.

## 62 · Kiểm tra hồi quy Mèo Nổ
- Bổ sung động tác úp lá đã khóa, lật Giữ Bom về tay và cảnh báo riêng khi tự gỡ quả thứ hai. Khi bị Mù và gỡ được bom đang giữ, các ghế khác không nhận thông tin thao tác riêng. Cập nhật luật và bảng bài trong README.
- npm test đạt 97/97. Smoke Chrome offline và LAN đạt. check_hud.py đạt 39 bố cục. Thử phòng 3 trình duyệt với bài định trước, một ghế tải lại khi đang khóa lá, xác nhận giữ lựa chọn và số mặt bài nhận về lần lượt là 1, 1, 0.
- balance.cjs chạy 20.000 ván mỗi cỡ bàn. Tỷ lệ thắng theo ghế của bot cùng chiến thuật nằm trong khoảng 49,98–50,02% (2 ghế), 32,73–33,77% (3 ghế), 24,44–25,33% (4 ghế). Chưa thử thiết bị di động thật.
- Máy chủ cục bộ http://127.0.0.1:4173/games/ember/ trả HTTP 200 với luật và hình mới. Chưa triển khai lên Internet.

## 63 · Mèo Nổ — HUD lá vừa đánh và góc nhìn ba người
- Bỏ khung giải thích khi rê chuột. Giữ mô tả trên lá và phần chi tiết khi chạm. Ô nhỏ bên phải hiển thị hình, tên lá và người vừa đánh ngay trong lượt, giữ nguyên qua lượt chỉ rút và các thao tác kín.
- Màn hình dọc có gợi ý xoay ngang ở trang vào game và sảnh phòng. Bàn ba người xoay hai ghế, nhân vật và điểm neo về phía đối diện theo tỷ lệ màn hình. Tận dụng hai nhóm vật liệu của phòng, không tăng số lượt vẽ ghế.
- Đạt 97/97 kiểm thử Node, smoke Chrome offline/LAN và 39 bố cục HUD. Đã kiểm tra vùng hiển thị lá gần nhất ở 63 tổ hợp số ghế và kích thước. Xác nhận trên máy chủ local khi đánh Quay gót. Ảnh build/ember-three-landscape.png. Chưa đo trên điện thoại thật.

## 64 · Mèo Nổ — Mặt lá thu nhỏ
- HUD bên phải dùng toàn bộ mặt lá công khai kèm tên người đánh. Tên dài xuống dòng. Chạm để xem lớn. Không có hộp giải thích khi rê chuột.
- Kiểm tra đủ 23 loại thẻ ở 4 kích thước, 63 tổ hợp ghế và màn hình, 39 bố cục HUD, 97 kiểm thử Node và smoke Chrome offline/LAN. Ảnh build/ember-recap.png.
