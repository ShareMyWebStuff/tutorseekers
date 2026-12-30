import {
  EmailButton,
  EmailLayout,
  FallbackLink,
  InfoBox,
  Paragraph,
  previewSite,
  type EmailProps,
} from "./components/layout";

type Props = EmailProps & { name: string; newEmail: string; url: string };

export default function ChangeEmail({ siteUrl, name, newEmail, url }: Props) {
  return (
    <EmailLayout
      siteUrl={siteUrl}
      preview="Confirm your TutorSeekers email address change."
      heading="Confirm your email change"
      greetingName={name}
    >
      <Paragraph>
        We received a request to change your TutorSeekers email address to{" "}
        {newEmail}. Please confirm the change below so we know this request came
        from you.
      </Paragraph>
      <InfoBox title="What happens next?">
        After you confirm this change, we will send a verification email to your
        new address. Your account email will not be updated until the new
        address has been verified.
      </InfoBox>
      <EmailButton href={url}>Confirm email change</EmailButton>
      <Paragraph>
        If you did not request this, you can safely ignore this email.
      </Paragraph>
      <FallbackLink href={url} to="confirm the change" />
    </EmailLayout>
  );
}

ChangeEmail.PreviewProps = {
  siteUrl: previewSite,
  name: "Sam",
  newEmail: "sam.new@example.com",
  url: `${previewSite}/api/auth/verify-email?token=example`,
} satisfies Props;
