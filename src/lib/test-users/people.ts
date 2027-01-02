import type { AvailabilityInput } from "@/lib/availability";
import type { genders, titles } from "@/lib/sign-up/schema";

/**
 * Made-up tutors, parents and students, from the original site. The same
 * number always makes the same person, so tests can count on them.
 */

export const USERS_PER_ROLE = 100;
export const testRoles = ["tutor", "parent", "student"] as const;
export type TestRole = (typeof testRoles)[number];

const towns = [
  {
    name: "Byfleet",
    upTo: 34,
    postcodes: ["KT14 7DF", "KT14 7DG", "KT14 7DH"],
    schools: [
      "Brooklands Park School",
      "West Byfleet College",
      "River Wey Academy",
      "St George's Green School",
      "Byfleet Sixth Form Centre",
    ],
  },
  {
    name: "Woking",
    upTo: 67,
    postcodes: ["GU21 3PB", "GU21 2AA", "GU21 2AB"],
    schools: [
      "Woking Green Academy",
      "Maybury Park School",
      "Goldsworth Community College",
      "Hoe Valley Sixth Form",
      "Pyrford Bridge School",
    ],
  },
  {
    name: "Guildford",
    upTo: USERS_PER_ROLE,
    postcodes: ["GU1 1AA", "GU1 1AD", "GU1 1LG"],
    schools: [
      "North Guildford Academy",
      "Merrow Hill School",
      "Surrey Hills Sixth Form",
      "Weyside College",
      "Guildford Park School",
    ],
  },
];

/** Takes turns through a list, starting with the first for number 1. */
const turn = <T>(list: readonly T[], number: number): T =>
  list[(number - 1) % list.length];

const inWords = new Intl.ListFormat("en-GB");

export function testPerson(role: TestRole, number: number) {
  const padded = String(number).padStart(3, "0");
  const label = role[0].toUpperCase() + role.slice(1);
  const town = towns.find(({ upTo }) => number <= upTo)!;
  return {
    id: `test-${role}-${number}`,
    role,
    number,
    email: `${role}${number}@example.com`,
    preferredName: `${label}${padded}`,
    town: town.name,
    postcode: turn(town.postcodes, number),
    hasPhoto: number % 5 !== 0,
  };
}
export type TestPerson = ReturnType<typeof testPerson>;

/** In pence, for GCSE. Higher levels cost more. */
const baseRates = {
  Maths: { online: 3000, inPerson: 3600 },
  Physics: { online: 3200, inPerson: 3800 },
  "English Language": { online: 2800, inPerson: 3400 },
  "English Literature": { online: 2800, inPerson: 3400 },
  Chemistry: { online: 3100, inPerson: 3700 },
  Biology: { online: 3000, inPerson: 3600 },
};
type SubjectName = keyof typeof baseRates;

const levels = { "GCSE/Nats 3-5": 0, "A-Level/Highers": 600, "Degree+": 1200 };
type LevelName = keyof typeof levels;

const taughtTogether: SubjectName[][] = [
  ["Maths", "Physics"],
  ["Maths", "Chemistry"],
  ["Biology", "Chemistry"],
  ["English Language", "English Literature"],
  ["Maths", "Biology"],
  ["Physics", "Chemistry"],
  ["English Language", "Biology"],
  ["English Literature", "Chemistry"],
  ["Maths", "Physics", "Chemistry"],
  ["Biology", "English Language"],
];

/** When they teach. Every seventh tutor has not said. */
const weeks: Pick<
  AvailabilityInput,
  "weekdays" | "startTime" | "endTime" | "bookingMode"
