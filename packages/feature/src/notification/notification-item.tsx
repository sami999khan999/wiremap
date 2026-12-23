import { useMessages } from "../i18n/index.js";
import {
  Icon,
  type IconName,
  type LinkAttributes,
  type NotificationDto,
  type ReactNode,
  When,
} from "../import.js";

const ICON: Readonly<Record<NotificationDto["kind"], IconName>> = {
  "scan.failed": "alert",
  "finding.created": "search",
  "comment.created": "comment",
  "member.joined": "team",
  "member.role.changed": "key",
};

export interface NotificationItemProps {
  readonly item: NotificationDto;
  // The router's link: `feature` has none.
  readonly renderLink: (href: string, content: ReactNode, attributes: LinkAttributes) => ReactNode;
  // What stands at the end of the row, beside the time.
  readonly action?: ReactNode;
  // Runs when the notification is followed, which is also reading it.
  readonly onOpen?: () => void;
}

// One notification: what happened, when, and the way to it. Unread ones have a dot and a
// stronger title; both, because a dot alone is a colour.
export function NotificationItem({ item, renderLink, action, onOpen }: NotificationItemProps) {
  const { t } = useMessages("notification");
  const unread = item.readAt === null;
  const title = t(`notification.kind.${item.kind}.title` as never);
  return (
    <li className="group flex items-start gap-3 border-border border-b py-3 last:border-0">
      <span
        aria-hidden="true"
        className={`relative mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-md bg-muted ${unread ? "text-primary" : "text-fg-muted"}`}
      >
        <Icon name={ICON[item.kind]} size={16} />
        {unread ? (
          <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-primary ring-2 ring-surface" />
        ) : null}
      </span>
      <div
        className="min-w-0 flex-1 text-sm"
        onClickCapture={(event) => {
          if (event.target instanceof Element && event.target.closest("a")) onOpen?.();
        }}
      >
        <p className={`m-0 ${unread ? "font-semibold" : "text-fg-muted"}`}>
          {item.link
            ? renderLink(item.link, title, {
                className: "text-inherit no-underline hover:text-primary hover:underline",
              })
            : title}
        </p>
        <p className="m-0 mt-0.5 text-fg-muted">
          {t(`notification.kind.${item.kind}.body` as never)}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <When date={item.createdAt} className="text-fg-muted text-xs leading-6" />
        {action}
      </div>
    </li>
  );
}
