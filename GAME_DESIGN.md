# XẠO! · Luật v1.0

Bàn bài đấu trí 2–4 người, một chế độ Tự do. Trên cùng một phòng VTGameHub, host đổi bàn cho cả nhóm. Chơi với máy dùng chung luật.

## Một ván

- Xáo 52 lá Tây không Joker. Chia 13 lá mỗi ghế, còn 26 / 13 / 0 lá bốc cho 2 / 3 / 4 người. Mỗi người có hai mạng.
- Chọn ngẫu nhiên ghế mở và chiều đi, giữ chiều đến hết ván. Mỗi vòng mới chuyển quyền mở từ **ghế mở cũ** đến ghế sống kế theo chiều đó. Bỏ qua người bị loại, không thưởng quyền mở cho người thắng đối chất.
- Người mở chọn A, 2…10, J, Q hoặc K, được chọn lại giá trị cũ, bắt buộc úp đúng một lá bất kỳ. Được chọn giá trị lá cuối trên tay để về nhất. Lời tuyên bố giữ nguyên cả vòng.
- Đến lượt, úp một lá để tiếp tục, bỏ và bốc một lá để kết thúc vòng, hoặc hô XẠO! để kiểm tra duy nhất lá gần nhất. Không giới hạn số lần bỏ liên tiếp. Không kiểm tra được lá cũ sau khi có người đánh tiếp.
- Đối chất so giá trị, bỏ qua chất. Nếu đúng lời tuyên bố thì người bắt mất một mạng, nếu sai thì người đánh mất một mạng. Kết thúc vòng. Lá đã lật nằm trên bàn cho đến khi thu gom. Không chia lại tay.
- Hết chồng bốc khi bỏ lượt và còn 3–4 người sống thì gom cả lá vừa đánh cùng bài đã đánh trước đó nếu tổng ít nhất hai, tráo rồi bốc một. Thiếu hai lá thì khóa bỏ. Còn hai người thì chỉ dùng hết chồng có sẵn, không gom nữa. Không đụng vào bài người bị loại.
- Hai người không thể bỏ vô hạn vì mỗi lần bỏ tiêu hao một lá bốc. Với 3–4 người, chấp nhận khả năng lặp nếu mọi người cố tình kéo dài. Không ép luật chống lặp. Không áp trần 16 lá chưa được chốt, HUD phải xử lý tay lớn.

## Lá cuối và phân thắng bại

Tạm dừng thứ tự thông thường. Mọi đối thủ còn sống có 5 giây bắt, máy chủ nhận yêu cầu hợp lệ đầu tiên. Không ai bắt thì người đánh thắng, kể cả nói dối. Bắt sai thì người bắt mất mạng và người đánh thắng. Bắt đúng thì người đánh mất mạng. Nếu còn mạng và còn bài bốc, nhận một lá mới, bắt đầu vòng kế tiếp. Nếu hết mạng **hoặc chồng bốc trống ngay khi đối chất**, bị loại ngay. Tuyệt đối không tráo để cứu. Người duy nhất còn sống thắng ngay.

## Thông tin và sự cố

- Công khai tên, số lá, mạng, giá trị yêu cầu, người mở tiếp, chiều và số bài bốc. Chỉ chủ tay nhận mặt bài. Chỉ công khai lá bị kiểm tra trong hoạt cảnh, không cấp lịch sử, gợi ý, kết quả lời nói dối chưa bị bắt hay ID lá úp. Bot chỉ nhận góc nhìn hợp lệ.
- Bị loại giữ nguyên ghế, bài úp khóa đến cuối ván. Chỉ xem từ POV cũ, không hành động, không xem tay người khác. Người rời trận chủ động thua ngay. Khi người rời là người vừa đánh, hủy quyền bắt lá đó và sang vòng kế. Nếu người phản hồi rời, chuyển cho ghế sống kế, tránh tự bắt chính mình.
- Mốc triển khai theo thảo luận trước, có thể chỉnh sau thử nghiệm. Mở vòng 15 giây, phản hồi 12 giây. Hết giờ tự bỏ nếu hợp lệ, nếu không đánh ngẫu nhiên, mở vòng tuyên bố đúng lá ngẫu nhiên. Hai lần liên tiếp thì bot hỗ trợ đến khi trở lại.
- Người sống mất kết nối làm dừng đồng hồ. Quỹ chờ cộng dồn 30 giây mỗi ghế mỗi ván, hết quỹ xử thua. Đếm ngược 3 giây sau khi kết nối lại. Không hoàn tác đối chất hay cấp lại 5 giây. Người đã loại mất kết nối không dừng ván.

## Mỹ thuật và tiêu chí nghiệm thu chuyển động

Bàn nỉ xanh rêu, gỗ sẫm, đèn vàng, góc nhìn tại ghế. Bài trắng ngà, cơ rô đỏ, bích tép đen. Nhân vật hoạt hình 3D có vai, khuỷu, cổ tay, cổ và đầu chuyển động độc lập. Dấu tím tồn tại đến hết ván. Tên, mạng và số lá đặt sát ghế, không che mặt. Giá trị yêu cầu phải tách biệt lá vừa lật.

Các mốc sau là **đích nghiệm thu**, không mặc định đã đạt. Đo từ lúc bắt đầu từng hành động. Kiểm tra ở tốc độ thật và 0,25×, 30 và 60 fps.