>[][] = [
  [
    {
      weekdays: [1, 2, 3, 4, 5],
      startTime: "16:00",
      endTime: "20:00",
      bookingMode: "direct",
    },
  ],
  [
    {
      weekdays: [1, 3, 5],
      startTime: "09:00",
      endTime: "12:00",
      bookingMode: "direct",
    },
    {
      weekdays: [2, 4],
      startTime: "13:00",
      endTime: "16:00",
      bookingMode: "message",
    },
  ],
  [
    {
      weekdays: [6, 0],
      startTime: "10:00",
      endTime: "15:00",
      bookingMode: "direct",
    },
  ],
  [
    {
      weekdays: [2, 4],
      startTime: "17:00",
      endTime: "21:00",
      bookingMode: "message",
    },
    {
      weekdays: [6],
      startTime: "09:00",
      endTime: "12:00",
      bookingMode: "direct",
    },
  ],
  [
    {
      weekdays: [1, 2, 3, 4, 5],
      startTime: "09:00",
      endTime: "15:00",
      bookingMode: "message",
    },
  ],
  [
    {
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      startTime: "18:00",
      endTime: "21:00",
      bookingMode: "direct",
    },
  ],
  [],
];

/** What only tutors have. */
export function testTutor({ number, town }: TestPerson) {
  const subjects = turn(taughtTogether, number);
  const mode = (number - 1) % 3;
  const teachesAtHome = mode !== 1;
  const travelMiles = mode === 0 ? 0 : turn([3, 5, 7, 10], number);
  const qualifiedTeacher = number % 4 === 0;
  const hasDegree = number % 3 === 1;
  const extra = ((number - 1) % 5) * 150;

  const taught = subjects.flatMap((subject, index) => {
    const names: LevelName[] = ["GCSE/Nats 3-5"];
    if (index === 0 || number % 2 === 0) names.push("A-Level/Highers");
    const isLast = index === subjects.length - 1;
    if ((hasDegree && index === 0) || (number % 5 === 0 && isLast)) {
      names.push("Degree+");
    }
    const { online, inPerson } = baseRates[subject];
    return names.map((level) => ({
      subject,
      level,
      onlinePence: online + levels[level] + extra,
      inPersonPence:
        teachesAtHome || travelMiles > 0
          ? inPerson + levels[level] + extra
          : null,
    }));
  });

  return {
    title: turn<(typeof titles)[number]>(
      ["Miss", "Mrs", "Ms", "Mr", "Mx", "Dr", "Prof"],
      number,
    ),
    gender: turn<(typeof genders)[number]>(
      ["Female", "Male", "Prefer not to say"],
      number,
    ),
    profileTitle: `${inWords.format(subjects)} tutor offering GCSE and A-Level support in ${town}.`,
    teachesAtHome,
    travelMiles,
    qualifiedTeacher,
    inEducation: number % 5 === 0,
    hasDegree,
    isDbsVerified: number % 6 === 0,
    taught,
    availability: turn(weeks, number),
    languages: languagesOf(number),
    about: aboutOf({
      number,
      town,
      subjects,
      qualifiedTeacher,
      teachesAtHome,
      travelMiles,
    }),
  };
}

const otherLanguages = [
  { name: "French", spoken: "Advanced", written: "Advanced" },
  { name: "Spanish", spoken: "Advanced", written: "Intermediate" },
  { name: "Polish", spoken: "Superior", written: "Advanced" },
  { name: "Hindi", spoken: "Superior", written: "Advanced" },
  { name: "Gujarati", spoken: "Advanced", written: "Intermediate" },
  { name: "Arabic", spoken: "Advanced", written: "Advanced" },
  { name: "Urdu", spoken: "Superior", written: "Advanced" },
  { name: "Mandarin", spoken: "Intermediate", written: "Intermediate" },
  { name: "Italian", spoken: "Advanced", written: "Advanced" },
];

