# Từ HUD bộ bài đến động tác gập thẻ

[Xem đoạn thử gập thẻ Hoa](fold-hoa.mp4) · [Định hướng hình ảnh](README.md) · [Luật đã chốt](../guess-who-spec.md)

## Một lượt nhìn từ hai phía

Ví dụ bạn đang hỏi Duy. Lượt vẫn thuộc về bạn trong toàn bộ thời gian chỉnh bảng và thực hiện động tác.

| Thời điểm | Máy của bạn | Máy của Duy và các bạn khác |
| --- | --- | --- |
| Đến lượt | POV từ ghế của bạn chuyển vào HUD bộ bài riêng. Tên mục tiêu “Duy”, vòng, ô hỏi và nút Đoán. Thẻ đang ở trạng thái đã chốt. | Ở ghế của từng người. Nhìn thấy bạn hướng về Duy. Không ai được chuyển sang góc nhìn bí mật của bạn. |
| Đã hỏi | HUD cho xem, chưa cho sửa. Có thể nhìn người được hỏi. | Duy nhận câu hỏi cùng Có / Không. Nhắc sau 20 giây. |
| Nhận Có, Không hoặc hết 45 giây | Thấy nguyên câu hỏi và kết quả. Bắt đầu chọn thẻ. Hết hạn hiện “Chưa trả lời”. Không tự suy luận. | Chỉ thấy “Đang xem bài”. Không thấy con trỏ, ô được chọn hoặc bộ đếm. |
| Chọn | Bấm thẻ đang mở để đánh dấu Gập, bấm thẻ úp để đánh dấu Mở. Bấm lại hủy dấu. Chưa di chuyển thẻ 3D. | Giá đóng kín, tư thế nhìn xuống chung. |
| Xác nhận | Hiện “Gập 2 · Mở 1” nếu có thay đổi, hoặc “Giữ nguyên” khi không đổi. Máy chủ nhận toàn bộ một lần. Chờ xác nhận hợp lệ rồi mới thu HUD. | Không phát tán số lượng, ID thẻ hay tên thao tác riêng. |
| Diễn hoạt | Máy lùi vừa đủ để thấy bàn tay và bản lề. Nhìn tới thẻ, đưa tay, chạm, gập hoặc mở, rời thẻ và về tư thế nghỉ. Giữ nguyên thì không có động tác gập. | Cùng mốc đầu và cuối, một cử chỉ chung sau lưng giá kín. Giữ cùng nhịp âm công khai. |
| Chuyển lượt | Máy chủ kết thúc động tác, mở khóa lượt của Duy và đưa bạn về góc quan sát. | Chỉ máy Duy mở HUD bộ bài của Duy. |

**Nhánh Đoán** dùng hộp xác nhận riêng. Sau khi chốt, không vào bước gập thẻ. Ở chế độ mặc định, đúng thì hiện huy chương và thu HUD chủ lượt. Người hoàn thành vẫn nhận câu hỏi. Sai thì báo “Lượt sau bạn phải hỏi”. Không quay cận thẻ đã đoán trên máy người khác. Đợi máy chủ chốt cuối vòng mới phát cảnh kết quả.

**Hardcore** cảnh báo loại trực tiếp. Đúng thì kết thúc ngay. Sai thì xử lý loại, nối vòng và xét thắng. Nếu mục tiêu của bạn đổi, mở lại bảng riêng và thông báo mục tiêu mới. Không bắt người bị loại làm động tác gập.

### Thiết kế HUD

