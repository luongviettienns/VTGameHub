# VTGameHub · Phòng chơi buổi tối

**Đề xuất mỹ thuật v0.2 · Chờ duyệt bố cục.** Luật nằm trong [đặc tả](../guess-who-spec.md). Xem [HUD theo lượt, tiêu chí tay và chuyển động](turn-and-motion.md), [video gập một thẻ](fold-hoa.mp4) và [kế hoạch giai đoạn 1](../guess-who-phase-1.md).

## Chọn phòng

**Đề xuất A · Bên lò sưởi.** Từ ghế này, nhìn qua bàn thấy lửa trong khoảng trống giữa hai vai. Cửa sổ xanh nằm bên phải. Cả hai nguồn sáng đều tránh trục nhìn thẳng vào người đối diện. Nỉ xanh lá giúp tách giấy màu ngà khỏi gỗ. Để lửa chuyển động ở rìa vùng nhìn, giữ khuôn mặt và chữ trên thẻ ổn định khi lửa đổi sáng.

![A. Khung bàn bốn người với lò sưởi bên trái và cửa sổ bên phải](study-a.jpg)

**B · Đêm trên phố.** Kính rộng, hai đèn thả, nỉ xanh mực và da nâu đỏ. Đường chân trời sau vai giúp nhận ra căn phòng ở tầng cao. Từ cùng vị trí máy, lưng ghế trái che lò. Chọn B nếu ưu tiên cảnh phố, khi đó cần dịch lò và kiểm tra lại độ sáng quanh tóc người đối diện.

![B. Khung bàn bốn người với cửa kính giữa phòng](study-b.jpg)

Hai ảnh là **bản dựng khối có màu bằng Blender Cycles**, cùng góc máy, cùng tư thế. Hình người, lửa và đường chân trời đều là khối thử. Bản in thẻ dùng chung chân dung với HUD bộ Phố đêm. Ảnh tĩnh không xác nhận chuyển động, khả năng xoay, giữ kín dữ liệu, chất lượng nhân vật hay FPS. Hướng đích của nhân vật ngồi quanh bàn là **bán hiện thực**, tỷ lệ và biểu cảm người thật.

## 01 · Thứ tự người chơi cần thấy

1. **Ai đang nói với ai?** Người đang hỏi hơi nghiêng về trước, người được hỏi nhìn lại. Nhãn tên mục tiêu có dấu kim cương và từ “Đích”. Khi hoàn thành, nhân vật mỉm cười, nhận huy chương rồi trở về tư thế chờ. Họ vẫn quay về phía người hỏi và nhận nút Có / Không. Trong Hardcore, khi một người bị loại, họ vẫn ngồi tại chỗ, thả lỏng vai, nhãn hiện “Đã loại”.
2. **Còn những ai trên bảng?** Mắt chuyển xuống hàng thẻ. Mặt thẻ ngà sáng, viền tối mảnh, ảnh cắt ngang ngực và tên có dấu. Nhìn gần mới thấy sợi giấy và đường dập nổi. Đừng để phản sáng đèn chạy ngang mắt hoặc tên.
3. **Đến lượt thì làm gì?** Ô hỏi và nút Đoán nằm dưới mép bàn. Khi được hỏi chỉ hiện câu hỏi và hai nút Có / Không. Đoán mở một bước xác nhận riêng có chân dung, tên, mục tiêu và cảnh báo “Nếu sai, lượt sau bạn phải hỏi.” Khi bị khóa, nút ghi “Lượt này cần hỏi”. Riêng Hardcore cảnh báo “Đoán sai, bạn bị loại ngay.”

Khi vào phòng chờ, máy nhìn thấy bàn và ghế cùng mã mời. Khi mọi người sẵn sàng, máy theo nắp hộp mở rồi dừng ở ghế của mình. Khi kết thúc, công bố bảng hạng hoặc người thắng Hardcore cùng các bí mật sau tín hiệu từ máy chủ. Cho phép bỏ qua chuyển cảnh, chơi lại hoặc về Hub.

## 02 · Hình khối và chất liệu

