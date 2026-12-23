import { useCapabilities } from "../auth/index.js";
import { LoadFailed, useErrorMessage } from "../error/index.js";
import { useMessages } from "../i18n/index.js";
import {
  AlertDialog,
  type ApiKeyDto,
  ApiKeyEntity,
  ApiKeyMutations,
  ApiKeyQueries,
  Button,
  Callout,
  Can,
  DataTable,
  EmptyState,
  StatusBadge,
  type TableColumn,
  useApiClient,
  useAppQuery,
  useMemo,
  useState,
  When,
} from "../import.js";

export interface ApiKeyListProps {
  // Paged rather than unbounded: `Pagination.query` caps `limit` at 100 in the schema.
  readonly limit?: number;
}

const SHOWN = 2;

interface ApiKeyRow extends ApiKeyDto {
  readonly id: ApiKeyDto["id"];
}

export function ApiKeyList({ limit = 25 }: ApiKeyListProps) {
  const { t } = useMessages("apikey");
  const shell = useMessages("common");
  const describe = useErrorMessage();
  const client = useApiClient();
  const capabilities = useCapabilities();
  const keys = useAppQuery(ApiKeyQueries.list(client, { limit, offset: 0 }));
  const revoke = ApiKeyMutations.useRevoke(client);
  // The key being asked about, held while the question is open.
  const [revoking, setRevoking] = useState<ApiKeyRow | null>(null);

  // One instant for the whole render pass: read per row, two of them disagree about
  // whether a key expiring this second is expired.
  const now = useMemo(() => new Date(), [keys.data]);

  const rows = useMemo<readonly ApiKeyRow[]>(() => {
    // Annotated rather than inferred: the client's procedure types are reconstructed
    // through two packages, and a break anywhere degrades to `any` silently.
    const items: readonly ApiKeyDto[] = keys.data?.items ?? [];
    return items.map((key) => ({ ...key, id: key.id }));
  }, [keys.data]);

  const columns = useMemo<readonly TableColumn<ApiKeyRow>[]>(
    () => [
      {
        key: "name",
        header: t("apikey.column.name"),
        // The prefix and an ellipsis, never a full token: the rest does not exist.
        cell: (row) => (
          <span className="flex flex-col items-start gap-1">
            <span className="font-medium">{row.name}</span>
            <code className="text-fg-muted text-xs">{`${row.prefix}…`}</code>
          </span>
        ),
        sort: (row) => row.name,
      },
      {
        key: "scopes",
        header: t("apikey.column.scopes"),
        // Two, and the rest as a number whose hint names them: a key can hold forty.
        cell: (row) => (
          <span className="flex flex-wrap gap-1">
            {row.scopes.slice(0, SHOWN).map((scope) => (
              <code key={scope} className="whitespace-nowrap text-xs">
                {scope}
              </code>
            ))}
            {row.scopes.length > SHOWN ? (
              <span className="text-fg-muted text-xs" data-hint={row.scopes.join(", ")}>
                +{row.scopes.length - SHOWN}
              </span>
            ) : null}
          </span>
        ),
      },
      {
        key: "lastUsed",
        header: t("apikey.column.lastUsed"),
        cell: (row) =>
          row.lastUsedAt ? (
            <When date={row.lastUsedAt} className="whitespace-nowrap" />
          ) : (
            <span className="text-fg-muted">{t("apikey.lastUsed.never")}</span>
          ),
        sort: (row) => row.lastUsedAt?.getTime() ?? null,
      },
      {
        key: "status",
        header: t("apikey.column.status"),
        cell: (row) => {
          const key = ApiKeyEntity.from(row);
          if (key.revoked)
            return <StatusBadge tone="danger">{t("apikey.status.revoked")}</StatusBadge>;
          if (key.expired(now))
            return <StatusBadge tone="warning">{t("apikey.status.expired")}</StatusBadge>;
          return <StatusBadge tone="success">{t("apikey.status.active")}</StatusBadge>;
        },
      },
      {
        key: "actions",
        header: t("apikey.column.actions"),
        align: "end",
        cell: (row) => (
          <Can permission="apikey.manage" capabilities={capabilities}>
            {
              // Hidden once revoked, because the use-case is idempotent and a button
              // whose only outcome is "nothing changed" should not be there.
              row.revokedAt ? null : (
                <Button
                  variant="secondary"
                  disabled={revoke.isPending}
                  onClick={() => setRevoking(row)}
                >
                  {t("apikey.action.revoke")}
                </Button>
              )
            }
          </Can>
        ),
      },
    ],
    [t, capabilities, revoke, now],
  );

  if (keys.isPending) return <DataTable.Skeleton rows={3} columns={6} />;
  // A failed list rendered as "no keys yet" is the one answer this page must not give
  // when it does not know: it reads as "nothing is authenticating against us".
  if (keys.isError) return <LoadFailed query={keys} />;
  if (rows.length === 0)
    return (
      <EmptyState
        icon="key"
        title={t("apikey.empty")}
        description={t("apikey.empty.description")}
      />
    );

  return (
    <>
      {revoke.error ? <Callout tone="danger">{describe(revoke.error)?.message}</Callout> : null}
      <DataTable columns={columns} rows={rows} caption={t("apikey.title")} />
      <AlertDialog
        open={revoking !== null}
        onOpenChange={(open) => {
          if (!open) setRevoking(null);
        }}
        title={t("apikey.revoke.confirm", { name: revoking?.name ?? "" })}
        confirmLabel={t("apikey.action.revoke")}
        cancelLabel={shell.t("action.cancel")}
        onConfirm={() => {
          if (revoking) revoke.mutate({ apiKeyId: revoking.id });
        }}
      />
    </>
  );
}
