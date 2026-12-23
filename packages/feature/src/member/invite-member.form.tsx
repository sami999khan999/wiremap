import { useErrorMessage } from "../error/index.js";
import { useMessages } from "../i18n/index.js";
import {
  Button,
  Callout,
  Field,
  type FormEvent,
  Input,
  MemberMutations,
  type RoleDto,
  Select,
  useApiClient,
  useState,
} from "../import.js";
import { useAssignableRoles } from "./use-assignable-roles.js";

// The roles come from the same query the roles page reads, so a role created there is
// offered here with no second list — less the ones the viewer may not hand out.
export function InviteMemberForm() {
  const { t } = useMessages("member");
  // Renders the code the server sent rather than one generic sentence: a 403 and a
  // 409 are different things to be told.
  const describe = useErrorMessage();
  const client = useApiClient();
  const roles = useAssignableRoles();
  const invite = MemberMutations.useInvite(client);

  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState("");

  // Annotated rather than inferred: the client's procedure types are reconstructed
  // through two packages, and a break anywhere degrades to `any` silently.
  const options: readonly RoleDto[] = roles.assignable;
  // `member` by default, never `owner`: the role holding every key should be a deliberate pick.
  // The first option and not `""`, so the value equals what the select paints.
  const fallback = options.find((role) => role.key === "member")?.id ?? options[0]?.id ?? "";
  // And the stored id counts only while it is still on offer, so a role that goes away
  // between renders cannot be submitted from a select that stopped painting it.
  const selectedRole = options.some((role) => role.id === roleId) ? roleId : fallback;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!selectedRole) return;
    invite.mutate(
      { email, roleId: selectedRole as RoleDto["id"] },
      // Both fields, not just the address: the next invitation is a fresh decision, and
      // a role left selected is the previous one made silently.
      {
        onSuccess: () => {
          setEmail("");
          setRoleId("");
        },
      },
    );
  };

  // The one failure that deserves its own sentence; everything else uses the catalog's,
  // which now says what the code was rather than that something went wrong.
  const failure = describe(invite.error);
  const failureCopy =
    failure?.envelope.code === "CONFLICT" ? t("member.invite.alreadyMember") : failure?.message;

  return (
    <form onSubmit={submit} noValidate className="grid! sm:grid-cols-[2fr_1fr_auto] sm:items-end">
      <Field label={t("member.invite.email")} htmlFor="invite-email">
        <Input
          id="invite-email"
          type="email"
          autoComplete="off"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </Field>

      <Field label={t("member.invite.role")} htmlFor="invite-role">
        <Select
          id="invite-role"
          label={t("member.invite.role")}
          value={selectedRole}
          onValueChange={setRoleId}
          disabled={roles.isPending}
          aria-busy={roles.isPending}
          options={options.map((role) => ({ value: role.id, label: role.name }))}
        />
      </Field>

      <Button
        type="submit"
        pending={invite.isPending}
        disabled={!selectedRole || email.trim() === ""}
      >
        {t("member.invite.submit")}
      </Button>

      {invite.isSuccess || failure ? (
        <div className="sm:col-span-3">
          {invite.isSuccess ? (
            <Callout tone="success">
              {t("member.invite.sent", { email: invite.data.email })}
            </Callout>
          ) : null}
          {failure ? <Callout tone="danger">{failureCopy}</Callout> : null}
        </div>
      ) : null}
    </form>
  );
}
