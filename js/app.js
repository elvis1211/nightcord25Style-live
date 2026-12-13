/**
 * ============================================================
 *  25時、ナイトコードで。(NIGHTCORD AT 25:00) — MAIN CONTROLLER
 *  • 4+1 Live Member Mood Switching (Kanade / Mafuyu / Ena / Mizuki / Empty Miku)
 *  • Full-Bleed Dynamic 4★ Showcase + Marionette & Prism FX
 *  • Play "Untitled" -> Empty SEKAI (誰もいないセカイ) Shift
 *  • 9 Official Studio JP Game Voices + Seekable 4-Track 25-ji OST
 * ============================================================
 */
(function () {
  const cfg = window.PROFILE_CONFIG || {};
  const discordCfg = cfg.discord || {};
  const profileCfg = cfg.profile || {};
  const socialsCfg = Array.isArray(cfg.socials) ? cfg.socials : [];
  const audioCfg = cfg.audio || {};
  const themeCfg = cfg.theme || {};

  const $ = (id) => document.getElementById(id);

  const state = {
    channel: "readme",
    sekai: themeCfg.defaultSekai === "empty" ? "empty" : "nightcord",
    member: "kanade",
    activeSceneId: "rollcall",
    introDismissed: false,
    currentSpotify: null,
    toastTimer: null,
    voiceTimer: null,
    sessionTimer: null,
    autoCallTimer: null,
    autoCallEnabled: false,
    seqRunning: false,
    seqToken: 0,
    seqLines: [],
    seqStep: 0,
    seqLabel: "",
    seqHighlightChat: false
  };

  const MEMBERS = [
    {
      id: "kanade",
      name: "Kanade",
      alias: "K",
      jpName: "宵崎 奏",
      role: "Composer",
      va: "CV: 楠木ともり",
      color: "#BB6688",
      activity: "Composing at 25:00...",
      img: "assets/members/kanade.webp",
      card: "assets/kanade-card.webp?v=2",
      idx: 0,
      lines: [
        {
          voice: "kanade2",
          jp: "「…………。……もうこんな時間になってたんだ」",
          vi: "「......Đã tới giờ này rồi sao...」"
        },
        {
          voice: "kanade1",
          jp: "「（OWNの曲……またアップされてる）」",
          vi: "「(Nhạc của OWN... lại vừa được đăng lên rồi)」"
        },
        {
          voice: "sc2_k1",
          jp: "『わかった。わたしはもう少し作業してる』",
          vi: "「Hiểu rồi. Tớ sẽ làm nhạc thêm một chút nữa.」"
        },
        {
          voice: "sc1_k1",
          jp: "『みんな、いる？』",
          vi: "「Mọi người có ở đây không?」"
        }
      ]
    },
    {
      id: "mafuyu",
      name: "Mafuyu",
      alias: "Yuki",
      jpName: "朝比奈 まふゆ",
      role: "Lyricist",
      va: "CV: 田辺留依",
      color: "#8888CC",
      activity: "Writing lyrics...",
      img: "assets/members/mafuyu.webp",
      card: "assets/mafuyu-card.webp?v=2",
      idx: 0,
      lines: [
        {
          voice: "mafuyu1",
          jp: "「え？　私のを……ですか？」",
          vi: "「Hả? Dùng phần của em... sao ạ?」"
        },
        {
          voice: "mafuyu2",
          jp: "「そんな、私なんて全然。でも……せっかくですし、よろしくお願いします」",
          vi: "「Không đâu, em còn kém lắm. Nhưng... đã vậy thì mong mọi người giúp đỡ.」"
        },
        {
          voice: "sc2_ma1",
          jp: "『あ、もうこんな時間？』",
          vi: "「Ơ, đã tới giờ này rồi sao?」"
        },
        {
          voice: "sc2_ma2",
          jp: "『明日も学校あるし、そろそろ落ちるね』",
          vi: "「Mai vẫn phải đi học nên tớ chuẩn bị off đây.」"
        }
      ]
    },
    {
      id: "ena",
      name: "Ena",
      alias: "Enanan",
      jpName: "東雲 絵名",
      role: "Illustrator",
      va: "CV: 鈴木みのり",
      color: "#CCAA88",
      activity: "Painting MV art...",
      img: "assets/members/ena.webp",
      card: "assets/ena-card.webp?v=2",
      idx: 0,
      lines: [
        {
          voice: "ena1",
          jp: "「……ここの塗り、全然上手くいかない……」",
          vi: "「...Chỗ tô màu này chẳng ổn chút nào cả...」"
        },
        {
          voice: "ena2",
          jp: "「影の色が気持ち悪い気がする……。もうちょっと青くしてみたら……でもこれ以上は……」",
          vi: "「Màu đổ bóng cứ thấy kỳ kỳ... Thử ngả xanh thêm chút xem... nhưng hơn nữa thì...」"
        },
        {
          voice: "sc1_e1",
          jp: "『K、昨日言ってたイラスト、完成したよ！　見てくれる？』",
          vi: "「K ơi, bức minh họa hôm qua tớ nói xong rồi nè! Xem giúp tớ nhé?」"
        },
        {
          voice: "sc2_e1",
          jp: "『……ふぁ。昨日徹夜しちゃったし、私もそろそろ寝ようかな』",
          vi: "「...Haa. Hôm qua thức trắng rồi, chắc tớ cũng đi ngủ thôi.」"
        }
      ]
    },
    {
      id: "mizuki",
      name: "Mizuki",
      alias: "Amia",
      jpName: "暁山 瑞希",
      role: "MV Editor",
      va: "CV: 佐藤日向",
      color: "#DDAACC",
      activity: "Editing MV...",
      img: "assets/members/mizuki.webp",
      card: "assets/mizuki-card.webp?v=2",
      idx: 0,
      lines: [
        {
          voice: "mizuki1",
          jp: "「うーん、この素材、今回の動画にはちょっと合わないかもなー」",
          vi: "「Hmm, nguyên liệu này có vẻ hơi không hợp với video lần này nhỉ~」"
        },
        {
          voice: "mizuki2",
          jp: "「せっかくデザインはカワイイのに……。もう自分で作ろっかなぁ」",
          vi: "「Rõ ràng thiết kế dễ thương thế mà... Hay tự làm luôn cho rồi nhỉ~」"
        },
        {
          voice: "sc1_mi1",
          jp: "『いるよー！　今日もがんばろうねーっ♪』",
          vi: "「Có đâyy! Hôm nay cũng cùng cố gắng nha♪」"
        },
        {
          voice: "sc2_mi1",
          jp: "『えななんも雪もお疲れ！　また明日ね〜！』",
          vi: "「Enanan với Yuki vất vả rồi! Hẹn mai gặp lại nha~!」"
        }
      ]
    }
  ];

  const EMPTY_MIKU = {
    id: "miku",
    name: "Miku",
    alias: "Empty SEKAI",
    jpName: "初音ミク (誰もいないセカイ)",
    role: "Virtual Singer",
    va: "CV: 藤田咲",
    color: "#7BB6D4",
    activity: "Waiting in SEKAI...",
    img: "assets/members/miku.webp",
    card: "assets/empty-sekai-card.webp",
    idx: 0,
    voice: "miku1",
    jp: "「そして、ここはあの子の想いでできた場所。——あの子の、セカイ」",
    vi: "「Và nơi này được tạo nên từ nỗi lòng của cô ấy. —— SEKAI của cô ấy.」",
    lines: [
      {
        voice: "miku2",
        jp: "「……あなた達を待ってた」",
        vi: "「...Tớ đã đợi các cậu.」"
      },
      {
        voice: "miku1",
        jp: "「そして、ここはあの子の想いでできた場所。——あの子の、セカイ」",
        vi: "「Và nơi này được tạo nên từ nỗi lòng của cô ấy. —— SEKAI của cô ấy.」"
      },
      {
        voice: "miku3",
        jp: "「あなた達のいた世界とこのセカイは、『Untitled』で繋がってる」",
        vi: "「Thế giới của các cậu và SEKAI này kết nối với nhau bằng 'Untitled'.」"
      },
      {
        voice: "miku4",
        jp: "「——お願い、あの子を見つけて」",
        vi: "「—— Làm ơn, hãy tìm thấy cô ấy.」"
      },
      {
        voice: "miku5",
        jp: "「見つけてもらえて——よかったね」",
        vi: "「Được tìm thấy rồi —— thật tốt quá nhỉ.」"
      },
      {
        voice: "sc4_mk1",
        jp: "「わたしは、ミク」",
        vi: "「Tớ là... Miku.」"
      }
    ]
  };

  // 4 Canon Multi-Character Interactive Scenes (Real Official Project SEKAI JP Voices!)
  const DIALOGUE_SCENES = [
    {
      id: "rollcall",
      short: "01 ROLL CALL",
      title: "25:00 作業通話 // MIDNIGHT ROLL CALL",
      desc: "Cuộc gọi 25:00 hằng đêm — K điểm danh, Amia hào hứng, Enanan khoe tranh mới rồi cả nhóm nhận ra Yuki vắng mặt.",
      lines: [
        { member: "kanade", time: "25:00", voice: "sc1_k1", jp: "『みんな、いる？』", vi: "「Mọi người có ở đây không?」" },
        { member: "mizuki", time: "25:00", voice: "sc1_mi1", jp: "『いるよー！　今日もがんばろうねーっ♪』", vi: "「Có đâyy! Hôm nay cũng cùng cố gắng nha♪」" },
        { member: "ena", time: "25:01", voice: "sc1_e1", jp: "『K、昨日言ってたイラスト、完成したよ！　見てくれる？』", vi: "「K ơi, bức minh họa hôm qua tớ nói xong rồi nè! Xem giúp tớ nhé?」" },
        { member: "kanade", time: "25:01", voice: "sc1_k2", jp: "『うん。……あれ？　雪は？』", vi: "「Ừm. ...Ủa? Yuki đâu rồi?」" },
        { member: "mizuki", time: "25:02", voice: "sc1_mi2", jp: "『あれ？　ほんとだ、いないね。夕方はいたのに』", vi: "「Ơ? Đúng thật, không thấy đâu. Lúc chiều vẫn còn ở đây mà...」" }
      ]
    },
    {
      id: "goodnight",
      short: "02 GOODNIGHT",
      title: "25:00 おやすみ // LATE NIGHT SIGN-OFF",
      desc: "Kết thúc buổi làm nhạc rạng sáng — Yuki và Enanan đi ngủ trước, K vẫn nán lại viết nhạc, còn Amia chúc ngủ ngon cả nhóm.",
      lines: [
        { member: "mafuyu", time: "26:30", voice: "sc2_ma1", jp: "『あ、もうこんな時間？』", vi: "「Ơ, đã tới giờ này rồi sao?」" },
        { member: "mafuyu", time: "26:30", voice: "sc2_ma2", jp: "『明日も学校あるし、そろそろ落ちるね』", vi: "「Mai vẫn phải đi học nên tớ chuẩn bị off đây.」" },
        { member: "ena", time: "26:31", voice: "sc2_e1", jp: "『……ふぁ。昨日徹夜しちゃったし、私もそろそろ寝ようかな』", vi: "「...Haa. Hôm qua thức trắng rồi, chắc tớ cũng đi ngủ thôi.」" },
        { member: "kanade", time: "26:31", voice: "sc2_k1", jp: "『わかった。わたしはもう少し作業してる』", vi: "「Hiểu rồi. Tớ sẽ làm nhạc thêm một chút nữa.」" },
        { member: "mizuki", time: "26:32", voice: "sc2_mi1", jp: "『えななんも雪もお疲れ！　また明日ね〜！』", vi: "「Enanan với Yuki vất vả rồi! Hẹn mai gặp lại nha~!」" }
      ]
    },
    {
      id: "own",
      short: "03 OWN",
      title: "謎のクリエイター // RUMOR OF \"OWN\"",
      desc: "Enanan nhắc đến nhà soạn nhạc bí ẩn “OWN” đang gây bão 200k lượt xem khiến cả nhóm bàn tán sôi nổi trên Nightcord.",
      lines: [
        { member: "ena", time: "25:12", voice: "sc3_e1", jp: "『ねえ——“OWN”(オウン)って知ってる？』", vi: "「Này —— mọi người có biết “OWN” không?」" },
        { member: "kanade", time: "25:12", voice: "sc3_k1", jp: "『OWN……？』", vi: "「OWN...?」" },
        { member: "mizuki", time: "25:13", voice: "sc3_mi1", jp: "『あ！　知ってる知ってる！　一部で騒がれてるよね～！』", vi: "「À! Biết chứ biết chứ! Đang gây sốt lắm luôn đó~!」" },
        { member: "mafuyu", time: "25:13", voice: "sc3_ma1", jp: "『そうなの？　OWNって一体……？』", vi: "「Vậy sao? Rốt cuộc OWN là ai...?」" },
        { member: "ena", time: "25:14", voice: "sc3_e2", jp: "『URL貼っておくから聴いてみてよ。すごく、圧倒されちゃう曲だから』", vi: "「Tớ gửi link đây, nghe thử đi. Bài hát cuốn hút đến choáng ngợp luôn đó.」" }
      ]
    },
    {
      id: "sekai",
      short: "04 SEKAI",
      title: "誰もいないセカイ // FIRST MEETING",
      desc: "Lần đầu Mizuki, Kanade và Ena lạc vào Empty SEKAI, giới thiệu tên thật cho nhau và gặp Hatsune Miku của thế giới trống rỗng.",
      lines: [
        { member: "mizuki", time: "??:??", voice: "sc4_mi1", jp: "「ちなみに、ボクの名前は暁山瑞希！　よろしくね、奏ー♪　で、えななんは？」", vi: "「Nhân tiện, tên tớ là Akiyama Mizuki! Rất vui được gặp, Kanade~♪ Còn Enanan thì sao?」" },
        { member: "kanade", time: "??:??", voice: "sc4_k1", jp: "「わかった、瑞希、絵名」", vi: "「Hiểu rồi, Mizuki, Ena.」" },
        { member: "ena", time: "??:??", voice: "sc4_e1", jp: "「……な、なんか照れるけど……よろしくね、奏」", vi: "「...Tự nhiên thấy hơi ngại ghê... Rất vui được gặp cậu, Kanade.」" },
        { member: "kanade", time: "??:??", voice: "sc4_k2", jp: "「あそこに、誰かいる……」", vi: "「Đằng kia... có ai đó...」" },
        { member: "miku", time: "??:??", voice: "sc4_mk1", jp: "「わたしは、ミク」", vi: "「Tớ là... Miku.」" },
        { member: "miku", time: "??:??", voice: "miku1", jp: "「そして、ここはあの子の想いでできた場所。——あの子の、セカイ」", vi: "「Và nơi này được tạo nên từ nỗi lòng của cô ấy. —— SEKAI của cô ấy.」" }
      ]
    }
  ];

  // Quick 2-Turn Canon Interactions when Clicking Any Floating Member Voice Orb!
  const MEMBER_INTERACTIONS = {
    kanade: [
      {
        label: "K ⇄ Amia // 25:00 CALL",
        lines: [
          { member: "kanade", voice: "sc1_k1", jp: "『みんな、いる？』", vi: "「Mọi người có ở đây không?」" },
          { member: "mizuki", voice: "sc1_mi1", jp: "『いるよー！　今日もがんばろうねーっ♪』", vi: "「Có đâyy! Hôm nay cũng cùng cố gắng nha♪」" }
        ]
      },
      {
        label: "K ⇄ Yuki // OWN'S MELODY",
        lines: [
          { member: "kanade", voice: "sc5_k1", jp: "『この曲——雪が作ったんじゃない？』", vi: "「Bản nhạc này —— chẳng phải do Yuki sáng tác sao?」" },
          { member: "mafuyu", voice: "sc5_ma1", jp: "『え？』", vi: "「Hả...?」" }
        ]
      }
    ],
    mafuyu: [
      {
        label: "Yuki ⇄ K // LATE NIGHT",
        lines: [
          { member: "mafuyu", voice: "sc2_ma2", jp: "『明日も学校あるし、そろそろ落ちるね』", vi: "「Mai vẫn phải đi học nên tớ chuẩn bị off đây.」" },
          { member: "kanade", voice: "sc2_k1", jp: "『わかった。わたしはもう少し作業してる』", vi: "「Hiểu rồi. Tớ sẽ làm nhạc thêm một chút nữa.」" }
        ]
      },
      {
        label: "Yuki ⇄ Enanan // 25:00",
        lines: [
          { member: "mafuyu", voice: "sc2_ma1", jp: "『あ、もうこんな時間？』", vi: "「Ơ, đã tới giờ này rồi sao?」" },
          { member: "ena", voice: "sc2_e1", jp: "『……ふぁ。昨日徹夜しちゃったし、私もそろそろ寝ようかな』", vi: "「...Haa. Hôm qua thức trắng rồi, chắc tớ cũng đi ngủ thôi.」" }
        ]
      }
    ],
    ena: [
      {
        label: "Enanan ⇄ K // NEW ART",
        lines: [
          { member: "ena", voice: "sc1_e1", jp: "『K、昨日言ってたイラスト、完成したよ！　見てくれる？』", vi: "「K ơi, bức minh họa hôm qua tớ nói xong rồi nè! Xem giúp tớ nhé?」" },
          { member: "kanade", voice: "sc1_k2", jp: "『うん。……あれ？　雪は？』", vi: "「Ừm. ...Ủa? Yuki đâu rồi?」" }
        ]
      },
      {
        label: "Enanan ⇄ Amia // GOODNIGHT",
        lines: [
          { member: "ena", voice: "sc2_e1", jp: "『……ふぁ。昨日徹夜しちゃったし、私もそろそろ寝ようかな』", vi: "「...Haa. Hôm qua thức trắng rồi, chắc tớ cũng đi ngủ thôi.」" },
          { member: "mizuki", voice: "sc2_mi1", jp: "『えななんも雪もお疲れ！　また明日ね〜！』", vi: "「Enanan với Yuki vất vả rồi! Hẹn mai gặp lại nha~!」" }
        ]
      }
    ],
    mizuki: [
      {
        label: "Amia ⇄ Enanan // REAL NAMES",
        lines: [
          { member: "mizuki", voice: "sc4_mi1", jp: "「ちなみに、ボクの名前は暁山瑞希！　よろしくね、奏ー♪　で、えななんは？」", vi: "「Nhân tiện, tên tớ là Akiyama Mizuki! Rất vui được gặp, Kanade~♪ Còn Enanan thì sao?」" },
          { member: "ena", voice: "sc4_e1", jp: "「……な、なんか照れるけど……よろしくね、奏」", vi: "「...Tự nhiên thấy hơi ngại ghê... Rất vui được gặp cậu, Kanade.」" }
        ]
      },
      {
        label: "Amia ⇄ Yuki // RUMOR",
        lines: [
          { member: "mizuki", voice: "sc3_mi1", jp: "『あ！　知ってる知ってる！　一部で騒がれてるよね～！』", vi: "「À! Biết chứ biết chứ! Đang gây sốt lắm luôn đó~!」" },
          { member: "mafuyu", voice: "sc3_ma1", jp: "『そうなの？　OWNって一体……？』", vi: "「Vậy sao? Rốt cuộc OWN là ai...?」" }
        ]
      }
    ]
  };

  // Canon Empty SEKAI Miku x 25-ji Real-Voice Interactions (active when inside Empty SEKAI!)
  const EMPTY_SEKAI_INTERACTIONS = [
    {
      label: "Miku ⇄ Kanade // WAITING IN SEKAI",
      lines: [
        { member: "miku", voice: "miku2", jp: "「……あなた達を待ってた」", vi: "「...Tớ đã đợi các cậu.」" },
        { member: "kanade", voice: "mk_k1", jp: "「待ってた……？ じゃあ、わたし達のことを知って……？」", vi: "「Đợi bọn tớ...? Vậy cậu biết về bọn tớ sao...?」" },
        { member: "miku", voice: "mk_un", jp: "「うん」", vi: "「Ừm.」" }
      ]
    },
    {
      label: "Miku ⇄ Mizuki // UNTITLED CONNECTION",
      lines: [
        { member: "mizuki", voice: "mk_mi1", jp: "「へえ～。じゃあもしかして、ボク達をここに呼んだのもミクってこと？」", vi: "「Ồ~. Vậy chẳng lẽ người gọi tụi tớ tới đây cũng là Miku sao?」" },
        { member: "miku", voice: "mk_half", jp: "「……半分、そう。呼んだのは、わたしと……そしてあの子」", vi: "「...Một nửa là vậy. Người gọi đến là tớ... và cô ấy nữa.」" },
        { member: "miku", voice: "miku3", jp: "「あなた達のいた世界とこのセカイは、『Untitled』で繋がってる」", vi: "「Thế giới của các cậu và SEKAI này kết nối với nhau bằng 'Untitled'.」" }
      ]
    },
    {
      label: "Miku ⇄ Mafuyu // EMPTY SEKAI",
      lines: [
        { member: "mafuyu", voice: "mk_ma1", jp: "「……ミク、どうしてここに人がいるの？」", vi: "「...Miku, sao ở đây lại có người khác?」" },
        { member: "miku", voice: "mk_alone", jp: "「……あなたは、本当にひとりで見つけられるの？」", vi: "「...Cậu có thật sự tự tìm thấy một mình được không?」" },
        { member: "miku", voice: "miku5", jp: "「見つけてもらえて——よかったね」", vi: "「Được tìm thấy rồi —— thật tốt quá nhỉ.」" }
      ]
    },
    {
      label: "Miku ⇄ Ena // VIRTUAL SINGER?!",
      lines: [
        { member: "miku", voice: "sc4_mk1", jp: "「わたしは、ミク」", vi: "「Tớ là... Miku.」" },
        { member: "ena", voice: "mk_e1", jp: "「いや、ミクってバーチャル・シンガーでしょ？ こんなところにいるわけないじゃん！」", vi: "「Khoan, Miku là Virtual Singer đúng không? Làm sao ở chỗ thế này được chứ!」" },
        { member: "miku", voice: "miku4", jp: "「——お願い、あの子を見つけて」", vi: "「—— Làm ơn, hãy tìm thấy cô ấy.」" }
      ]
    }
  ];

  const ICONS = {
    discord: `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg>`,
    facebook: `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M22.675 0h-21.35C.597 0 0 .597 0 1.326v21.348C0 23.403.597 24 1.326 24H12.82v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116C23.403 24 24 23.403 24 22.674V1.326C24 .597 23.403 0 22.675 0z"/></svg>`,
    instagram: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>`,
    tiktok: `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z"/></svg>`,
    github: `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>`,
    steam: `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658a3.387 3.387 0 0 1 1.912-.593c.064 0 .125.004.188.006l2.861-4.142V8.91a4.528 4.528 0 0 1 4.524-4.524 4.528 4.528 0 0 1 4.524 4.524 4.528 4.528 0 0 1-4.524 4.524h-.105l-4.076 2.911c0 .052.004.105.004.159 0 1.875-1.515 3.396-3.39 3.396a3.406 3.406 0 0 1-3.362-2.898L.453 15.025C1.838 20.194 6.469 24 11.979 24 18.627 24 24 18.627 24 12S18.627 0 11.979 0z"/></svg>`,
    youtube: `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.38.56A3.02 3.02 0 0 0 .5 6.2 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.8 3.02 3.02 0 0 0 2.12 2.14c1.88.56 9.38.56 9.38.56s7.5 0 9.38-.56a3.02 3.02 0 0 0 2.12-2.14A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>`,
    twitter: `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`,
    email: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22,6 12,13 2,6"/></svg>`,
    link: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
    copy: `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`
  };

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  function formatTime(sec) {
    const s = Number.isFinite(sec) && sec > 0 ? Math.floor(sec) : 0;
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }

  function showToast(msg) {
    const el = $("nc-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => el.classList.remove("show"), 2300);
  }

  async function copyToClipboard(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`COPIED // ${label || text}`);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); showToast(`COPIED // ${label || text}`); } catch { showToast("COPY FAILED"); }
      document.body.removeChild(ta);
    }
  }

  function updateClock() {
    const tz = profileCfg.timezone || "Asia/Ho_Chi_Minh";
    const now = new Date();
    const fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: tz,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    });
    const parts = fmt.format(now).split(":");
    const hNum = parseInt(parts[0], 10);
    const hh = hNum < 5 ? String(hNum + 24) : parts[0];
    const str = `${hh}:${parts[1]}:${parts[2]}`;
    $("hud-clock").textContent = str;
    if ($("intro-clock")) $("intro-clock").textContent = hNum < 5 ? str : `25:${parts[1]}:${parts[2]}`;
  }

  function getMember(id) {
    if (id === "miku") return EMPTY_MIKU;
    return MEMBERS.find((m) => m.id === id) || MEMBERS[0];
  }

  function clearSpeakingHighlights() {
    document.querySelectorAll(".vc-orb-btn.speaking").forEach((el) => el.classList.remove("speaking"));
    document.querySelectorAll(".chat-msg.active-msg").forEach((el) => el.classList.remove("active-msg"));
  }

  function init() {
    updateClock();
    setInterval(updateClock, 1000);

    const fullDiscography = Array.isArray(window.NIIGO_DISCOGRAPHY) ? window.NIIGO_DISCOGRAPHY : [];
    const effectivePlaylist = (audioCfg.useFullDiscography !== false && fullDiscography.length)
      ? fullDiscography
      : (Array.isArray(audioCfg.playlist) ? audioCfg.playlist : []);
    const resolvedAudioCfg = Object.assign({}, audioCfg, { playlist: effectivePlaylist });

    const ambient = new window.NightcordAmbientCanvas($("nc-ambient-canvas"));
    const audioEngine = new window.NightcordAudioEngine(resolvedAudioCfg);
    audioEngine.uiSounds = themeCfg.enableUiSounds !== false;
    ambient.attachAudio(audioEngine);
    ambient.start();

    const dawVis = new window.DawVisualizer($("daw-spectrum-canvas"), audioEngine);
    dawVis.start();

    // Official Roaming Project SEKAI Area Chibis (Kanade, Mafuyu, Ena, Mizuki + Empty SEKAI Miku)
    let chibiStage = null;
    if (window.NightcordChibiStage && $("niigo-chibi-layer")) {
      chibiStage = new window.NightcordChibiStage($("niigo-chibi-layer"), {
        onChibiClick: () => {
          audioEngine.playChime([783.99, 1046.5], 0.11, 0.022);
        }
      });
      chibiStage.init();
    }

    // Smooth 60 FPS 3D Depth Parallax + Glass Panel Tilt + Cursor Specular Spotlight
    const panelEl = $("niigo-panel");
    const rootStyle = document.documentElement.style;
    let targetPx = 0, targetPy = 0, curPx = 0, curPy = 0;
    let targetTx = 0, targetTy = 0, curTx = 0, curTy = 0;
    window.addEventListener("pointermove", (e) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      targetPx = nx;
      targetPy = ny;
      targetTx = nx * 2.4;
      targetTy = -ny * 2.1;
      if (panelEl) {
        const rect = panelEl.getBoundingClientRect();
        const sx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
        const sy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
        panelEl.style.setProperty("--spot-x", `${Math.max(-20, Math.min(120, sx)).toFixed(1)}%`);
        panelEl.style.setProperty("--spot-y", `${Math.max(-20, Math.min(120, sy)).toFixed(1)}%`);
      }
    }, { passive: true });
    window.addEventListener("pointerleave", () => { targetPx = 0; targetPy = 0; targetTx = 0; targetTy = 0; });

    (function parallaxTick() {
      curPx += (targetPx - curPx) * 0.08;
      curPy += (targetPy - curPy) * 0.08;
      curTx += (targetTx - curTx) * 0.09;
      curTy += (targetTy - curTy) * 0.09;
      rootStyle.setProperty("--px", curPx.toFixed(4));
      rootStyle.setProperty("--py", curPy.toFixed(4));
      rootStyle.setProperty("--tilt-x", curTx.toFixed(3));
      rootStyle.setProperty("--tilt-y", curTy.toFixed(3));
      requestAnimationFrame(parallaxTick);
    })();

    function triggerGlitchPulse(el) {
      if (!el) return;
      el.classList.remove("glitch-pulse");
      void el.offsetWidth;
      el.classList.add("glitch-pulse");
    }

    // Per-Background Horizontal Flip Preference (saved in localStorage so each card BG keeps user's orientation!)
    const BG_FLIP_KEY = "niigo_bg_flips_v1";
    let savedBgFlips = {};
    try {
      const raw = JSON.parse(localStorage.getItem(BG_FLIP_KEY) || "{}");
      if (raw && typeof raw === "object") savedBgFlips = raw;
    } catch {}

    function getCurrentBgKey() {
      const art = $("niigo-stage-art");
      if (!art) return "";
      const bg = art.style.backgroundImage || "";
      return `${state.sekai}:${state.member}:${bg}`;
    }

    function applySavedBgFlip() {
      const art = $("niigo-stage-art");
      const btn = $("btn-flip-bg");
      if (!art) return;
      const key = getCurrentBgKey();
      const userFlip = savedBgFlips[key] === -1 ? -1 : 1;
      art.style.setProperty("--user-flip", String(userFlip));
      if (btn) {
        const isFlipped = userFlip === -1;
        btn.classList.toggle("active", isFlipped);
        btn.setAttribute("aria-pressed", String(isFlipped));
      }
    }

    if ($("btn-flip-bg")) {
      $("btn-flip-bg").addEventListener("click", () => {
        const art = $("niigo-stage-art");
        if (!art) return;
        const key = getCurrentBgKey();
        const cur = savedBgFlips[key] === -1 ? -1 : 1;
        const next = cur === -1 ? 1 : -1;
        if (next === 1) delete savedBgFlips[key];
        else savedBgFlips[key] = -1;
        try { localStorage.setItem(BG_FLIP_KEY, JSON.stringify(savedBgFlips)); } catch {}
        applySavedBgFlip();
        audioEngine.playChime([587.33, 783.99], 0.09, 0.022);
        const effFlip = (parseFloat(getComputedStyle(art).getPropertyValue("--art-flip")) || 1) * next;
        showToast(effFlip < 0 ? "BG FLIP // Đã lật ngang hình nền" : "BG FLIP // Chiều gốc (không lật)");
      });
    }

    // Dynamic 4-Member Mood & 4★ Backdrop Switcher
    function setActiveMember(memberId) {
      const m = MEMBERS.find((x) => x.id === memberId);
      if (!m) return;
      const changed = state.member !== m.id;
      state.member = m.id;
      document.body.setAttribute("data-member", m.id);
      ambient.setMember(m.id);
      if (state.sekai !== "empty") {
        const art = $("niigo-stage-art");
        art.style.backgroundImage = `url("${m.card}")`;
        applySavedBgFlip();
        $("hud-mood").textContent = `${m.name} (${m.alias}) // ${m.jpName}`;
        if (changed) {
          art.classList.add("mood-shifting");
          setTimeout(() => art.classList.remove("mood-shifting"), 380);
          triggerGlitchPulse($("vm-main"));
          triggerGlitchPulse($("hud-mood"));
        }
      }
      document.querySelectorAll(".vc-orb-btn").forEach((b) => {
        b.classList.toggle("active-mood", b.dataset.member === m.id);
      });
    }

    function stopDialogue(hideBanner = true) {
      state.seqToken += 1;
      state.seqRunning = false;
      state.seqLines = [];
      state.seqStep = 0;
      clearTimeout(state.voiceTimer);
      clearTimeout(state.sessionTimer);
      audioEngine.stopVoice();
      clearSpeakingHighlights();
      $("btn-play-session").textContent = "▶ PLAY SCENE";
      $("btn-random-call").classList.remove("active");
      $("vb-next").hidden = true;
      if (hideBanner) $("nc-voice-banner").hidden = true;
    }

    function showBannerForLine(memberId, lineObj, meta = {}) {
      const m = getMember(memberId);
      clearSpeakingHighlights();
      if (memberId !== "miku") setActiveMember(memberId);

      const orbEl = document.querySelector(`.vc-orb-btn[data-member="${memberId}"]`);
      if (orbEl) orbEl.classList.add("speaking");
      if (typeof meta.chatIndex === "number" && meta.chatIndex >= 0) {
        const msgEl = document.querySelector(`.chat-msg[data-idx="${meta.chatIndex}"]`);
        if (msgEl) {
          msgEl.classList.add("active-msg");
          if (state.channel === "chat") msgEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      }

      if (meta.sceneLabel) {
        $("vb-scene-tag").textContent = meta.sceneLabel;
        $("vb-scene-row").hidden = false;
      } else {
        $("vb-scene-row").hidden = true;
      }
      $("vb-next").hidden = !meta.hasNext;

      $("vb-avatar").src = m.img;
      $("vb-name").textContent = `${m.name} (${m.alias}) // ${m.jpName}`;
      $("vb-va").textContent = m.va;
      $("vb-jp").textContent = lineObj.jp;
      $("vb-vi").textContent = lineObj.vi || "";
      $("nc-voice-banner").hidden = false;
    }

    function speakVoiceClip(memberId, lineObj, chatIndex = -1) {
      stopDialogue(false);
      const token = state.seqToken;
      showBannerForLine(memberId, lineObj, { chatIndex, hasNext: false });

      audioEngine.playVoice(lineObj.voice, () => {
        if (state.seqToken !== token) return;
        clearSpeakingHighlights();
        state.voiceTimer = setTimeout(() => {
          if (state.seqToken === token) $("nc-voice-banner").hidden = true;
        }, 1600);
      });
    }

    function playDialogueSequence(lines, opts = {}) {
      if (!Array.isArray(lines) || !lines.length) return;
      stopDialogue(false);
      const token = state.seqToken;
      state.seqRunning = true;
      state.seqLines = lines;
      state.seqStep = 0;
      state.seqLabel = opts.label || "25:00 作業通話";
      state.seqHighlightChat = Boolean(opts.highlightChat);
      if (opts.fromSceneBtn) $("btn-play-session").textContent = "■ STOP SCENE";
      if (opts.fromRandomBtn) $("btn-random-call").classList.add("active");

      const runStep = (idx) => {
        if (state.seqToken !== token) return;
        if (idx >= state.seqLines.length) {
          state.seqRunning = false;
          $("btn-play-session").textContent = "▶ PLAY SCENE";
          $("btn-random-call").classList.remove("active");
          $("vb-next").hidden = true;
          clearSpeakingHighlights();
          state.voiceTimer = setTimeout(() => {
            if (state.seqToken === token) $("nc-voice-banner").hidden = true;
          }, 1800);
          return;
        }
        state.seqStep = idx;
        const item = state.seqLines[idx];
        const hasNext = idx + 1 < state.seqLines.length;
        showBannerForLine(item.member, item, {
          sceneLabel: state.seqLabel,
          turnText: `${idx + 1} / ${state.seqLines.length}`,
          chatIndex: state.seqHighlightChat ? idx : -1,
          hasNext
        });
        audioEngine.playVoice(item.voice, () => {
          if (state.seqToken !== token) return;
          clearSpeakingHighlights();
          state.sessionTimer = setTimeout(() => runStep(idx + 1), hasNext ? 520 : 1200);
        });
      };

      runStep(0);
    }

    function advanceDialogue() {
      if (!state.seqRunning) return;
      const nextIdx = state.seqStep + 1;
      if (nextIdx >= state.seqLines.length) {
        stopDialogue(true);
        return;
      }
      const lines = state.seqLines.slice(nextIdx);
      const label = state.seqLabel;
      const highlightChat = state.seqHighlightChat;
      const total = state.seqLines.length;
      const offset = nextIdx;
      stopDialogue(false);
      const token = state.seqToken;
      state.seqRunning = true;
      state.seqLines = lines;
      state.seqLabel = label;
      state.seqHighlightChat = highlightChat;

      const runOffsetStep = (localIdx) => {
        if (state.seqToken !== token) return;
        if (localIdx >= lines.length) {
          stopDialogue(true);
          return;
        }
        state.seqStep = localIdx;
        const item = lines[localIdx];
        const hasNext = localIdx + 1 < lines.length;
        showBannerForLine(item.member, item, {
          sceneLabel: label,
          turnText: `${offset + localIdx + 1} / ${total}`,
          chatIndex: highlightChat ? offset + localIdx : -1,
          hasNext
        });
        audioEngine.playVoice(item.voice, () => {
          if (state.seqToken !== token) return;
          clearSpeakingHighlights();
          state.sessionTimer = setTimeout(() => runOffsetStep(localIdx + 1), hasNext ? 520 : 1200);
        });
      };
      runOffsetStep(0);
    }

    // Render Profile, Links, Voice Orbs & Chat Log
    const name = profileCfg.displayName || "Your Name";
    const handle = profileCfg.handle || "@yourhandle";
    document.title = profileCfg.siteTitle || `${name} // 25時、ナイトコードで。`;
    $("display-name").textContent = name;
    $("profile-handle").textContent = handle;
    if (profileCfg.nightcordAlias) $("nightcord-alias").textContent = profileCfg.nightcordAlias;
    if (profileCfg.statusLine) $("profile-status-line").textContent = profileCfg.statusLine;
    if (profileCfg.defaultAvatar) $("profile-avatar").src = profileCfg.defaultAvatar;

    const rolesEl = $("roles-container");
    rolesEl.innerHTML = "";
    (profileCfg.roles || []).forEach((r) => {
      const sp = document.createElement("span");
      sp.className = `nc-role-pill${r.tone ? " tone-" + r.tone : ""}`;
      sp.innerHTML = `<span class="nc-role-dot"></span><span>${escapeHtml(r.label)}</span>`;
      rolesEl.appendChild(sp);
    });

    if (profileCfg.bioTitle) $("bio-title").textContent = profileCfg.bioTitle;
    const bioEl = $("bio-lines");
    bioEl.innerHTML = "";
    (profileCfg.bioLines || []).forEach((line) => {
      const p = document.createElement("p");
      p.textContent = line;
      bioEl.appendChild(p);
    });

    const specsEl = $("specs-grid");
    specsEl.innerHTML = "";
    (profileCfg.specs || []).forEach((s) => {
      const div = document.createElement("div");
      div.className = "spec-item";
      div.innerHTML = `<div class="spec-k">${escapeHtml(s.key)}</div><div class="spec-v">${escapeHtml(s.value)}</div>`;
      specsEl.appendChild(div);
    });

    const linksEl = $("social-links");
    linksEl.innerHTML = "";
    socialsCfg.forEach((s) => {
      const a = document.createElement("a");
      a.className = `nc-social-embed${s.tone ? " tone-" + s.tone : ""}`;
      a.href = s.url || "#";
      if (!String(s.url || "").startsWith("mailto:")) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
      const noteHtml = s.note ? `<div class="se-note">${escapeHtml(s.note)}</div>` : "";
      const copyHtml = s.copyText
        ? `<button type="button" class="se-copy" data-copy="${escapeHtml(s.copyText)}" data-label="${escapeHtml(s.name)}" aria-label="Copy ${escapeHtml(s.name)}">${ICONS.copy}</button>`
        : "";
      a.innerHTML = `
        <span class="se-icon">${ICONS[s.id] || ICONS.link}</span>
        <span class="se-text">
          <div class="se-name">${escapeHtml(s.name)}</div>
          <div class="se-sub">${escapeHtml(s.sublabel || "")}</div>
          ${noteHtml}
        </span>
        <span class="se-actions">${copyHtml}<span class="se-arrow">↗</span></span>
      `;
      const cbtn = a.querySelector(".se-copy");
      if (cbtn) {
        cbtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          audioEngine.playChime([659.25, 880], 0.12, 0.025);
          copyToClipboard(cbtn.dataset.copy, cbtn.dataset.label);
        });
      }
      linksEl.appendChild(a);
    });

    // Floating Right 25:00 Member Voice Orbs (+ Empty SEKAI Miku Orb when in Empty SEKAI!)
    const orbsEl = $("vc-member-list");
    orbsEl.innerHTML = "";

    const mikuOrbBtn = document.createElement("button");
    mikuOrbBtn.type = "button";
    mikuOrbBtn.className = "vc-orb-btn is-sekai-miku";
    mikuOrbBtn.dataset.member = "miku";
    mikuOrbBtn.style.setProperty("--orb-col", EMPTY_MIKU.color);
    mikuOrbBtn.title = `${EMPTY_MIKU.name} (${EMPTY_MIKU.jpName}) — Bấm để nghe voice 25-ji Miku trong Empty SEKAI`;
    mikuOrbBtn.hidden = state.sekai !== "empty";
    mikuOrbBtn.innerHTML = `
      <span class="vc-orb-meta">
        <span class="vc-orb-name">${EMPTY_MIKU.name}<em>${EMPTY_MIKU.alias}</em></span>
        <span class="vc-orb-act">${EMPTY_MIKU.role} • ${EMPTY_MIKU.activity}</span>
      </span>
      <span class="vc-orb-ring">
        <img class="vc-orb-img" src="${EMPTY_MIKU.img}" alt="${EMPTY_MIKU.name}" />
      </span>
    `;
    mikuOrbBtn.addEventListener("click", () => {
      const lineObj = EMPTY_MIKU.lines[EMPTY_MIKU.idx % EMPTY_MIKU.lines.length];
      EMPTY_MIKU.idx = (EMPTY_MIKU.idx + 1) % EMPTY_MIKU.lines.length;
      if (state.sekai === "empty") {
        $("niigo-stage-art").style.backgroundImage = `url("${EMPTY_MIKU.card}")`;
        $("hud-mood").textContent = `${EMPTY_MIKU.name} (${EMPTY_MIKU.alias}) // ${EMPTY_MIKU.jpName}`;
        document.querySelectorAll(".vc-orb-btn").forEach((b) => b.classList.toggle("active-mood", b === mikuOrbBtn));
      }
      speakVoiceClip("miku", lineObj);
    });
    orbsEl.appendChild(mikuOrbBtn);

    MEMBERS.forEach((m) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `vc-orb-btn${m.id === state.member ? " active-mood" : ""}`;
      btn.dataset.member = m.id;
      btn.style.setProperty("--orb-col", m.color);
      btn.title = `${m.name} (${m.jpName}) — Bấm để đổi nền 4★ & nghe voice cá nhân`;
      btn.innerHTML = `
        <span class="vc-orb-meta">
          <span class="vc-orb-name">${m.name}<em>${m.alias}</em></span>
          <span class="vc-orb-act">${m.role} • ${m.activity}</span>
        </span>
        <span class="vc-orb-ring">
          <img class="vc-orb-img" src="${m.img}" alt="${m.name}" />
        </span>
      `;
      btn.addEventListener("click", () => {
        const lineObj = m.lines[m.idx % m.lines.length];
        m.idx = (m.idx + 1) % m.lines.length;
        speakVoiceClip(m.id, lineObj);
      });
      orbsEl.appendChild(btn);
    });

    // Multi-Scene Canon 25:00 Voice Log Renderer
    function getActiveScene() {
      return DIALOGUE_SCENES.find((s) => s.id === state.activeSceneId) || DIALOGUE_SCENES[0];
    }

    function renderChatScene(sceneId) {
      state.activeSceneId = sceneId;
      const scene = getActiveScene();
      document.querySelectorAll(".chat-scene-pill").forEach((p) => {
        const on = p.dataset.scene === scene.id;
        p.classList.toggle("active", on);
        p.setAttribute("aria-selected", String(on));
      });
      $("chat-scene-desc").textContent = `${scene.title} — ${scene.desc}`;

      const chatEl = $("chat-messages");
      chatEl.innerHTML = "";
      scene.lines.forEach((item, idx) => {
        const m = getMember(item.member);
        const row = document.createElement("div");
        row.className = "chat-msg";
        row.dataset.idx = String(idx);
        row.innerHTML = `
          <img class="chat-av" src="${m.img}" alt="${m.name}" />
          <div class="chat-content">
            <div class="chat-head">
              <span class="chat-author author-${m.id}">${m.name} (${m.alias}) // ${m.jpName}</span>
              <span class="chat-time">${item.time}</span>
            </div>
            <div class="chat-jp">${escapeHtml(item.jp)}</div>
            <div class="chat-vi">${escapeHtml(item.vi)}</div>
            <button type="button" class="chat-voice-pill">▶ VOICE • ${m.va}</button>
          </div>
        `;
        row.querySelector(".chat-voice-pill").addEventListener("click", () => speakVoiceClip(item.member, item, idx));
        chatEl.appendChild(row);
      });
    }

    const sceneTabsEl = $("chat-scene-tabs");
    sceneTabsEl.innerHTML = "";
    DIALOGUE_SCENES.forEach((sc) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `chat-scene-pill${sc.id === state.activeSceneId ? " active" : ""}`;
      b.dataset.scene = sc.id;
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(sc.id === state.activeSceneId));
      b.textContent = sc.short;
      b.addEventListener("click", () => {
        stopDialogue(true);
        audioEngine.playChime([587.33], 0.08, 0.02);
        renderChatScene(sc.id);
      });
      sceneTabsEl.appendChild(b);
    });
    renderChatScene(state.activeSceneId);

    // Official Project SEKAI 5-Member Unit Formation Builder (267 Official Cards)
    let unitBuilder = null;
    if (window.SekaiUnitBuilder && $("sekai-deck-5")) {
      unitBuilder = new window.SekaiUnitBuilder({
        onChime: (f, d, v) => audioEngine.playChime(f, d, v),
        onToast: (msg) => showToast(msg),
        onSetStageBg: (card, artUrl, charMeta) => {
          if (state.sekai === "empty") setSekai("nightcord", false);
          const art = $("niigo-stage-art");
          art.style.backgroundImage = `url("${artUrl}")`;
          applySavedBgFlip();
          art.classList.add("mood-shifting");
          setTimeout(() => art.classList.remove("mood-shifting"), 420);
          ambient.triggerMoodBurst();
          $("hud-mood").textContent = `${charMeta ? charMeta.jp : "25-ji"} // ${card.t}`;
          showToast(`STAGE BG // ${card.t}`);
        }
      });
      unitBuilder.init();
    }

    // Playable Project SEKAI 3D Perspective Rhythm Live (Uses 92 Songs + 04 UNIT Deck!)
    let rhythmLive = null;
    if (window.SekaiRhythmLive && $("live-canvas")) {
      rhythmLive = new window.SekaiRhythmLive({
        audioEngine,
        getUnitInfo: () => (unitBuilder ? unitBuilder.getLiveSnapshot() : { power: 155000, cards: [] }),
        onToast: (msg) => showToast(msg)
      });
      rhythmLive.init();
    }

    // Tab Navigation
    const tabs = ["readme", "links", "daw", "unit", "live"];
    function switchChannel(chId, playSfx = true) {
      if (!tabs.includes(chId)) return;
      state.channel = chId;
      if (playSfx) audioEngine.playChime([523.25], 0.08, 0.02);
      document.querySelectorAll(".ntab").forEach((b) => {
        const on = b.dataset.channel === chId;
        b.classList.toggle("active", on);
        b.setAttribute("aria-selected", String(on));
      });
      tabs.forEach((k) => {
        const sec = $(`view-${k}`);
        if (!sec) return;
        const on = k === chId;
        sec.hidden = !on;
        sec.classList.toggle("active", on);
      });
      $("ws-feed").scrollTop = 0;
      if (chId === "live" && rhythmLive) {
        if (playSfx) rhythmLive.unlockLiveAudioForMobile?.();
        rhythmLive.syncPrepUI();
      }
    }
    document.querySelectorAll(".ntab").forEach((btn) => btn.addEventListener("click", () => switchChannel(btn.dataset.channel, true)));

    // Empty SEKAI ("Untitled") Rift Switch
    function setSekai(mode, animated = true) {
      const isEmpty = mode === "empty";
      state.sekai = isEmpty ? "empty" : "nightcord";

      const applyState = () => {
        document.body.setAttribute("data-sekai", state.sekai);
        ambient.setEmptySekai(isEmpty);
        if (chibiStage && typeof chibiStage.setEmptySekai === "function") {
          chibiStage.setEmptySekai(isEmpty);
        }
        mikuOrbBtn.hidden = !isEmpty;
        if ($("untitled-label")) $("untitled-label").textContent = isEmpty ? "RETURN TO 25:00" : 'PLAY "Untitled"';
        $("rb-u-desc").textContent = isEmpty ? "RETURN TO 25:00" : "ENTER EMPTY SEKAI";
        $("vm-main").textContent = isEmpty ? "誰もいないセカイ" : "二十五時、ナイトコードで。";
        $("vm-sub").textContent = isEmpty ? "EMPTY SEKAI // UNTITLED MELODY" : "NIGHTCORD AT 25:00 // SOUND OF SOLITUDE";
        if (isEmpty) {
          $("niigo-stage-art").style.backgroundImage = `url("${EMPTY_MIKU.card}")`;
          applySavedBgFlip();
          $("hud-mood").textContent = "誰もいないセカイ // EMPTY SEKAI • 初音ミク";
          document.querySelectorAll(".vc-orb-btn").forEach((b) => b.classList.toggle("active-mood", b === mikuOrbBtn));
        } else {
          setActiveMember(state.member);
        }
      };

      if (!animated) { applyState(); return; }
      audioEngine.playSekaiShift();
      const flash = $("sekai-flash");
      flash.classList.add("active");
      setTimeout(() => {
        applyState();
        flash.classList.remove("active");
        if (isEmpty) {
          speakVoiceClip("miku", EMPTY_MIKU);
          showToast("誰もいないセカイ // ENTERED EMPTY SEKAI");
        } else {
          showToast("25時、ナイトコードで。// RETURNED TO NIGHTCORD");
        }
      }, 220);
    }

    setActiveMember("kanade");
    setSekai(state.sekai, false);
    if ($("btn-untitled")) $("btn-untitled").addEventListener("click", () => setSekai(state.sekai === "empty" ? "nightcord" : "empty", true));
    $("rb-untitled-btn").addEventListener("click", () => setSekai(state.sekai === "empty" ? "nightcord" : "empty", true));

    // Interactive Multi-Character Call Pool (All 4 Full Group Scenes + 8 Duo Banters + Empty SEKAI Miku Pool!)
    const ALL_CALL_INTERACTIONS = [
      ...DIALOGUE_SCENES.map((sc) => ({ id: sc.id, label: sc.title, lines: sc.lines, isScene: true })),
      ...Object.values(MEMBER_INTERACTIONS).flat().map((p) => ({ id: null, label: p.label, lines: p.lines, isScene: false }))
    ];
    const EMPTY_CALL_POOL = [
      ...EMPTY_SEKAI_INTERACTIONS.map((p) => ({ id: null, label: p.label, lines: p.lines, isScene: false })),
      ...DIALOGUE_SCENES.filter((sc) => sc.id === "sekai").map((sc) => ({ id: sc.id, label: sc.title, lines: sc.lines, isScene: true }))
    ];
    let lastRandomIdx = -1;
    let lastEmptyIdx = -1;
    function triggerRandomCallScene() {
      if (state.sekai === "empty" && EMPTY_CALL_POOL.length) {
        let idx = Math.floor(Math.random() * EMPTY_CALL_POOL.length);
        if (idx === lastEmptyIdx) idx = (idx + 1) % EMPTY_CALL_POOL.length;
        lastEmptyIdx = idx;
        const item = EMPTY_CALL_POOL[idx];
        playDialogueSequence(item.lines, {
          label: `EMPTY SEKAI // ${item.label}`,
          highlightChat: false,
          fromRandomBtn: true
        });
        return;
      }
      let idx = Math.floor(Math.random() * ALL_CALL_INTERACTIONS.length);
      if (idx === lastRandomIdx) idx = (idx + 1) % ALL_CALL_INTERACTIONS.length;
      lastRandomIdx = idx;
      const item = ALL_CALL_INTERACTIONS[idx];
      if (item.isScene && state.channel === "chat") renderChatScene(item.id);
      playDialogueSequence(item.lines, {
        label: item.label,
        highlightChat: item.isScene && state.channel === "chat",
        fromRandomBtn: true
      });
    }

    $("btn-play-session").addEventListener("click", () => {
      if (state.seqRunning) {
        stopDialogue(true);
      } else {
        const sc = getActiveScene();
        playDialogueSequence(sc.lines, {
          label: sc.title,
          highlightChat: true,
          fromSceneBtn: true
        });
      }
    });

    $("btn-random-call").addEventListener("click", () => {
      if (state.seqRunning) {
        stopDialogue(true);
      } else {
        triggerRandomCallScene();
      }
    });

    function scheduleAutoCall() {
      clearTimeout(state.autoCallTimer);
      if (!state.autoCallEnabled) return;
      state.autoCallTimer = setTimeout(() => {
        if (!state.autoCallEnabled) return;
        if (!state.seqRunning && state.introDismissed) {
          if (state.sekai === "empty" && EMPTY_SEKAI_INTERACTIONS.length) {
            const pair = EMPTY_SEKAI_INTERACTIONS[Math.floor(Math.random() * EMPTY_SEKAI_INTERACTIONS.length)];
            playDialogueSequence(pair.lines, { label: `AUTO // ${pair.label}` });
          } else {
            const memberIds = Object.keys(MEMBER_INTERACTIONS);
            const pickId = memberIds[Math.floor(Math.random() * memberIds.length)];
            const pairs = MEMBER_INTERACTIONS[pickId];
            const pair = pairs[Math.floor(Math.random() * pairs.length)];
            playDialogueSequence(pair.lines, { label: `AUTO // ${pair.label}` });
          }
        }
        scheduleAutoCall();
      }, 24000);
    }

    $("btn-auto-call").addEventListener("click", () => {
      state.autoCallEnabled = !state.autoCallEnabled;
      const btn = $("btn-auto-call");
      btn.classList.toggle("active", state.autoCallEnabled);
      btn.setAttribute("aria-pressed", String(state.autoCallEnabled));
      if (state.autoCallEnabled) {
        showToast("AUTO 25:00 CALL // ON — Các thành viên sẽ tự trò chuyện định kỳ");
        if (!state.seqRunning) triggerRandomCallScene();
        scheduleAutoCall();
      } else {
        clearTimeout(state.autoCallTimer);
        showToast("AUTO 25:00 CALL // OFF");
      }
    });

    $("vb-next").addEventListener("click", () => advanceDialogue());
    $("vb-close").addEventListener("click", () => stopDialogue(true));

    // Mobile Collapsible Corner Voice Dock (keeps mobile cleanly inside 1 viewport!)
    const voiceArcEl = $("niigo-voice-arc");
    const mobVoiceBtn = $("btn-mobile-voice-toggle");
    if (voiceArcEl && mobVoiceBtn) {
      const setMobVoiceOpen = (open) => {
        voiceArcEl.classList.toggle("mob-open", open);
        document.body.classList.toggle("mob-voice-open", open);
        mobVoiceBtn.setAttribute("aria-expanded", String(open));
      };
      mobVoiceBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const next = !voiceArcEl.classList.contains("mob-open");
        audioEngine.playChime(next ? [587.33, 880] : [523.25], 0.08, 0.02);
        setMobVoiceOpen(next);
      });
      document.addEventListener("pointerdown", (e) => {
        if (!voiceArcEl.classList.contains("mob-open")) return;
        if (e.target && typeof e.target.closest === "function" && e.target.closest("#niigo-voice-arc")) return;
        setMobVoiceOpen(false);
      }, { passive: true });
    }

    // Tracklist (Complete 92-Track Discography with Filter, Search & Shuffle)
    let dawFilter = "all";
    let dawQuery = "";

    function updateFilterCounts() {
      const list = audioEngine.playlist || [];
      if ($("cnt-all")) $("cnt-all").textContent = String(list.length);
      if ($("cnt-orig")) $("cnt-orig").textContent = String(list.filter((t) => t.tag === "ORIGINAL").length);
      if ($("cnt-cover")) $("cnt-cover").textContent = String(list.filter((t) => t.tag === "COVER").length);
      if ($("cnt-full")) $("cnt-full").textContent = String(list.filter((t) => t.isFull).length);
    }

    function renderTracklist() {
      const listEl = $("daw-tracklist");
      listEl.innerHTML = "";
      const q = dawQuery.trim().toLowerCase();
      const items = (audioEngine.playlist || []).map((tr, i) => ({ tr, i })).filter(({ tr }) => {
        if (dawFilter === "ORIGINAL" && tr.tag !== "ORIGINAL") return false;
        if (dawFilter === "COVER" && tr.tag !== "COVER") return false;
        if (dawFilter === "FULL" && !tr.isFull) return false;
        if (!q) return true;
        const hay = `${tr.title || ""} ${tr.enTitle || ""} ${tr.romaji || ""} ${tr.pronunciation || ""} ${tr.artist || ""} ${tr.composer || ""}`.toLowerCase();
        return hay.includes(q);
      });

      if (!items.length) {
        listEl.innerHTML = `<div class="daw-empty">Không tìm thấy bài hát phù hợp với "${escapeHtml(dawQuery)}"</div>`;
        return;
      }

      const frag = document.createDocumentFragment();
      items.forEach(({ tr, i }) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `daw-row${i === audioEngine.trackIndex ? " active" : ""}`;
        btn.dataset.trackIdx = String(i);
        const badgeHtml = tr.tag
          ? `<span class="daw-badge${tr.tag === "COVER" ? " is-cover" : ""}">${escapeHtml(tr.tag)}</span>`
          : "";
        const fullHtml = tr.isFull ? `<span class="daw-badge is-full">FULL</span>` : "";
        const fallbackCov = tr.fallbackCover || "assets/members/kanade.webp";
        const subText = tr.composer ? `${tr.artist} • ${tr.composer}` : tr.artist;
        btn.innerHTML = `
          <span class="daw-idx">${String(i + 1).padStart(2, "0")}</span>
          <img class="daw-cov" src="${escapeHtml(tr.cover || fallbackCov)}" loading="lazy" alt="" />
          <span class="daw-info">
            <div class="daw-t"><span class="daw-t-text">${escapeHtml(tr.title)}</span>${badgeHtml}${fullHtml}</div>
            <div class="daw-a">${escapeHtml(subText || "")}</div>
          </span>
          <span class="daw-dur">${formatTime(tr.durationSec)}</span>
        `;
        const imgEl = btn.querySelector("img.daw-cov");
        imgEl.addEventListener("error", () => {
          if (imgEl.dataset.fallbackApplied) return;
          imgEl.dataset.fallbackApplied = "1";
          imgEl.src = fallbackCov;
        });
        btn.addEventListener("click", () => { audioEngine.selectTrack(i, true); syncAudioUI(); });
        frag.appendChild(btn);
      });
      listEl.appendChild(frag);
    }

    document.querySelectorAll(".daw-filter-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        dawFilter = pill.dataset.filter || "all";
        document.querySelectorAll(".daw-filter-pill").forEach((p) => p.classList.toggle("active", p === pill));
        audioEngine.playChime([587.33], 0.06, 0.018);
        renderTracklist();
      });
    });

    if ($("daw-search")) {
      $("daw-search").addEventListener("input", (e) => {
        dawQuery = e.target.value || "";
        renderTracklist();
      });
    }

    function toggleRepeatOne() {
      audioEngine.repeatOne = !audioEngine.repeatOne;
      audioEngine.playChime(audioEngine.repeatOne ? [659.25, 880] : [523.25], 0.08, 0.02);
      [$("btn-repeat"), $("btn-daw-repeat")].forEach((b) => {
        if (!b) return;
        b.classList.toggle("active", audioEngine.repeatOne);
        b.setAttribute("aria-pressed", String(audioEngine.repeatOne));
      });
      showToast(audioEngine.repeatOne ? "REPEAT 1 // ON — Lặp lại bài đang phát" : "REPEAT 1 // OFF");
    }

    if ($("btn-repeat")) $("btn-repeat").addEventListener("click", toggleRepeatOne);
    if ($("btn-daw-repeat")) $("btn-daw-repeat").addEventListener("click", toggleRepeatOne);

    if ($("btn-daw-shuffle")) {
      $("btn-daw-shuffle").addEventListener("click", () => {
        audioEngine.shuffle = !audioEngine.shuffle;
        const btn = $("btn-daw-shuffle");
        btn.classList.toggle("active", audioEngine.shuffle);
        btn.setAttribute("aria-pressed", String(audioEngine.shuffle));
        showToast(audioEngine.shuffle ? "SHUFFLE // ON (92 TRACKS)" : "SHUFFLE // OFF");
      });
    }

    function syncAudioUI() {
      const tr = audioEngine.getCurrentTrack();
      const playing = audioEngine.isPlaying;
      $("player-title").textContent = tr.title;
      $("player-artist").textContent = tr.artist;
      const trCover = $("tr-cover");
      const fallbackCov = tr.fallbackCover || "assets/members/kanade.webp";
      trCover.onerror = () => { trCover.onerror = null; trCover.src = fallbackCov; };
      trCover.src = tr.cover || fallbackCov;
      $("niigo-transport").classList.toggle("playing", playing);
      document.body.classList.toggle("music-playing", playing);
      const bpmVal = parseInt(tr.bpm || "126", 10) || 126;
      const beatSec = Math.max(0.8, Math.min(2.4, (240 / bpmVal))).toFixed(2);
      document.documentElement.style.setProperty("--beat-dur", `${beatSec}s`);
      $("daw-now-title").textContent = tr.title;
      $("daw-now-artist").textContent = tr.composer ? `${tr.artist} • ${tr.composer}` : tr.artist;
      $("daw-bpm").textContent = tr.isFull ? (tr.bpm || "FULL") : (tr.tag || "25:00");
      $("icon-play").toggleAttribute("hidden", playing);
      $("icon-pause").toggleAttribute("hidden", !playing);
      $("icon-vol-on").toggleAttribute("hidden", audioEngine.isMuted);
      $("icon-vol-off").toggleAttribute("hidden", !audioEngine.isMuted);
      const volPctVal = audioEngine.isMuted ? 0 : Math.round(audioEngine.volume * 100);
      if ($("vol-slider")) $("vol-slider").value = String(volPctVal);
      if ($("vol-pct")) $("vol-pct").textContent = `${volPctVal}%`;
      document.querySelectorAll(".daw-row").forEach((el) => {
        el.classList.toggle("active", Number(el.dataset.trackIdx) === audioEngine.trackIndex);
      });
    }

    // Mini Spinning Disc Collapse / Expand Toggle
    const transportEl = $("niigo-transport");
    $("btn-tr-collapse").addEventListener("click", () => {
      transportEl.classList.add("collapsed");
    });
    $("tr-disc-btn").addEventListener("click", () => {
      transportEl.classList.toggle("collapsed");
    });

    audioEngine.onTrackChange = () => {
      syncAudioUI();
      if (rhythmLive) rhythmLive.syncPrepUI();
    };
    audioEngine.onPlayStateChange = () => {
      syncAudioUI();
    };
    audioEngine.onVolumeChange = () => {
      syncAudioUI();
    };
    updateFilterCounts();
    renderTracklist();
    syncAudioUI();

    function updateSpotifyProgress() {
      const sp = state.currentSpotify;
      if (!sp || !sp.start || !sp.end) return;
      const totalMs = Math.max(1000, sp.end - sp.start);
      const elapsedMs = Math.max(0, Math.min(totalMs, Date.now() - sp.start));
      $("spotify-progress").style.width = `${((elapsedMs / totalMs) * 100).toFixed(2)}%`;
      $("spotify-elapsed").textContent = formatTime(elapsedMs / 1000);
      $("spotify-total").textContent = formatTime(totalMs / 1000);
    }

    let scrubbing = false;
    let scrubPct = 0;

    function renderProgressVisual(cur, dur) {
      const pct = dur > 0 ? Math.max(0, Math.min(100, (cur / dur) * 100)) : 0;
      $("player-progress-fill").style.width = `${pct.toFixed(2)}%`;
      $("player-progress-bar").setAttribute("aria-valuenow", String(Math.round(pct)));
      $("player-cur").textContent = formatTime(cur);
      $("player-dur").textContent = formatTime(dur);
    }

    function tickProgress() {
      if (!scrubbing) {
        renderProgressVisual(audioEngine.getCurrentTime(), audioEngine.getDuration());
      }
      updateSpotifyProgress();
    }
    setInterval(tickProgress, 250);
    tickProgress();

    // Intro Splash + iOS Safari Audio Gesture Unlock
    const intro = $("intro-splash");
    function enterSite() {
      if (state.introDismissed) return;
      state.introDismissed = true;
      audioEngine.unlockForMobile?.();
      audioEngine.play();
      if (rhythmLive) rhythmLive.unlockLiveAudioForMobile?.();
      audioEngine.playChime([523.25, 659.25, 783.99], 0.22, 0.03);
      syncAudioUI();
      intro.classList.add("dismissed");
      setTimeout(() => { intro.hidden = true; }, 480);
    }
    // Safety fallback for iOS Safari: if audio was blocked before gesture, resume on the very next tap!
    const resumeAudioOnGesture = () => {
      if (!state.introDismissed) return;
      if (document.body.classList.contains("live-active")) return;
      if (audioEngine.wantPlay && audioEngine.audioEl && audioEngine.audioEl.paused && !audioEngine.isLoadingTrack) {
        audioEngine.unlockForMobile?.();
        audioEngine.play();
        syncAudioUI();
      }
    };
    window.addEventListener("pointerdown", resumeAudioOnGesture, { passive: true });
    window.addEventListener("touchend", resumeAudioOnGesture, { passive: true });
    if (themeCfg.enableIntroSplash === false) {
      state.introDismissed = true;
      intro.hidden = true;
    } else {
      intro.addEventListener("click", enterSite);
      $("intro-enter-btn").addEventListener("click", (e) => { e.stopPropagation(); enterSite(); });
    }

    // Transport Controls + Click & Drag Scrubbing (Smooth visual drag + clean commit seek)
    $("btn-play").addEventListener("click", () => { audioEngine.toggle(); syncAudioUI(); });
    $("btn-prev").addEventListener("click", () => { audioEngine.prevTrack(true); syncAudioUI(); });
    $("btn-next").addEventListener("click", () => { audioEngine.nextTrack(true); syncAudioUI(); });
    $("btn-mute").addEventListener("click", () => { audioEngine.toggleMute(); syncAudioUI(); });

    const volSlider = $("vol-slider");
    const volPill = $("tb-vol-pill");
    if (volSlider) {
      volSlider.addEventListener("input", (e) => {
        const pct = Math.max(0, Math.min(100, parseInt(e.target.value, 10) || 0));
        audioEngine.setVolume(pct / 100);
        syncAudioUI();
      });
    }
    if (volPill) {
      volPill.addEventListener("wheel", (e) => {
        e.preventDefault();
        const curPct = audioEngine.isMuted ? 0 : Math.round(audioEngine.volume * 100);
        const step = e.deltaY < 0 ? 5 : -5;
        audioEngine.setVolume(Math.max(0, Math.min(100, curPct + step)) / 100);
        syncAudioUI();
      }, { passive: false });
    }

    const progBar = $("player-progress-bar");
    function calcScrubPct(clientX) {
      const rect = progBar.getBoundingClientRect();
      return Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    }
    progBar.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      scrubbing = true;
      progBar.setPointerCapture?.(e.pointerId);
      scrubPct = calcScrubPct(e.clientX);
      const dur = audioEngine.getDuration();
      renderProgressVisual(scrubPct * dur, dur);
      audioEngine.seekPercent(scrubPct);
    });
    progBar.addEventListener("pointermove", (e) => {
      if (!scrubbing) return;
      scrubPct = calcScrubPct(e.clientX);
      const dur = audioEngine.getDuration();
      renderProgressVisual(scrubPct * dur, dur);
    });
    const finishScrub = (e) => {
      if (!scrubbing) return;
      scrubbing = false;
      if (typeof e.clientX === "number") scrubPct = calcScrubPct(e.clientX);
      audioEngine.seekPercent(scrubPct);
      tickProgress();
    };
    progBar.addEventListener("pointerup", finishScrub);
    progBar.addEventListener("pointercancel", finishScrub);

    $("handle-copy-btn").addEventListener("click", () => {
      audioEngine.playChime([659.25, 880], 0.12, 0.025);
      copyToClipboard(profileCfg.handle || "@yourhandle", "HANDLE");
    });

    // Hold Empty Space -> Pure 2.5K BG Peek Mode (Releases back smoothly on pointerup)
    const UI_EXCLUDE_SELECTOR = [
      ".niigo-topbar",
      "#niigo-panel",
      ".niigo-voice-arc",
      "#nc-voice-banner",
      "#niigo-transport",
      "#sekai-card-picker",
      "#intro-splash",
      ".chibi-body",
      "button",
      "a",
      "input",
      "textarea",
      "select"
    ].join(",");

    let bgPeekTimer = null;
    function endBgPeek() {
      clearTimeout(bgPeekTimer);
      bgPeekTimer = null;
      document.body.classList.remove("bg-peek-mode");
    }

    window.addEventListener("pointerdown", (e) => {
      if (!state.introDismissed) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (e.target && typeof e.target.closest === "function" && e.target.closest(UI_EXCLUDE_SELECTOR)) return;
      clearTimeout(bgPeekTimer);
      bgPeekTimer = setTimeout(() => {
        document.body.classList.add("bg-peek-mode");
      }, 170);
    }, { passive: true });

    window.addEventListener("pointerup", endBgPeek, { passive: true });
    window.addEventListener("pointercancel", endBgPeek, { passive: true });
    window.addEventListener("blur", endBgPeek, { passive: true });
    document.addEventListener("visibilitychange", () => { if (document.hidden) endBgPeek(); });

    // Realtime Discord Sync
    const STATUS_LABELS = { online: "ONLINE", idle: "IDLE", dnd: "DND", offline: "OFFLINE" };
    if (window.DiscordRealtimeSync && discordCfg.userId) {
      const sync = new window.DiscordRealtimeSync({
        userId: discordCfg.userId,
        pollSeconds: discordCfg.pollSeconds || 60,
        onUpdate: (data) => {
          if (data.avatarUrl) $("profile-avatar").src = data.avatarUrl;
          const deco = $("avatar-decoration");
          if (data.decorationUrl) { deco.src = data.decorationUrl; deco.hidden = false; } else { deco.hidden = true; }
          if (discordCfg.useDiscordDisplayName && data.displayName) $("display-name").textContent = data.displayName;
          const st = data.status || "offline";
          $("discord-status-dot").className = `nc-status-dot status-${st}`;
          $("discord-presence-text").textContent = STATUS_LABELS[st] || "OFFLINE";
          const cs = $("custom-status-pill");
          if (data.customStatus && (data.customStatus.text || data.customStatus.emojiHtml)) {
            $("custom-status-content").innerHTML = `${data.customStatus.emojiHtml || ""}${escapeHtml(data.customStatus.text || "")}`;
            cs.hidden = false;
          } else cs.hidden = true;
          const act = $("activity-card");
          if (data.activity && data.activity.name) {
            $("activity-name").textContent = data.activity.name;
            $("activity-detail").textContent = [data.activity.details, data.activity.state].filter(Boolean).join(" • ");
            const img = $("activity-img");
            if (data.activity.largeImage) { img.src = data.activity.largeImage; img.hidden = false; } else img.hidden = true;
            act.hidden = false;
          } else act.hidden = true;
          const sp = $("spotify-card");
          if (data.spotify) {
            state.currentSpotify = data.spotify;
            $("spotify-art").src = data.spotify.albumArtUrl || "";
            const songEl = $("spotify-song");
            songEl.textContent = data.spotify.song || "Unknown Track";
            songEl.href = data.spotify.trackId ? `https://open.spotify.com/track/${data.spotify.trackId}` : "https://open.spotify.com";
            $("spotify-artist").textContent = data.spotify.artist || "";
            sp.hidden = false;
            updateSpotifyProgress();
          } else { state.currentSpotify = null; sp.hidden = true; }
        }
      });
      sync.start();
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
