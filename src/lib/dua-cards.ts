/**
 * The words on the free dua cards (/free-resources/duas-for-kids and its PDFs).
 * Arabic checked letter by letter against the reference named on each card. The PDFs
 * are drawn from the same words, so change both together.
 */
export interface DuaCard {
  /** Also the picture's file name in /images/duas. */
  id: string
  title: string
  arabic: string
  say: string
  meaning: string
  ref: string
  place: string
}

export const DUA_CARDS: DuaCard[] = [
  {
    id: "waking",
    title: "After waking up",
    arabic: "اَلْحَمْدُ لِلّٰهِ الَّذِىْۤ اَحْيَانَا بَعْدَ مَاۤ اَمَاتَنَا وَاِلَيْهِ النُّشُوْرُ",
    say: "Alhamdu lillahil-ladhi ahyana ba‘da ma amatana wa ilayhin-nushur",
    meaning:
      "All praise is for Allah, who gave us life after making us die, and to Him we will be raised.",
    ref: "Sahih al-Bukhari 6312",
    place: "Next to the bed",
  },
  {
    id: "bathin",
    title: "Entering the bathroom",
    arabic: "اَللّٰهُمَّ اِنِّىْۤ اَعُوْذُ بِكَ مِنَ الْخُبُثِ وَالْخَبَآئِثِ",
    say: "Allahumma inni a‘udhu bika minal-khubuthi wal-khaba’ith",
    meaning: "O Allah, I seek Your protection from the evil ones, male and female.",
    ref: "Sahih al-Bukhari 142",
    place: "On the wall outside the bathroom door",
  },
  {
    id: "bathout",
    title: "Leaving the bathroom",
    arabic: "غُفْرَانَكَ",
    say: "Ghufranak",
    meaning: "I ask You for Your forgiveness.",
    ref: "Sunan Abi Dawud 30",
    place: "On the wall outside the bathroom door",
  },
  {
    id: "dressed",
    title: "Getting dressed",
    arabic:
      "اَلْحَمْدُ لِلّٰهِ الَّذِىْ كَسَانِىْ هٰذَا الثَّوْبَ وَرَزَقَنِيْهِ مِنْ غَيْرِ حَوْلٍ مِّنِّىْ وَلَا قُوَّةٍ",
    say: "Alhamdu lillahil-ladhi kasani hadhath-thawba wa razaqanihi min ghayri hawlim-minni wa la quwwah",
    meaning:
      "All praise is for Allah, who gave me this to wear and provided it for me, with no power or strength of my own.",
    ref: "Sunan Abi Dawud 4023",
    place: "On the closet or wardrobe door",
  },
  {
    id: "eating",
    title: "Before eating",
    arabic: "بِسْمِ اللّٰهِ",
    say: "Bismillah",
    meaning:
      "In the name of Allah. If you forget, say “Bismillahi awwalahu wa akhirahu” when you remember: in the name of Allah, at its start and its end.",
    ref: "Sunan Abi Dawud 3767",
    place: "On the kitchen wall, near the table",
  },
  {
    id: "eaten",
    title: "After eating",
    arabic:
      "اَلْحَمْدُ لِلّٰهِ الَّذِىْۤ اَطْعَمَنِىْ هٰذَا وَرَزَقَنِيْهِ مِنْ غَيْرِ حَوْلٍ مِّنِّىْ وَلَا قُوَّةٍ",
    say: "Alhamdu lillahil-ladhi at‘amani hadha wa razaqanihi min ghayri hawlim-minni wa la quwwah",
    meaning:
      "All praise is for Allah, who fed me this and provided it for me, with no power or strength of my own.",
    ref: "Jami at-Tirmidhi 3458",
    place: "On the kitchen wall, near the table",
  },
  {
    id: "leaving",
    title: "Leaving the house",
    arabic: "بِسْمِ اللّٰهِ تَوَكَّلْتُ عَلَى اللّٰهِ لَا حَوْلَ وَلَا قُوَّةَ اِلَّا بِاللّٰهِ",
    say: "Bismillahi tawakkaltu ‘alallah, la hawla wa la quwwata illa billah",
    meaning:
      "In the name of Allah, I put my trust in Allah. There is no power and no strength except with Allah.",
    ref: "Sunan Abi Dawud 5095",
    place: "On the inside of the front door",
  },
  {
    id: "study",
    title: "Before studying",
    arabic: "رَبِّ زِدْنِىْ عِلْمًا",
    say: "Rabbi zidni ‘ilma",
    meaning: "My Lord, increase me in knowledge.",
    ref: "Quran, Surah Taha 20:114",
    place: "Above the study desk",
  },
  {
    id: "rain",
    title: "When it rains",
    arabic: "صَيِّبًا نَّافِعًا",
    say: "Sayyiban nafi‘a",
    meaning: "O Allah, let it be a rain that brings good.",
    ref: "Sahih al-Bukhari 1032",
    place: "Next to a window",
  },
  {
    id: "sleeping",
    title: "Before sleeping",
    arabic: "اَللّٰهُمَّ بِاسْمِكَ اَمُوْتُ وَاَحْيَا",
    say: "Allahumma bismika amutu wa ahya",
    meaning: "O Allah, in Your name I die and I live.",
    ref: "Sahih al-Bukhari 6314",
    place: "Next to the bed",
  },
  {
    id: "iftar",
    title: "Breaking the fast",
    arabic: "ذَهَبَ الظَّمَاُ وَابْتَلَّتِ الْعُرُوْقُ وَثَبَتَ الْاَجْرُ اِنْ شَآءَ اللّٰهُ",
    say: "Dhahabadh-dhama’u wabtallatil-‘uruqu wa thabatal-ajru in sha Allah",
    meaning: "The thirst is gone, the veins are wet again, and the reward is sure, if Allah wills.",
    ref: "Sunan Abi Dawud 2357",
    place: "On the iftar table, in Ramadan",
  },
  {
    id: "qadr",
    title: "Laylatul Qadr",
    arabic: "اَللّٰهُمَّ اِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّىْ",
    say: "Allahumma innaka ‘afuwwun tuhibbul-‘afwa fa‘fu ‘anni",
    meaning: "O Allah, You are the One who pardons, and You love to pardon, so pardon me.",
    ref: "Sunan Ibn Majah 3850",
    place: "Near the prayer mat, in Ramadan",
  },
]
