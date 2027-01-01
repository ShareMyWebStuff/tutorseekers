import { CalendarCheckIcon, SearchIcon, UserPlusIcon } from "lucide-react";
import { AuthIntro } from "@/components/auth/auth-intro";

const points = [
  {
    Icon: UserPlusIcon,
    title: "Choose your account",
    text: "Set up as a parent, student or tutor in a few clear steps.",
  },
  {
    Icon: SearchIcon,
    title: "Get ready to connect",
    text: "Share the details that help TutorSeekers match the right people.",
  },
  {
    Icon: CalendarCheckIcon,
    title: "Keep everything organised",
    text: "Manage lessons, messages and progress from one secure place.",
  },
];

export function SignUpIntro() {
  return (
    <AuthIntro
      label="Create account"
      title={
        <>
          Join TutorSeekers - start with{" "}
          <span className="text-brand-teal">confidence.</span>
        </>
      }
      text="Create your account, choose how you want to use TutorSeekers and keep your learning or tutoring organised from day one."
      points={points}
      note="Secure sign up - your details stay protected."
    />
  );
}
