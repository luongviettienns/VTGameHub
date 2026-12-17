# Guess Who? (2–4 người) — Đặc tả Logic & UI

## 1. Thông tin chung
- **Số người chơi**: 2–4 người/phòng.
- **Chế độ**: Online realtime qua mã phòng / link mời.

## 2. Luật chơi cốt lõi
1. **Chia nhân vật**: Khi bắt đầu ván, máy chủ chọn ngẫu nhiên, độc lập cho từng người **1 nhân vật bí mật** (chỉ mình thấy) từ cùng một bảng nhân vật chung của phòng. Nhiều người có thể nhận cùng một nhân vật. Không tự loại thẻ trùng với bí mật của mình.
2. **Thứ tự và mục tiêu**
   - Máy chủ chọn ngẫu nhiên người đi đầu ván đầu. Theo thứ tự ghế A → B → C → D → A, mỗi người đoán bí mật của người kế tiếp. Thứ tự ghế và quyền hành động được quản lý riêng.
   - Một **vòng lượt** tính từ ghế đi đầu đến khi quét đủ các ghế một lần. Mỗi người còn nhiệm vụ có một lượt hỏi hoặc đoán. Trả lời người khác không tiêu lượt của mình. Một **ván** có thể kéo dài nhiều vòng lượt.
3. **Trong lượt chơi**:
   - Người tới lượt gửi **1 câu hỏi Có/Không** cho người kế tiếp, hoặc chọn **Đoán nhân vật**.
   - Người được hỏi bấm **Có** hoặc **Không**.
   - Tính từ khi máy chủ chấp nhận câu hỏi, nhắc người trả lời sau **20 giây**. Hết **45 giây** ghi **Chưa trả lời**, không suy diễn thành Có hoặc Không. Mốc này chỉ đóng bước trả lời.
   - Người tới lượt thấy **HUD bộ bài riêng theo góc nhìn của mình**. Sau Có, Không hoặc Chưa trả lời, chủ lượt chọn thẻ cần gập hoặc mở lại trên HUD. Có thể sửa lựa chọn trước khi xác nhận. Bàn 3D giữ nguyên trong lúc chọn. Những người khác không được sửa bảng.
   - **Xác nhận** chốt các thay đổi một lần. HUD thu lại, máy quay giữ ở phía chủ lượt để thấy tay nhân vật chạm đúng từng thẻ đã chọn trên giá 3D và gập xuống hoặc mở lại. Người khác thấy cử động chung sau lưng giá kín, cùng thời lượng, không nhận danh sách, số lượng hay trạng thái lật.
   - **Chỉ chuyển lượt sau khi động tác kết thúc.** Nếu không thay đổi gì, bấm **Giữ nguyên** để qua lượt, không phải gập thẻ. Tách riêng trường hợp Đoán theo mục 4.
### 2.1. Mặc định · Đua suy luận

Áp dụng cho 2–4 người, kể cả Custom. Mục tiêu cố định suốt ván khi mọi người còn tham gia. Xác nhận đoán sẽ dùng hết lượt và trả kết quả ngay, không qua bước sửa bảng.

- **Đúng** thì ghi vòng hoàn thành của người đoán. Người này vẫn ngồi ở bàn và phải trả lời khi được hỏi. Bỏ qua lượt chủ động của họ ở các vòng sau. Giữ nguyên bí mật, mục tiêu và bảng riêng của mọi người. Cả bàn thấy huy chương hoàn thành. Chỉ công bố nhân vật khi kết thúc ván.
- **Sai** thì tăng số lần sai một lần. Lượt chủ động kế tiếp bắt buộc hỏi. Sau khi hoàn tất lượt hỏi đó, kể cả khi nhận “Chưa trả lời”, lượt sau nữa được đoán lại. Không mất thêm một lượt trắng.
- **Cuối vòng** mới xét kết thúc. Với N người, khi ít nhất N−1 người hoàn thành, xếp người còn chưa xong cuối bảng. Nếu tất cả đã xong, xếp hạng toàn bộ theo kết quả. Người hoàn thành ở vòng sớm hơn xếp trên. Cùng vòng thì ai đoán sai ít hơn xếp trên. Bằng cả hai tiêu chí thì đồng hạng. Thứ tự ghế và tốc độ bấm không phân thắng thua.

