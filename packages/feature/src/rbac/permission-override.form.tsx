import { useErrorMessage } from "../error/index.js";
import { DayField } from "../field/index.js";
import { useMessages } from "../i18n/index.js";
import {
  Button,
  Callout,
  CORE_MODULE,
  Field,
  Input,
  OverrideMutations,
  type PermissionKey,
  PermissionRegistry,
  Select,
  useApiClient,
  useState,
} from "../import.js";

export interface PermissionOverrideFormProps {
  readonly userId: string;
}

// The keys an exception can name: not `core`, which everyone holds, and not `platform`,
// which is above the tenant. The use-case applies the same rule.
const OVERRIDABLE: readonly PermissionKey[] = Object.freeze(
  PermissionRegistry.instance.all().filter((key) => {
    const meta = PermissionRegistry.instance.meta(key);
    return meta !== undefined && meta.module !== CORE_MODULE && meta.scope !== "platform";
  }),
);

const DAY_MS = 86_400_000;

// A grant needs a reason and ends within ninety days; a deny needs neither. The date
// picker's own `max` says so before the server has to.
export function PermissionOverrideForm({ userId }: PermissionOverrideFormProps) {
  const { t } = useMessages("role");
  const describe = useErrorMessage();
  const client = useApiClient();
  const grant = OverrideMutations.useGrant(client);
  const deny = OverrideMutations.useDeny(client);

  const [permission, setPermission] = useState<string>(OVERRIDABLE[0] ?? "");
  const [effect, setEffect] = useState<"grant" | "deny">("grant");
  const [reason, setReason] = useState("");
  const [until, setUntil] = useState("");

  const today = new Date().toISOString().slice(0, 10);
  const latest = new Date(Date.now() + 90 * DAY_MS).toISOString().slice(0, 10);
  const pending = grant.isPending || deny.isPending;
  const written = (effect === "grant" ? grant.data : deny.data)?.permissions;
  const error = grant.error ?? deny.error;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const done = { onSuccess: () => setReason("") };
        if (effect === "grant") {
          grant.mutate(
            { userId, permission, reason, expiresAt: until === "" ? null : new Date(until) },
            done,
          );
        } else {
          deny.mutate({ userId, permission, reason: reason.trim() === "" ? null : reason }, done);
        }
      }}
    >
      <h3>{t("role.override.form.title")}</h3>
      <Field label={t("role.override.form.permission")} htmlFor="override-permission">
        <Select
          id="override-permission"
          label={t("role.override.form.permission")}
          value={permission}
          onValueChange={setPermission}
          options={OVERRIDABLE.map((key) => ({ value: key, label: key }))}
        />
      </Field>
      <Field label={t("role.override.form.effect")} htmlFor="override-effect">
        <Select
          id="override-effect"
          label={t("role.override.form.effect")}
          value={effect}
          onValueChange={(next) => setEffect(next === "deny" ? "deny" : "grant")}
          options={[
            { value: "grant", label: t("role.override.form.grant") },
            { value: "deny", label: t("role.override.form.deny") },
          ]}
        />
      </Field>
      <Field label={t("role.override.form.reason")} htmlFor="override-reason">
        <Input
          id="override-reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </Field>
      {effect === "grant" ? (
        <Field label={t("role.override.form.expires")} htmlFor="override-until">
          <DayField
            id="override-until"
            label={t("role.override.form.expires")}
            max={latest}
            min={today}
            value={until}
            onValueChange={setUntil}
          />
        </Field>
      ) : null}
      <Button type="submit" disabled={pending || (effect === "grant" && reason.trim() === "")}>
        {t("role.override.form.submit")}
      </Button>
      {written ? <p>{t("role.override.written", { permissions: written.join(", ") })}</p> : null}
      {error ? <Callout tone="danger">{describe(error)?.message}</Callout> : null}
    </form>
  );
}
