# Ba bộ chân dung của VTGameHub

[Mở sổ chân dung](index.html) · [72 hình SVG riêng](portraits.zip) · [Xem thẻ trên bàn](../art/study-board.jpg) · [Xem tay gập thẻ Hoa](../art/fold-hoa.mp4)

**72 chân dung, 24 người trong mỗi bộ.** Sổ dùng để duyệt hình và câu hỏi. Chọn một bộ, chọn câu trong danh sách rồi bấm vào chân dung. **Soi chi tiết** phóng đúng vùng được hỏi. Đổi sang người khác khi đang soi để so hai hình ở cùng tỷ lệ. Chọn **Có** hoặc **Không** để đối chiếu một nhóm. Chuyển câu sẽ trở về đủ 24 thẻ.

Trong ván thật, người chơi tự trả lời và chọn thẻ. Không đưa bộ lọc, đáp án, gợi ý loại hoặc số ứng viên phù hợp vào HUD chơi. Mỗi lượt chỉ hỏi một câu hoặc Đoán. Hết 45 giây mà chưa trả lời thì ghi “Chưa trả lời”, giữ nguyên quyền tự chọn. [Xem luật](../guess-who-spec.md).

## Chọn câu theo chủ đề

Mỗi bộ có 13 câu riêng và 9 câu chung về kính, tóc, tàn nhang, ria mép, râu cằm và nụ cười. Ba tài liệu dưới đây ghi dấu hiệu cần nhìn, số thẻ trả lời Có / Không, tên thẻ phù hợp, một ván suy luận mẫu và đáp án tra ngược theo từng nhân vật.

| Bộ | Hỏi khi còn nhiều thẻ | Hỏi khi còn ít thẻ | Bản in trên giá |
| --- | --- | --- | --- |
| [Phố đêm](night.md) | Có tai nghe choàng quanh cổ không? Có đeo khuyên tai không? | Khuyên có hình sao không? Huy hiệu có hình nốt nhạc không? | [24 hình](night.png) |
| [Đoàn thám hiểm](trail.md) | Có đeo ba lô không? Có quấn khăn đỏ ở cổ không? | Khăn có chấm bi trắng không? Phù hiệu có lều trại không? | [24 hình](trail.png) |
| [Xưởng sáng tạo](studio.md) | Có mặc tạp dề không? Có cài bút chì sau tai không? | Túi ngực có cọ vẽ không? Hai vệt sơn có màu xanh lam không? | [24 hình](studio.png) |

### Phố đêm · Nghe nhạc hay chỉ đeo khuyên?

Nếu hai lượt đầu xác nhận có tai nghe và có khuyên thì còn Thu, Thanh, Khánh, Phong, Chi và Hoa. Hỏi xem người đó có đội mũ không. Nhánh **Có** còn Thu, Phong, Chi. Nhánh **Không** còn Thanh, Khánh, Hoa. Trong nhánh sau, Thanh không có huy hiệu, Khánh cài tia chớp, Hoa cài nốt nhạc. Vòng tai vàng nằm dưới tai, đệm tai nằm ở cổ.

### Đoàn thám hiểm · Đọc đúng vật trên ngực áo

Bắc và Bình đều đeo ba lô, đội mũ và quấn khăn đỏ chấm bi. Bắc có mũ bảo hộ và phù hiệu lều trại. Bình có mũ rộng vành, phù hiệu núi và la bàn. Hỏi “Có la bàn không?” sẽ tách hai người. Chỉ tính mặt có kim đỏ ở bên phải ảnh. Mặt tròn phía trái là phù hiệu.

### Xưởng sáng tạo · Nhìn đúng vị trí dụng cụ

Lam, Thiện và Kiên cùng đeo tạp dề, cài bút chì và có phụ kiện trên đầu. Hỏi “Túi ngực có đựng dụng cụ không?” sẽ tách Kiên khỏi hai người còn lại. Thiện mang cọ chấm màu, Lam mang thước kẻ. Bút chì nằm sau tai nên không quyết định đáp án về túi áo.

## Cách đọc hình