- Trên desktop, bảng cá nhân 6 cột × 4 hàng là trọng tâm **trong chế độ xem bộ bài**. Dịch máy từ mặt người xuống phía giá để đặt HUD đúng vùng bảng. Lúc quan sát trả lại khoảng trống giữa bàn. Trên điện thoại, ngăn 4 × 6 chừa vùng an toàn và cố định hàng nút. Custom chỉ có 2–4 thẻ thật.
- Tên và mã thẻ gắn với dữ liệu, không gắn với vị trí dòng/cột. Đổi 6 × 4 sang 4 × 6 hoặc xoay máy vẫn trỏ đúng bản lề. Nếu chọn trực tiếp trên thẻ 3D thì chỉ cập nhật lựa chọn trên HUD. Giữ nguyên mặt thẻ vật lý đến lúc chốt.
- Khác biệt phải đọc được khi bỏ màu. Thẻ chờ gập có mũi tên xuống và nhãn “Gập”, chờ mở có mũi tên lên và nhãn “Mở”. Không thay đổi thẻ chỉ bằng rê chuột. Nút chính nằm cố định. Trong khi chờ máy chủ, khóa xác nhận kép. Nếu yêu cầu bị từ chối, phục hồi bảng và cho sửa.

## Cách sửa cánh tay

Bản đầu xoay thân và bắp tay theo nhân vật nhưng dựng cẳng tay theo ghế. Khi xoay vai, hai phần lệch nhau. Bản sửa chuyển điểm vai về hệ tọa độ ghế và giải ngược từ cổ tay. Tay áo dùng một lưới liên tục đi qua khuỷu, bo nếp gấp thay vì ghép hai ống ở khuỷu. Cổ tay điều khiển chung lòng bàn tay và năm ngón.

Ở đoạn thử, xương cánh tay trên dài 287 mm và cẳng tay 253 mm. Điểm dẫn khuỷu nằm chếch ra ngoài và xuống dưới. Ngón trỏ đi theo mép trên của thẻ Hoa, trục xoay ở cạnh dưới. Biên dạng chuyển động tăng và giảm tốc êm. Đường rút tay cao hơn đường đưa tay để tránh thẻ Lan kế bên.

**Trong bản sản xuất**, đo chiều dài thực từ rig mỗi nhân vật. Giữ tay trái cho vùng trái, tay phải cho vùng phải, chọn tay thuận lợi ở giữa. Đưa mắt đến đích trước, đầu và vai theo sau. Hàng xa cần nghiêng thân từ hông và đưa xương đòn về trước. Giữ mông trên ghế, gót chạm sàn. Khi không với tới, đổi tư thế hoặc vị trí giá. Không kéo dài xương. Mở lại bằng động tác móc mép thẻ đã nằm xuống, nâng tới chốt rồi nhả.

## Tiêu chí loại và cách đo

Các ngưỡng dưới đây là đề xuất kỹ thuật để duyệt trên rig cuối. Đạt các ngưỡng hình học vẫn cần xem lại độ tự nhiên ở tốc độ thật.

| Hạng mục | Điều kiện đạt đề xuất | Bằng chứng |
| --- | --- | --- |
| Vai, khuỷu, cổ tay | Không có khe hở, rời tay áo, đảo khuỷu, co sập khớp. Sai lệch chiều dài mỗi xương ≤1 mm. | Vẽ trục xương trên video chính diện, ngang, từ trên và POV. Đo mọi khung. |
| Chạm đúng | Ngón trỏ chạm đúng ID. Sai số từ điểm cần chạm đến bề mặt ngón ≤2 mm trong pha tác động. Không có khung tay đi xuyên thẻ. | Ghi khoảng cách, kiểm tra giao lưới và phóng chậm điểm tiếp xúc. |
| Trục và thời điểm | Chốt dưới lệch ≤1 mm. Thẻ đứng yên đến khi tiếp xúc. Tay rời sau khi thẻ ổn định. Tiếng chốt lệch tối đa 1 khung ở 30 FPS. | Ghi khung chạm, bắt đầu xoay, chạm chốt, phát tiếng và nhả. |
| Vật cản | Không xuyên thẻ bên cạnh, các bậc giá, cốc, hộp, thân, ghế, quần áo hay bàn. Không giấu lỗi bằng đổi máy. | Kiểm tra lưới và quỹ đạo giữa khung, đặc biệt khi rút tay. |
| Tự nhiên | Mắt đi trước tay. Vai, khuỷu, cổ tay và các đốt ngón có độ trễ hợp lý. Không giật đột ngột, trượt bàn tay, gồng cứng hoặc lặp đồng loạt. | Xem 1× và 0,25×. Duyệt ≥8/10 riêng cho chuyển động. |
| Kết quả | Mỗi thẻ đã chốt di chuyển đúng một lần. Những thẻ khác bất động. HUD sau lượt khớp bảng riêng và tư thế cuối. | So sánh ID trước / sau, kể cả khi xác nhận hai lần hoặc kết nối lại. |
| Riêng tư | Hai lựa chọn khác nhau phải cho cùng lịch cử động, âm thanh công khai, bóng và dữ liệu phía người xem. | Hai máy quay đồng thời. So sánh cả chế độ orbit, gương kính và gói tin. |

