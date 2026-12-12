import type { Tag } from "@/lib/types";

export default function ZoneTagsPanel({ tags }: { tags: Tag[] }) {
  return (
    <div className="card">
      <div className="card-head">
        <div className="h2">
          Hosted zone tags <span className="count">({tags.length})</span>
        </div>
      </div>

      {tags.length === 0 ? (
        <div className="empty">
          <p>No tags are associated with this hosted zone.</p>
        </div>
      ) : (
        <table className="tbl">
          <thead>
            <tr>
              <th>Key</th>
              <th>Value</th>
            </tr>
          </thead>
          <tbody>
            {tags.map((tag) => (
              <tr key={tag.key}>
                <td>{tag.key}</td>
                <td>{tag.value || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