- So hình bằng vị trí trên ảnh nhìn thẳng. Mốc trái và phải luôn theo phía người xem. Không lật gương khi đổi ghế. Tránh hỏi về tuổi, nghề, tính cách hoặc nguồn gốc dựa trên ngoại hình.
- Nếu không có món đồ thì trả lời Không cho câu hỏi về kiểu của món đồ đó. Ví dụ, người không có khuyên tai trả lời Không cho câu “Khuyên tai có dạng vòng tròn không?”.
- Câu chung chỉ dựa vào nét vẽ ổn định. Bóng đèn, màu phản chiếu trên tóc, đồ vật phía sau và màu khung đánh dấu không phải đặc điểm của nhân vật. Khi màu khó nhận biết, ưu tiên dấu hiệu hình khối hoặc vị trí.
- Custom dùng đúng 2–4 ảnh đã gửi. Không phân tích khuôn mặt, áp đáp án của bộ hệ thống, hay suy ra thông tin cá nhân từ ảnh. Cả phòng tự trả lời trung thực theo hiểu biết về người thật.

## Chất lượng hình trên HUD và trên bàn

**Nguồn chung.** Mã như `night-23` chỉ Hoa. Cả hình lớn, hình thu nhỏ và mặt in lấy cùng kết quả từ [hàm vẽ](../../tools/decks/portrait.js) và [thuộc tính](../../shared/decks/night.json). Đây là tranh minh họa được vẽ bằng mã. Không dùng ảnh người thật hoặc mẫu nhân vật bên ngoài.

**HUD.** Bản vector tỷ lệ 8:9 có kích thước mặc định 800 × 900. Tên tiếng Việt là lớp chữ riêng. Không cắt mái tóc, tai, túi hoặc huy hiệu ở chế độ toàn thẻ. Khi soi, thay vùng nhìn của bản vector để nét gọng kính, viền khuyên và kim la bàn giữ độ sắc. Không chụp màn hình bàn rồi phóng to. Đặt chữ và dấu chọn bên ngoài vùng đặc điểm khi chơi.

**Bàn.** Bản in 162 × 224 px mỗi ô bao gồm tên. Mỗi bộ có một ảnh ghép 972 × 896 px. Mẫu Blender dùng Phố đêm. Hàng dưới của giá tương ứng hàng cuối trong bản in. Tên và mã thẻ giữ nguyên khi chuyển từ 6 × 4 sang 4 × 6. Hoa ở hàng 4 cột 5 trên desktop, hàng 6 cột 3 trên mobile. Mỗi máy chỉ dựng thẻ cá nhân của chính mình.

**Kiểm thử.** So cả 276 cặp trong mỗi bộ. Số câu phân biệt ít nhất của một cặp là 3 ở Phố đêm, 4 ở Đoàn thám hiểm và 4 ở Xưởng sáng tạo. Với các đáp án chính xác và cùng một mục tiêu, tuyến câu hỏi mẫu có thể giảm từ 24 → 12 → 6 → 3, sau đó dùng 1–2 câu để xác định một người. Đây là kiểm tra độ phân biệt của bộ đề, không đảm bảo số lượt thắng.

## Tái tạo từ thư mục gốc

```powershell
node tools/decks/author.mjs
node tools/decks/build.mjs
python tools/decks/print_atlas.py
python tools/decks/check_gallery.py
```

Lệnh `build.mjs` cũng cập nhật `shared/decks/catalog.js` cho trình duyệt. Thêm `--svg <thư-mục-đích>` vào lệnh build để xuất từng chân dung. Các lệnh Python dùng Playwright và Chrome. Lệnh tạo bản in cũng đóng gói 72 tệp SVG trong `portraits.zip`. Trình kiểm tra mở sổ ngoại tuyến, đối chiếu cả 1.584 tổ hợp thẻ và câu hỏi với dữ liệu gốc, kiểm tra bộ lọc, vùng soi và bố cục. Các phép thử không đo FPS hoặc chất lượng WebGPU.

Khi chỉnh nội dung, sửa [danh mục nguồn](../../tools/decks/author.mjs) rồi tạo lại JSON và sổ. Mỗi câu có `key` và `values`. Trả lời Có trong bản duyệt khi `values` chứa `card.art[key]`. Bí mật và trạng thái lật không thuộc danh mục này.