| Hành động | Các mốc và đường chuyển động | Điều kiện đạt |
|---|---|---|
| Chờ | Thở 3–5 giây mỗi nhịp, lệch pha giữa ghế. Chớp mắt 100–160 ms. Nhìn theo người đang hành động | Không dùng tính thật giả làm đầu vào cho mắt, âm thanh hoặc thời gian phản ứng |
| Xào đầu ván | 0–250 ms ép cạnh. 250–500 tách đôi, nghiêng hai nửa 6–10°. 500–950 đan lần lượt, 950–1200 vuốt thẳng | Đáy bài không xuyên nỉ. Tiếng giấy đi theo từng cụm, không nổ 52 tiếng cùng lúc |
| Phát | Mỗi 65 ms xuất phát một lá theo chiều bàn. Bay 420 ms theo cung, cao nhất ở 45%, xoay 4–9°, giảm tốc 20% cuối. Bóng mềm xa dần rồi rõ khi hạ | Đúng 13 lá từng ghế, chồng nguồn thấp dần. Chỉ lật phía mình ở 1/4 cuối. Điểm giao tay lệch dưới 4 px ở 1080p. Không ló mặt bài ghế khác khi quay cạnh |
| Xếp và chọn | 550 ms xếp theo giá trị rồi chất. Hover nâng 8 px trong 100 ms, chọn nâng 20 px trong 140 ms. Hai lá kề nhích 4 px. Đổi chọn hạ lá cũ đồng thời | Không thay lựa chọn khi tay sắp lại. Chạm để chọn, nút riêng xác nhận. Khi hẹp cuộn ngang, giữ góc số và chất đọc được |
| Đánh | 0–110 ms kẹp mép, 110–220 xoay cổ tay úp, 220–430 thả theo cung thấp, 430–520 trượt 2–4 cm rồi dừng. Tay thu, bài còn lại khép khe | Không xuất hiện bản sao tại tay và bàn cùng lúc. Đối thủ thấy cùng động tác với mọi giá trị. Tiếng giấy chạm nỉ ở 430 ms ±40 ms |
| Bỏ và bốc | Ra hiệu bàn tay 180 ms, bốc một lá bay 420 ms, +1 cạnh người nhận 600 ms. Nếu gom, chèn 1,6 giây trước khi bốc, gồm thu 350 ms, úp 200, xào 800, ép cạnh 250 | Không gom bài ghế gục. Bài úp không lật giữa đường. Chỉ người nhận thấy mặt lá mới |
| Lá cuối | Sau khi lá hạ, hiển thị người đánh và giá trị, đồng hồ đủ 5 giây. Nhịp ngắn ở 3, 2, 1 | Không che nút bắt. Dừng nhịp và khóa thao tác ngay lúc có người bắt hợp lệ |
| Đối chất | 0–600 ms người bắt đập tay, chỉ đối phương. 600–950 máy hạ về mặt bàn. 950–1450 lật quanh cạnh dài, đổi mặt đúng 90°. 1450–1800 giữ kết quả | Đọc được số và chất của đúng một lá. Giữ bản thu nhỏ đến ít nhất 3950 ms. Âm thanh nền giảm trước va chạm |
| Lấy đà | 1800–2200 mắt mở, vai co. Khi sắp bị loại, lắc đầu, đưa tay lên. Xoay vai từ 2160, vung theo cung trong 195 ms cuối. Từ 2290 người thua nhìn bằng mắt nhân vật, những người khác giữ góc hai người | Vung từ phía má còn lành. Giữ tay trong khung cả chiều ngang và dọc, tránh che bằng HUD. Không lộ bài riêng |
| Va chạm | Còn mạng lúc 2750 ms, giữ 70 ms. Bị loại lúc 2800 ms, giữ 100 ms. Nén má 5–8%, đầu quay theo lực 18–28°, vai trễ 75 ms, mũ và tai trễ 95 ms | Tiếng bốp ±35 ms. POV thua thoáng tối, nghiêng theo lực, ù nhẹ. Tắt mờ ở Thấp. Không chớp tối, rung, đổi góc hoặc ù tai trong chế độ giảm chuyển động |
| Còn mạng | 3090–3510 tím một mắt, quay đầu lại, ôm má. Từ 3220 trở lại cận cảnh hai người. 3860–4300 về ghế | Giữ bên mắt sau chuyển camera và tải lại. Nếu phải bốc bù, lá bay trong 420 ms cuối |
| Bị loại | 3090–3420 tím cả hai mắt. 3310–3768 bài tuột lần lượt nếu còn bài. Hai tay hạ lệch nhịp, gập người, đầu rơi nhanh từ 4310, chạm tay lúc 4650 kèm tiếng cộp rồi nảy nhẹ | Người thua thấy tay và mặt nỉ, tối ngắn khi chạm bàn. Từ 4900 máy nâng về ghế với đầu và tay bên mép dưới. Những người khác thấy người thắng cúi nhìn, phủi tay đến 5480. Mở lượt sau 5800 ms. Không tự đứng dậy, không lộ mặt bài |
| Trở lại | Khi đồng bộ lại, lấy thời gian còn lại, vào đúng tư thế. Khi giảm chuyển động, bỏ rung, phóng máy và bay xa, giữ kết quả tĩnh | Không phát lại âm thanh cũ, không nhân đôi bài, không ăn mất thời gian quyết định. Không để hoạt cảnh cũ chạy sang ván mới |

Kiểm tra màn hình 360×800, 844×390, 1366×768 và 1920×1080. Vùng chạm hành động chính tối thiểu 44 px. Đọc được kết quả khi tắt tiếng. Ghi hình cả hai chiều, cả POV người thắng, thua và đã gục. Lưu bằng chứng và các sai lệch trong PROGRESS.md.