| Thành phần | Chỉ dẫn cho bản chi tiết |
| --- | --- |
| Phòng 5 × 5 × 3 m | Dựng đủ bốn hướng. Tường lò có đồng hồ mặt trời bằng đồng, tường bên có kệ trò chơi, tường phía cửa có móc áo. Giữ khoảng trống quanh đường viền đầu ở cả bốn ghế. Cửa kính có chiều sâu, phản xạ yếu. |
| Bàn Ø1,50 m, mặt cao 0,75 m | Gỗ óc chó, thớ chạy theo từng thanh, bo viền bắt sáng. Chân trụ để trống chân người. Một đường đồng mảnh ôm nỉ. Rãnh định vị bốn giá, tránh cắt tay áo và đáy cốc. |
| Ghế cao mặt ngồi 0,46 m | Đệm da có độ lún và chỉ may. Kiểm tra mông, gót chân, khuỷu tay và bàn tay ở tư thế ngồi, hỏi và ăn mừng. |
| Hộp 22 × 16 × 7 cm | Họa tiết sao tám cánh tự vẽ lặp trên nắp hộp, lưng giá và nút chọn. Nắp có bản lề, khay thật, nhãn theo bộ đề. Sau khi chia, đặt hộp ở khoảng trống giữa hai giá. |
| Lò 1,4 × 1,2 m | Đá mờ lệch sắc, vết bồ hóng trong vòm, ghi sắt, củi cháy xém. Lửa vàng nhạt ở lõi, cam ở rìa, than đỏ và tàn nhỏ. |

Màu khởi điểm của A, trước khi cân dưới đèn trong game

| Nỉ | Gỗ | Đồng | Giấy | Kính HUD | Ánh cửa |
| --- | --- | --- | --- | --- | --- |
| `#165546` | `#71412B` | `#DAA85D` | `#F4DBA9` | `#10231F` | `#81B6FF` |

Đồng chỉ ở chỗ tay thường chạm hoặc nơi cần dẫn mắt. Đặt chữ sáng trên nền tối, sử dụng chữ, biểu tượng và tư thế bên cạnh màu. Chọn phông hỗ trợ tiếng Việt, thử “Đoán”, “Người được hỏi”, “Đoàn thám hiểm” và tên dài trước khi duyệt. Ưu tiên phông hệ thống cho thử nghiệm đầu.

## 03 · Bảng thẻ

![Góc kiểm tra bảng 24 thẻ](study-board.jpg)

**Bộ hệ thống.** 24 thẻ, kích thước 63 × 88 × 1 mm. Bản thử đặt tâm cột cách 69 mm, trục các hàng cách 94 mm, chênh cao 52 mm. Dành 6 mm trên lý thuyết giữa chiều cao thẻ và khoảng cách trục. Cần kiểm tra bản lề, độ dày, hai thẻ lật sát nhau và mọi trạng thái của hai hàng kề trước khi khóa kích thước. Không phóng cả bộ lên 1,3 lần trên giá này vì thẻ sẽ vượt khoảng trống. Dùng góc cận và xem trước khi rê chuột hoặc chạm giữ.

| Bộ đề | Ngôn ngữ hình ảnh | Ví dụ đặc điểm hỏi được |
| --- | --- | --- |
| [Phố đêm](../decks/night.md) | Áo khoác đô thị, nền xanh tím, hắt đèn phố | Tai nghe, khuyên sao, huy hiệu nốt nhạc |
| [Đoàn thám hiểm](../decks/trail.md) | Vải dệt thô, đất nung và xanh rêu | Đèn gắn mũ, khăn chấm bi, la bàn |
| [Xưởng sáng tạo](../decks/studio.md) | Phông hình học màu phấn, áo làm việc, yếm xanh | Cọ hoặc thước trong túi, bút cài tai, vệt sơn |

Mỗi bộ có 24 chân dung minh họa gốc cùng góc nhìn và 22 câu hỏi đối chiếu. [Sổ chân dung](../decks/index.html) hiển thị hình vector nguyên bản khi soi chi tiết. Mặt in trên bàn lấy từ cùng một nguồn. Xem [tiêu chí hình và quy tắc đối chiếu](../decks/README.md).

