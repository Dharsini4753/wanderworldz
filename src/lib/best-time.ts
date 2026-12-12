const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function formatBestMonths(months: readonly number[]): string {
  const validMonths = [
    ...new Set(months.filter((month) => Number.isInteger(month) && month >= 1 && month <= 12)),
  ].sort((a, b) => a - b);
  if (validMonths.length === 12) return "Year-round";
  if (validMonths.length === 0) return "—";

  const monthSet = new Set(validMonths);
  const rangeStarts = validMonths.filter((month) => !monthSet.has(month === 1 ? 12 : month - 1));

  return rangeStarts
    .map((start) => {
      let end = start;
      let next = (start % 12) + 1;
      while (monthSet.has(next) && next !== start) {
        end = next;
        next = (next % 12) + 1;
      }
      return start === end
        ? MONTH_LABELS[start - 1]
        : `${MONTH_LABELS[start - 1]}-${MONTH_LABELS[end - 1]}`;
    })
    .join(", ");
}
