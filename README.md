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

## Tài liệu thiết kế game

- [Guess Who? (2–4 người)](./docs/guess-who-spec.md)
