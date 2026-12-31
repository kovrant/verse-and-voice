import type { Metadata } from "next"

import { pageMetadata } from "@/lib/site"

import { type Course, CoursePage } from "../course-page"

export const metadata: Metadata = pageMetadata(
  "Tajweed Classes for Kids Online: One-to-One",
  "Online tajweed classes for kids, one-to-one by voice. Rules taught with easy names children remember, then the real tajweed names. Free trial class.",
  "/tajweed-for-kids",
  {
    url: "/images/og-tajweed-quran-page-portal.jpg",
    alt: "A Quran page in the Verse & Voice kids' portal, with the teacher's line highlighted",
  },
)

const COURSE: Course = {
  image: {
    src: "/images/tajweed-quran-page-portal.webp",
    alt: "Surah An-Naba, the first page of Para 30, open in the Verse & Voice kids' portal with the line being recited highlighted by the teacher",
    caption:
      "Reading in class: the Quran page follows the teacher, who highlights each line as your child recites.",
    width: 1200,
    height: 900,
  },
  path: "/tajweed-for-kids",
  title: "Tajweed classes for kids online",
  intro:
    "Tajweed for kids, taught live and one-to-one: your child learns to recite the Quran correctly, one rule at a time, by voice with a teacher who listens to every word.",
  courseName: "Tajweed",
  description:
    "One-to-one online tajweed for children: correct letter sounds and the rules of recitation, taught with easy names first and the proper tajweed names once the child reads the Quran.",
  sections: [
    {
      heading: "What is tajweed?",
      body: "Tajweed is the set of rules for reciting the Quran the way it was revealed: saying every letter from the right place, holding sounds for the right length and knowing where to join, soften or stop. Reading with tajweed is what makes a recitation correct and beautiful.",
    },
    {
      heading: "Why tajweed matters for children",
      body: "Habits set early stay for life. A child who learns each letter's correct sound from the start never has to unlearn a wrong one later, and reads the Quran with confidence in salah, in class and at home. Learning tajweed while young is far easier than fixing it as a teenager or adult.",
    },
    {
      heading: "Mistakes we help children fix",
      points: [
        "Mixing up letters that sound alike to English speakers, such as ح and ه, or ع and ا",
        "Making heavy letters light, or light letters heavy",
        "Skipping the ghunnah, or holding it for the wrong length",
        "Rushing through madd, or stretching sounds that should be short",
        "Stopping in the middle of a phrase, or joining where a pause belongs",
      ],
    },
    {
      heading: "How we teach it to children",
      body: "Long Arabic rule names are hard for a young child to remember. So in the early lessons, each rule gets a short, easy name the child can hold on to. When your child starts reading the Quran, the real tajweed names are introduced one by one, and by then the child already knows how each rule sounds.",
    },
    {
      heading: "What your child learns",
      points: [
        "The correct sound of every Arabic letter and where it comes from in the mouth",
        "Heavy and light letters",
        "Ghunnah, the nasal sound in noon and meem",
        "The rules of noon sakin and tanween, and of meem sakin",
        "Qalqalah, the bouncing sound",
        "Madd, how long to stretch a sound",
        "Where to stop and where to continue in a verse",
      ],
    },
    {
      heading: "How a class works",
      points: [
        "One-to-one with the teacher, never a group",
        "30 minutes, 3 to 5 days a week, at a time that suits your time zone",
        "By voice, with no camera needed: your child recites and the teacher corrects each mistake as it happens",
        "Tajweed is practised on the Quran itself, para by para, not only as theory",
      ],
    },
    {
      heading: "How you follow progress",
      points: [
        "Every class is logged: the date, how long it ran and the para your child read",
        "A one-page report each month with attendance, the current para and quiz scores",
        "Questions go straight to the teacher on WhatsApp",
      ],
    },
    {
      heading: "Taught by a teacher of the Quran",
      body: "Every class is taught by Hafiz Yasir Amjad, who has taught the Quran since 2016. 15 students have finished the whole Quran in these classes, and others are still reading.",
    },
  ],
  faqs: [
    {
      q: "What age can my child start tajweed?",
      a: "Tajweed starts from the very first Qaida lessons, at about age 5, with the correct sound of each letter. The rules are added gradually, and their proper names come once your child is reading the Quran.",
    },
    {
      q: "My child already reads the Quran. Can they join?",
      a: "Yes. In the free trial class the teacher listens to your child recite and starts from the rules they need most.",
    },
    {
      q: "Will my child have to memorise long rule names?",
      a: "Not at first. Young children learn each rule with an easy name, and the real tajweed names are introduced one by one when they start reading the Quran.",
    },
    {
      q: "How long does it take a child to learn tajweed?",
      a: "Tajweed is learned bit by bit over months of reading. The most important rules can be in place within the first months of reading the Quran, and every class practises them on real verses until they become natural.",
    },
    {
      q: "Does my child need to know Arabic to learn tajweed?",
      a: "No. Tajweed is about pronunciation and recitation, not understanding the language. Children start with the Arabic letters and sounds in the Noorani Qaida and build up from there.",
    },
    {
      q: "Can classes fit our time zone in the USA, UK, Canada or the Gulf?",
      a: "Yes. Class times are agreed in your own time zone. Evening classes after school work well for families in North America and the UK.",
    },
    {
      q: "Is tajweed taught online as well as in person?",
      a: "Yes. Because the class is one-to-one by voice, the teacher hears every letter clearly and corrects it straight away, just as in a face-to-face lesson.",
    },
  ],
  related: [
    {
      href: "/noorani-qaida",
      label: "Noorani Qaida online",
      text: "for children who are still learning the Arabic letters and sounds; tajweed starts here",
    },
    {
      href: "/faq",
      label: "Parent FAQ",
      text: "ages, class times, progress reports and the free trial",
    },
  ],
}

export default function TajweedForKidsPage() {
  return <CoursePage course={COURSE} />
}
