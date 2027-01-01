import {
  BookOpen,
  CalendarDays,
  Clock3,
  GraduationCap,
  Laptop,
  MessageCircle,
  NotebookText,
  PartyPopper,
  PoundSterling,
  Star,
  Target,
  TrendingUp,
  UserRound,
} from "lucide-react";
import type { Tip } from "./tips";

/** The words of the guide for parents and students, from the original site. */

export const familyTips: Tip[] = [
  {
    title: "Be clear about your goals",
    text: "Think about what you want to achieve and what support you need. Clear goals help you find a tutor with the right expertise.",
    icon: Target,
    tint: "bg-[#DFF7EF]",
    iconColor: "text-brand-teal-dark",
  },
  {
    title: "Check their subject specialism",
    text: "Make sure the tutor specialises in the subject or topic you need help with.",
    icon: BookOpen,
    tint: "bg-[#ECE6FF]",
    iconColor: "text-[#6D5AE6]",
  },
  {
    title: "Look at reviews and ratings",
    text: "Read reviews from other students and parents to get a sense of the tutor's teaching style and reliability.",
    icon: Star,
    tint: "bg-[#FFF2CF]",
    iconColor: "text-[#F5B942]",
  },
  {
    title: "Check qualifications and experience",
    text: "Review their qualifications, teaching experience and background to ensure they're a good fit.",
    icon: GraduationCap,
    tint: "bg-[#DCEEFF]",
    iconColor: "text-[#2E8AD1]",
  },
  {
    title: "Message before you book",
    text: "Send a message to ask questions and make sure they understand your needs.",
    icon: MessageCircle,
    tint: "bg-[#DFF7EF]",
    iconColor: "text-brand-teal-dark",
  },
  {
    title: "Check availability",
    text: "Find a tutor whose availability matches your schedule and preferred lesson times.",
    icon: CalendarDays,
    tint: "bg-[#FFE4EF]",
    iconColor: "text-[#DF5D93]",
  },
  {
    title: "Consider the cost",
    text: "Compare lesson rates and packages to find an option that fits your budget.",
    icon: PoundSterling,
    tint: "bg-[#DFF7EF]",
    iconColor: "text-brand-teal-dark",
  },
  {
    title: "Think about lesson format",
    text: "Decide whether you prefer online, in-person or a mix of both.",
    icon: Laptop,
    tint: "bg-[#E7E8FF]",
    iconColor: "text-[#5767DA]",
  },
  {
    title: "Look for a good personal fit",
    text: "A tutor who is patient, encouraging and easy to communicate with can boost confidence and progress.",
    icon: UserRound,
    tint: "bg-[#FFE8B8]",
    iconColor: "text-[#E5A126]",
  },
  {
    title: "Start and review progress",
    text: "After a few lessons, review progress together and adjust your plan if needed.",
    icon: TrendingUp,
    tint: "bg-[#DFF7EF]",
    iconColor: "text-brand-teal-dark",
  },
];

export const successTips = [
  {
    title: "Be prepared",
    text: "Share what you want to achieve and come ready to your lessons.",
    icon: NotebookText,
  },
  {
    title: "Communicate openly",
    text: "Give feedback and ask questions so your tutor can support you better.",
    icon: MessageCircle,
  },
  {
    title: "Be consistent",
    text: "Regular lessons and practice between sessions lead to better results.",
    icon: Clock3,
  },
  {
    title: "Celebrate progress",
    text: "Recognise small wins and stay motivated on your learning journey.",
    icon: PartyPopper,
  },
];

export const guideFaqs = [
  {
    question: "How do I know if a tutor is right for me?",
    answer:
      "Look for a tutor who has experience in the subject you need help with and whose teaching style matches your learning preferences. We recommend messaging a few tutors to discuss your goals and see who you feel most comfortable with before booking a lesson.",
  },
  {
    question: "Can I change tutors if it's not working out?",
    answer:
      "Yes. Learning is personal, and sometimes it takes a try or two to find the perfect match. You can stop lessons at any time and search for a new tutor who better suits your needs.",
  },
  {
    question: "How do online lessons work?",
    answer:
      "Online lessons take place using our secure video platform or a tool agreed with your tutor, such as Zoom. You can share documents, use a whiteboard and chat during lessons, just like in person.",
  },
  {
    question: "What age groups do tutors support?",
    answer:
      "Tutors on TutorSeekers support a wide range of learners, from primary school students to GCSE, A-level, university and adult learners. Use our filters to find tutors who specialise in your age group and level.",
  },
  {
    question: "How do I book a lesson?",
    answer:
      "Once you've found a tutor you'd like to work with, send them a message to discuss availability and your needs. If you're both happy to proceed, you can book the lesson directly with them.",
  },
];
