import type { Metadata } from "next"

import { pageMetadata } from "@/lib/site"

import { type Course, CoursePage } from "../course-page"

export const metadata: Metadata = pageMetadata(
  "Online Quran Classes for Kids in Canada: One-to-One",
  "Live one-to-one online Quran classes for kids in Canada, after school, Vancouver to Halifax: Noorani Qaida, tajweed, short surahs and namaz. Free trial.",
  "/online-quran-classes-canada",
  {
    url: "/images/og-tajweed-quran-page-portal.jpg",
    alt: "A Quran page in the Verse & Voice kids' portal, with the line being recited highlighted",
  },
)

// Times below are for a class at 5:00 am PKT (a real North American slot). PKT has no daylight saving.
const COURSE: Course = {
  path: "/online-quran-classes-canada",
  title: "Online Quran classes for kids in Canada",
  intro:
    "One-to-one Quran lessons at home, live and by voice, at an after-school time in your Canadian time zone. Your child reads to the same Hafiz every class, from Noorani Qaida to the whole Quran.",
  courseName: "Online Quran Classes for Kids (Canada)",
  whatsappText:
    "Assalamu Alaikum! We live in Canada and I'd like to book a free trial Quran class with Verse & Voice for my child.",
  region: { country: "CA", currency: "CAD" },
  description:
    "One-to-one online Quran classes for children in Canada: Noorani Qaida, Quran reading with tajweed, short surahs, duas and namaz, at after-school times in Canadian time zones.",
  image: {
    src: "/images/tajweed-quran-page-portal.webp",
    alt: "Surah An-Naba open in the Verse & Voice kids' portal, with the line being recited highlighted",
    caption: "What your child sees in class: the Quran page follows the teacher, line by line.",
    width: 1200,
    height: 900,
  },
  sections: [
    {
      heading: "A Quran teacher at home, after school",
      body: "Our teacher is in Pakistan, so the teacher's early morning is your evening. Instead of a busy group class, your child has the teacher's full attention for the whole lesson, at home on a phone, tablet or computer. You choose the days and the time, and the kids' portal shows every class in your local time.",
    },
    {
      heading: "Class times in your time zone",
      body: "There are no fixed slots: the class goes at whatever time suits your child, on any day. As an example, here is a class that starts at 5:00 am in Pakistan.",
      table: {
        caption: "Start time of the same class across Canada",
        head: ["Time zone", "Winter", "Summer"],
        rows: [
          ["Pacific\nVancouver, Surrey", "4:00 pm", "5:00 pm"],
          ["Mountain\nCalgary, Edmonton", "5:00 pm", "6:00 pm"],
          ["Saskatchewan\nSaskatoon, Regina", "6:00 pm", "6:00 pm"],
          ["Central\nWinnipeg", "6:00 pm", "7:00 pm"],
          ["Eastern\nToronto, Mississauga, Ottawa, Montreal", "7:00 pm", "8:00 pm"],
          ["Atlantic\nHalifax", "8:00 pm", "9:00 pm"],
        ],
      },
    },
    {
      heading: "When the clocks change",
      body: "Pakistan does not change its clocks, but most of Canada does. On the second Sunday in March, when your clocks go forward, the class moves one hour later on your clock, and on the first Sunday in November it moves back. Saskatchewan does not change, so the time stays the same there all year. The kids' portal always shows the right local time, and if the new time does not suit your family, tell us and the class moves to a time that does.",
    },
    {
      heading: "Courses for every stage",
      points: [
        "Noorani Qaida: Arabic letters, sounds, joining and harakat for beginners from about age 5",
        "Quran reading with tajweed: reading from the mushaf, corrected line by line",
        "Short surahs and duas to memorise, with each one tracked until it is learned",
        "Namaz for kids: how to pray, with pictures and audio for every part",
      ],
    },
    {
      heading: "Why families in Canada choose one-to-one classes",
      points: [
        "No driving to weekend Islamic school through the winter: your child learns at home",
        "30 minutes, one teacher and one child, never a group",
        "By voice, with no camera needed",
        "Mistakes are corrected the moment they happen, so they do not become habits",
      ],
    },
    {
      heading: "Progress you can see",
      points: [
        "Every class logged with the date and the page your child reached",
        "Progress through the Quran shown para by para",
        "A monthly report for parents with attendance and where your child is",
      ],
    },
    {
      heading: "Your child's teacher",
      body: "Every class is taught by Hafiz Yasir Amjad, who has taught the Quran since 2016. Nearly 25 students have finished the whole Quran in these classes, each at least twice. Your child keeps the same teacher from start to finish.",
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
      href: "/online-quran-classes-usa",
      label: "Online Quran classes in the USA",
      text: "class times for US time zones",
    },
  ],
  faqs: [
    {
      q: "Do you teach children in Canada?",
      a: "Yes. There are no fixed slots: the class is set at whatever time suits your child in your Canadian time zone, usually after school, and the kids' portal shows each class in your local time.",
    },
    {
      q: "What happens to the class time when the clocks change?",
      a: "Pakistan does not use daylight saving time, so in summer the class is one hour later on a Canadian clock than in winter, except in Saskatchewan. The kids' portal always shows the correct local time, and if the summer time does not suit you, the class moves to a time that does.",
    },
    {
      q: "Can I pay in Canadian dollars?",
      a: "Yes. Fees are paid monthly in Canadian dollars and depend on how many classes a week your child takes. Message us for the current fees; the first class is a free trial.",
    },
    {
      q: "Is one-to-one better than a group class at the masjid?",
      a: "Both have a place. In a one-to-one class the teacher listens to every line your child reads and corrects it straight away, so children who are shy or who have fallen behind in a group often move faster.",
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

export default function CanadaPage() {
  return <CoursePage course={COURSE} />
}
