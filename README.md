# VTGameHub

[Mở sảnh](index.html) để chọn biệt danh, nhân vật và bàn chơi. Dùng Node.js 24 trở lên. Chạy máy chủ từ thư mục gốc để tạo phòng 2–4 người.

```sh
npm ci
npm start
```

[Trạng thái máy chủ](http://127.0.0.1:4173/status) hiển thị độ trễ, RAM, phòng, kết nối và lỗi. Xem [cách đưa game lên Railway](docs/production.md#railway).

Mở [VTGameHub](http://127.0.0.1:4173/). Bốn game dùng chung hồ sơ cục bộ và phòng chơi. Máy chủ giữ phòng trong RAM và lưu bản phục hồi SQLite. Xem [checklist production](docs/production.md). Muốn chơi trong mạng nội bộ, xem [hướng dẫn LAN](games/ember/README.md). Mở tệp HTML trực tiếp cũng chơi được với máy.

Tạo phòng ở Bom Nổ, Guess Who?, XẠO! hoặc Tỷ Phú Phố Việt. Bạn bè có thể nhập mã ở game bất kỳ. Chủ phòng chọn game đích trong menu bàn hoặc menu mã phòng để đưa cả nhóm tới sảnh game mới. Trong ván Bom Nổ, nút đổi game nằm trong menu góc trái. Đổi giữa ván cần xác nhận kết thúc ván. Mã phòng, thứ tự ghế, nhân vật và biệt danh được giữ nguyên. Chủ phòng có thể chỉnh bộ đề hoặc tốc độ đọc trước khi bấm **Bắt đầu**. Dùng cùng tab để giữ phiên.

Trong sảnh chờ, rời phòng sẽ trả ghế ngay. Nếu chỉ mất kết nối, phòng giữ ghế 60 giây. Khi chủ phòng rời sảnh hoặc hết hạn giữ ghế, người tiếp theo nhận quyền chủ phòng. Chỉ bắt đầu khi có ít nhất hai người và tất cả ghế còn giữ đều kết nối.

Ngay trên Hub, chọn game đầu tiên rồi bấm **Tạo phòng**. Bạn bè chỉ cần nhập mã và bấm **Tham gia**, không cần chọn đúng game. Nếu quay về Hub trong cùng tab, chọn **Về phòng** để nối lại phiên.

## Guess Who? · Vòng chân dung

[Mở bàn](games/guess/index.html) · Chơi với máy hoặc tạo phòng Đua suy luận. Ba bộ đề có 72 chân dung gốc. Mỗi người tìm bí mật của người kế bên. Đoán đúng vẫn trả lời câu hỏi, đoán sai phải hỏi ở lượt sau. Cuối vòng, xếp hạng theo vòng hoàn thành rồi số lần sai.

Bản chơi hiện tại dùng bảng 2D, câu hỏi mẫu, gập và mở thẻ riêng, một ván mỗi lần. Các phần bàn 3D, ảnh tự tải, Hardcore và đấu chuỗi thuộc đặc tả mở rộng. Sau khi sửa dữ liệu JSON, chạy `node tools/decks/catalog.cjs` để tạo lại danh mục trình duyệt.

## Tỷ Phú Phố Việt · Phòng online và chơi trên cùng máy

[Mở bàn 64 ô](games/typhu/index.html) hoặc xem [luật chơi](games/typhu/README.md). Chọn Đi thử để khám phá hoặc chọn 2–4 người để chơi chuyền lượt trên cùng máy. Khóa màu trước khi tung, mua đất, xây nhà và thu tiền thuê. Tạo phòng hoặc nhập mã trực tiếp trong game, từ Hub hoặc đổi game qua menu mã phòng. Chạm ví vàng để xem và xoay tượng.

## Bom Nổ

[Mở bàn](games/ember/index.html) · [Luật và hướng dẫn LAN](games/ember/README.md) · [Thẩm định nhân vật Mai](docs/art/mai.md). Bàn 3D có 23 loại thẻ và 16 sự kiện. Có thể giữ bom trên tay và trao đổi bài úp bằng Giao Dịch Ngầm. Chủ phòng chỉnh thời gian đọc trong sảnh.

## Asset HUD của Guess Who? và Bom Nổ

Hai thư mục `games/guess/hud` và `games/ember/hud` chứa ảnh dùng trực tiếp khi chơi. Nếu sửa hình hoặc đổi thứ tự nhân vật, lá bài hay sự kiện, cập nhật danh mục rồi chạy `python tools/art-direction/bake_hud.py` từ thư mục gốc để xuất lại ảnh. Công cụ xuất ảnh dùng NumPy, Pillow, Playwright và Chrome. Chạy game không cần các công cụ này.

## XẠO! · Bài nói dối

Ở sảnh XẠO!, chạm ghế trống để ngồi hoặc chọn người khác để đề nghị đổi chỗ. Đối phương bấm **Đồng ý đổi** hoặc **Từ chối**. Ghế có người được xếp theo thứ tự số quanh bàn khi bắt đầu. Ghế trống được bỏ qua. Đổi chỗ không chuyển quyền chủ phòng.

[Mở bàn](games/xao/index.html) · [Luật đầy đủ](GAME_DESIGN.md). Mỗi người nhận 13 lá và hai mạng. Người mở chọn giá trị và úp một lá. Người tiếp theo đánh một lá, bỏ lượt và bốc một lá nếu được phép, hoặc hô **XẠO!** để lật lá gần nhất. Bên thua đối chất mất một mạng. Khi có người đánh lá cuối, mọi đối thủ còn sống có 5 giây để bắt. Nếu bị bắt đúng khi hết bài bốc, người đánh bị loại ngay.

Trong ván, mỗi người còn sống có tổng cộng 30 giây chờ kết nối lại. Mở lại phòng trong cùng tab để tiếp tục. Bàn đếm ngược 3 giây sau khi mọi người trở lại. Chủ động rời bàn khi đang chơi sẽ bị xử thua. Nếu mọi người còn sống cùng hết thời gian chờ, ván hòa. Khách rời sau khi kết thúc vẫn để những người khác xem kết quả.

Trong menu tùy chỉnh, chọn **Thấp** (giới hạn 30 FPS), **Vừa** hoặc **Cao** (tối đa 60 FPS). Có thể đổi giữa ván. Trình duyệt lưu lựa chọn cho lần sau.

## Kiểm tra

```sh
npm test
node tools/check_load.cjs
node tools/check_load.cjs --mixed
python games/ember/smoke.py
python tools/check_hub.py
python tools/check_xao.py
```

Các bộ kiểm tra giao diện dùng Python Playwright và Chrome.

## Tài liệu thiết kế game

- [Guess Who? (2–4 người)](./docs/guess-who-spec.md)
- [Ba bộ đề, 72 chân dung và cách hỏi](./docs/decks/README.md) · [Mở bản duyệt HUD](./docs/decks/index.html)
- [Định hướng mỹ thuật và hai phương án phòng chơi](./docs/art/README.md)
- [HUD theo lượt, động tác gập thẻ và tiêu chí khớp tay](./docs/art/turn-and-motion.md)
- [Kế hoạch giai đoạn 1 và tiêu chí kiểm thử](./docs/guess-who-phase-1.md)
