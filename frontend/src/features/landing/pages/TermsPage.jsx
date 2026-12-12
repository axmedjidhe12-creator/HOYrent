import { useAppName } from "@/hooks/useBranding";
import ContentPage from "../components/ContentPage";

export default function TermsPage() {
  const appName = useAppName();

  return (
    <ContentPage
      eyebrow="Legal"
      title="Terms of Service"
      subtitle="The rules for using our platform."
    >
      <p>
        These Terms of Service govern your use of {appName}. By accessing or
        using the platform, you agree to be bound by these terms.
      </p>

      <div>
        <h2>Using the Platform</h2>
        <p>
          You must provide accurate information and use {appName} only for lawful
          rental activities. Tenants may join queues for available verified
          properties; landlords must complete verification before listing.
        </p>
      </div>

      <div>
        <h2>Verification</h2>
        <p>
          {appName} verifies landlords and inspects properties to reduce fraud.
          Verification does not constitute a guarantee, and you remain
          responsible for your own rental decisions and agreements.
        </p>
      </div>

      <div>
        <h2>Rental Queue</h2>
        <p>
          Rental queues operate on a first-come basis. Your position is visible
          and may change if applicants ahead of you withdraw. Queue entries may
          expire according to platform rules.
        </p>
      </div>

      <div>
        <h2>Account Responsibility</h2>
        <p>
          You are responsible for maintaining the confidentiality of your account
          credentials and for all activity under your account.
        </p>
      </div>

      <div>
        <h2>Changes to These Terms</h2>
        <p>
          We may update these terms from time to time. Continued use of the
          platform after changes take effect constitutes acceptance of the
          revised terms.
        </p>
      </div>
    </ContentPage>
  );
}
