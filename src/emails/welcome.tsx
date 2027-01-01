import type { AccountType } from "@/lib/sign-up/schema";
import {
  EmailButton,
  EmailLayout,
  InfoBox,
  Paragraph,
  previewSite,
  type EmailProps,
} from "./components/layout";

type Props = EmailProps & { name: string; role: AccountType };

const content: Record<
  AccountType,
  { preview: string; intro: string; box: { title: string; text: string } }
> = {
  parent: {
    preview: "Welcome to TutorSeekers. Your account is ready.",
    intro:
      "Your parent account is now active. TutorSeekers is here to help you find the right support with less guesswork, whether that means preparing for exams, strengthening coursework, or building confidence week by week.",
    box: {
      title: "What is coming next",
      text: "You will be able to find tutors by subject and level, and compare their experience and approach before deciding who to contact.",
    },
  },
  student: {
    preview:
      "Welcome to TutorSeekers. Find support that fits how you like to learn.",
    intro:
      "Your student account is now active. TutorSeekers is designed to help you find useful support for revision, coursework, and building confidence without making the search feel overwhelming.",
    box: {
      title: "What is coming next",
      text: "You will be able to find tutors by subject and level, and compare their experience and approach before deciding who to contact.",
    },
  },
  tutor: {
    preview: "Welcome to TutorSeekers. Your tutor account is ready.",
    intro:
      "Your tutor account is now active. TutorSeekers is built to help you present your subjects, experience, and availability clearly, so families can understand your offer and take the next step with confidence.",
    box: {
      title: "Checks before you connect with students",
      text: "Before you start connecting with students and parents, we will ask you to complete photo identity, address, and references checks. We ask tutors to do this for safeguarding. We will let you know when they open.",
    },
  },
};

export default function WelcomeEmail({ siteUrl, name, role }: Props) {
  const { preview, intro, box } = content[role];
  return (
    <EmailLayout
      siteUrl={siteUrl}
      preview={preview}
      heading="Welcome to TutorSeekers"
      greetingName={name}
    >
      <Paragraph>{intro}</Paragraph>
      <InfoBox title={box.title}>{box.text}</InfoBox>
      <EmailButton href={`${siteUrl}/member`}>
        Go to your activity center
      </EmailButton>
    </EmailLayout>
  );
}

WelcomeEmail.PreviewProps = {
  siteUrl: previewSite,
  name: "Sam",
  role: "tutor",
} satisfies Props;
