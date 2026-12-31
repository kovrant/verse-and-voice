import type { Metadata } from "next"

import { FEES } from "@/lib/fees"
import { pageMetadata } from "@/lib/site"

import { type Course, CoursePage } from "../course-page"

const FEE = FEES[1]

export const metadata: Metadata = pageMetadata(
  "Online Quran Classes for Kids in Canada: One-to-One",
  "Live one-to-one online Quran classes for kids in Canada, after school in every province: Noorani Qaida, tajweed, short surahs and namaz. Free trial.",
  "/online-quran-classes-canada",
  {
    url: "/images/og-tajweed-quran-page-portal.jpg",
    alt: "A Quran page in the Verse & Voice kids' portal, with the line being recited highlighted",
  },
)

// Times below are for a class at 5:00 am PKT (a real North American slot). PKT has no daylight saving.
// Checked 2026-12-25: BC, Alberta and Manitoba kept summer time for good on 1 Nov 2026 (UTC-7, -6, -5).
// Quebec has said it may stop changing in 2027: recheck this page before each March and November.
// ponytail: the Ramadan section is for 2027 (8 Feb, by calculation); redo the sunsets each year or drop it.
const COURSE: Course = {
  path: "/online-quran-classes-canada",
  title: "Online Quran classes for kids in Canada",
  intro:
    "Live one-to-one Quran lessons for children from Vancouver to St. John's, after school and at home. Here is what the class time looks like in your province, what happens in winter and in Ramadan, and how to start with a free class.",
  courseName: "Online Quran Classes for Kids (Canada)",
  whatsappText:
    "Assalamu Alaikum! We live in Canada and I'd like to book a free trial Quran class with Verse & Voice for my child.",
  region: { country: "CA", currency: "CAD" },
  feeLine: [
    `From CA$${FEE.three} a month per child, for 3 one-to-one classes a week. No registration fee.`,
    "/online-quran-classes-fees#canada",
  ],
  description:
    "One-to-one online Quran classes for children in Canada: Noorani Qaida, Quran reading with tajweed, short surahs, duas and namaz, at after-school times in every Canadian time zone.",
  image: {
    src: "/images/tajweed-quran-page-portal.webp",
    alt: "Surah An-Naba open in the Verse & Voice kids' portal, with the line being recited highlighted",
    caption: "What your child sees in class: the Quran page follows the teacher, line by line.",
    width: 1200,
    height: 900,
  },
  sections: [
    {
      heading: "What time is class in your province?",
      body: "The teacher is in Pakistan, where it is early morning when Canadian children finish school. You pick the days and the time; there are no fixed slots. To show how the hours line up, this is one class, starting at 5:00 am in Pakistan, on clocks across Canada.",
      table: {
        caption: "The same class, coast to coast",
        head: ["Where you live", "Winter", "Summer"],
        rows: [
          ["British Columbia\nVancouver, Surrey, Burnaby", "5:00 pm", "5:00 pm"],
          ["Alberta\nCalgary, Edmonton", "6:00 pm", "6:00 pm"],
          ["Saskatchewan\nRegina, Saskatoon", "6:00 pm", "6:00 pm"],
          ["Manitoba\nWinnipeg", "7:00 pm", "7:00 pm"],
          ["Ontario and Quebec\nToronto, Mississauga, Ottawa, Montreal", "7:00 pm", "8:00 pm"],
          ["Maritimes\nHalifax, Moncton, Charlottetown", "8:00 pm", "9:00 pm"],
          ["Newfoundland\nSt. John's", "8:30 pm", "9:30 pm"],
        ],
      },
    },
    {
      heading: "Which provinces still change their clocks",
      body: "This changed in 2026, so older timetables may be wrong for you. Pakistan never changes its clocks, which means your class time only moves if your own clock does.",
      points: [
        "British Columbia, Alberta and Manitoba stopped changing in 2026 and now stay on summer time. Saskatchewan already kept one time all year. In these provinces your class stays at the same hour in every season.",
        "Most of Ontario and Quebec, and all of Atlantic Canada, still change. When clocks go forward on March 14, 2027, a 7:00 pm class in Toronto becomes 8:00 pm.",
        "If the later hour is too close to bedtime, tell us before March and we will agree on an earlier one.",
        "A few border and northern communities follow their own rules. The kids' portal shows the next class in the time on your own device.",
      ],
    },
    {
      heading: "Classes in Ramadan 2027",
      body: "Ramadan is expected to begin around February 8, 2027, depending on the moon. In much of Canada, sunset then falls right in the after-school hours, so it helps to plan class around iftar. Follow your own masjid for the exact time.",
      table: {
        caption: "Approximate sunset, to help you choose a class time",
        head: ["City", "Feb 8", "March 8"],
        rows: [
          ["Vancouver", "6:20 pm", "7:05 pm"],
          ["Calgary", "6:40 pm", "7:30 pm"],
          ["Winnipeg", "6:35 pm", "7:20 pm"],
          ["Toronto", "5:35 pm", "6:15 pm"],
          ["Montreal", "5:10 pm", "5:50 pm"],
          ["Halifax", "5:30 pm", "6:10 pm"],
        ],
      },
    },
    {
      heading: "No winter drive to class",
      body: "On a dark January evening, nobody has to scrape the car or cross town in the snow. Your child opens the kids' portal on a phone, tablet or computer and reads to the teacher for 30 minutes. It works the same on a snow day, in the March break or at the cottage, as long as the internet is steady. Classes are by voice, so no camera is needed.",
    },
    {
      heading: "Alongside weekend Islamic school",
      body: "If your child reads the Quran once a week in a full classroom, a weekday class adds time to read aloud to one teacher, who stops at a mistake and fixes it there. You can keep weekend school for friends and Islamic studies and use our class for reading, or learn with us alone.",
    },
    {
      heading: "Who teaches, and what",
      body: "Hafiz Yasir Amjad teaches every class himself and has taught the Quran since 2016. Lessons are explained in English or Urdu. Beginners start with the letters in Noorani Qaida, readers work on the Quran with tajweed, and everyone learns short surahs, duas and namaz along the way. After each class the lesson is logged, and once a month you get a report on attendance and progress.",
    },
  ],
  related: [
    {
      href: "/ramadan-chart-for-kids",
      label: "Free Ramadan chart",
      text: "add your child's name and goals, then print it or save it",
    },
    {
      href: "/quran-practice-at-home",
      label: "Quran practice at home",
      text: "a short daily routine, even if you can't read Arabic",
    },
    {
      href: "/noorani-qaida",
      label: "Noorani Qaida",
      text: "the beginner course, from the first letter to reading the Quran",
    },
    {
      href: "/tajweed-for-kids",
      label: "Tajweed for kids",
      text: "reading the Quran correctly, with rules children remember",
    },
    {
      href: "/online-quran-classes-usa",
      label: "Online Quran classes in the USA",
      text: "class times for American time zones",
    },
  ],
  faqs: [
    {
      q: "Do class times change in BC, Alberta or Manitoba in winter?",
      a: "No. Since 2026 these provinces stay on the same time all year, as Saskatchewan already did, and Pakistan does not change its clocks either. A 6:00 pm class in Calgary stays at 6:00 pm in every season.",
    },
    {
      q: "We are in Ontario. Will our class move in March?",
      a: "In most of Ontario, yes: your clocks go forward on March 14, 2027, so the same class is one hour later for you until November. If that is too late for your child, we can agree on an earlier time.",
    },
    {
      q: "Is 8:30 pm too late for a young child in Newfoundland or the Maritimes?",
      a: "It can be. The 5:00 am Pakistan class in our table is only an example. Tell us your child's bedtime on WhatsApp and we will look for an earlier time that works for you both.",
    },
    {
      q: "How much do online Quran classes cost in Canada?",
      a: `CA$${FEE.three} a month per child for 3 one-to-one classes a week, or CA$${FEE.five} for 5 classes, 30 minutes each. There is no registration fee. Fees are paid monthly in Canadian dollars, and the free trial comes first.`,
    },
    {
      q: "Can my child keep going to weekend Islamic school?",
      a: "Yes. A short weekday lesson adds reading practice between weekends, so the two work well together. Tell the teacher what your child is reading at weekend school.",
    },
    {
      q: "Which grade should my child be in to start?",
      a: "There is no grade to wait for. Children can begin the Arabic letters at about 4 or 5, around the time they start kindergarten, and older children and teens join at their own reading level.",
    },
  ],
}

export default function CanadaPage() {
  return <CoursePage course={COURSE} />
}