/** Some say nothing, some only English, and some another language or two. */
function languagesOf(number: number) {
  if (number % 6 !== 0 && number % 11 !== 0) return [];
  const isOtherNative = number % 22 === 0;
  const english = isOtherNative ? "Superior" : "Master";
  const known = [
    {
      name: "English",
      spoken: english,
      written: english,
      isNative: !isOtherNative,
    },
  ];
  if (number % 11 === 0) {
    const place = number / 11;
    known.push({ ...turn(otherLanguages, place), isNative: isOtherNative });
    if (number % 33 === 0) {
      known.push({ ...turn(otherLanguages, place + 3), isNative: false });
    }
  }
  return known;
}

const isScience = (subject: SubjectName) =>
  ["Physics", "Chemistry", "Biology"].includes(subject);

const words = {
  stem: {
    focus:
      "Many of the students I support want help with both mathematical fluency and scientific problem solving, so I keep lessons calm, practical and focused on the reasoning behind each step.",
    roles: [
      "Head of Maths",
      "STEM Coordinator",
      "Second in Science",
      "Key Stage 5 Maths Lead",
    ],
    methods:
      "I normally start with a short diagnostic starter to see what has stuck and where misconceptions remain. From there I model worked examples, talk through why a method works, and move into guided then independent practice.",
  },
  science: {
    focus:
      "I enjoy breaking big topics into manageable steps, linking core ideas together and helping students explain scientific thinking accurately instead of just memorising facts.",
    roles: [
      "Head of Science",
      "Second in Science",
      "Head of Chemistry",
      "Key Stage 4 Science Coordinator",
    ],
    methods:
      "My lessons are built around small chunks of explanation, regular recall and lots of checking for understanding. I use diagrams, quick quizzes and exam-command-word practice so students can explain the science clearly.",
  },
  english: {
    focus:
      "I place a lot of value on reading carefully, thinking clearly and expressing ideas in precise written English, because those habits make a real difference to confidence and grades.",
    roles: [
      "Head of English",
      "Key Stage 4 English Lead",
      "Literacy Coordinator",
      "Head of Humanities",
    ],
    methods:
      "I structure lessons around close reading, discussion and modelled writing. We break down a text or question together before planning and writing in manageable steps, with live feedback and model paragraphs.",
  },
};

function aboutOf(tutor: {
  number: number;
  town: string;
  subjects: SubjectName[];
  qualifiedTeacher: boolean;
  teachesAtHome: boolean;
  travelMiles: number;
}) {
  const { number, town, qualifiedTeacher } = tutor;
  const hasEnglish = tutor.subjects.some((name) => name.startsWith("English"));
  const { focus, roles, methods } =
    words[
      tutor.subjects.includes("Maths")
        ? "stem"
        : hasEnglish && !tutor.subjects.some(isScience)
          ? "english"
          : "science"
    ];
  const subjects = inWords.format(tutor.subjects);
  const ways = inWords.format([
    "online",
    ...(tutor.teachesAtHome ? ["from my home classroom"] : []),
    ...(tutor.travelMiles > 0
      ? [`in students' homes within ${tutor.travelMiles} miles`]
      : []),
  ]);
  const opening = turn(
    [
      `I tutor ${subjects} for students in ${town} and the surrounding area, and I offer lessons ${ways}.`,
      `My tutoring focuses on ${subjects}, supporting learners who need clear explanations, steady structure and consistent encouragement. I currently teach ${ways}.`,
      `I help students strengthen their knowledge of ${subjects}, improve exam technique and feel more confident asking questions. I offer tutoring ${ways}.`,
    ],
    number,
  );
  const { schools } = towns.find(({ name }) => name === town)!;
  return {
    aboutYou: `${opening}\n\n${focus}`,
    experience:
      qualifiedTeacher || number % 9 === 0
        ? `I have been tutoring for ${4 + (number % 9)} years and have previously taught in schools including ${turn(schools, number)} and ${turn(schools, number + 2)}. My school roles have included ${turn(roles, number)}, alongside GCSE intervention, mock preparation and progress tracking.`
        : "",
    methods: number % 5 === 0 || number % 7 === 0 ? methods : "",
  };
}
