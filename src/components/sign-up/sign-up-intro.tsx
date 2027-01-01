import {
  CalendarCheckIcon,
  SearchIcon,
  ShieldCheckIcon,
  UserPlusIcon,
} from "lucide-react";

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

/** Sits beside the form, or above it on a phone. */
export function SignUpIntro() {
  return (
    <section className="max-w-3xl">
      <p className="text-sm font-semibold tracking-[0.2em] text-brand-teal uppercase">
        Create account
      </p>
      <h1 className="mt-4 max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-[3.8rem] lg:leading-[1.04]">
        Join TutorSeekers - start with{" "}
        <span className="text-brand-teal">confidence.</span>
      </h1>
      <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
        Create your account, choose how you want to use TutorSeekers and keep
        your learning or tutoring organised from day one.
      </p>
      <div className="mt-7 grid gap-5 md:grid-cols-3">
        {points.map(({ Icon, title, text }) => (
          <div key={title} className="md:border-r md:pr-5 md:last:border-r-0">
            <span className="flex size-14 items-center justify-center rounded-xl bg-brand-teal/10 text-brand-teal">
              <Icon className="size-7" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-base leading-6 font-semibold">{title}</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              {text}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-5 flex items-center gap-3 rounded-2xl bg-brand-teal-soft px-4 py-3 text-sm">
        <ShieldCheckIcon
          className="size-5 shrink-0 text-brand-teal"
          aria-hidden="true"
        />
        Secure sign up - your details stay protected.
      </div>
    </section>
  );
}