**Ma trận cần chạy** gồm cả hai tay, đủ 24 vị trí, Custom 2 / 3 / 4, gập và mở, thẻ cạnh đã nằm hoặc còn đứng, chọn nhiều thẻ liền hoặc tách nhau, giữ nguyên, gián đoạn mạng, thiết bị 30 và 60 FPS. Mỗi nhân vật phải qua lại sau khi chỉnh tỷ lệ tay hoặc trang phục.

## Mốc đồng bộ đề xuất

Máy chủ giữ lượt qua các bước `action → awaitingAnswer → editingBoard → animating → nextTurn`. Mốc 45 giây chỉ kết thúc `awaitingAnswer`. Chưa đặt thêm hạn tự xác nhận. Xử lý mất kết nối theo [đặc tả](../guess-who-spec.md). Khi quay lại giữa động tác, khôi phục từ mốc đã phát và trạng thái đã chốt, không lật thêm lần nữa.

Dùng một khoảng thời gian chung cố định theo loại giá, không phụ thuộc số thẻ chọn. Xác định khoảng này bằng đo tình huống khó nhất kể cả gập và mở hỗn hợp, chia hai tay khi an toàn. Nếu hoàn thành sớm, tay trở về điểm nghỉ. Giữ nguyên dùng cùng nhịp chuyển cảnh trung tính để không lộ lựa chọn. Không nén 24 lần chạm vào một cử chỉ. Chỉ máy chủ được mở lượt mới. Bỏ qua chuyển máy không làm rút ngắn lượt của phòng.

## Phạm vi bằng chứng hiện tại

Đoạn thử Blender dài 2,4 giây với 72 khung ở 30 FPS, một tay phải và một thẻ hàng gần. Khung 28–46 là 19 khung tiếp xúc. Mẫu đầu va thẻ bên ở khung 60–62. Sau sửa, không phát hiện giao giữa lưới tay / tay áo đang chuyển động và thân 24 thẻ ở các khung lấy mẫu. Khoảng hở lớn nhất đo từ mép thẻ tới lưới tay trong pha tiếp xúc xấp xỉ **0,20 mm**. Đây là đo trên hình học thử trước modifier, không kiểm chứng chuyển động giữa hai khung, mặt in nổi, vật cản khác, toàn bộ rig hoặc đồng bộ mạng. Video không có âm thanh. Thời lượng này chỉ minh họa một lần gập.

Chạy từ gốc repo với Blender 5.3.1 và FFmpeg. Thêm số 0 sau đường dẫn đầu ra để chỉ kiểm tra hình học.

```powershell
$blender = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
$frames = Join-Path $env:TEMP 'vtgamehub-fold-study'
& $blender -b -t 12 --factory-startup --python-exit-code 1 -P tools/art-direction/room_study.py -- fold 800 2 $frames
ffmpeg -framerate 30 -start_number 1 -i "$frames/fold-%03d.jpg" -frames:v 72 -c:v libx264 -crf 17 -pix_fmt yuv420p -movflags +faststart docs/art/fold-hoa.mp4
```
