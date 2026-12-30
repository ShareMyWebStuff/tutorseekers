import {
  EmailButton,
  EmailLayout,
  InfoBox,
  Paragraph,
  previewSite,
  type EmailProps,
} from "./components/layout";

type Props = EmailProps & { name: string };

export default function PasswordChangedEmail({ siteUrl, name }: Props) {
  return (
    <EmailLayout
      siteUrl={siteUrl}
      preview="Your TutorSeekers password was changed."
      heading="Your password has been changed"
      greetingName={name}
    >
      <Paragraph>
        This is a confirmation that your TutorSeekers password was updated
        successfully. If you made this change, there is nothing else you need to
        do. For safety, we have signed you out everywhere.
      </Paragraph>
      <InfoBox title="Did not make this change?">
        If this was not you, please reset your password straight away.
      </InfoBox>
      <EmailButton href={`${siteUrl}/forgot-password`}>
        Reset my password
      </EmailButton>
    </EmailLayout>
  );
}

PasswordChangedEmail.PreviewProps = {
  siteUrl: previewSite,
  name: "Sam",
} satisfies Props;
