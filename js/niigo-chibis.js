/**
 * ============================================================
 *  25時、ナイトコードで。— OFFICIAL AREA CHIBI WALKERS & CONVERSATIONS
 *  • 4 Official Project SEKAI SD Chibis (Kanade, Mafuyu, Ena, Mizuki)
 *  • Frequent pair conversations, 3-4 member group huddles, proximity greetings & follow play
 *  • Drag & drop a chibi near another to instantly spark a pair chat!
 *  • Click to pet/hop + drag-and-drop anywhere on screen
 * ============================================================
 */
(function () {
  const CHIBI_DEFS = [
    {
      id: "kanade",
      name: "Kanade",
      color: "#BB6688",
      img: "assets/chibi/kanade.webp",
      speed: 28,
      bounce: 1.0,
      solo: [
        { jp: "いいメロディ、思いつきそう…♪", vi: "Sắp nghĩ ra giai điệu hay rồi...♪", emo: "♪" },
        { jp: "カップ麺、お湯入れなきゃ…", vi: "Phải đi pha mì ly mới được...", emo: "…" },
        { jp: "25時になったら、また集まろう", vi: "Đến 25 giờ mình lại tụ họp nhé.", emo: "✦" },
        { jp: "誰かを救える曲、作りたいな…", vi: "Mình muốn viết bản nhạc cứu rỗi ai đó...", emo: "♪" }
      ]
    },
    {
      id: "mafuyu",
      name: "Mafuyu",
      color: "#8888CC",
      img: "assets/chibi/mafuyu.webp",
      speed: 32,
      bounce: 0.9,
      solo: [
        { jp: "……ここは、静かだね", vi: "...Ở đây yên tĩnh thật.", emo: "…" },
        { jp: "歌詞の続き、考えてた", vi: "Mình đang nghĩ tiếp phần lời.", emo: "✦" },
        { jp: "奏の曲、もう少し聴いていたい", vi: "Muốn nghe nhạc của Kanade thêm chút nữa.", emo: "♪" },
        { jp: "……みんなといると、少し落ち着く", vi: "...Ở cùng mọi người thấy nhẹ lòng hơn một chút.", emo: "♡" }
      ]
    },
    {
      id: "ena",
      name: "Ena",
      color: "#CCAA88",
      img: "assets/chibi/ena.webp",
      speed: 38,
      bounce: 1.15,
      solo: [
        { jp: "今日の自撮り、盛れてるかも♪", vi: "Ảnh selfie hôm nay trông ổn ghê♪", emo: "✦" },
        { jp: "もう、瑞希ったらどこ行ったの！", vi: "Thật tình, Mizuki lại chạy đâu rồi!", emo: "!?" },
        { jp: "新しい絵、絶対上手く描いてみせる", vi: "Bức vẽ mới nhất định phải thật đẹp!", emo: "✧" },
        { jp: "パンケーキ食べたい気分…！", vi: "Tự dưng thèm ăn pancake quá...!", emo: "♡" }
      ]
    },
    {
      id: "mizuki",
      name: "Mizuki",
      color: "#DDAACC",
      img: "assets/chibi/mizuki.webp",
      speed: 42,
      bounce: 1.3,
      solo: [
        { jp: "やっほー♪ 今日はいいことありそう！", vi: "Yahoo~♪ Hôm nay có điềm vui nè!", emo: "♡" },
        { jp: "えななん、パンケーキ食べ行こ〜！", vi: "Enanan ơi, đi ăn pancake đi~!", emo: "♪" },
        { jp: "かわいいリボン見つけちゃった♪", vi: "Mới tìm được cái ruy-băng dễ thương lắm♪", emo: "♡" },
        { jp: "フライドポテト食べたいな〜♪", vi: "Thèm khoai tây chiên quá đi~♪", emo: "✦" }
      ]
    }
  ];

  const EMPTY_MIKU_DEF = {
    id: "miku",
    name: "Miku",
    color: "#7BB6D4",
    img: "assets/chibi/miku.webp",
    speed: 25,
    bounce: 0.85,
    solo: [
      { jp: "……ここは、誰もいないセカイ", vi: "...Nơi này là Empty SEKAI.", emo: "…" },
      { jp: "みんなが来てくれて、うれしい…", vi: "Mọi người tới đây, tớ vui lắm...", emo: "♡" },
      { jp: "あなたの本当の想い、きっと見つかるよ", vi: "Nỗi lòng thật sự của cậu, nhất định sẽ tìm thấy thôi.", emo: "✦" },
      { jp: "……一緒に、歌おう？", vi: "...Cùng nhau hát nhé?", emo: "♪" }
    ]
  };

  // Canon Empty SEKAI Miku x 25-ji Pair Conversations!
  const MIKU_PAIR_CHATS = [
    {
      a: "miku", b: "kanade",
      turns: [
        { who: "miku", jp: "奏……今日も曲、作ってたの？", vi: "Kanade... hôm nay cậu lại sáng tác nhạc à?", emo: "♪" },
        { who: "kanade", jp: "うん。ミクにも聴いてほしいな", vi: "Ừm. Tớ cũng muốn cho Miku nghe nữa.", emo: "✦" },
        { who: "miku", jp: "……うん。いつでも聴くよ", vi: "...Ừm. Lúc nào tớ cũng sẽ nghe.", emo: "♡" }
      ]
    },
    {
      a: "miku", b: "kanade",
      turns: [
        { who: "kanade", jp: "ミク、このセカイは少し寒いかな…？", vi: "Miku ơi, SEKAI này có hơi lạnh không...?", emo: "…" },
        { who: "miku", jp: "……ううん。奏たちが来ると、温かいよ", vi: "...Không đâu. Khi Kanade và mọi người tới, ấm áp lắm.", emo: "♡" }
      ]
    },
    {
      a: "miku", b: "mafuyu",
      turns: [
        { who: "miku", jp: "まふゆ……少し、楽になった？", vi: "Mafuyu... cậu thấy nhẹ lòng hơn chút nào chưa?", emo: "…" },
        { who: "mafuyu", jp: "……よくわからない。でも、ここは嫌いじゃない", vi: "...Tớ không rõ nữa. Nhưng tớ không ghét nơi này.", emo: "✦" },
        { who: "miku", jp: "……そっか。よかった", vi: "...Vậy à. Tốt quá rồi.", emo: "♡" }
      ]
    },
    {
      a: "miku", b: "mafuyu",
      turns: [
        { who: "mafuyu", jp: "ミクは、いつもここで待ってるの？", vi: "Miku lúc nào cũng đợi ở đây sao?", emo: "…" },
        { who: "miku", jp: "うん。まふゆが来たい時、いつでもいられるように", vi: "Ừm. Để bất cứ lúc nào Mafuyu muốn đến, tớ đều ở đây.", emo: "♪" }
      ]
    },
    {
      a: "miku", b: "ena",
      turns: [
        { who: "ena", jp: "ミクってさ、いつも静かだけど退屈じゃないの？", vi: "Miku này, ở đây yên ắng suốt cậu không thấy chán à?", emo: "✦" },
        { who: "miku", jp: "……絵名の絵を見てるの、好きだよ", vi: "...Tớ thích ngắm tranh của Ena lắm.", emo: "♡" },
        { who: "ena", jp: "えっ…！ そ、そう？ じゃあ今度もっと見せてあげる！", vi: "Ể...! Th-thật sao? Vậy lần sau tớ cho xem nhiều hơn nhé!", emo: "✧" }
      ]
    },
    {
      a: "miku", b: "ena",
      turns: [
        { who: "miku", jp: "絵名、それ……パンケーキ？", vi: "Ena, cái đó là... bánh pancake à?", emo: "…" },
        { who: "ena", jp: "そう！ ミクも食べる？ すごく美味しいんだよ♪", vi: "Đúng rồi! Miku cũng ăn thử không? Ngon lắm luôn đó♪", emo: "♡" },
        { who: "miku", jp: "……ふわふわしてるね", vi: "...Mềm xốp thật đấy.", emo: "♪" }
      ]
    },
    {
      a: "miku", b: "mizuki",
      turns: [
        { who: "mizuki", jp: "ミク〜♪ そのリボン、すごく似合ってるよ！", vi: "Miku~♪ Chiếc ruy-băng đó hợp với cậu lắm luôn!", emo: "♡" },
        { who: "miku", jp: "……ありがとう。瑞希のも、かわいい", vi: "...Cảm ơn. Đồ của Mizuki cũng dễ thương lắm.", emo: "✦" },
        { who: "mizuki", jp: "えへへっ♪ 今度おそろい作ろっか！", vi: "Ehehe♪ Lần sau làm đồ đôi nha!", emo: "♪" }
      ]
    },
    {
      a: "miku", b: "mizuki",
      turns: [
        { who: "mizuki", jp: "ミク！ 25時の新しいMV、一緒に歌ってくれる？", vi: "Miku! MV mới của 25-ji, cậu hát cùng tụi tớ nhé?", emo: "✧" },
        { who: "miku", jp: "……うん。みんなの想いを、届けたい", vi: "...Ừm. Tớ muốn truyền tải nỗi lòng của mọi người.", emo: "♪" }
      ]
    }
  ];

  // Empty SEKAI 5-Member Group Huddles (Miku + all 4 members!)
  const MIKU_GROUP_CHATS = [
    {
      members: ["miku", "kanade", "mafuyu", "ena", "mizuki"],
      turns: [
        { who: "miku", jp: "……みんな、セカイに来てくれたんだね", vi: "...Mọi người đều đã tới SEKAI rồi nhỉ.", emo: "✦" },
        { who: "mizuki", jp: "もちろん♪ ミクに会いに来たよー！", vi: "Tất nhiên rồi♪ Tụi tớ tới thăm Miku mà~!", emo: "♡" },
        { who: "kanade", jp: "ここでまた、新しい曲を見つけよう", vi: "Ở đây, chúng ta hãy lại cùng tìm ra bản nhạc mới nhé.", emo: "♪" },
        { who: "mafuyu", jp: "……うん。ミクも、一緒に", vi: "...Ừm. Miku cũng đi cùng nhé.", emo: "♡" }
      ]
    },
    {
      members: ["miku", "kanade", "mafuyu", "mizuki"],
      turns: [
        { who: "miku", jp: "『Untitled』の音……少し変わった気がする", vi: "Âm thanh của 'Untitled'... hình như hơi thay đổi rồi.", emo: "♪" },
        { who: "kanade", jp: "きっと、みんなの想いが重なったからかな", vi: "Chắc là vì nỗi lòng của mọi người đã hòa làm một rồi.", emo: "✦" },
        { who: "mizuki", jp: "なんか素敵だね〜♪ ねっ、まふゆ？", vi: "Nghe thật kỳ diệu ha~♪ Đúng không Mafuyu?", emo: "♡" },
        { who: "mafuyu", jp: "……そうだね。悪くない音", vi: "...Đúng vậy. Một âm thanh không tệ chút nào.", emo: "✦" }
      ]
    }
  ];

  // 16 Canon-inspired Project SEKAI Area Conversations between all 6 pairs!
  const PAIR_CHATS = [
    {
      a: "ena", b: "mizuki",
      turns: [
        { who: "mizuki", jp: "えななん♪ そのコーデかわいいじゃん！", vi: "Enanan♪ Bộ đồ hôm nay dễ thương ghê!", emo: "♡" },
        { who: "ena", jp: "べ、別に普通だし！ …ありがと", vi: "C-có gì đâu bình thường mà! ...Cảm ơn.", emo: "✦" },
        { who: "mizuki", jp: "ふふっ、照れてる〜♪", vi: "Hihi, ngượng rồi kìa~♪", emo: "♪" }
      ]
    },
    {
      a: "ena", b: "mizuki",
      turns: [
        { who: "mizuki", jp: "えななん！ 新作パンケーキ見つけたよ〜！", vi: "Enanan! Tớ mới thấy tiệm pancake mới nè~!", emo: "✧" },
        { who: "ena", jp: "えっホント！？ 今すぐ場所教えて！", vi: "Thật hả?! Chỉ chỗ ngay cho tớ đi!", emo: "!?" },
        { who: "mizuki", jp: "食い付き早っ♪ じゃあ一緒に行こっか！", vi: "Bắt sóng nhanh ghê♪ Vậy đi chung nha!", emo: "♡" }
      ]
    },
    {
      a: "ena", b: "mizuki",
      turns: [
        { who: "ena", jp: "瑞希、また動画の締切ギリギリでしょ！", vi: "Mizuki, cậu lại sát deadline dựng video rồi đúng không!", emo: "!?" },
        { who: "mizuki", jp: "ぎくっ…えななんにはお見通しか〜", vi: "Giật mình... Enanan nhìn thấu hết rồi~", emo: "…" },
        { who: "ena", jp: "ほら、手伝うから早くやるよ！", vi: "Nào, tớ phụ cho, làm lẹ lên!", emo: "✦" }
      ]
    },
    {
      a: "kanade", b: "mafuyu",
      turns: [
        { who: "kanade", jp: "まふゆ、新しいデモ聴いてくれる？", vi: "Mafuyu, nghe thử bản demo mới nhé?", emo: "♪" },
        { who: "mafuyu", jp: "……うん。温かい音がするね", vi: "...Ừm. Âm thanh nghe ấm áp lắm.", emo: "✦" },
        { who: "kanade", jp: "よかった……もう少し詰めてみる", vi: "May quá... tớ sẽ hoàn thiện thêm.", emo: "♡" }
      ]
    },
    {
      a: "kanade", b: "mafuyu",
      turns: [
        { who: "mafuyu", jp: "奏、顔色少し悪いよ…寝た？", vi: "Kanade, sắc mặt cậu hơi nhợt... đã ngủ chưa?", emo: "…" },
        { who: "kanade", jp: "あ…3時間くらいは、たぶん", vi: "À... chắc cũng tầm 3 tiếng rồi.", emo: "…" },
        { who: "mafuyu", jp: "……少し休んで。お茶淹れてくるから", vi: "...Nghỉ một chút đi. Tớ đi pha trà cho.", emo: "♡" }
      ]
    },
    {
      a: "kanade", b: "mafuyu",
      turns: [
        { who: "kanade", jp: "この歌詞のフレーズ、すごく好きだよ", vi: "Câu lời bài hát này của cậu, tớ thích lắm.", emo: "♪" },
        { who: "mafuyu", jp: "……そう？ なら、よかった", vi: "...Vậy sao? Thế thì tốt rồi.", emo: "✦" }
      ]
    },
    {
      a: "kanade", b: "ena",
      turns: [
        { who: "ena", jp: "奏、ちゃんとごはん食べてる？", vi: "Kanade, cậu có ăn uống đàng hoàng không đấy?", emo: "!?" },
        { who: "kanade", jp: "うん…さっきカップ麺を食べたよ", vi: "Có... nãy tớ vừa ăn mì ly xong.", emo: "…" },
        { who: "ena", jp: "それごはんって言わないから！！", vi: "Cái đó đâu có tính là bữa ăn đâu!!", emo: "!?" }
      ]
    },
    {
      a: "kanade", b: "ena",
      turns: [
        { who: "ena", jp: "奏、次の曲のイラストラフできたよ！", vi: "Kanade, bản phác thảo tranh bài mới xong rồi nè!", emo: "✧" },
        { who: "kanade", jp: "わぁ…色の雰囲気が曲にぴったりだね", vi: "Waa... tông màu hợp với giai điệu quá chừng.", emo: "♡" },
        { who: "ena", jp: "へへっ、でしょ？ 本番もっと気合入れるね！", vi: "Hehe, chuẩn không? Bản chính tớ sẽ vẽ tâm huyết hơn nữa!", emo: "♪" }
      ]
    },
    {
      a: "kanade", b: "ena",
      turns: [
        { who: "ena", jp: "たまには外の日差し浴びた方がいいよ奏〜", vi: "Thỉnh thoảng cũng nên ra nắng chút đi Kanade~", emo: "✦" },
        { who: "kanade", jp: "うぅ…ちょっと眩しいかも…", vi: "Ưư... hơi chói mắt quá...", emo: "…" }
      ]
    },
    {
      a: "mizuki", b: "mafuyu",
      turns: [
        { who: "mizuki", jp: "まふゆ〜！ 帰りに甘いもの寄らない？", vi: "Mafuyu~! Lúc về ghé ăn đồ ngọt không?", emo: "♪" },
        { who: "mafuyu", jp: "……瑞希が選ぶなら、いいよ", vi: "...Nếu Mizuki chọn thì được thôi.", emo: "✦" },
        { who: "mizuki", jp: "やった！ ボクにおまかせ♪", vi: "Tuyệt! Cứ để tớ chọn cho♪", emo: "♡" }
      ]
    },
    {
      a: "mizuki", b: "mafuyu",
      turns: [
        { who: "mizuki", jp: "まふゆの髪、サラサラでうらやましいな〜", vi: "Tóc Mafuyu suôn mượt ghen tị ghê luôn~", emo: "♡" },
        { who: "mafuyu", jp: "……そうかな。瑞希のリボンも似合ってる", vi: "...Vậy sao. Ruy-băng của Mizuki cũng rất hợp.", emo: "✦" },
        { who: "mizuki", jp: "えへへ、ありがとう♪", vi: "Ehehe, cảm ơn nhé♪", emo: "♪" }
      ]
    },
    {
      a: "kanade", b: "mizuki",
      turns: [
        { who: "mizuki", jp: "奏、MVの演出いい案思いついたよ！", vi: "Kanade, tớ mới nghĩ ra ý tưởng MV cực đỉnh!", emo: "✦" },
        { who: "kanade", jp: "本当？ 25時に見せてほしいな", vi: "Thật sao? 25 giờ cho tớ xem nhé.", emo: "♪" },
        { who: "mizuki", jp: "任せて！ きっとびっくりするよ〜♪", vi: "Cứ tin ở tớ! Chắc chắn sẽ bất ngờ luôn~♪", emo: "♡" }
      ]
    },
    {
      a: "kanade", b: "mizuki",
      turns: [
        { who: "mizuki", jp: "奏〜、新しい服選んであげよっか？", vi: "Kanade~, để tớ phối đồ mới cho cậu nha?", emo: "♡" },
        { who: "kanade", jp: "あ、動きやすいジャージなら…", vi: "À, nếu là đồ thể thao dễ mặc thì...", emo: "…" },
        { who: "mizuki", jp: "もー、そこはかわいいのにしよっ♪", vi: "Trời ơi, chọn bộ dễ thương xíu đi mà♪", emo: "♪" }
      ]
    },
    {
      a: "ena", b: "mafuyu",
      turns: [
        { who: "ena", jp: "まふゆ、無理してない？ 大丈夫？", vi: "Mafuyu, cậu có gắng sức quá không đấy?", emo: "✦" },
        { who: "mafuyu", jp: "……絵名こそ、また徹夜したでしょ", vi: "...Chính Ena mới lại thức trắng đêm ấy.", emo: "…" },
        { who: "ena", jp: "うっ…なんでバレてるのよ！", vi: "Ớ... sao cậu biết hay vậy?!", emo: "!?" }
      ]
    },
    {
      a: "ena", b: "mafuyu",
      turns: [
        { who: "ena", jp: "まふゆ、これ食べなよ。差し入れ！", vi: "Mafuyu, ăn cái này đi. Tớ mua mang tới đấy!", emo: "♡" },
        { who: "mafuyu", jp: "……ありがとう、絵名。おいしい", vi: "...Cảm ơn Ena. Ngon lắm.", emo: "✦" },
        { who: "ena", jp: "よかった！ また買ってくるね♪", vi: "Tốt quá! Lần sau tớ lại mua nhé♪", emo: "♪" }
      ]
    },
    {
      a: "ena", b: "mizuki",
      turns: [
        { who: "mizuki", jp: "ねえねえ、ふたりで写真撮ろ〜！", vi: "Nè nè, hai đứa chụp chung tấm ảnh đi~!", emo: "✧" },
        { who: "ena", jp: "ちょ、前髪直すから3秒待って！", vi: "Khoan, chờ 3 giây để tớ chỉnh tóc mái đã!", emo: "!?" },
        { who: "mizuki", jp: "はいチーズ♪ うん、バッチリ！", vi: "Nào cười lên♪ Ừm, đẹp xuất sắc!", emo: "♡" }
      ]
    }
  ];

  // Full 25-ji Group Huddles (3-4 members gathering together!)
  const GROUP_CHATS = [
    {
      members: ["kanade", "mizuki", "ena", "mafuyu"],
      turns: [
        { who: "kanade", jp: "もうすぐ25時だね…みんな集まった？", vi: "Sắp 25 giờ rồi... mọi người đông đủ chưa?", emo: "♪" },
        { who: "mizuki", jp: "はーい！ Amia到着〜♪", vi: "Có mặt! Amia tới rồi đây~♪", emo: "♡" },
        { who: "ena", jp: "絵名も準備OK！ 今日もいい作品にしよう", vi: "Ena cũng sẵn sàng! Hôm nay cùng làm tác phẩm thật đỉnh nào!", emo: "✦" },
        { who: "mafuyu", jp: "……うん。始めよう", vi: "...Ừm. Bắt đầu thôi.", emo: "✦" }
      ]
    },
    {
      members: ["mizuki", "ena", "kanade"],
      turns: [
        { who: "mizuki", jp: "作業のご褒美、何にする〜？", vi: "Xong việc tụi mình tự thưởng món gì đây~?", emo: "♪" },
        { who: "ena", jp: "チーズケーキ一択でしょ！", vi: "Chắc chắn phải là cheesecake rồi!", emo: "♡" },
        { who: "kanade", jp: "わたしは…カップ麺でもいいけど…", vi: "Tớ thì... mì ly cũng được mà...", emo: "…" },
        { who: "ena", jp: "奏は絶対ケーキ食べさせるからね！", vi: "Nhất định phải bắt Kanade ăn bánh cùng mới được!", emo: "!?" }
      ]
    },
    {
      members: ["kanade", "mafuyu", "mizuki"],
      turns: [
        { who: "kanade", jp: "新曲のミックス、聴いてみてほしいな", vi: "Bản mix bài mới xong rồi, hai cậu nghe thử nhé.", emo: "♪" },
        { who: "mafuyu", jp: "……サビの響き、すごくきれい", vi: "...Âm vang đoạn điệp khúc đẹp lắm.", emo: "✦" },
        { who: "mizuki", jp: "最高！ MVのサビ、光たっぷり入れるね♪", vi: "Đỉnh luôn! Đoạn điệp khúc MV tớ sẽ thêm thật nhiều ánh sáng♪", emo: "✧" }
      ]
    },
    {
      members: ["ena", "mafuyu", "mizuki", "kanade"],
      turns: [
        { who: "mizuki", jp: "みんなでライブするのも楽しいね〜♪", vi: "Cả nhóm cùng lên sân khấu LIVE vui ghê ha~♪", emo: "♪" },
        { who: "ena", jp: "ねっ！ なんか気合入っちゃう", vi: "Ừa! Tự nhiên thấy có hứng hẳn lên.", emo: "✧" },
        { who: "mafuyu", jp: "……みんなと一緒なら、悪くないかも", vi: "...Đi cùng mọi người thì cũng không tệ đâu.", emo: "♡" },
        { who: "kanade", jp: "うん…これからも4人で届けようね", vi: "Ừm... từ giờ cả 4 đứa mình cứ cùng nhau hát nhé.", emo: "♪" }
      ]
    }
  ];

  const GREETING_EMOS = ["♡", "♪", "✦", "✧", "!?"];

  class NightcordChibiStage {
    constructor(layerEl, opts = {}) {
      this.layer = layerEl;
      this.onChibiClick = opts.onChibiClick || null;
      this.agents = [];
      this.mikuAgent = null;
      this.isEmptySekai = false;
      this.chatActive = false;
      this.chatParticipants = [];
      this.chatTimer = null;
      this.meetTimeout = 0;
      this.nextMeetCountdown = 2.2; // Kick off the first interaction quickly!
      this.lastChatIdx = -1;
      this.lastGroupIdx = -1;
      this.interactionCount = 0;
      this.running = false;
      this.t = 0;
    }

    init() {
      if (!this.layer) return;
      this.layer.innerHTML = "";
      const w = window.innerWidth;
      const h = window.innerHeight;

      // Spread the 4 chibis naturally across the lower open stage floor
      // On mobile (<960px), keep chibis neatly perched along the bottom strip above the music bar so they never block UI cards!
      const isMob = w < 960;
      const mobY = Math.max(120, h - 76);
      const startSlots = isMob
        ? [
            { x: w * 0.14, y: mobY },
            { x: w * 0.30, y: mobY },
            { x: w * 0.46, y: mobY },
            { x: w * 0.62, y: mobY }
          ]
        : [
            { x: w * 0.56, y: h * 0.86 },
            { x: w * 0.65, y: h * 0.89 },
            { x: w * 0.75, y: h * 0.85 },
            { x: w * 0.84, y: h * 0.88 }
          ];

      CHIBI_DEFS.forEach((def, idx) => {
        const slot = startSlots[idx % startSlots.length];
        this.spawnAgent(def, slot.x, slot.y, idx);
      });

      window.addEventListener("resize", () => this.clampAll());
      this.running = true;
      let last = performance.now();
      const loop = (now) => {
        if (!this.running) return;
        const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
        last = now;
        this.update(dt);
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }

    spawnAgent(def, startX, startY, idx = 0, animateIn = false) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const el = document.createElement("div");
      el.className = `niigo-chibi${animateIn ? " is-spawning" : ""}`;
      el.dataset.member = def.id;
      el.style.setProperty("--chibi-col", def.color);
      el.innerHTML = `
        <div class="chibi-bubble" hidden>
          <div class="cb-jp"></div>
          <div class="cb-vi"></div>
        </div>
        <div class="chibi-emo" hidden></div>
        <div class="chibi-body">
          <div class="chibi-shadow"></div>
          <img class="chibi-img" src="${def.img}" alt="${def.name}" draggable="false" />
        </div>
      `;
      this.layer.appendChild(el);

      const x = Math.max(48, Math.min(w - 56, startX));
      const y = Math.max(120, Math.min(h - 32, startY));
      const agent = {
        def,
        el,
        bodyEl: el.querySelector(".chibi-body"),
        imgEl: el.querySelector(".chibi-img"),
        bubbleEl: el.querySelector(".chibi-bubble"),
        jpEl: el.querySelector(".cb-jp"),
        viEl: el.querySelector(".cb-vi"),
        emoEl: el.querySelector(".chibi-emo"),
        x,
        y,
        tx: x,
        ty: y,
        facing: idx % 2 === 0 ? 1 : -1,
        state: "idle", // idle | walk | follow | meet | chat | drag
        wait: 0.5 + idx * 0.45,
        stepPhase: Math.random() * Math.PI * 2,
        hopTimer: 0,
        bubbleTimer: null,
        emoTimer: null,
        soloIdx: 0,
        followTarget: null,
        followTimer: 0,
        greetCooldown: 0,
        dragging: false,
        dragMoved: false,
        dragOffX: 0,
        dragOffY: 0
      };

      this.bindPointer(agent);
      this.agents.push(agent);
      if (animateIn) {
        this.hop(agent);
        this.showEmote(agent, "♪", 1800);
        setTimeout(() => el.classList.remove("is-spawning"), 600);
      }
      return agent;
    }

    setEmptySekai(isEmpty) {
      const next = Boolean(isEmpty);
      if (this.isEmptySekai === next && (next ? Boolean(this.mikuAgent) : !this.mikuAgent)) return;
      this.isEmptySekai = next;
      if (next) {
        if (!this.mikuAgent && this.layer) {
          const w = window.innerWidth;
          const h = window.innerHeight;
          const mx = w < 960 ? w * 0.5 : w * 0.69;
          const my = w < 960 ? Math.max(120, h - 76) : h * 0.78;
          this.mikuAgent = this.spawnAgent(EMPTY_MIKU_DEF, mx, my, 4, true);
        }
        // Promptly trigger an Empty SEKAI Miku interaction with the 25-ji members!
        if (!this.chatActive) {
          this.nextMeetCountdown = Math.min(this.nextMeetCountdown, 1.8);
        }
      } else if (this.mikuAgent) {
        if (this.chatParticipants.includes(this.mikuAgent)) {
          this.cancelActiveChat(3.0);
        }
        for (const a of this.agents) {
          if (a.followTarget === this.mikuAgent) a.followTarget = null;
        }
        clearTimeout(this.mikuAgent.bubbleTimer);
        clearTimeout(this.mikuAgent.emoTimer);
        this.mikuAgent.el.remove();
        this.agents = this.agents.filter((a) => a !== this.mikuAgent);
        this.mikuAgent = null;
      }
    }

    pickWalkTarget(agent) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (w < 960) {
        return {
          x: 34 + Math.random() * Math.max(80, w * 0.58),
          y: Math.max(120, h - 72 - Math.random() * 10)
        };
      }
      // Bias roaming toward the shared showcase stage so chibis naturally cross paths often!
      const r = Math.random();
      if (r < 0.50) {
        return {
          x: w * 0.56 + Math.random() * (w * 0.34),
          y: h * 0.77 + Math.random() * (h * 0.14)
        };
      }
      if (r < 0.85) {
        return {
          x: w * 0.53 + Math.random() * (w * 0.25),
          y: h * 0.63 + Math.random() * (h * 0.20)
        };
      }
      return {
        x: 78 + Math.random() * (w * 0.22),
        y: h * 0.84 + Math.random() * (h * 0.08)
      };
    }

    clampAll() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      for (const a of this.agents) {
        a.x = Math.max(46, Math.min(w - 46, a.x));
        a.y = Math.max(110, Math.min(h - 24, a.y));
      }
    }

    showBubble(agent, jp, vi, ms = 3200, emo = null) {
      for (const other of this.agents) {
        if (other !== agent && !other.bubbleEl.hidden) {
          clearTimeout(other.bubbleTimer);
          other.bubbleEl.hidden = true;
          other.el.classList.remove("talking");
        }
      }
      clearTimeout(agent.bubbleTimer);
      agent.jpEl.textContent = jp;
      agent.viEl.textContent = vi || "";
      agent.viEl.hidden = !vi;
      agent.bubbleEl.hidden = false;
      agent.el.classList.add("talking");
      if (emo) this.showEmote(agent, emo, Math.min(2000, ms));
      agent.bubbleTimer = setTimeout(() => {
        agent.bubbleEl.hidden = true;
        agent.el.classList.remove("talking");
      }, ms);
    }

    showEmote(agent, emo, ms = 1600) {
      clearTimeout(agent.emoTimer);
      agent.emoEl.textContent = emo;
      agent.emoEl.hidden = false;
      agent.emoTimer = setTimeout(() => {
        agent.emoEl.hidden = true;
      }, ms);
    }

    hop(agent) {
      agent.hopTimer = 0.42;
    }

    cancelActiveChat(resetCooldown = 2.8) {
      clearTimeout(this.chatTimer);
      this.chatTimer = null;
      for (const p of this.chatParticipants) {
        if (p.state === "meet" || p.state === "chat") {
          p.state = "idle";
          p.wait = 0.8 + Math.random() * 1.1;
        }
      }
      this.chatParticipants = [];
      this._pendingScript = null;
      this.chatActive = false;
      this.nextMeetCountdown = resetCooldown;
    }

    findPairChat(idA, idB) {
      const pool = (idA === "miku" || idB === "miku") ? MIKU_PAIR_CHATS : PAIR_CHATS;
      const matching = pool.filter(
        (c) => (c.a === idA && c.b === idB) || (c.a === idB && c.b === idA)
      );
      if (!matching.length) return pool[0];
      return matching[Math.floor(Math.random() * matching.length)];
    }

    bindPointer(agent) {
      agent.bodyEl.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        if (this.chatParticipants.includes(agent)) {
          this.cancelActiveChat(2.5);
        }
        agent.dragging = true;
        agent.dragMoved = false;
        agent.followTarget = null;
        agent.state = "drag";
        agent.el.classList.add("dragging");
        agent.dragOffX = e.clientX - agent.x;
        agent.dragOffY = e.clientY - agent.y;
        agent.bodyEl.setPointerCapture?.(e.pointerId);
      });

      agent.bodyEl.addEventListener("pointermove", (e) => {
        if (!agent.dragging) return;
        const nx = e.clientX - agent.dragOffX;
        const ny = e.clientY - agent.dragOffY;
        if (Math.hypot(nx - agent.x, ny - agent.y) > 4) agent.dragMoved = true;
        agent.x = Math.max(44, Math.min(window.innerWidth - 44, nx));
        agent.y = Math.max(96, Math.min(window.innerHeight - 20, ny));
      });

      const endDrag = () => {
        if (!agent.dragging) return;
        agent.dragging = false;
        agent.el.classList.remove("dragging");
        agent.state = "idle";
        agent.wait = 1.2;
        this.hop(agent);

        if (!agent.dragMoved) {
          // Clicked / petted chibi!
          const line = agent.def.solo[agent.soloIdx % agent.def.solo.length];
          agent.soloIdx += 1;
          this.showBubble(agent, line.jp, line.vi, 3400, line.emo);
          if (typeof this.onChibiClick === "function") this.onChibiClick(agent.def.id);
        } else {
          // Dropped next to another chibi -> immediately spark a pair chat!
          let nearest = null;
          let bestDist = 115;
          for (const other of this.agents) {
            if (other === agent || other.dragging) continue;
            const d = Math.hypot(other.x - agent.x, other.y - agent.y);
            if (d < bestDist) {
              bestDist = d;
              nearest = other;
            }
          }
          if (nearest) {
            if (this.chatActive) this.cancelActiveChat(3.0);
            const chat = this.findPairChat(agent.def.id, nearest.def.id);
            this.startImmediateChat([agent, nearest], chat);
          } else {
            this.showEmote(agent, "♪", 1100);
          }
        }
      };

      agent.bodyEl.addEventListener("pointerup", endDrag);
      agent.bodyEl.addEventListener("pointercancel", endDrag);
    }

    startImmediateChat(participants, script) {
      if (this.chatActive || participants.length < 2) return;
      if (participants.some((p) => p.dragging)) return;
      this.chatActive = true;
      this.chatParticipants = participants;
      this._pendingScript = null;
      this.runChatScript(participants, script);
    }

    startSpontaneousInteraction() {
      if (this.chatActive || this.agents.length < 2) return;
      this.interactionCount += 1;

      const w = window.innerWidth;
      const h = window.innerHeight;
      const isMob = w < 960;
      const mx = isMob ? (w * 0.22 + Math.random() * (w * 0.32)) : (w * 0.59 + Math.random() * (w * 0.22));
      const my = isMob ? Math.max(120, h - 72) : (h * 0.76 + Math.random() * (h * 0.12));

      // Every 3rd interaction -> Group Huddle (includes Empty SEKAI 5-member huddles with Miku)!
      const doGroup = this.interactionCount % 3 === 0;
      if (doGroup) {
        const gPool = (this.isEmptySekai && this.mikuAgent) ? [...MIKU_GROUP_CHATS, ...GROUP_CHATS] : GROUP_CHATS;
        let gIdx = Math.floor(Math.random() * gPool.length);
        if (gIdx === this.lastGroupIdx && gPool.length > 1) gIdx = (gIdx + 1) % gPool.length;
        this.lastGroupIdx = gIdx;
        const group = gPool[gIdx];
        const members = group.members
          .map((id) => this.agents.find((x) => x.def.id === id))
          .filter((x) => x && !x.dragging);
        if (members.length < 3) return;

        this.chatActive = true;
        this.chatParticipants = members;
        this._pendingScript = group;
        this.meetTimeout = 7.5;

        const spread =
          members.length === 5 ? [-124, -62, 0, 62, 124] :
          members.length === 4 ? [-96, -32, 32, 96] : [-72, 0, 72];
        const arcY =
          members.length === 5 ? [12, -4, -14, -4, 12] :
          members.length === 4 ? [8, -10, -10, 8] : [6, -12, 6];
        members.forEach((m, i) => {
          m.followTarget = null;
          m.state = "meet";
          m.tx = Math.max(60, Math.min(w - 60, mx + spread[i]));
          m.ty = Math.max(120, Math.min(h - 32, my + arcY[i]));
        });
        return;
      }

      // In Empty SEKAI, prioritize Miku x 25-ji pair conversations (~65% of the time)!
      const useMikuPool = Boolean(this.isEmptySekai && this.mikuAgent && !this.mikuAgent.dragging && Math.random() < 0.65);
      const chatPool = useMikuPool ? MIKU_PAIR_CHATS : PAIR_CHATS;
      let idx = Math.floor(Math.random() * chatPool.length);
      if (idx === this.lastChatIdx && chatPool.length > 1) idx = (idx + 1) % chatPool.length;
      this.lastChatIdx = idx;
      const chat = chatPool[idx];
      const a = this.agents.find((x) => x.def.id === chat.a);
      const b = this.agents.find((x) => x.def.id === chat.b);
      if (!a || !b || a.dragging || b.dragging) return;

      this.chatActive = true;
      this.chatParticipants = [a, b];
      this._pendingScript = chat;
      this.meetTimeout = 6.5;

      // Meet halfway between their current positions (clamped to open stage) so they gather fast!
      const midX = Math.max(isMob ? 64 : w * 0.52, Math.min(w - 64, (a.x + b.x) * 0.5));
      const midY = isMob ? Math.max(120, h - 76) : Math.max(h * 0.64, Math.min(h * 0.89, (a.y + b.y) * 0.5));
      const leftA = a.x <= b.x;
      const pairGap = isMob ? 30 : 42;

      a.followTarget = null;
      b.followTarget = null;
      a.state = "meet";
      b.state = "meet";
      a.tx = midX + (leftA ? -pairGap : pairGap);
      a.ty = midY;
      b.tx = midX + (leftA ? pairGap : -pairGap);
      b.ty = midY;
    }

    runChatScript(participants, script) {
      const centerX = participants.reduce((s, p) => s + p.x, 0) / participants.length;
      for (const p of participants) {
        p.state = "chat";
        p.facing = p.x <= centerX ? 1 : -1;
        p.greetCooldown = 5.0;
        this.hop(p);
      }

      let step = 0;
      const playNext = () => {
        if (participants.some((p) => p.dragging) || step >= script.turns.length) {
          for (const p of participants) {
            if (p.state === "chat") {
              p.state = "idle";
              p.wait = 0.9 + Math.random() * 1.4;
              p.greetCooldown = 4.0;
            }
          }
          this.chatParticipants = [];
          this._pendingScript = null;
          this.chatActive = false;
          // Much livelier cadence: 3.5s - 6.0s until next pair/group interaction!
          this.nextMeetCountdown = 3.5 + Math.random() * 2.5;
          return;
        }
        const turn = script.turns[step];
        const speaker = participants.find((p) => p.def.id === turn.who) || participants[0];
        // Everyone else looks toward whoever is speaking!
        for (const p of participants) {
          if (p !== speaker && Math.abs(speaker.x - p.x) > 4) {
            p.facing = speaker.x > p.x ? 1 : -1;
          }
        }
        this.hop(speaker);
        this.showBubble(speaker, turn.jp, turn.vi, 3000, turn.emo);
        step += 1;
        this.chatTimer = setTimeout(playNext, 2850);
      };
      playNext();
    }

    checkProximityInteractions() {
      for (let i = 0; i < this.agents.length; i++) {
        const a = this.agents[i];
        if (a.dragging || a.state === "meet" || a.state === "chat" || a.greetCooldown > 0) continue;
        for (let j = i + 1; j < this.agents.length; j++) {
          const b = this.agents[j];
          if (b.dragging || b.state === "meet" || b.state === "chat" || b.greetCooldown > 0) continue;
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < 92) {
            a.greetCooldown = 6.5;
            b.greetCooldown = 6.5;
            a.facing = a.x <= b.x ? 1 : -1;
            b.facing = b.x < a.x ? 1 : -1;
            this.hop(a);
            this.hop(b);

            // 45% chance bumping into each other sparks an instant pair conversation!
            if (!this.chatActive && Math.random() < 0.45) {
              const chat = this.findPairChat(a.def.id, b.def.id);
              this.startImmediateChat([a, b], chat);
              return;
            }
            // Otherwise exchange cute synchronized emotes while passing!
            const e1 = GREETING_EMOS[Math.floor(Math.random() * GREETING_EMOS.length)];
            const e2 = GREETING_EMOS[Math.floor(Math.random() * GREETING_EMOS.length)];
            this.showEmote(a, e1, 1500);
            this.showEmote(b, e2, 1500);
          }
        }
      }
    }

    update(dt) {
      this.t += dt;

      // Countdown for spontaneous pair & group conversations
      if (!this.chatActive) {
        this.nextMeetCountdown -= dt;
        if (this.nextMeetCountdown <= 0) {
          this.startSpontaneousInteraction();
          if (!this.chatActive) this.nextMeetCountdown = 2.5;
        }
      } else if (this._pendingScript) {
        // Safety timeout so gathering chibis start chatting even if one gets slightly delayed
        this.meetTimeout -= dt;
        const allArrived = this.chatParticipants.every((p) => p.state === "chat");
        if (allArrived || this.meetTimeout <= 0) {
          const script = this._pendingScript;
          this._pendingScript = null;
          this.runChatScript(this.chatParticipants, script);
        }
      }

      this.checkProximityInteractions();

      for (const a of this.agents) {
        if (a.hopTimer > 0) a.hopTimer = Math.max(0, a.hopTimer - dt);
        if (a.greetCooldown > 0) a.greetCooldown = Math.max(0, a.greetCooldown - dt);

        if (a.state === "idle") {
          a.wait -= dt;
          if (a.wait <= 0) {
            // 32% chance to playfully trot over & follow another roaming chibi!
            const freeOthers = this.agents.filter(
              (o) => o !== a && !o.dragging && (o.state === "walk" || o.state === "idle")
            );
            if (freeOthers.length && Math.random() < 0.32) {
              a.followTarget = freeOthers[Math.floor(Math.random() * freeOthers.length)];
              a.followTimer = 3.2 + Math.random() * 2.2;
              a.state = "follow";
            } else {
              const tgt = this.pickWalkTarget(a);
              a.tx = tgt.x;
              a.ty = tgt.y;
              a.state = "walk";
            }
          }
        } else if (a.state === "follow") {
          a.followTimer -= dt;
          const ft = a.followTarget;
          if (!ft || ft.dragging || a.followTimer <= 0) {
            a.followTarget = null;
            a.state = "idle";
            a.wait = 1.0 + Math.random() * 1.5;
          } else {
            const desiredX = ft.x + (a.x <= ft.x ? -68 : 68);
            const desiredY = ft.y + 4;
            const dx = desiredX - a.x;
            const dy = desiredY - a.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 14) {
              a.facing = ft.x > a.x ? 1 : -1;
              a.followTarget = null;
              a.state = "idle";
              a.wait = 1.2 + Math.random() * 1.2;
              if (!this.chatActive && ft.state !== "meet" && ft.state !== "chat") {
                const chat = this.findPairChat(a.def.id, ft.def.id);
                this.startImmediateChat([a, ft], chat);
              } else {
                this.hop(a);
                this.showEmote(a, "♡", 1400);
              }
            } else {
              const spd = a.def.speed * 1.25;
              const step = Math.min(dist, spd * dt);
              a.x += (dx / dist) * step;
              a.y += (dy / dist) * step;
              if (Math.abs(dx) > 1.5) a.facing = dx > 0 ? 1 : -1;
              a.stepPhase += dt * 9.8;
            }
          }
        } else if (a.state === "walk" || a.state === "meet") {
          const dx = a.tx - a.x;
          const dy = a.ty - a.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 5) {
            a.x = a.tx;
            a.y = a.ty;
            if (a.state === "meet") {
              a.state = "chat";
            } else {
              a.state = "idle";
              a.wait = 1.2 + Math.random() * 1.8;
              if (Math.random() < 0.32) {
                const emos = ["♪", "✦", "…", "♡"];
                this.showEmote(a, emos[Math.floor(Math.random() * emos.length)], 1400);
              }
            }
          } else {
            const spd = a.def.speed * (a.state === "meet" ? 1.65 : 1.05);
            const step = Math.min(dist, spd * dt);
            a.x += (dx / dist) * step;
            a.y += (dy / dist) * step;
            if (Math.abs(dx) > 1.5) a.facing = dx > 0 ? 1 : -1;
            a.stepPhase += dt * (a.state === "meet" ? 12.2 : 8.8);
          }
        }

        // Compute organic waddle + hop + idle breath transforms
        const isMoving = a.state === "walk" || a.state === "meet" || a.state === "follow";
        const walkBob = isMoving ? -Math.abs(Math.sin(a.stepPhase)) * 5.4 * a.def.bounce : Math.sin(this.t * 2.4 + a.stepPhase) * 1.4;
        const walkTilt = isMoving ? Math.sin(a.stepPhase) * 4.4 : 0;
        const hopY = a.hopTimer > 0 ? -Math.sin((a.hopTimer / 0.42) * Math.PI) * 18 : 0;
        const dragTilt = a.dragging ? Math.sin(this.t * 15) * 9 : 0;

        a.el.style.transform = `translate3d(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px, 0)`;
        a.el.style.zIndex = String(20 + Math.round(a.y * 0.04));
        // Official sprites naturally face slightly left; invert scaleX so facing=1 looks right
        const flip = a.facing === 1 ? -1 : 1;
        a.imgEl.style.transform = `translateY(${(walkBob + hopY).toFixed(1)}px) scaleX(${flip}) rotate(${(walkTilt + dragTilt).toFixed(1)}deg)`;
      }
    }
  }

  window.NightcordChibiStage = NightcordChibiStage;
})();
