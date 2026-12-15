import { useState } from "react";
import { InfoIcon } from "lucide-react";

import { ErrorAlert } from "@/components/error-alert";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { getFieldErrors } from "@/lib/formErrors";
import { useResetPasswordMutation } from "../api/authApiSlice";
import { AuthField } from "../components/AuthField";
import { AuthLayout, AuthLink } from "../components/AuthLayout";

export default function ForgotPasswordPage() {
  const [requestReset, { isLoading }] = useResetPasswordMutation();
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [error, setError] = useState("");
  const [answer, setAnswer] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setAnswer("");
    const errors = getFieldErrors(event.currentTarget);
    setFieldError(errors.email || "");
    if (errors.email) return;

    try {
      const result = await requestReset({ email }).unwrap();
      if (result?.error) setFieldError(result.message || "We could not find this email address.");
      // The server also answers without an error flag when no email could be sent,
      // so its own words are shown rather than a message that it was sent.
      else setAnswer(result?.message || "");
    } catch (err) {
      setError(err?.data?.message || "We could not send your request. Please try again.");
    }
  };

  return (
    <AuthLayout
      title="Forgot your password?"
      description="Enter the email address of your account to ask for a reset link."
    >
      <form className="flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
        <AuthField
          id="email"
          type="email"
          label="Email"
          placeholder="name@example.com"
          autoComplete="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setFieldError("");
          }}
          error={fieldError}
          required
        />
        {error ? <ErrorAlert description={error} /> : null}
        {answer ? (
          <Alert role="status">
            <InfoIcon />
            <AlertDescription>{answer}</AlertDescription>
          </Alert>
        ) : null}
        <Button type="submit" size="lg" disabled={isLoading}>
          {isLoading ? <Spinner /> : null}
          Request reset link
        </Button>
        <p className="text-center text-sm">
          <AuthLink to="/auth/login">Back to login</AuthLink>
        </p>
      </form>
    </AuthLayout>
  );
}
