import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Endpoint } from "~/endpoint.js";
import {
  AuthClient,
  type ClientNamespace,
  SignUpForm,
  SocialSignIn,
  useMemo,
  useMessages,
  useState,
  VerifyEmailNotice,
} from "~/import.js";
import { AuthFrame } from "~/route/-auth-frame.js";

const MESSAGES = ["auth"] as const satisfies readonly ClientNamespace[];

export const Route = createFileRoute("/(shell)/sign-up")({
  staticData: { messages: MESSAGES },
  loader: ({ context }) => context.messages.ensure(MESSAGES),
  component: SignUpPage,
});

function SignUpPage() {
  const { t } = useMessages("auth");
  const navigate = useNavigate();
  const { googleEnabled, githubEnabled, emailVerificationRequired } = Route.useRouteContext();
  // The address the notice renders back exists only in the form it replaces, which is why
  // the state lives here.
  const [registered, setRegistered] = useState<string | null>(null);

  // Memoised: a bare `new` in the body builds a fresh client on every keystroke.
  const auth = useMemo(() => new AuthClient({ baseUrl: Endpoint.auth }), []);

  if (registered) {
    return (
      <AuthFrame title={t("auth.signUp")}>
        <VerifyEmailNotice auth={auth} email={registered} verifyCallbackUrl="/verify-email" />
      </AuthFrame>
    );
  }

  return (
    <AuthFrame
      title={t("auth.signUp")}
      subtitle="Join Wiremap to map, analyze, and inspect your codebases"
      badge="GET STARTED"
    >
      <SocialSignIn
        auth={auth}
        enabled={googleEnabled}
        githubEnabled={githubEnabled}
        callbackUrl="/"
        errorCallbackUrl="/sign-in"
      />
      <SignUpForm
        auth={auth}
        verifyCallbackUrl="/verify-email"
        onSuccess={(email) => {
          if (emailVerificationRequired) setRegistered(email);
          else void navigate({ to: "/sign-in" });
        }}
      />
      <nav>
        <Link to="/sign-in">{t("auth.haveAccount")}</Link>
      </nav>
    </AuthFrame>
  );
}
