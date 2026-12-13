# Hướng dẫn chỉnh sửa Profile — 25時、ナイトコードで。(Nightcord at 25:00)

Mọi thông tin cá nhân đều nằm gọn trong **1 file duy nhất**: `config.js`.

## 1. Đồng bộ Discord & Spotify thời gian thực
Mở `config.js`, tìm mục `discord`:
- `userId`: dán dãy số **Discord User ID** (17–20 chữ số) của bạn vào trong dấu ngoặc kép `""`.
  - Cách lấy: Mở Discord → **Cài đặt** → **Nâng cao** → bật **Chế độ nhà phát triển** → chuột phải vào tên bạn → **Sao chép ID người dùng**.
- Tham gia server [https://discord.gg/lanyard](https://discord.gg/lanyard) để hiện Online / Custom Status / Game / **Spotify realtime** ngay trong kênh `#profile-readme`.
- Nếu không dùng Discord, cứ để `userId: ""`.

## 2. Chỉnh tên, biệt danh Nightcord, vai trò & giới thiệu
Trong mục `profile` của `config.js`:
- `displayName`: Tên hiển thị chính.
- `handle`: Tên `@username` (bấm vào sẽ tự copy).
- `nightcordAlias`: Biệt danh ngắn kiểu nhóm 25-ji (VD: `K`, `Yuki`, `Enanan`, `Amia` hoặc tên bạn).
- `statusLine`: Dòng trạng thái nhỏ dưới tên.
- `roles`: 4 nhãn vai trò với 4 bảng màu đặc trưng 25-ji (`"kanade"`, `"mafuyu"`, `"ena"`, `"mizuki"`).
- `bioLines`: Nội dung bài ghim `README.txt`.
- `specs`: 4 ô thông tin nhanh (MBTI, bài hát tủ, sở thích, giờ thức đêm...).

## 3. Chỉnh link mạng xã hội (`socials`)
Mục `socials` hiển thị trong kênh `#social-embeds`. Hỗ trợ sẵn icon:
`"discord"`, `"facebook"`, `"instagram"`, `"tiktok"`, `"github"`, `"steam"`, `"youtube"`, `"twitter"`, `"email"`, `"link"`.
- Thêm `copyText: "..."` nếu muốn hiện nút Copy nhanh.
- Nếu để `note: ""` dòng chú thích phụ sẽ tự ẩn gọn gàng.

## 4. Tính năng đặc trưng của 25時、ナイトコードで。
- **Chế độ Empty SEKAI (`誰もいないセカイ`)**: Bấm **`PLAY "Untitled"`** ở góc phải trên hoặc ô file **Untitled (無題)** bên cột phải để phát ánh sáng chuyển cảnh sang thế giới **Empty SEKAI** kèm giọng gốc **Hatsune Miku (Empty SEKAI)**.
- **Cuộc gọi giọng nói `25:00 作業通話`**: Bấm vào **K (Kanade)**, **Yuki (Mafuyu)**, **Enanan (Ena)**, **Amia (Mizuki)** ở cột trái, cột phải hoặc trong `#25ji-voice-log` để nghe **9 câu thoại tiếng Nhật gốc thu từ game Project SEKAI** kèm phụ đề tiếng Việt.
- **Nhạc nền 4 bài OST 25-ji gốc**: Đã tích hợp sẵn *IDSMILE*, *Bug*, *Kuyamu to Kaite Mirai*, *Kanadetomosusora* trong `#untitled-daw` và thanh DAW phía dưới (hỗ trợ bấm & kéo tua mượt 100%).
