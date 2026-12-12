import Icon from "./Icon";

export default function SortHeader({ label }: { label: string }) {
  return (
    <th>
      <span className="th-inner">
        <span>{label}</span>
        <Icon name="sortTriangle" size={11} />
      </span>
    </th>
  );
}
