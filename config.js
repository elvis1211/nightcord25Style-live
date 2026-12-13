/**
 * ============================================================
 *  25時、ナイトコードで。(NIGHTCORD AT 25:00) — FILE CẤU HÌNH
 *  CHỈ CẦN SỬA FILE NÀY! Xem hướng dẫn chi tiết: HUONG_DAN_CHINH_SUA.md
 * ============================================================
 */
window.PROFILE_CONFIG = {
  // 👉 [1] ĐỒNG BỘ DISCORD REALTIME (Tự cập nhật Avatar, Khung Avatar, Status, Game & Spotify)
  // - Lấy Discord User ID: Cài đặt -> Nâng cao -> Chế độ nhà phát triển -> Chuột phải tên -> Sao chép ID
  // - Tham gia https://discord.gg/lanyard để hiện Online / Spotify / Game thời gian thực.
  // - Nếu không dùng Discord, để trống "" (web dùng ảnh Kanade mặc định bên dưới).
  discord: {
    userId: "", // Ví dụ: "123456789012345678"
    useDiscordDisplayName: false,
    pollSeconds: 60
  },

  // 👉 [2] THÔNG TIN CÁ NHÂN CHÍNH (Hiển thị trong kênh #profile-readme)
  profile: {
    siteTitle: "Your Name // 25時、ナイトコードで。", // Tiêu đề tab trình duyệt
    displayName: "Your Name", // Tên hiển thị chính
    handle: "@yourhandle", // Tên @username (bấm để copy nhanh)
    nightcordAlias: "K-25", // Biệt danh ngắn trong cuộc gọi Nightcord (VD: "K", "Yuki", "Elvis")
    statusLine: "25:00 // Composing in the dark...", // Dòng trạng thái nhỏ dưới tên
    timezone: "Asia/Ho_Chi_Minh",

    // Ảnh đại diện mặc định (khi chưa gắn Discord User ID)
    defaultAvatar: "assets/members/kanade.webp",

    // 👉 [3] NHÃN VAI TRÒ (tone màu 25-ji: "kanade", "mafuyu", "ena", "mizuki")
    roles: [
      { label: "Your Role 1", tone: "kanade" },
      { label: "Your Role 2", tone: "mafuyu" },
      { label: "Your Role 3", tone: "ena" },
      { label: "Your Role 4", tone: "mizuki" }
    ],

    // 👉 [4] CÂU GIỚI THIỆU CHÍNH (Hiển thị kiểu tin nhắn ghim trong #profile-readme)
    bioTitle: "README.txt // 25:00",
    bioLines: [
      "Welcome to Nightcord at 25:00 — Edit your self-introduction in config.js.",
      "Add your favorite quote, hobbies, or midnight thoughts here."
    ],

    // 👉 [5] 4 Ô THÔNG TIN NHANH (PINNED SPECS)
    specs: [
      { key: "ALIAS / MBTI", value: "Edit in config.js" },
      { key: "FAV UNIT / SONG", value: "25時、ナイトコードで。" },
      { key: "MAIN HOBBY", value: "Edit in config.js" },
      { key: "ACTIVE HOURS", value: "25:00 — 03:00" }
    ]
  },

  // 👉 [6] DANH SÁCH MẠNG XÃ HỘI (Hiển thị trong kênh #social-embeds)
  // - id hỗ trợ icon: "discord", "facebook", "instagram", "tiktok", "github", "steam", "youtube", "twitter", "email", "link"
  // - tone viền trái: "kanade", "mafuyu", "ena", "mizuki"
  socials: [
    {
      id: "discord",
      name: "Discord",
      sublabel: "your_discord_username",
      note: "Add me on Discord / Nightcord.",
      url: "https://discord.com/users/YOUR_DISCORD_USER_ID",
      copyText: "your_discord_username",
      tone: "mafuyu"
    },
    {
      id: "facebook",
      name: "Facebook",
      sublabel: "your.facebook",
      note: "",
      url: "https://www.facebook.com/your.facebook",
      tone: "kanade"
    },
    {
      id: "instagram",
      name: "Instagram",
      sublabel: "@your.instagram",
      note: "",
      url: "https://www.instagram.com/your.instagram",
      tone: "mizuki"
    },
    {
      id: "github",
      name: "GitHub",
      sublabel: "yourgithub",
      note: "",
      url: "https://github.com/yourgithub",
      tone: "ena"
    },
    {
      id: "steam",
      name: "Steam",
      sublabel: "Your Steam",
      note: "",
      url: "https://steamcommunity.com/id/yourid",
      tone: "mafuyu"
    },
    {
      id: "email",
      name: "Contact Mail",
      sublabel: "youremail@gmail.com",
      note: "",
      url: "mailto:youremail@gmail.com",
      copyText: "youremail@gmail.com",
      tone: "kanade"
    }
  ],

  // 👉 [7] PLAYLIST NHẠC 25時、ナイトコードで。
  // - useFullDiscography: true -> Tự động nạp toàn bộ 92 bài hát chính thức của nhóm (42 Original + 50 Cover + 9 bản Full tải sẵn).
  // - Đổi thành false nếu bạn chỉ muốn dùng danh sách rút gọn bên dưới.
  audio: {
    defaultVolume: 0.45,
    useFullDiscography: true,
    startRandomTrack: true, // true -> Tự chọn ngẫu nhiên 1 bài trong 92 bài mỗi khi vào profile
    playlist: [
      {
        title: "アイディスマイル (IDSMILE)",
        artist: "25時、ナイトコードで。 × MEIKO",
        tag: "ORIGINAL",
        bpm: "126 BPM",
        url: "assets/bgm-idsmile.mp3",
        durationSec: 184.73,
        cover: "assets/members/mizuki.webp"
      },
      {
        title: "フォニイ (Phony)",
        artist: "25時、ナイトコードで。 × MEIKO",
        tag: "COVER",
        bpm: "170 BPM",
        url: "assets/bgm-phony.mp3",
        durationSec: 191.01,
        cover: "assets/members/mizuki.webp"
      },
      {
        title: "バグ (Bug)",
        artist: "25時、ナイトコードで。 × 鏡音レン",
        tag: "ORIGINAL",
        bpm: "194 BPM",
        url: "assets/bgm-bug.mp3",
        durationSec: 173.30,
        cover: "assets/members/mafuyu.webp"
      },
      {
        title: "命に嫌われている。(Hated by Life Itself)",
        artist: "宵崎 奏 × 初音ミク",
        tag: "COVER",
        bpm: "140 BPM",
        url: "assets/bgm-inochi.mp3",
        durationSec: 271.92,
        cover: "assets/members/kanade.webp"
      },
      {
        title: "愛して愛して愛して (Aishite×3)",
        artist: "朝比奈まふゆ × 東雲絵名 × 初音ミク",
        tag: "COVER",
        bpm: "134 BPM",
        url: "assets/bgm-aishite.mp3",
        durationSec: 258.01,
        cover: "assets/members/mafuyu.webp"
      },
      {
        title: "ベノム (Venom)",
        artist: "東雲絵名 × 暁山瑞希",
        tag: "COVER",
        bpm: "170 BPM",
        url: "assets/bgm-venom.mp3",
        durationSec: 195.80,
        cover: "assets/members/ena.webp"
      },
      {
        title: "ヴィラン (Villain)",
        artist: "朝比奈まふゆ × 暁山瑞希",
        tag: "COVER",
        bpm: "103 BPM",
        url: "assets/bgm-villain.mp3",
        durationSec: 201.40,
        cover: "assets/members/mizuki.webp"
      },
      {
        title: "悔やむと書いてミライ",
        artist: "25時、ナイトコードで。 × 初音ミク",
        tag: "ORIGINAL",
        bpm: "178 BPM",
        url: "assets/bgm-mirai.mp3",
        durationSec: 235.61,
        cover: "assets/members/kanade.webp"
      },
      {
        title: "カナデトモスソラ",
        artist: "25時、ナイトコードで。 × 巡音ルカ",
        tag: "ORIGINAL",
        bpm: "86 BPM",
        url: "assets/bgm-kanade.mp3",
        durationSec: 259.07,
        cover: "assets/members/ena.webp"
      }
    ]
  },

  // 👉 [8] CÀI ĐẶT GIAO DIỆN MẶC ĐỊNH
  theme: {
    defaultSekai: "nightcord", // "nightcord" (Phòng đêm 25:00) hoặc "empty" (誰もいないセカイ - Empty SEKAI)
    enableIntroSplash: true,
    enableUiSounds: true
  }
};
