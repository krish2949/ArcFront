"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Alert from "@/components/Alert";
import Spinner from "@/components/Spinner";
import TagEditor from "@/components/TagEditor";
import { api } from "@/lib/api";
import { useFlash } from "@/lib/flash";
import type { HostedZone, Tag } from "@/lib/types";
import { useZone } from "@/lib/useZone";

export default function EditZonePage() {
  const { zoneId } = useParams<{ zoneId: string }>();
  const router = useRouter();
  const flash = useFlash();
  const { zone, error: zoneError } = useZone(zoneId);

  const [comment, setComment] = useState("");
  const [tags, setTags] = useState<Tag[]>([]);
  const [initialized, setInitialized] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (zone && !initialized) {
      setComment(zone.comment || "");
      setTags(zone.tags || []);
      setInitialized(true);
    }
  }, [zone, initialized]);

  if (zoneError) return <Alert>{zoneError}</Alert>;
  if (!zone) {
    return (
      <div className="empty">
        <Spinner />
      </div>
    );
  }

  const zonePath = `/hosted-zones/${zone.id}`;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const updated = await api<HostedZone>(`/api/hosted-zones/${zone.id}`, {
        method: "PUT",
        body: {
          comment,
          tags: tags.filter((tag) => tag.key.trim()),
        },
      });
      flash.push("success", `Hosted zone ${updated.name} was updated.`);
      router.push(zonePath);
    } catch (e) {
      setError((e as Error).message);
      setSaving(false);
      window.scrollTo(0, 0);
    }
  };

  return (
    <form onSubmit={submit} className="workflow-form">
      <h1 className="page-title">
        Edit {zone.name} <span className="info-link">Info</span>
      </h1>
      {error && <Alert>{error}</Alert>}

      <div className="card">
        <div className="card-body zone-configuration">
          <div className="h2">Edit hosted zone</div>
          <p className="zone-intro">
            A hosted zone is a container that holds information about how you want to route traffic for a domain,
            such as example.com, and its subdomains.
          </p>

          <div className="meta-stack">
            <div className="meta-item">
              <div className="meta-label">Domain name</div>
              <div className="meta-value">{zone.name}</div>
            </div>
            <div className="meta-item">
              <div className="meta-label">Hosted zone ID</div>
              <div className="meta-value mono">{zone.id}</div>
            </div>
            <div className="meta-item">
              <div className="meta-label">Record count</div>
              <div className="meta-value">{zone.record_count}</div>
            </div>
            <div className="meta-item">
              <div className="meta-label">Type</div>
              <div className="meta-value">
                {zone.is_private ? "Private hosted zone" : "Public hosted zone"}
              </div>
            </div>
          </div>

          <div className="field last">
            <label htmlFor="edit-comment">
              Description <span className="opt">- optional</span> <span className="info-link">Info</span>
            </label>
            <div className="hint">This value lets you distinguish hosted zones that have the same name.</div>
            <textarea
              id="edit-comment"
              className="textarea prose compact"
              maxLength={256}
              placeholder="The hosted zone is used for..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
            <div className="hint tight">
              The description can have up to 256 characters. {comment.length}/256
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body zone-configuration">
          <div className="h2">
            Tags <span className="info-link">Info</span>
          </div>
          <p className="zone-intro">Apply tags to hosted zones to help organize and identify them.</p>
          <TagEditor tags={tags} onChange={setTags} />
        </div>
      </div>

      <div className="form-footer">
        <button type="button" className="btn btn-cancel" onClick={() => router.push(zonePath)}>
          Cancel
        </button>
        <button className="btn btn-primary" disabled={saving}>
          Save changes
        </button>
      </div>
    </form>
  );
}
