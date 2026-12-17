# VTGameHub · Kế hoạch giai đoạn 1

**Mục tiêu nghiệm thu** là chạy trọn một ván thật qua mạng trên 2, 3 và 4 máy khách độc lập, kể cả đồng hạng, bắt buộc hỏi sau khi sai, nối vòng trong Hardcore, hết thời gian và kết nối lại. [Đặc tả luật](guess-who-spec.md) là nguồn chuẩn. [Định hướng mỹ thuật](art/README.md) và [trình tự xác nhận, chuyển động, chuyển lượt](art/turn-and-motion.md) mô tả hình ảnh và cách ghép sự kiện. Đây là kế hoạch, chưa có mã chạy hoặc kết quả kiểm thử mạng.

## 1. Trình tự triển khai

| Bước | Đầu ra | Điều kiện chuyển bước |
| --- | --- | --- |
| 1. Khởi tạo | Workspace TypeScript, lockfile, client Next.js App Router + Tailwind, server Node.js + Socket.IO lưu phòng trong bộ nhớ, shared cho kiểu dữ liệu công khai, sự kiện và bộ đề. Ghim phiên bản sau khi kiểm tra tương thích. | Từ bản cài sạch, chạy được build, kiểm tra kiểu và Vitest. Không đưa mô hình trạng thái riêng của server vào client. |
| 2. Luật thuần | Hàm chuyển trạng thái xác định, nguồn ngẫu nhiên và đồng hồ có thể điều khiển khi test. Xếp ghế, chia độc lập, lượt đầu ngẫu nhiên, hỏi, trả lời, đoán, chốt hạng cuối vòng, tính điểm chuỗi và loại trong Hardcore. | Test phủ mọi vị trí trong vòng 2–4 người, gồm vòng quay qua ghế đầu và trường hợp nhiều người cùng bí mật. |
| 3. Mạng | Lệnh có mã chống lặp, phiên bản ván, số lượt và xác nhận. Máy chủ xác định người gửi, kiểm tra vai trò, trạng thái và dữ liệu. Tách bản tin chung và riêng trước khi tuần tự hóa. | Hai lệnh đến sát nhau chỉ tạo một chuyển đổi. Một máy sửa giao diện hoặc gửi lại gói cũ không thể hành động thay máy khác. |
| 4. Luồng vào phòng | Hub lưu biệt danh, chọn game, tạo hoặc nhập mã 4–6 ký tự, link mời, giới hạn 2–4 ghế, Ready, ba bộ đề và Custom. | Người thật có thể vào từ link. Thiếu ảnh, tên hoặc trạng thái sẵn sàng thì Custom chưa thể bắt đầu. Từ chối ảnh không hợp lệ trước khi chia thẻ. |
| 5. Ván đấu | Bảng cá nhân dùng chung trạng thái cho desktop và mobile, lịch sử, xác nhận đoán, báo đổi mục tiêu, bộ đếm 20/45/60 giây, màn kết quả và chơi lại. | Điều khiển hoạt động bằng dữ liệu thật. Mất kết nối, tải lại và chơi lại không làm lộ hoặc dùng nhầm dữ liệu ván cũ. |
| 6. Đối soát | Vitest cho luật, test tích hợp Socket.IO và Playwright nhiều ngữ cảnh trình duyệt. Ghi lại chuỗi sự kiện đã ẩn thông tin nhạy cảm, ảnh trạng thái, cấu hình và kết quả. | Tất cả tình huống ở mục 4 đạt. Báo riêng phần chưa kiểm tra. |

## 2. Ai nhận dữ liệu nào?

| Phạm vi | Nội dung |
| --- | --- |
| Máy chủ | Toàn bộ bảng phân công bí mật, bảng lật từng người, hạn giờ, phiên giữ ghế, thứ tự ghế, mục tiêu, lượt đã dùng trong vòng, cờ bắt buộc hỏi, vòng hoàn thành, số lần sai và điểm theo mã ván. Mã phòng không phải bằng chứng sở hữu ghế. |
| Cả phòng trong ván | Ảnh và tên ứng viên trong bộ chung, vị trí ghế, tên người chơi, mục tiêu, lượt, câu hỏi và câu trả lời, tình trạng kết nối, chế độ, vòng, người hoàn thành hoặc bị loại, hướng nhìn đã giới hạn. Không phát mã thẻ đã đoán kể cả khi đúng. |
| Riêng từng người | Chính xác một bí mật của mình và bảng lật của mình. Sự kiện lật chỉ trả về chủ bảng. Ở máy khác, giá là vỏ kín cố định. |
| Cả phòng khi kết thúc | Bảng hạng, điểm chuỗi nếu có hoặc người thắng Hardcore và toàn bộ phân công bí mật. Không cần phát bảng lật cá nhân. Chơi lại sinh mã ván mới, hủy mọi hạn giờ và quyền nhận dữ liệu cũ. |

