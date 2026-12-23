import { Link } from "@tanstack/react-router";
import {
  Button,
  buttonClassName,
  Callout,
  EmptyState,
  Icon,
  type IconName,
  Spinner,
  useErrorMessage,
  useMessages,
} from "~/import.js";

// Hyphen-prefixed: not a route. Both components render inside `RootDocument`, so the
// providers `useErrorMessage` needs are already above them.

// What a thrown error renders as. The copy comes from the code the server sent, so a
// FORBIDDEN reads as a permission problem rather than as a generic failure.
export function ErrorBoundary({ error, reset }: { error: Error; reset: () => void }) {
  const { t } = useMessages("common");
  const describe = useErrorMessage();
  const failure = describe(error);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-3 px-4 py-12">
      <EmptyState
        icon="alert"
        title={failure?.message ?? t("state.error")}
        action={<Button onClick={reset}>{t("action.retry")}</Button>}
      />
      {
        // A validation failure carries one sentence per field, and losing them here
        // is how a form error becomes "something went wrong".
        failure?.fields.map((sentence) => (
          <Callout key={sentence} tone="danger">
            {sentence}
          </Callout>
        ))
      }
    </main>
  );
}

// The end of the road: what stopped the reader, why, and the two ways on.
function Stopped({
  code,
  icon,
  title,
  description,
}: {
  readonly code: string;
  readonly icon: IconName;
  readonly title: string;
  readonly description: string;
}) {
  const { t } = useMessages("common");

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-6 px-4 py-12">
      <Link
        to="/"
        className="flex items-center gap-2 font-mono font-semibold text-base text-fg no-underline"
      >
        <Icon name="graph" size={20} className="text-primary" />
        {t("brand.name")}
      </Link>
      <div className="flex w-full flex-col items-center gap-5 rounded-lg border border-border bg-surface p-8 text-center shadow-sm">
        <div className="flex h-14 w-14 items-center justify-center rounded-full border border-border bg-muted">
          <Icon name={icon} size={28} className="text-primary" />
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="font-mono font-semibold text-primary text-xs tracking-wider">
            {code}
          </span>
          <h1 className="m-0 text-balance font-semibold text-fg text-lg">{title}</h1>
          <p className="m-0 max-w-[36ch] text-balance text-fg-muted text-sm">{description}</p>
        </div>
        <div className="mt-2 flex items-center justify-center gap-3">
          <Button variant="secondary" onClick={() => window.history.back()}>
            {t("notFound.back")}
          </Button>
          <Link to="/" className={buttonClassName("primary")}>
            {t("notFound.home")}
          </Link>
        </div>
      </div>
    </main>
  );
}

export function NotFound() {
  const { t } = useMessages("common");
  return (
    <Stopped
      code="404"
      icon="route"
      title={t("error.notFound")}
      description={t("notFound.description")}
    />
  );
}

// A page that exists and is not theirs. Signed in, so nothing here asks them to sign in.
export function Forbidden() {
  const { t } = useMessages("common");
  return (
    <Stopped
      code="403"
      icon="lock"
      title={t("error.forbidden")}
      description={t("forbidden.description")}
    />
  );
}

// What a subtree renders while its loaders run. On the layout rather than each leaf,
// so a page that forgets one still says it is working. Only after a moment, or it flickers.
export function Pending() {
  const { t } = useMessages("common");

  return (
    <main className="ui-late flex min-h-[60dvh] flex-1 items-center justify-center gap-3 text-fg-muted text-sm">
      <Spinner />
      <p role="status" className="m-0">
        {t("state.loading")}
      </p>
    </main>
  );
}
