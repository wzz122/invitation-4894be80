/*
 * 请柬的全部可改信息都在这一个文件里。
 * 改完保存、刷新网页就生效，不用动其他文件。
 *
 * 【还没定的内容】留空字符串 '' 即可，页面会显示「◯」占位，不会显示错的信息。
 */
window.INVITE = {
  couple: {
    groom: {
      kanji: '張志豪',        // 日文汉字写法
      kana: '',                // 读音（ふりがな），例：'ちょう しごう'。没确认前留空
      roman: '',
      first: '張志豪',
      zh: '张志豪',
      intro: '',               // 一两句自我介绍（日文），可不填
      introZh: '',             // 同一段的中文
    },
    bride: {
      kanji: '李競藝',
      kana: '',                // 例：'り きょうげい'
      roman: '',
      first: '李競藝',
      zh: '李竞艺',
      intro: '',
      introZh: '',
    },
  },

  event: {
    // 以下日期时间来自酒店的安排表（張・李ご両家様，40 名）
    date: '2027-03-27',        // 日本这场的日期（星期六）
    receptionTime: '',         // 受付（客人签到）开始，例：'10:00'。还没定，定了填这里
    ceremonyTime: '10:30',     // 挙式（仪式）开始。没有仪式就留空
    ceremonyPlace: '1階 チャペル',  // 仪式在哪个厅（楼层按酒店请柬模板）
    partyTime: '11:30',        // 披露宴（婚宴）开始
    partyPlace: '1階 浜離宮',       // 婚宴在哪个厅
    endTime: '14:30',          // 预计结束（お開き）。可不填

    // 问候语开头的季节问候（时候の挨拶）。按发出请柬的月份选一句填进来，不填就不显示。例：
    //   12月 '年の瀬も押し迫る今日この頃'　1月 '寒さ厳しき今日この頃'　2月 '春の訪れが待ち遠しい今日この頃'
    seasonGreeting: '',

    // 仪式（挙式）是不是请所有客人都参加？
    //   true  = 所有人都能看到仪式的时间地点
    //   false = 只有专属链接里带了「观礼」或「亲属」付箋的客人能看到，其他人只看到婚宴
    ceremonyForAll: true,

    // 付箋（只给特定客人看的「追伸」，在名单页生成专属链接时加上）。这里填集合时间，没定就留空。
    fusen: {
      kinTime: '',                 // 亲属：几点前到亲属休息室，例 '10:00'
      kinPlace: '1階 親族控室',
      ceremonyTime: '',            // 请去观礼的客人：几点前到教堂前，例 '10:15'
      ceremonyPlace: '1階 チャペル前',
      uketsukeTime: '',            // 帮忙做接待（受付）的客人：几点前到，例 '09:45'
    },
    // 礼金方式：日本客人最在意这一条。三选一，没定就留空：
    //   'kaihi'   = 会费制（每人固定金额，下面 feeAmount 填金额）
    //   'goshugi' = 按日本习惯收祝仪（礼金），页面上不特别写
    //   'jitai'   = 谢绝礼金（页面写「ご祝儀などのお気遣いはなさいませんよう」）
    giftStyle: '',
    feeAmount: '',             // 会费金额，例：'15,000円'
    venue: {
      name: 'コンラッド東京',
      nameEn: 'CONRAD TOKYO',
      nameZh: '东京康莱德酒店',   // 会场名。宴会厅和楼层定了以后接在后面，例：'コンラッド東京 2階 ◯◯'
      zip: '105-7337',         // 邮编
      address: '東京都港区東新橋1丁目9番1号',   // 按酒店请柬模板的正式写法
      tel: '03-6388-8000',     // 酒店总机（代表），已对照酒店官方交通图
      access: '都営大江戸線・ゆりかもめ「汐留駅」徒歩約1分\nJR「新橋駅」汐留口 徒歩約7分',
      accessZh: '都营大江户线、百合海鸥线「汐留站」步行约1分钟\nJR「新桥站」汐留口步行约7分钟',   // 换行写 \n
      mapQuery: 'コンラッド東京', // 给谷歌地图搜的关键字
      url: 'https://conrad-tokyo.hiltonjapan.co.jp/',   // 会场官网（conradtokyo.jp 会跳到这里）
      accessMapImg: 'img/access-underground.png',       // 酒店官方的地下步道指引图（不要就留空）
      accessMapPdf: 'files/conrad-tokyo-access-map.pdf', // 酒店官方交通图完整版
    },
    rsvpDeadline: '2027-01-19',          // 回执截止日，例：'2027-02-20'
    letterDate: '',            // 请柬落款的年月，例：'2027-01'（显示成「2027年1月吉日」）
    // 补充说明，一条一行；没有就留空数组。例：
    // { ja: '当日は平服でお越しください', zh: '当天请穿便服出席' }
    notes: [],
  },

  music: true,                 // Soundtrack is configured below; no legacy BGM is used.

  // 回执邮件通知（双保险）：客人提交后，除了存进名单页，再发一封邮件到新人的邮箱。
  // id 填邮件转发服务（FormSubmit）给的那串随机字符，不要直接写邮箱地址（这个文件是公开的）。留空 = 不发邮件。
  notify: {
    type: 'formsubmit',
    id: '',
    cc: '',                    // 想同时抄送给另一个邮箱就填这里（会公开在这个文件里，介意就留空）
  },

  // 回执（出席/缺席）存到哪里。type 留空 = 演示模式，只在本机显示、不会真的保存。
  rsvp: {
    type: 'supabase',          // 'supabase' 或 'gas'
    url: 'https://iqwifqkswbjpmubnfobc.supabase.co',
    key: 'sb_publishable_vF0l5xe7W8u0guUMW6MaMA_lb2OVq-A',   // 公开钥匙：只能新增回执，读不到任何数据
  },
};