Ảnh ứng viên là dữ liệu chung trong phòng. **Liên kết giữa một ghế và bí mật được chia** mới là thông tin cần giấu. Để kiểm tra cả trường hợp trùng bí mật, so sánh nội dung gói tin của C giữa hai ván chỉ đổi bí mật hoặc bảng lật của B trong khi giữ nguyên phần công khai. Không kiểm tra bằng cách cấm tên nhân vật xuất hiện trong bộ đề.

Lệnh đề xuất gồm `room:create`, `room:join`, `player:ready`, `match:start`, `turn:ask`, `turn:answer`, `turn:guess`, `board:commit`, `seat:resume`, `match:replay`. Gửi **một** `board:commit` kèm trạng thái đích, mã mục tiêu, phiên bản bảng và mã lệnh để thử lại không lật ngược. Không phát từng lần chọn. Phân luồng trả về qua `room:public`, `player:private` và `match:ended`. Chỉ dữ liệu nhìn được phép mất vài gói. Các thao tác lượt cần xác nhận và chống lặp theo người, ván và mã lệnh.

Không phụ thuộc riêng vào việc socket tự khôi phục. Theo [bảo đảm chuyển phát](https://socket.io/docs/v4/delivery-guarantees/) và [khôi phục kết nối](https://socket.io/docs/v4/connection-state-recovery/) của Socket.IO, cần đường đồng bộ lại khi mất sự kiện. Khi xác minh đúng phiên giữ ghế, gửi ảnh chụp trạng thái công khai hiện tại cùng bản riêng của đúng người đó. Vô hiệu hóa kết nối giữ ghế cũ. Việc khởi động lại tiến trình sẽ mất phòng trong cấu hình lưu bộ nhớ này.

Với Custom, kiểm tra chữ ký tệp, giải mã thật, chặn quá dung lượng và quá số điểm ảnh, chuẩn hóa chiều ảnh, thu nhỏ, mã hóa lại và xóa siêu dữ liệu. Chỉ cấp quyền đọc trong phòng. Xóa dữ liệu khi giải tán phòng. Đề xuất ban đầu là JPEG, PNG, WebP tĩnh, tối đa 5 MB và 16 triệu điểm ảnh đầu vào, cạnh dài sau xử lý tối đa 1024 px. Các con số này là lựa chọn kỹ thuật cần thử với ảnh điện thoại.

## 3. Vòng và đồng hồ

- Khi A hỏi B, máy chủ ghi thời điểm nhận câu, nhắc ở giây 20 và ghi **Chưa trả lời** ở giây 45. Chỉ chấp nhận câu trả lời của B cho đúng câu còn mở. Cả ba kết quả vào bước chọn thẻ riêng của A. Đồng hồ 45 giây dừng tại đây.
- Máy chủ kiểm tra `board:commit`, chốt kết quả một lần, gửi riêng trạng thái đầu và cuối cho A, công bố mốc bắt đầu và kết thúc động tác cho cả phòng. Khóa hành động lượt tiếp theo đến hạn kết thúc. Giữ nguyên đi qua cùng cơ chế với hai trạng thái giống nhau. Test bằng đồng hồ ảo ở giai đoạn 1, nghiệm thu bàn tay thật ở giai đoạn dựng hình.
- Ví dụ B mất mạng sau 12 giây và trở lại sau 30 giây. Còn 8 giây tới lời nhắc và 33 giây tới hạn trả lời. Nếu đã nhắc thì không nhắc lại. Chỉ tiếp tục khi các bên liên quan đã trở lại. Hạn giữ chỗ của từng người vẫn chạy khi tạm dừng.
- Mặc định duyệt ghế một lần mỗi vòng từ ghế đi đầu, kể cả khi ghế này đã hoàn thành. Ghi nhận lượt của người đoán ngay khi chốt. Bỏ qua quyền hỏi và đoán của người hoàn thành nhưng vẫn chuyển câu hỏi đến họ. Chỉ sau khi duyệt hết vòng mới kiểm tra điều kiện kết thúc. Chốt điểm đúng một lần cho mỗi mã ván.
- Hardcore áp dụng riêng hai tình huống dưới đây.
  - Ví dụ vòng A → B → C → D → A. B đoán sai, vòng mới A → C → D → A, C đi tiếp. A nhận thông báo đổi mục tiêu sang C và được mở lại toàn bộ bảng. D và C giữ nguyên bảng riêng. Không rút lại bí mật. B vẫn thấy diễn biến công khai.
  - Nếu một người hết 60 giây chờ, loại đúng một lần và xét thắng trước khi phát lượt mới. Nếu hết thời gian giữ ghế làm mất người trả lời, đóng câu hỏi cũ. **Đề xuất cần thống nhất khi triển khai** cho người hỏi được hỏi mục tiêu mới trong cùng lượt. Nếu người hỏi bị loại thì chuyển lượt cho người kế tiếp còn chơi. Nếu tất cả cùng hết hạn và không còn ai, đề xuất đóng phòng, không gán người thắng.

## 4. Bằng chứng cần có

| Tình huống | Kết quả bắt buộc |
| --- | --- |
| 2 người, cùng vòng | A đúng trước, B vẫn được đoán. Nếu B cũng đúng và số lần sai bằng nhau thì đồng hạng. Xử lý kết thúc một lần. |
| 3 người, trùng bí mật | A hoàn thành vẫn trả lời C. Không lộ thẻ của B khi A đúng. Không tự gập thẻ trùng. |
| 4 người, thứ tự ghế | Chạy ví dụ vòng 4–6 trong đặc tả với từng ghế đi đầu. D còn lượt sau khi người thứ ba hoàn thành. Thử cả D đúng và D chưa xong. |
| Sai rồi hỏi | Không đổi mục tiêu hay bảng. Chặn lệnh đoán ở lượt kế. Chỉ mở lại quyền đoán cho lượt sau khi đã hỏi và chốt bảng, kể cả Chưa trả lời. Lệnh lặp không tăng số sai. |
| Chuỗi 3 / 5 / 7 ván | Xoay ghế đi đầu qua cuối vòng, chia lại độc lập, giữ ảnh, xóa khóa đoán, cộng đúng điểm từng ván. Phát lại gói kết thúc không cộng hai lần. |
| Hardcore 2–4 người | Đúng thắng ngay. Sai loại và nối vòng qua cả ghế đầu. Chỉ bảng đổi mục tiêu được mở lại. Còn một người thì kết thúc. |
| Custom 2, 3, 4 người | Số thẻ bằng số người gửi. Không có thẻ hệ thống. Chặn tệp giả định dạng, ảnh hỏng hoặc quá lớn. Hiện lời nhắc trung thực trước khi bắt đầu. |
| Tại giây 20, 45, 60 | Đồng hồ máy chủ quyết định. Nhắc một lần, quá hạn có trạng thái riêng. Test ngay trước, đúng và sau mốc, cả khi lệnh trả lời tới đồng thời. |
| HUD và xác nhận | Chỉ người hỏi được sửa sau Có / Không / Chưa trả lời. Chọn, bỏ chọn, mở lại, Giữ nguyên, xác nhận kép, lệnh cũ và sai mục tiêu. Trước khi xác nhận không có thay đổi trên bàn. |
| Đang gập thẻ | Từ chối lệnh của lượt sau dù một máy kết thúc hình sớm. Kiểm tra tại thời điểm kết thúc trừ 1 ms và đúng hạn. Đồng bộ lại giữa chừng không phát hai lần. Gói công khai, thời lượng và cử động chung không phụ thuộc thẻ đã chọn. |
| Rời mạng và trở lại | Giữ đúng bí mật, bảng riêng và số giây còn lại. Không dừng lượt không liên quan. Không nhận nhầm ghế khi thay socket. Kiểm tra xử lý hết hạn theo từng chế độ ở mục 2.4 của đặc tả. |
| Quyền riêng tư | So sánh gói vào, xác nhận lệnh, lỗi, bản tin đồng bộ lại và kết quả. Kiểm tra cả khi người khác lật thẻ, khi đã bị loại và khi chơi lại. |

## 5. Sau khi đạt

Giai đoạn 2 dùng phòng đã chọn để làm một góc hoàn thiện gồm lò đang cháy có tiếng định vị, bàn, nhân vật mẫu ngồi, camera tại ghế / quanh bàn và HUD. Duyệt hình và số đo FPS trên máy thật trước khi nhân rộng. Giai đoạn 3 duyệt từng đạo cụ và toàn cảnh. Giai đoạn 4 duyệt trọn nhân vật mẫu, sau đó mới làm đủ bốn người và video chuyển động. Giai đoạn 5 hoàn thiện ánh sáng, TSL, HUD, âm thanh. Giai đoạn 6 kiểm thử thiết bị và giới hạn tải. Không đưa khối tiền kỳ vào bản phát hành.
