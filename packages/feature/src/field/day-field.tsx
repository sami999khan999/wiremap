import { useMessages } from "../i18n/index.js";
import { DateField, type DateFieldProps } from "../import.js";

export type DayFieldProps = Omit<DateFieldProps, "labels">;

// The system's date field with the app's own words in it, so a form asks for a day without
// carrying seven labels.
export function DayField(props: DayFieldProps) {
  const { t } = useMessages("common");
  return (
    <DateField
      {...props}
      labels={{
        placeholder: t("date.pick"),
        today: t("date.today"),
        tomorrow: t("date.tomorrow"),
        nextWeek: t("date.nextWeek"),
        clear: t("date.clear"),
        previous: t("date.previous"),
        next: t("date.next"),
      }}
    />
  );
}
