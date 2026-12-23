import { useMessages } from "../i18n/index.js";
import { type PermissionKey, useMemo } from "../import.js";

export interface ScopePickerProps {
  readonly offered: readonly PermissionKey[];
  readonly chosen: readonly PermissionKey[];
  readonly onChange: (chosen: readonly PermissionKey[]) => void;
}

// Scopes under the area they belong to, each area with one box for all of it: forty keys in
// one run are read one by one, and a key is usually given a whole area.
export function ScopePicker({ offered, chosen, onChange }: ScopePickerProps) {
  const { t } = useMessages("apikey");
  const held = new Set(chosen);
  const areas = useMemo(() => {
    const groups = new Map<string, PermissionKey[]>();
    for (const key of offered) {
      const area = key.slice(0, key.indexOf("."));
      groups.set(area, [...(groups.get(area) ?? []), key]);
    }
    return [...groups];
  }, [offered]);

  return (
    <div className="flex w-full flex-col gap-4">
      {areas.map(([area, keys]) => {
        const count = keys.filter((key) => held.has(key)).length;
        return (
          <fieldset key={area} className="m-0 grid gap-x-6 gap-y-1 border-0 p-0 sm:grid-cols-2">
            <legend className="mb-1 w-full p-0">
              <label className="min-h-8 font-medium">
                <input
                  type="checkbox"
                  checked={count === keys.length}
                  ref={(box) => {
                    if (box) box.indeterminate = count > 0 && count < keys.length;
                  }}
                  onChange={() =>
                    onChange([
                      ...chosen.filter((key) => !keys.includes(key)),
                      ...(count === keys.length ? [] : keys),
                    ])
                  }
                />
                {area}
                <span className="font-normal text-fg-muted text-xs tabular-nums">
                  {t("apikey.create.scopesCount", { count, total: keys.length })}
                </span>
              </label>
            </legend>
            {keys.map((key) => (
              <label key={key} className="min-h-8 min-w-0 pl-6 pointer-coarse:min-h-11">
                <input
                  type="checkbox"
                  checked={held.has(key)}
                  onChange={() =>
                    onChange(
                      held.has(key) ? chosen.filter((each) => each !== key) : [...chosen, key],
                    )
                  }
                />
                <span className="ui-cut font-mono text-xs">{key.slice(area.length + 1)}</span>
              </label>
            ))}
          </fieldset>
        );
      })}
    </div>
  );
}
