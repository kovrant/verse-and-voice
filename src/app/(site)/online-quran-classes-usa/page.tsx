import type { Metadata } from "next"

import { FEES } from "@/lib/fees"
import { pageMetadata } from "@/lib/site"

import { type Course, CoursePage } from "../course-page"

const FEE = FEES[0]

export const metadata: Metadata = pageMetadata(
  "Online Quran Classes for Kids in the USA: One-to-One",
  "Live one-to-one online Quran classes for kids in the USA, after school in any US time zone: Noorani Qaida, tajweed, short surahs and namaz. Free trial.",
  "/online-quran-classes-usa",
  {
    url: "/images/og-noorani-qaida-lesson-portal.jpg",
    alt: "A Noorani Qaida page in the Verse & Voice kids' portal, with the teacher's line highlighted",
  },
)

// Times below are for a class at 5:00 am PKT (a real slot US students use). PKT has no daylight saving.
const COURSE: Course = {
  path: "/online-quran-classes-usa",
  title: "Online Quran classes for kids in the USA",
  intro:
    "One teacher, one child, live and by voice, at a time that fits your family's evening in any US time zone. From the first Arabic letter to reading the Quran with tajweed.",
  courseName: "Online Quran Classes for Kids (USA)",
  whatsappText:
    "Assalamu Alaikum! We live in the USA and I'd like to book a free trial Quran class with Verse & Voice for my child.",
  region: { country: "US", currency: "USD" },
  feeLine: [
    `From $${FEE.three} a month per child, for 3 one-to-one classes a week. No registration fee.`,
    "/online-quran-classes-fees#usa",
  ],
  description:
    "One-to-one online Quran classes for children in the USA: Noorani Qaida, Quran reading with tajweed, short surahs, duas and namaz, at after-school times in US time zones.",
  image: {
    src: "/images/noorani-qaida-lesson-portal.webp",
    alt: "A Noorani Qaida lesson page open in the Verse & Voice kids' portal, with the line the teacher is pointing to highlighted",
    caption:
      "What your child sees in class: the page follows the teacher, who highlights the line to read.",
    width: 1200,
    height: 900,
  },
  sections: [
    {
      heading: "Quran classes that fit an American school day",
      body: "Our teacher is in Pakistan, so the teacher's early morning is your evening. Classes sit comfortably after school and homework, and your child reads from home on a phone, tablet or computer. You choose the days and the time, and the kids' portal shows every class in your local time, so there is no time zone maths for you or your child.",
    },
    {
      heading: "Class times in your time zone",
      body: "There are no fixed slots: the class goes at whatever time suits your child, on any day. As an example, here is a class that starts at 5:00 am in Pakistan.",
      table: {
        caption: "Start time of the same class across the USA",
        head: ["Time zone", "Winter", "Summer"],
        rows: [
          ["Eastern\nNew York, Atlanta, Detroit", "7:00 pm", "8:00 pm"],
          ["Central\nChicago, Houston, Dallas", "6:00 pm", "7:00 pm"],
          ["Mountain\nDenver, Salt Lake City", "5:00 pm", "6:00 pm"],
          ["Arizona\nPhoenix, Tucson", "5:00 pm", "5:00 pm"],
          ["Pacific\nLos Angeles, San Francisco, Seattle", "4:00 pm", "5:00 pm"],
        ],
      },
    },
    {
      heading: "When the clocks change",
      body: "Pakistan does not change its clocks, but most of the USA does. On the second Sunday in March, when your clocks go forward, the class moves one hour later on your clock, and on the first Sunday in November it moves back. Arizona does not change, so the time stays the same there all year. The kids' portal always shows the right local time, and if the new time does not suit your family, tell us and the class moves to a time that does.",
    },
    {
      heading: "What your child can learn",
      points: [
        "Noorani Qaida for beginners: Arabic letters, sounds and joining, from about age 5",
        "Reading the Quran from the mushaf, para by para, with tajweed corrected live",
        "Short surahs and everyday duas, tracked until each one is learned",
        "Namaz, step by step, with a picture and audio for every part of the prayer",
      ],
    },
    {
      heading: "Why parents in the USA choose one-to-one classes",
      points: [
        "No driving to weekend school: your child learns at home on weekday evenings",
        "The teacher hears every letter your child reads and corrects it straight away, which a busy group class cannot do",
        "30 minutes a class, 3 to 5 days a week, by voice, with no camera needed",
        "The same teacher every class, from the first letter to the last para",
        "Lessons explained in English or Urdu",
      ],
    },
    {
      heading: "How you follow progress",
      points: [
        "Attendance and the lesson covered, logged after every class",
        "Progress through the Qaida and the Quran, para by para",
        "A one-page report each month showing exactly where your child is",
      ],
    },
    {
      heading: "Taught by a Hafiz",
      body: "Every class is taught by Hafiz Yasir Amjad, who has taught the Quran since 2016. 15 students have finished the whole Quran in these classes, and others are still reading.",
    },
  ],
  related: [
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
      href: "/online-quran-classes-canada",
      label: "Online Quran classes in Canada",
      text: "class times for Canadian time zones",
    },
    {
      href: "/ramadan-chart-for-kids",
      label: "Free Ramadan chart",
      text: "add your child's name, choose their goals and print it",
    },
  ],
  faqs: [
    {
      q: "What times are the classes for families in the USA?",
      a: "Classes are set in your own time zone, usually in the evening after school. There are no fixed slots, so tell us the days and times that suit your child and the class is set at that time. The kids' portal shows each class in your local time.",
    },
    {
      q: "What happens to the class time when the clocks change?",
      a: "Pakistan does not use daylight saving time, so in summer the class is one hour later on a US clock than in winter. The kids' portal always shows the correct local time, and if the summer time does not suit you, the class moves to a time that does.",
    },
    {
      q: "Is this instead of weekend Islamic school?",
      a: "It can be either. One-to-one classes on weekday evenings can replace weekend school, or run alongside it so your child reads to a teacher between weekends.",
    },
    {
      q: "How much do online Quran classes cost in the USA?",
      a: `$${FEE.three} a month per child for 3 one-to-one classes a week, or $${FEE.five} for 5 classes, 30 minutes each. There is no registration fee. Fees are paid monthly in US dollars, and the free trial comes first.`,
    },
    {
      q: "What age can my child start?",
      a: "Children start from about 4 or 5 years old with Noorani Qaida. Older children and teens join at their own level, from Qaida to reading the Quran with tajweed.",
    },
    {
      q: "Do you teach hifz?",
      a: "No, we do not offer full hifz. Children memorise short surahs and everyday duas as part of their classes, and the teacher tracks each one until it is learned.",
    },
  ],
}

export default function UsaPage() {
  return <CoursePage course={COURSE} />
}