**Ví dụ bốn người** với A đi đầu

| Vòng lượt | Diễn biến | Kết quả |
| --- | --- | --- |
| 4 | A đoán đúng B. B đoán sai C. C hỏi D. D hỏi A. | A vẫn phải trả lời D. B giữ bảng nhắm vào C. |
| 5 | B bắt buộc hỏi C. C và D chọn hỏi. | A không có lượt chủ động. D vẫn nhắm vào A. |
| 6 | B đoán đúng C. C đoán đúng D. D vẫn còn lượt và đoán đúng A. | Nếu chỉ B từng sai một lần, A hạng 1, C và D đồng hạng 2, B hạng 4. |

Với hai người, nếu người đi đầu đoán đúng, người thứ hai vẫn có lượt trong cùng vòng. Nếu cả hai đúng và số lần sai bằng nhau, hai người cùng thắng.

### 2.2. Chuỗi ván

Phòng có thể chơi một ván lẻ hoặc chọn chuỗi **3, 5 hoặc 7 ván** ở chế độ mặc định. Giữ bộ ảnh và tên Custom trong chuỗi. Mỗi ván mới chia lại bí mật độc lập, mở lại bảng, xóa trạng thái bắt buộc hỏi và đặt lại số lần sai của ván. Chuyển quyền đi đầu sang ghế kế tiếp.

| Hạng trong ván | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- |
| Điểm cơ bản | 5 | 3 | 2 | 1 |

Điểm ván bằng điểm cơ bản trừ số lần đoán sai trong ván. Cộng điểm các ván để xếp hạng chuỗi. Ví dụ người đứng thứ hai, sai một lần, nhận 2 điểm.

**Chờ chốt cách chia điểm khi đồng hạng.** Hai người cùng hạng nhất có thể cùng nhận 5 điểm hoặc chia đều 8 điểm của hai vị trí đầu. Người tiếp theo đứng thứ ba. Sau đó trừ số lần sai riêng của từng người.

### 2.3. Hardcore · Loại trực tiếp

- Đoán đúng thắng ngay. Đoán sai bị loại ngay. Chỉ còn một người chưa bị loại thì người đó thắng. Không chờ hết vòng.
- Khi loại một người, nối vòng và bỏ qua ghế đó. Chỉ người phải đổi mục tiêu được mở lại toàn bộ bảng và nhận thông báo mục tiêu mới. Giữ lịch sử hỏi đáp có tên hai bên và giữ nguyên bí mật.

### 2.4. Mất kết nối

- Giữ chỗ **60 giây** kể từ lúc mất kết nối. Nếu đến lượt người đang vắng hoặc người đang hỏi / phải trả lời mất kết nối, tạm dừng lượt liên quan. Các lượt không liên quan vẫn diễn ra.
- Khi người liên quan kết nối lại trong hạn, tiếp tục lượt với đúng thời gian trả lời còn lại. Không cấp lại 45 giây. Đồng hồ giữ chỗ chạy độc lập cho từng người.
- **Hardcore** hết 60 giây thì loại người vắng, nối lại vòng và xét thắng. Nếu câu hỏi đang chờ mất một trong hai bên thì đóng câu hỏi, không tự tạo câu trả lời.

- **Đua suy luận, bộ hệ thống** có thể giữ bí mật của ghế đã hết hạn để máy chủ trả lời câu mẫu. Máy chủ tra đúng mã câu trong `questions` của bộ đang chơi, kiểm tra `card.art[question.key]` có thuộc `question.values` rồi trả Có hoặc Không. Chỉ gửi đáp án kèm nhãn “Hệ thống trả lời”. Không tự trả lời khi người chơi còn trong hạn giữ ghế, không suy diễn từ văn bản hoặc ảnh.
- **Chờ chốt sau 60 giây** cho câu tự nhập và Custom. Phương án đề xuất là cho chọn lại câu mẫu trong cùng lượt ở bộ hệ thống và hủy ván Custom, giữ điểm các ván trước. Cần xác định cách xếp hạng ghế vắng nếu tiếp tục ván.