![Góc kiểm tra Custom với bốn thẻ minh họa, không sử dụng ảnh người thật](study-custom.jpg)

**Custom.** Mỗi người gửi một ảnh và tên. Chỉ đặt đúng 2, 3 hoặc 4 thẻ, một hàng cân giữa. Có thể dùng cỡ 1,3 lần với giá riêng đủ sâu. Trên điện thoại dùng một hàng cho hai thẻ, bố cục 2 × 2 căn giữa cho ba hoặc bốn. Không hiện ô trống, không trộn bộ hệ thống. Ảnh tải lên là dữ liệu riêng của phòng. Cho người gửi tự chọn vùng cắt và xem lại trước khi xác nhận. Nhắc cả phòng “Hãy trả lời trung thực theo người thật trong ảnh.” Hai người có thể giữ cùng bí mật, kể cả chính ảnh họ gửi.

## 04 · Góc máy và HUD

**Bản thử** dùng trục Z hướng lên, máy tại (0, −1,27, 1,285) m, chúc xuống 18°, ống kính 15,7 mm trên khung ngang 36 mm. Đây là vị trí lùi để khảo sát bố cục. Máy trong game cần bám điểm mắt của rig khi ngồi. Giữ khung cho hai vai ở cạnh màn hình, kiểm tra méo mặt ở hai bên. Hai người ngồi đối diện, ba người cách nhau 120°, bốn người cách nhau 90°. Mỗi máy đổi hệ tọa độ theo ghế mình, thứ tự vòng do máy chủ giữ.

| Chế độ | Bố trí và thao tác |
| --- | --- |
| Tại ghế | Kéo hoặc vuốt để xoay ngang 360°. Khởi thử giới hạn dọc từ −65° đến +40°. Nút Về ghế đặt lại cả hướng và độ nghiêng. Tách kéo khỏi chạm để tránh lật nhầm. |
| Quanh bàn | Quỹ đạo có giới hạn cao độ và bán kính. Kiểm tra đường di chuyển bằng hình cầu va chạm với tường, ghế và cơ thể, rút ngắn quỹ đạo trước vật cản. Không di chuyển camera xuyên đầu khi đổi chế độ. |
| Lượt của tôi | Chuyển đến HUD bộ bài riêng, xem được khi hỏi. Sau câu trả lời hoặc hết 45 giây, đánh dấu gập / mở lại, cho phép đổi ý. Khi xác nhận, thu HUD, thấy tay thực hiện đúng thay đổi trên bàn 3D rồi mới sang lượt. |
| Hỏi, đoán, thắng | Chuyển 1–2 giây, bỏ qua được. Không kéo máy khỏi bảng khi người chơi đang nhập hoặc xem thẻ. Giảm chuyển động theo tùy chọn. Chỉ làm mờ hậu cảnh trong cảnh cắt. |

