import { MAX_TAGS } from "@/lib/constants";
import type { Tag } from "@/lib/types";

interface TagEditorProps {
  tags: Tag[];
  onChange: (tags: Tag[]) => void;
}

export default function TagEditor({ tags, onChange }: TagEditorProps) {
  const updateTag = (index: number, changes: Partial<Tag>) => {
    onChange(tags.map((tag, i) => (i === index ? { ...tag, ...changes } : tag)));
  };

  const removeTag = (index: number) => onChange(tags.filter((_, i) => i !== index));

  return (
    <>
      {tags.length === 0 && <div className="no-tags-msg">No tags associated with the resource.</div>}

      {tags.map((tag, index) => (
        <div className="row tag-row" key={index}>
          <input
            className="input maxw-260"
            placeholder="Enter key"
            aria-label="Tag key"
            value={tag.key}
            onChange={(e) => updateTag(index, { key: e.target.value })}
          />
          <input
            className="input maxw-260"
            placeholder="Enter value"
            aria-label="Tag value"
            value={tag.value}
            onChange={(e) => updateTag(index, { value: e.target.value })}
          />
          <button type="button" className="btn" onClick={() => removeTag(index)}>
            Remove
          </button>
        </div>
      ))}

      <button
        type="button"
        className="btn"
        onClick={() => onChange([...tags, { key: "", value: "" }])}
        disabled={tags.length >= MAX_TAGS}
      >
        Add tag
      </button>
      <div className="muted small mt-8">You can add up to {MAX_TAGS - tags.length} more tags.</div>
    </>
  );
}
