/** Where every "Become a tutor" button leads: sign-up with Tutor chosen. */
export const tutorSignUpHref = "/sign-up?type=tutor";

export const tutorHeroFeatures = [
  {
    key: "availability",
    text: "Real availability",
  },
  {
    key: "payments",
    text: "Choose Stripe Connect or private payments, with no platform subscription.",
  },
  {
    key: "workflow",
    text: "Manage lessons, recurring rules, cancellations, notes and homework in one workflow.",
  },
  {
    key: "resources",
    text: "Create blogs, tutor courses, paid video learning and broader student resources.",
  },
  {
    key: "online",
    text: "Teach online with video, whiteboard, hidden notes and lesson recording support.",
  },
] as const;

export const tutorMonetisationCopy = {
  eyebrow: "Earnings and monetisation",
  title: "Choose how you get paid and how you grow income",
  description:
    "TutorSeekers supports direct tutoring income and broader monetisation without forcing every tutor into the same model.",
  items: [
    {
      title: "Stripe Connect payments",
      description:
        "Students can pay directly into your Stripe account, with TutorSeekers helping you get the setup in place.",
    },
    {
      title: "Private payment arrangements",
      description:
        "If you prefer, you can arrange payments yourself and still use TutorSeekers for lessons, notes and admin.",
    },
    {
      title: "Tutor-created courses and group courses",
      description:
        "Offer structured courses alongside one-to-one tutoring and broaden the ways students can learn from you.",
    },
    {
      title: "Blogs and paid video courses",
      description:
        "Publish learning content and paid video resources to support students between lessons and add extra income streams.",
    },
  ],
} as const;

export const tutorAdminFeaturesCopy = {
  eyebrow: "Admin and accounts",
  title: "Keep records clearer for yourself and your accountant",
  description:
    "Track what matters to the business without relying on disconnected spreadsheets for every step.",
  items: [
    {
      title: "Track lesson income and materials sold",
      description:
        "Keep tutoring income and sales from resources or courses visible alongside the rest of your work.",
    },
    {
      title: "Record expenses against students or the business",
      description:
        "Capture expenses and note whether they relate to a particular student or your wider tutoring operation.",
    },
    {
      title: "Export for accountant use",
      description:
        "Prepare income and expenditure data in a format that is easier to hand over at year end.",
    },
    {
      title: "Keep next-lesson notes and records together",
      description:
        "Store teaching notes, lesson summaries and follow-up actions in one place instead of rebuilding context each week.",
    },
  ],
} as const;

export const tutorOnlineFeaturesCopy = {
  eyebrow: "Online lessons",
  title: "Teach online with the tools wrapped around the lesson",
  description:
    "Online teaching can include the lesson itself and the working notes around it, rather than splitting them across separate tools.",
  items: [
    {
      title: "Video lessons",
      description:
        "Teach online inside the platform when meeting in person is not the best fit.",
    },
    {
      title: "Shared whiteboard",
      description:
        "Use a live whiteboard for explanation, worked examples and collaborative teaching.",
    },
    {
      title: "Hidden tutor notes",
      description:
        "Keep teaching prompts and reminders visible to you without distracting the student.",
    },
    {
      title: "Lesson recording",
      description:
        "Keep a record of the session when recording is appropriate for the lesson setup.",
    },
  ],
} as const;

export const tutorFaqCopy = {
  eyebrow: "FAQ and reassurance",
  title: "Questions tutors usually ask before joining",
  description:
    "A few of the practical details that matter when you are deciding whether the platform is right for your tutoring business.",
  items: [
    {
      question: "Do I need to pay a platform subscription?",
      answer:
        "No. TutorSeekers does not require a platform subscription. If you use Stripe Connect, standard Stripe payment processing fees still apply.",
    },
    {
      question: "How do payments work?",
      answer:
        "You can use Stripe Connect so payments go directly from the student to your Stripe account, or you can arrange payment yourself and still use the platform for lessons, notes and admin.",
    },
    {
      question: "What if I teach a subject that is not listed?",
      answer:
        "If a subject does not exist yet, TutorSeekers can add it so your teaching offer can still be represented properly.",
    },
    {
      question: "Can I suggest product improvements?",
      answer:
        "Yes. Tutors can suggest platform improvements and request features that would make the workflow better.",
    },
    {
      question: "Can I keep online lessons and follow-up notes together?",
      answer:
        "Yes. The platform is designed to support online lessons, lesson notes, homework and next-step planning in one place.",
    },
  ],
} as const;

export const tutorCtaBands = {
  mid: {
    title: "Want enquiries that fit how you actually teach?",
    description:
      "Share your real availability, set out how you teach, and let families contact you for the times that genuinely work.",
    primaryCta: "Become a tutor",
    secondaryCta: "Talk to us",
  },
  final: {
    title: "Build a tutoring setup that covers more than the lesson itself",
    description:
      "Join TutorSeekers to manage teaching, admin, payments and student support without paying a platform subscription.",
    primaryCta: "Become a tutor",
    secondaryCta: "Learn more",
  },
} as const;
