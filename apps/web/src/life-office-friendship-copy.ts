/** The existing three-drawer cabinet, activated without changing its artwork. */
export const lifeOfficeFriendshipFixture = {
  id: "life-office-file-cabinet",
  at: { x: 0.57, y: 2.7 },
  approach: { x: 1.37, y: 2.7 },
} as const;

export const lifeOfficeFriendshipCopy = {
  request: {
    zh: "你方便帮我从文件柜里拿一下那份会议记录吗？",
    pinyin:
      "Nǐ fāngbiàn bāng wǒ cóng wénjiànguì lǐ ná yíxià nà fèn huìyì jìlù ma?",
    vi: "Bạn có tiện lấy giúp tôi tập biên bản cuộc họp trong tủ hồ sơ không?",
  },
  accept: {
    zh: "可以。我去文件柜拿那份会议记录。",
    pinyin: "Kěyǐ. Wǒ qù wénjiànguì ná nà fèn huìyì jìlù.",
    vi: "Được. Tôi sẽ đến tủ hồ sơ để lấy tập biên bản cuộc họp đó.",
  },
  decline: {
    zh: "不好意思，我现在不方便。",
    pinyin: "Bù hǎoyìsi, wǒ xiànzài bù fāngbiàn.",
    vi: "Xin lỗi, bây giờ tôi không tiện giúp bạn.",
  },
  deferred: {
    zh: "没关系，我一会儿自己去拿。",
    pinyin: "Méi guānxi, wǒ yíhuìr zìjǐ qù ná.",
    vi: "Không sao cả. Lát nữa tôi sẽ tự đi lấy tập hồ sơ.",
  },
  missingFolder: {
    zh: "这不是她要的文件。请找标着“会议记录”的那一份。",
    pinyin:
      "Zhè bú shì tā yào de wénjiàn. Qǐng zhǎo biāozhe “huìyì jìlù” de nà yí fèn.",
    vi: "Đây không phải tập hồ sơ Lý Mai cần. Bạn hãy tìm tập có nhãn “Biên bản cuộc họp”.",
  },
  handoff: {
    zh: "这是你要的那份会议记录。",
    pinyin: "Zhè shì nǐ yào de nà fèn huìyì jìlù.",
    vi: "Đây là tập biên bản cuộc họp mà bạn nhờ tôi lấy.",
  },
  thanks: {
    zh: "谢谢你帮我把会议记录拿过来。",
    pinyin: "Xièxie nǐ bāng wǒ bǎ huìyì jìlù ná guòlái.",
    vi: "Cảm ơn bạn đã mang tập biên bản cuộc họp tới giúp tôi.",
  },
  memory: {
    zh: "上次你帮我拿了会议记录，谢谢你。",
    pinyin: "Shàng cì nǐ bāng wǒ ná le huìyì jìlù, xièxie nǐ.",
    vi: "Lần trước bạn đã lấy giúp tôi tập biên bản cuộc họp. Cảm ơn bạn nhé.",
  },
} as const;

export const lifeOfficeFriendshipFolders = [
  {
    id: "meeting-notes",
    zh: "会议记录",
    pinyin: "Huìyì jìlù",
    vi: "Biên bản cuộc họp",
  },
  {
    id: "visitor-list",
    zh: "来访人员名单",
    pinyin: "Láifǎng rényuán míngdān",
    vi: "Danh sách khách đến văn phòng",
  },
  {
    id: "supply-inventory",
    zh: "办公用品盘点表",
    pinyin: "Bàngōng yòngpǐn pándiǎn biǎo",
    vi: "Bảng kiểm kê văn phòng phẩm",
  },
] as const;

export type LifeOfficeFriendshipFolderId =
  (typeof lifeOfficeFriendshipFolders)[number]["id"];
export const lifeOfficeFriendshipCorrectFolder =
  "meeting-notes" as const satisfies LifeOfficeFriendshipFolderId;
