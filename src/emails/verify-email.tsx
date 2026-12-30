import {
  EmailButton,
  EmailLayout,
  FallbackLink,
  InfoBox,
  Paragraph,
  previewSite,
  type EmailProps,
} from "./components/layout";

type Props = EmailProps & { name: string; url: string };

export default function VerifyEmail({ siteUrl, name, url }: Props) {
  return (
    <EmailLayout
      siteUrl={siteUrl}
      preview="Press the button to verify your email address."
      heading="Verify your email address"
      greetingName={name}
    >
      <Paragraph>
        Please press the button below to verify this email address, so we know
        it belongs to you.
      </Paragraph>
      <InfoBox title="One quick step before you sign in">
        Once your email is confirmed, you can sign in and use your TutorSeekers
        account. The link works for 24 hours.
      </InfoBox>
      <EmailButton href={url}>Verify my email</EmailButton>
      <Paragraph>
        If you were not expecting this email, you can safely ignore it.
      </Paragraph>
      <FallbackLink href={url} to="verify your email" />
    </EmailLayout>
  );
}

VerifyEmail.PreviewProps = {
  siteUrl: previewSite,
  name: "Sam",
  url: `${previewSite}/api/auth/verify-email?token=example`,
} satisfies Props;