## 3. Bộ đề nhân vật (Decks)
- **3 bộ đề hệ thống**: **Phố đêm**, **Đoàn thám hiểm**, **Xưởng sáng tạo**. Mỗi bộ có 24 chân dung gốc và thuộc tính chuẩn.
  - [Bản duyệt nội dung](decks/README.md) có 22 câu hỏi mẫu cho mỗi bộ. Người chơi vẫn được tự nhập câu hỏi Có/Không. Trả lời và chọn thẻ đều do người chơi thực hiện. Dấu đáp án, bộ lọc và số lượng ứng viên trong bản duyệt không hiện trong trận.
  - Trên bàn và HUD, mỗi thẻ phải dùng cùng một mã, cùng chân dung và tên. HUD lấy hình gốc để có thể soi chi tiết, không phóng từ ảnh thu nhỏ trên bàn.
- **Chế độ Custom**:
  - Trước khi bắt đầu ván, mỗi người chơi trong phòng tự thêm **1 nhân vật tùy chọn (Ảnh + Tên nhân vật)** để tạo bảng nhân vật của ván đấu.
  - Bảng chỉ chứa đúng **2–4 ảnh và tên do người chơi gửi**, không bù thẻ hệ thống, không nhân bản ảnh cho đủ ô. Bí mật vẫn chia ngẫu nhiên độc lập, có thể trùng.
  - Tính công bằng và độ chính xác khi trả lời câu hỏi dựa trên sự tự giác tuân thủ của người chơi.
  - **Lưu ý UI**: Hiển thị thông báo nhắc nhở quy tắc tự giác này cho cả phòng trước khi bấm Bắt đầu ván.

## 4. Thiết kế UI (các màn hình chính)
1. **Trang Hub (`/`)**: Ô nhập Nickname (lưu tạm `localStorage`) + danh sách Card các game.
2. **Trang Guess Who? (`/guess-who`)**:
   - **Tạo phòng**: Chọn bộ đề (3 bộ hệ thống hoặc Custom), số người tối đa (2–4), Đua suy luận hoặc Hardcore. Hiện tùy chọn độ dài chuỗi khi chơi Đua suy luận.
   - **Vào phòng**: Nhập mã phòng 4–6 ký tự.
3. **Phòng chờ (`/guess-who/room/[code]`)**:
   - Mã phòng + nút Copy link mời.
   - Danh sách người chơi (2–4 slot) + trạng thái Ready.
   - *(Mode Custom)*: Khung upload Ảnh + Tên nhân vật cho từng người + thông báo lưu ý tự giác.
4. **Trong trận (Game Board)**:
   - **Thanh trên**: Thứ tự vòng đoán (`A → B → C → A`), người đang tới lượt, thẻ nhân vật bí mật của bản thân (có nút ẩn/hiện).
   - **Bảng nhân vật (giữa)**: HUD riêng của chủ lượt dùng lưới 6×4 trên desktop, 4×6 trên mobile. Custom chỉ hiện các thẻ đã gửi. Bấm để đánh dấu gập / mở lại, bấm lần nữa để bỏ chọn. Bộ đếm và nút xác nhận phản ánh phần thay đổi so với đầu lượt. Thẻ 3D chỉ chuyển động sau khi chốt.
   - **Khung tương tác**: Lịch sử hỏi đáp, ô nhập câu hỏi / nút Đoán nhân vật (cảnh báo theo chế độ, khóa Đoán trong lượt bắt buộc hỏi), và nút **CÓ / KHÔNG** khi được hỏi.
5. **Kết thúc ván**: Hiện bảng hạng với vòng hoàn thành, số lần sai và điểm tích lũy nếu có, hoặc người thắng Hardcore. Mở toàn bộ bí mật. Hiện **Ván tiếp theo** nếu chuỗi chưa xong, sau đó **Chơi lại** / **Về Hub**.
