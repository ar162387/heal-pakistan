export function Visibility({ value, change }: { value: string; change: (v: string) => void }) {
  return (
    <select
      aria-label="Visibility"
      className="field max-w-[12rem]"
      value={value}
      onChange={(e) => change(e.target.value)}
    >
      <option value="">All visibility</option>
      <option value="public">Public</option>
      <option value="hidden">Hidden</option>
    </select>
  );
}
