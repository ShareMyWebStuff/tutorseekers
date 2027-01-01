import {
  CalendarCheckIcon,
  ChartColumnIcon,
  MessageCircleIcon,
} from "lucide-react";
import { AuthIntro } from "./auth-intro";

const points = [
  {
    Icon: CalendarCheckIcon,
    title: "Upcoming lessons at a glance",
    text: "See your schedule and never miss a lesson.",
  },
  {
    Icon: MessageCircleIcon,
    title: "Messages and student updates",
    text: "All your conversations in one place.",
  },
  {
    Icon: ChartColumnIcon,
    title: "Track your progress and performance",
    text: "See how you're growing and where to focus.",
  },
];

export function SignInIntro() {
  return (
    <AuthIntro
      label="Welcome back"
      title={
        <>
          Welcome back - pick up where{" "}
          <span className="text-brand-teal">you left off.</span>
        </>
      }
      text="Manage your lessons, track your progress and keep everything organised in one place."
      points={points}
      note="Everything you need - without the back and forth."
    />
  );
}
