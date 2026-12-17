# VTGameHub

Web App hub chơi các mini board game online cùng bạn bè qua mã phòng / link mời.

## Luồng tổng quan

1. Người chơi vào **Hub** (`/`) → nhập Nickname → chọn game.
2. Vào trang riêng của game → **Tạo phòng** hoặc **Nhập mã vào phòng**.
3. Trong phòng chờ → đủ người & sẵn sàng → bắt đầu trận.

## Tech Stack dự kiến (MVP)

- **Frontend (`client/`)**: Next.js (App Router), TypeScript, Tailwind CSS
- **Backend (`server/`)**: Node.js, TypeScript, Socket.io (trạng thái phòng lưu in-memory)
- **Dùng chung (`shared/`)**: TypeScript types & socket events

## Guess Who? · Luật dự kiến

Mặc định mỗi người đoán người ngồi kế tiếp. Đoán đúng thì hoàn thành nhiệm vụ và vẫn trả lời người khác. Đoán sai thì lượt sau bắt buộc hỏi. Chốt hạng cuối vòng khi chỉ còn tối đa một người chưa hoàn thành. Hardcore là lựa chọn loại trực tiếp.

## Bom Nổ · Mini game 02

[Chơi với máy](games/ember/index.html) · [Luật và hướng dẫn tạo phòng LAN](games/ember/README.md). Né **Lá Bom Nổ**, gài bẫy bạn bè và trụ lại đến cuối ván! Bàn chơi dành cho 2–4 người với 16 loại thẻ và 16 sự kiện.

## Tài liệu thiết kế game

- [Guess Who? (2–4 người)](./docs/guess-who-spec.md)
- [Ba bộ đề, 72 chân dung và cách hỏi](./docs/decks/README.md) · [Mở bản duyệt HUD](./docs/decks/index.html)
- [Định hướng mỹ thuật và hai phương án phòng chơi](./docs/art/README.md)
- [HUD theo lượt, động tác gập thẻ và tiêu chí khớp tay](./docs/art/turn-and-motion.md)
- [Kế hoạch giai đoạn 1 và tiêu chí kiểm thử](./docs/guess-who-phase-1.md)
