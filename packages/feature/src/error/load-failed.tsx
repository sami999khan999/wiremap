import { useMessages } from "../i18n/index.js";
import { Button, Callout } from "../import.js";
import { useErrorMessage } from "./use-error-message.js";

export interface LoadFailedProps {
  // The query that failed, or as much of one as this needs.
  readonly query: {
    readonly error: unknown;
    readonly isFetching: boolean;
    readonly refetch: () => unknown;
  };
}

// One box that could not load, and the way to try it again. The rest of the page stands.
export function LoadFailed({ query }: LoadFailedProps) {
  const { t } = useMessages("common");
  const describe = useErrorMessage();
  return (
    <Callout tone="danger">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="m-0">{describe(query.error)?.message ?? t("state.error")}</p>
        <Button variant="secondary" pending={query.isFetching} onClick={() => void query.refetch()}>
          {t("action.retry")}
        </Button>
      </div>
    </Callout>
  );
}
