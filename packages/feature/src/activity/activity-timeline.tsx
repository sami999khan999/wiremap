import { useMessages } from "../i18n/index.js";
import { type ActivityDto, ActivityEntity, Avatar, CutText, When } from "../import.js";

// The one payload field worth a line under the action: what it was done to.
const subjectOf = (row: ActivityDto): string | null => {
  for (const key of ["targetKey", "name", "fullName", "branch"] as const) {
    const value = row.payload[key];
    if (typeof value === "string" && value !== "") return value;
  }
  return null;
};

// Who did what, and when, newest first: the same rows on a project's page and on Home.
export function ActivityTimeline({ rows }: { readonly rows: readonly ActivityDto[] }) {
  const { t } = useMessages("activity");
  return (
    <ol className="m-0 flex w-full list-none flex-col p-0">
      {rows.map((row) => {
        const actor = row.actorName ?? t("activity.formerMember");
        const subject = subjectOf(row);
        return (
          <li
            key={row.id}
            className="flex items-start gap-3 border-border border-b py-3 first:pt-0 last:border-0 last:pb-0"
          >
            <Avatar name={actor} size="sm" />
            <div className="min-w-0 flex-1 text-sm">
              <p className="m-0 leading-6">
                <span className="font-medium">{actor}</span>{" "}
                <span className="text-fg-muted">· {ActivityEntity.from(row).label}</span>
              </p>
              {subject ? <CutText className="text-fg-muted text-xs">{subject}</CutText> : null}
            </div>
            <When date={row.occurredAt} className="shrink-0 text-fg-muted text-xs leading-6" />
          </li>
        );
      })}
    </ol>
  );
}
