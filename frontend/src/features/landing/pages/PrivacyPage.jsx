import { useAppName } from "@/hooks/useBranding";
import ContentPage from "../components/ContentPage";

export default function PrivacyPage() {
  const appName = useAppName();

  return (
    <ContentPage
      eyebrow="Legal"
      title="Privacy Policy"
      subtitle="How we collect, use, and protect your information."
    >
      <p>
        This Privacy Policy explains how {appName} handles the personal
        information you provide when using our platform. By using {appName}, you
        agree to the practices described here.
      </p>

      <div>
        <h2>Information We Collect</h2>
        <p>
          We collect the information you provide when creating an account,
          submitting a rental request, or listing a property—such as your name,
          contact details, and property information. We also collect basic usage
          data to improve the service.
        </p>
      </div>

      <div>
        <h2>How We Use Your Information</h2>
        <p>
          Your information is used to verify landlords and properties, manage
          rental queues, connect tenants with verified landlords, and keep the
          platform secure and fraud-free.
        </p>
      </div>

      <div>
        <h2>Data Protection</h2>
        <p>
          We apply reasonable technical and organizational measures to protect
          your data. We never sell your personal information to third parties.
        </p>
      </div>

      <div>
        <h2>Your Rights</h2>
        <p>
          You may request access to, correction of, or deletion of your personal
          data at any time by contacting our support team.
        </p>
      </div>
    </ContentPage>
  );
}