**Desktop.** Canvas 100dvw × 100dvh. Góc trái là bí mật cá nhân có nút ẩn. Trên giữa ≤10% chiều cao là vòng và lượt. Phải ≤22% chiều rộng là lịch sử, mặc định gập khi có bốn người. Dưới giữa ≤18% chiều cao là thao tác. Tại 1920 × 1080, các trần tương ứng là 108 px, 422 px và 194 px. Dùng ít hơn khi có thể. Khi mở lịch sử, điều chỉnh [khung chiếu của máy](https://threejs.org/docs/pages/PerspectiveCamera.html) và khoảng cách để mặt người bên phải vẫn nằm trọn trong vùng còn lại. Chiếu hộp bao mặt, thẻ và hộp bài lên màn hình để phát hiện giao với HUD trong từng khung chuyển.

**Điện thoại 390 × 844.** Giữ mặt người được hỏi trong khung, cho phép vuốt sang hai bên. Vòng thu gọn, lịch sử và bảng mở riêng, không chồng hai ngăn. Bảng 4 × 6 dùng đúng trạng thái thẻ của bàn 3D, ưu tiên vùng chạm từ 44 px. Kiểm tra cả lúc bàn phím mở, tai thỏ và vùng vuốt dưới. Fullscreen là thao tác riêng khi trình duyệt hỗ trợ.

**Bảo mật hình ảnh.** Mọi góc nhìn từ máy khác chỉ có vỏ giá kín ở cả hai mặt, dùng cùng hình học và bóng đổ bất kể chủ nhân đã lật bao nhiêu thẻ. Không gửi chỉ số thẻ qua động tác tay hoặc hướng nhìn. Khi xem bảng riêng, chỉ đồng bộ tư thế cúi nhìn chung. Không để phản chiếu cửa kính, bản đồ bóng, hình thu nhỏ hoặc nhật ký tiết lộ bí mật.

## 05 · Người thật, ánh sáng và âm thanh

- Duyệt **một người mẫu** trước. Cao khoảng 1,70 m, tỷ lệ 7–7,5 đầu. Quay bốn góc và cận mặt khi ngồi. Kiểm tra mí, hướng đồng tử, môi, năm ngón tách rời, tóc thành lọn, đường may và các khớp khi chống tay. Thử bốn dáng tóc và vai dưới dạng bóng đen. Nếu script không đạt giải phẫu, báo rõ phần hỏng và xin phép trước khi dùng bất kỳ lưới nền nào.
- Giới hạn 35.000 tam giác mỗi người, atlas thân 2048 và đầu 1024. Lưới quad có vòng cạnh đúng vùng biến dạng, xương chung kiểu Mixamo, đủ xương ngón, tối đa bốn ảnh hưởng mỗi đỉnh, IK bàn tay và chân khi bake. Kiểm tra chớp mắt, cười, buồn, ngạc nhiên và mở miệng. Đồng bộ nhìn bằng góc có giới hạn, mắt đi trước đầu. Hai nhịp thở, nhìn, nghĩ, đến lượt, hỏi, gật, lắc, lật, đoán, thắng và bị loại đều cần clip kiểm tra.
- Dùng đèn thả khuếch tán khoảng 3000 K làm nguồn chính. Cửa sổ tạo viền xanh, đèn phụ làm rõ mắt. Bake GI, AO, lightmap và môi trường bằng Cycles cho phần tĩnh. Giữ khoảng sáng cho đèn lửa động, không cộng trùng ánh hắt. Gỗ có clearcoat mỏng, nỉ và áo có sheen nhẹ. So sánh AgX với ACES ở cùng phơi sáng.
- Lửa nhiều lớp bằng TSL, than và tàn độc lập. Điều khiển màu, vị trí và cường độ đèn bằng nhiễu nhiều tần số. Đổ bóng lên đá, tường và người gần lò. Khóa phơi sáng trong lượt, giữ chữ ổn định. Bụi và phản xạ cửa kính phải nhẹ hơn vùng mặt người.
- Sau tương tác đầu, bật âm thanh không gian ở lò, ghế, nắp hộp và bản lề thẻ. Trộn riêng âm phòng, nhạc, hiệu ứng và tín hiệu lượt / thắng / thua. Có tắt toàn bộ. Thử bằng tai nghe khi xoay đủ vòng. Tự tổng hợp âm thanh bằng script. Không phát tiếng lật cá nhân cho người khác.

## 06 · Mức chất lượng và phép đo cần làm

Khởi tạo [WebGPURenderer](https://threejs.org/docs/pages/WebGPURenderer.html) qua [Canvas bất đồng bộ của R3F](https://r3f.docs.pmnd.rs/api/canvas). Cảnh chỉ chạy phía client. Kiểm thử WebGPU và ép WebGL2 riêng. Dùng [RenderPipeline](https://threejs.org/docs/pages/RenderPipeline.html) và TSL. Thử từng hiệu ứng với ảnh cùng máy, cùng thời điểm và chi phí khung hình. Kiểm tra tương thích của ContactShadows trước khi đưa vào bản chạy.

| Mức | Ngân sách hiệu ứng dự kiến |
| --- | --- |
| Low | Giữ ánh sáng bake, lửa nhiều lớp, ánh hắt và bóng cục bộ, giảm độ phân giải và tần suất cập nhật bóng. Giữ nguyên tính dễ đọc và tương tác. |
| Medium | Thêm bóng tiếp xúc, bloom nhẹ, khử răng cưa. Kiểm tra độ rõ khi lật. |
| High | Thử riêng GTAO, SSGI, SSR và TRAA. DOF chỉ ở cảnh cắt, motion blur nhẹ khi chuyển máy. Chỉ bật mặc định nếu qua so sánh ảnh và thời gian. |

Tổng các trần mô hình ở trường hợp bốn người và 96 thẻ là **319.200 tam giác**. Trong đó bàn 20k, ghế 32k, hộp 4k, thẻ 19,2k, giá 12k, phòng 80k, lò 12k và người 140k. Với 24 thẻ thật tại máy mình, tổng tương ứng là **304.800** nếu vỏ kín đã nằm trong ngân sách giá. Đây là phép cộng dự toán, không phải số đo bản dựng. Đề xuất dành 90 lệnh vẽ cho cảnh chính, 35 cho bóng và 20 cho hậu kỳ. Gộp đồ tĩnh theo vật liệu, dùng instancing cho thẻ, atlas và Meshopt/KTX2.

**Phải chứng minh trên bản chạy** dưới 350.000 tam giác, dưới 150 lệnh vẽ, tải đầu dưới 20 MB, 60 FPS laptop và 30 FPS điện thoại. Ghi cả số liệu cảnh chính và toàn khung gồm bóng, các lượt vẽ phụ. Theo dõi [thống kê renderer](https://threejs.org/docs/pages/Info.html), stats-gl và WebGPU Inspector. [Spector.js](https://spector.babylonjs.com/) dành cho WebGL2. Ghi GPU thực được chọn, trình duyệt, độ phân giải, DPR, mức chất lượng và thời gian khung hình trung vị / p95. Máy tại chỗ có Iris Xe và RTX 3050 Laptop 4 GB. Chưa đo game trên cả hai.

Kiểm tra 2 / 3 / 4 người ở 1920 × 1080, 1440 × 900 và 390 × 844. Quay 360°, chuyển góc, lửa có tiếng và kiểm tra dữ liệu từ máy thứ hai. Chấm riêng bố cục, ánh sáng, vật liệu, nhân vật, chuyển động và độ dễ đọc. Mỗi mục phải đạt ít nhất 8/10. Sau năm vòng chưa đạt thì ghi giới hạn. Không dùng ảnh dưới đây làm điểm nghiệm thu.

## 07 · Tham chiếu và tái tạo

Các liên kết sau chỉ để xem ảnh và điều kiện giấy phép. Không lấy ảnh làm texture, nền phòng hay tài sản trong repo.

- [Round Reading room lamps](https://commons.wikimedia.org/wiki/File:Round_Reading_room_lamps.jpg) của KiloCharlieLima, CC BY-SA 4.0. Xem cách các vùng sáng tách mặt bàn với nền kệ.
- [Wood-burning home fireplace](https://commons.wikimedia.org/wiki/File:Wood-burning_home_fireplace.jpg) của BogTar201213, CC BY-SA 4.0. Xem chênh sáng giữa lõi lửa, lớp than và viền đá.
- [Saigon at Blue Hour](https://commons.wikimedia.org/wiki/File:Saigon_at_Blue_Hour.jpg) của Radek Kucharski, CC BY 2.0. Xem tương quan trời xanh, các lớp nhà và điểm sáng xa.

Bốn ảnh thử do [script Blender](../../tools/art-direction/room_study.py) tạo tại chỗ. Bản in [Phố đêm](../decks/night.png) do [bộ vẽ chân dung](../../tools/decks/portrait.js) trong repo tạo. Không sử dụng tài sản bên ngoài. Chạy lại từ thư mục gốc bằng Blender 5.3.1. Các lệnh ghi lại các ảnh tương ứng trong thư mục này.

```powershell
$blender = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
foreach ($study in 'A', 'B', 'board', 'custom') {
    & $blender -b -t 10 --factory-startup --python-exit-code 1 -P tools/art-direction/room_study.py -- $study 1920 12
}
```

Đây là công cụ tiền kỳ. Mỗi tài sản sản xuất sau khi duyệt cần script riêng trong `assets/blender/`, bản .blend, GLB và bốn ảnh kiểm tra. Chưa có tài sản sản xuất được duyệt.
