import { tutorSearchHref } from "@/lib/search/criteria";
import { levelKey } from "@/lib/subjects";

export const homeHeroCopy = {
  description:
    "Compare tutor profiles, check real availability, and choose your next step with confidence.",
  helper:
    "Designed to make finding the right tutor simpler, clearer, and less stressful.",
  ctaNote: "No pressure \u2014 start by comparing available tutors.",
  trustPoints: [
    "Compare tutors clearly",
    "See real availability upfront",
    "Choose with confidence",
    "No unnecessary back-and-forth",
  ],
} as const;

export const homeVerificationCopy = {
  eyebrow: "Trusted from the start",
  description:
    "Our 4-step verification process helps ensure you're in safe hands.",
  steps: [
    {
      title: "Identity verified",
      description: "We verify ID to confirm tutors are who they say they are.",
    },
    {
      title: "Qualifications checked",
      description:
        "Academic and teaching qualifications are reviewed by our team.",
    },
    {
      title: "Background check",
      description:
        "DBS checks are completed where required for your peace of mind.",
    },
    {
      title: "Profile approved",
      description:
        "Only tutors who meet our standards are approved and listed.",
    },
  ],
  commitment: {
    title: "Our commitment",
    description:
      "We're committed to helping students learn in a safe, supportive and effective environment.",
    cta: "Verification & safety",
  },
} as const;

export const homeConfidenceSectionCopy = {
  eyebrow: "Choose with confidence",
  description:
    "Compare availability, experience, and teaching style at a glance\u2014then reach out to the few who look right.",
  items: [
    {
      title: "At-a-glance profiles",
      description:
        "See the essentials quickly so you can move forward without deep digging.",
    },
    {
      title: "Focus on fit signals",
      description:
        "Prioritize what matters for your student (level, approach, format, schedule).",
    },
    {
      title: "Easy next step",
      description:
        "Start the conversation with a clear, simple first message prompt.",
    },
  ],
  primaryCta: {
    label: "Start shortlisting",
    title: "Takes you to tutor results and shortlist tools.",
    ariaLabel: "Start shortlisting tutors from search results.",
  },
} as const;

export const whyFamiliesChooseCopy = {
  items: [
    {
      title: "Clear profiles",
      description:
        "See the key details you need to compare tutors in one place.",
    },
    {
      title: "Real availability",
      description:
        "Check when tutors are available before spending time messaging.",
    },
    {
      title: "Easy comparison",
      description:
        "Compare subject, level, lesson style, location, and next steps clearly.",
    },
    {
      title: "Simple next steps",
      description:
        "Move forward when you\u2019re ready, without pressure or confusion.",
    },
  ],
} as const;

export const homeHowItWorksCopy = {
  eyebrow: "How it works",
  description:
    "Start with the search, then use the platform to keep tutoring clearer after the first booking.",
  steps: [
    {
      title: "Search by subject, level and availability",
      description:
        "Start with the subject and level you need, then narrow the search by location and real availability.",
    },
    {
      title: "Compare tutors, message and book",
      description:
        "Review tutor profiles, ask questions and arrange lessons without switching between different tools.",
    },
    {
      title: "Keep homework, notes and progress in one place",
      description:
        "Use TutorSeekers to stay on top of homework, lesson summaries, shared resources and progress.",
    },
  ],
} as const;

export const featuredSearchesCopy = {
  eyebrow: "Popular tutor searches",
  description:
    "Jump into a popular tutor search, then refine by level, location and availability inside the tutor search.",
  items: [
    {
      title: "Maths Tutors",
      href: tutorSearchHref({ subject: "maths" }),
      description:
        "GCSE, A-Level and university support for confidence, revision and exam technique.",
    },
    {
      title: "English Tutors",
      href: tutorSearchHref({ subject: "english" }),
      description:
        "Reading, writing, literature and exam support in one-to-one lessons.",
    },
    {
      title: "Biology Tutors",
      href: tutorSearchHref({ subject: "biology" }),
      description:
        "Clear support for core concepts, revision planning and exam practice.",
    },
    {
      title: "Chemistry Tutors",
      href: tutorSearchHref({ subject: "chemistry" }),
      description:
        "Help with calculations, practical understanding and question technique.",
    },
    {
      title: "Physics Tutors",
      href: tutorSearchHref({ subject: "physics" }),
      description:
        "Support for formulas, problem-solving and confidence with longer questions.",
    },
    {
      title: "Online Tutors",
      href: tutorSearchHref({ isOnline: true }),
      description:
        "Widen the search and focus on tutors who can teach online from anywhere.",
    },
  ],
  quickLinks: [
    {
      label: "GCSE Tutors",
      href: tutorSearchHref({ level: levelKey("ACADEMIC", 3) }),
    },
    {
      label: "A-Level Tutors",
      href: tutorSearchHref({ level: levelKey("ACADEMIC", 4) }),
    },
    { label: "Browse all tutors", href: tutorSearchHref() },
  ],
} as const;

export const homePlatformBenefitsCopy = {
  eyebrow: "From the first lesson",
  description:
    "TutorSeekers is built to support the work that happens between lessons as well as the search that starts them.",
  items: [
    {
      title: "View homework, lesson summaries and tutor notes",
      description:
        "See what was covered, what needs to be practised next, and what your tutor wants the student to focus on.",
    },
    {
      title: "Access resources shared by the tutor",
      description:
        "Keep lesson links, files and shared materials easy to revisit instead of losing them in messages.",
    },
    {
      title: "Take online lessons through the platform",
      description:
        "Use TutorSeekers for online learning when meeting in person is not the best fit.",
    },
    {
      title: "Keep parents and students aligned",
      description:
        "Homework, notes and progress stay visible so everyone knows what happens next.",
    },
  ],
} as const;

export const supportingServicesCopy = {
  eyebrow: "More ways to learn",
  description:
    "Courses, study resources, video learning and Q&A sit lower down the page so they support tutoring rather than compete with it.",
  items: [
    {
      title: "Tutor-created courses",
      description:
        "Explore structured courses when a student needs focused revision, holiday learning or topic-based support.",
      cta: "View courses",
    },
    {
      title: "Knowledge Centre",
      description:
        "Read practical study advice, subject guides and educational content that supports learning between lessons.",
      cta: "Read articles",
    },
    {
      title: "Video courses",
      description:
        "Use video learning for flexible revision, reinforcement and independent study at home.",
      cta: "Watch videos",
    },
    {
      title: "Questions and Answers",
      description:
        "Ask subject questions and use expert input when a student gets stuck between lessons.",
      cta: "Explore Q&A",
    },
  ],
} as const;

export const latestBlogsCopy = {
  eyebrow: "Advice and study resources",
  description:
    "Use practical study guides and subject advice to support progress between tutoring sessions.",
} as const;

export const homeCtaBandCopy = {
  title: "Start with the tutor search, then keep everything in one place",
  description:
    "Find the right tutor, book lessons, and stay organised with homework, notes and resources from any device.",
  cta: "Find tutors",
  supportingNote: "Explore tutors first. Decide when you\u2019re ready.",
} as const;
