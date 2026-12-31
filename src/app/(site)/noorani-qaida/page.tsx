import type { Metadata } from "next"

import { pageMetadata } from "@/lib/site"

import { type Course, CoursePage } from "../course-page"

export const metadata: Metadata = pageMetadata(
  "Noorani Qaida Online for Kids: One-to-One Classes",
  "One-to-one Noorani Qaida (Nurani Qaida, نورانی قاعدہ) classes online for kids from about age 5: Arabic letters, sounds and joining. Free trial class.",
  "/noorani-qaida",
  {
    url: "/images/og-qaida-letter-card-baa.jpg",
    alt: "A Verse & Voice letter card for Baa: the letter on the front, its name, shape, sound and Bismillah on the back",
  },
)

const COURSE: Course = {
  image: {
    src: "/images/qaida-letter-card-baa.webp",
    alt: "A Verse & Voice letter card for Baa: the letter ب on the front; on the back its name, a little boat with one dot below, how to say it, and Bismillah begins with Baa",
    caption:
      "A new letter in class: the teacher turns the card over and reveals its name, shape and sound one at a time.",
    width: 1200,
    height: 727,
  },
  path: "/noorani-qaida",
  title: "Noorani Qaida online for kids",
  intro:
    "Live one-to-one classes that take your child from the first Arabic letter to reading the Quran on their own, by voice, with the same teacher every class.",
  courseName: "Noorani Qaida",
  description:
    "One-to-one online Noorani Qaida for children: Arabic letters, sounds, joining and harakat, lesson by lesson, until the child can read the Quran.",
  sections: [
    {
      heading: "What is Noorani Qaida?",
      body: "Noorani Qaida is the beginner's book most children use before they read the Quran. It teaches the Arabic letters, how each one sounds, how letters join together and how the small marks above and below them change the sound. Once a child finishes it, they are ready to start reading the Quran itself. It is also written Nurani Qaida or Noorani Qaidah, نورانی قاعدہ in Urdu and القاعدة النورانية in Arabic: these are all the same book.",
    },
    {
      heading: "What your child learns, step by step",
      points: [
        "The single Arabic letters and the correct sound of each one",
        "How letters change shape when they join, and reading joined letters",
        "The short vowels: fatha, kasra and damma",
        "Tanween, the long vowels and the letters that stretch a sound",
        "Sukoon and shaddah, then reading whole words and short lines",
        "Moving on to the Quran, starting from the first para",
      ],
    },
    {
      heading: "Why learn the Qaida one-to-one",
      body: "In a group, a child can hide a wrong sound behind everyone else. One-to-one, the teacher hears every letter your child says and corrects it on the spot, so mistakes never become habits. Your child also never has to wait for others: they move on as soon as a lesson is read well, and get extra time where they need it.",
    },
    {
      heading: "How a class works",
      points: [
        "One-to-one with the teacher, never a group",
        "30 minutes, 3 to 5 days a week, at a time that suits your time zone",
        "By voice, with no camera needed: your child reads aloud and the teacher listens and corrects each sound straight away",
        "Each new letter first comes up as a big card on your child's screen, and the teacher reveals its name, shape and sound one at a time",
        "The Qaida page is shown on your child's screen, and the teacher moves it as the lesson goes",
      ],
      figure: {
        src: "/images/noorani-qaida-lesson-portal.webp",
        alt: "A Noorani Qaida lesson page open in the Verse & Voice kids' portal, with the line the teacher is pointing to highlighted",
        caption:
          "Then you read together: the Qaida page follows the teacher, who highlights the line to read.",
        width: 1200,
        height: 900,
      },
    },
    {
      heading: "How you follow progress",
      points: [
        "Every class is logged: the date, how long it ran and the page your child reached",
        "A one-page report each month with attendance and where your child is in the Qaida",
        "Questions go straight to the teacher on WhatsApp",
      ],
    },
    {
      heading: "Taught by a teacher of the Quran",
      body: "Every class is taught by Hafiz Yasir Amjad, who has taught the Quran since 2016. Your child keeps the same teacher from the first letter to the last para.",
    },
  ],
  faqs: [
    {
      q: "What age can my child start Noorani Qaida?",
      a: "Children can join from about 4 years old. Most start the Noorani Qaida at about 5. At 4 to 5 the first lessons focus on the letter names and sounds, with a big card for every new letter and plenty of praise. By 6 or 7 most children can keep their attention for the whole 30-minute class. Older children and teens start from the same book and usually move faster. The free trial class is a good way to see if your child is ready.",
    },
    {
      q: "How long does it take to finish the Qaida?",
      a: "As a rough guide, a child of 5 to 7 with class 5 days a week usually finishes in about 6 to 9 months, and with 3 days a week closer to a year. Older children often finish sooner. The single and joined letters take the longest, because everything after them depends on them. Every child moves at their own pace, and your child only moves on when each lesson is read well.",
    },
    {
      q: "Do I need to buy the Qaida book?",
      a: "No. The Qaida pages are shown on your child's screen during the class, so you do not need a printed copy.",
    },
    {
      q: "Is Nurani Qaida the same as Noorani Qaida?",
      a: "Yes. Noorani Qaida, Nurani Qaida, Noorani Qaidah, نورانی قاعدہ and القاعدة النورانية are different spellings of the same beginner's book.",
    },
    {
      q: "Can classes fit our time zone in the USA, UK, Canada or the Gulf?",
      a: "Yes. Class times are agreed in your own time zone. Evening classes after school work well for families in North America and the UK.",
    },
    {
      q: "Is tajweed taught in the Qaida classes?",
      a: "Yes, from the start. Children learn the correct sound of every letter, and the main tajweed rules are introduced in a simple way that young children can remember.",
    },
  ],
  related: [
    {
      href: "/noorani-qaida-lessons",
      label: "Noorani Qaida lessons explained",
      text: "what each lesson teaches, with examples and common mistakes",
    },
    {
      href: "/how-long-to-finish-quran",
      label: "How long it takes to finish the Quran",
      text: "a teacher's timeline, from the first letter to the last para",
    },
    {
      href: "/tajweed-for-kids",
      label: "Tajweed classes for kids",
      text: "for children who already read the Quran and want to recite it correctly",
    },
    {
      href: "/faq",
      label: "Parent FAQ",
      text: "ages, class times, progress reports and the free trial",
    },
  ],
}

export default function NooraniQaidaPage() {
  return <CoursePage course={COURSE} />
}
