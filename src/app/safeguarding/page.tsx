import type { Metadata } from "next";
import { DraftPage } from "@/components/draft-page";

export const metadata: Metadata = { title: "Safeguarding policy (draft)" };

export default function SafeguardingPage() {
  return (
    <DraftPage title="Safeguarding policy">
      <h2>What this policy will cover</h2>
      <ul>
        <li>How we keep children and young people safe on TutorSeekers.</li>
        <li>What we expect from tutors, parents and guardians.</li>
        <li>How tutors are checked before they can teach.</li>
        <li>How to report a concern, and what happens next.</li>
        <li>Who is responsible for safeguarding, and how to reach them.</li>
      </ul>
      <h2>If a child is in immediate danger</h2>
      <p>Call 999. Do not wait for a reply from us.</p>
    </DraftPage>
  );
}