/* 只用于看版面的示例数据：网址后面加 ?sample=1 才会用到，全部是假信息。 */
window.INVITE_SAMPLE = {
  event: {
    date: '2027-03-20',
    receptionTime: '11:00',
    ceremonyTime: '11:30',
    partyTime: '12:30',
    endTime: '15:00',
    giftStyle: 'kaihi',
    feeAmount: '15,000円',
    venue: {
      name: 'サンプルホテル 3階 鳳凰の間',
      zip: '000-0000',
      address: '東京都サンプル区見本町1-2-3',
      tel: '00-0000-0000',
      access: 'サンプル駅 中央口より徒歩5分',
      mapQuery: '東京駅',
      url: '',
    },
    rsvpDeadline: '2027-02-20',
    letterDate: '2027-01',
    notes: [
      { ja: '当日は平服でお越しください', zh: '当天请穿便服出席' },
    ],
  },
};

// 背景音乐：用视频网站的官方嵌入播放器播放，网站里不放音频文件。
// youtubeId：YouTube 网址 watch?v= 后面那串。注意先确认那个视频在日本能播放、允许嵌入。
//   原来那个 VEVO 视频（bxlLAdXypCY）只在美国、加拿大能播，日本客人打不开，所以换成官方频道的音源版。
// bilibiliId：B 站网址 /video/ 后面那串 BV 号，给中国大陆的客人用（大陆打不开 YouTube）。
//   网易云音乐上这首是会员歌、不能外链；B 站这个是网友 2020 年上传的完整版（3:55，带中英字幕）。
//   bilibiliAid / bilibiliCid 也要填：iPhone 上的 B 站播放器缺这两个编号就放不出来（只显示「非常抱歉」）。
//   查编号：打开 https://api.bilibili.com/x/web-interface/view?bvid=BV号 ，看 data.aid 和 data.cid。
//   如果哪天被删了，换成 BV1yu4y1H7W8（同一首，3:53；aid 919794764，cid 1369764509）。
window.INVITE.musicTrack = {
  title: 'Life Is Beautiful',
  artist: 'The Afters',
  youtubeId: 'X_obUaV2-kI',
  bilibiliId: 'BV1nD4y1S7Dq',
  bilibiliAid: '711241765',
  bilibiliCid: '209102927',
  src: ''
};
window.INVITE.musicPreview = false;
