"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Alert from "@/components/Alert";
import Icon from "@/components/Icon";
import TagEditor from "@/components/TagEditor";
import { api } from "@/lib/api";
import { REGIONS } from "@/lib/constants";
import { useFlash } from "@/lib/flash";
import type { HostedZone, Tag } from "@/lib/types";

export default function CreateZonePage() {
  const router = useRouter();
  const flash = useFlash();

  const [name, setName] = useState("");
  const [comment, setComment] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [vpcRegion, setVpcRegion] = useState("us-east-1");
  const [vpcId, setVpcId] = useState("");
  const [tags, setTags] = useState<Tag[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const zone = await api<HostedZone>("/api/hosted-zones", {
        method: "POST",
        body: {
          name,
          comment,
          is_private: isPrivate,
          vpc_region: isPrivate ? vpcRegion : null,
          vpc_id: isPrivate ? vpcId : null,
          tags: tags.filter((tag) => tag.key.trim()),
        },
      });
      flash.push(
        "success",
        `${zone.name} was successfully created. Now you can create records in the hosted zone to specify how you want Route 53 to route traffic for your domain.`
      );
      router.push(`/hosted-zones/${zone.id}`);
    } catch (e) {
      setError((e as Error).message);
      setSaving(false);
      window.scrollTo(0, 0);
    }
  };

  return (
    <form onSubmit={submit} className="workflow-form">
      <h1 className="page-title">
        Create hosted zone <span className="info-link">Info</span>
      </h1>
      {error && <Alert>{error}</Alert>}

      <div className="card">
        <div className="card-body zone-configuration">
          <div className="h2">Hosted zone configuration</div>
          <p className="zone-intro">
            A hosted zone is a container that holds information about how you want to route traffic for a domain,
            such as example.com, and its subdomains.
          </p>

          <div className="field">
            <label htmlFor="name">
              Domain name <span className="info-link">Info</span>
            </label>
            <div className="hint">This is the name of the domain that you want to route traffic for.</div>
            <input
              id="name"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="example.com"
              required
              autoFocus
            />
            <div className="hint tight">
              Valid characters: a-z, 0-9, ! &quot; # $ % &amp; &apos; ( ) * + , - / : ; &lt; = &gt; ? @ [ \ ] ^ _ `{" "}
              {"{"} | {"}"} . ~
            </div>
          </div>

          <div className="field">
            <label htmlFor="comment">
              Description <span className="opt">- optional</span> <span className="info-link">Info</span>
            </label>
            <div className="hint">This value lets you distinguish hosted zones that have the same name.</div>
            <textarea
              id="comment"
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

          <div className="field">
            <div className="lbl">
              Type <span className="info-link">Info</span>
            </div>
            <div className="hint">
              The type indicates whether you want to route traffic on the internet or in an Amazon VPC.
            </div>
            <div className="zone-type-options">
              <label className={`radio-card ${!isPrivate ? "on" : ""}`}>
                <input type="radio" name="type" checked={!isPrivate} onChange={() => setIsPrivate(false)} />
                <div>
                  <b>Public hosted zone</b>
                  <span>A public hosted zone determines how traffic is routed on the internet.</span>
                </div>
              </label>
              <label className={`radio-card ${isPrivate ? "on" : ""}`}>
                <input type="radio" name="type" checked={isPrivate} onChange={() => setIsPrivate(true)} />
                <div>
                  <b>Private hosted zone</b>
                  <span>A private hosted zone determines how traffic is routed within an Amazon VPC.</span>
                </div>
              </label>
            </div>
          </div>

          {isPrivate && (
            <div className="field">
              <div className="lbl">
                VPCs to associate with the hosted zone <span className="info-link">Info</span>
              </div>
              <div className="hint">
                To use this hosted zone to resolve DNS queries for one or more VPCs, choose the VPCs.
              </div>
              <div className="row">
                <div className="vpc-region">
                  <label className="small muted" htmlFor="vpc-region">
                    Region
                  </label>
                  <select
                    id="vpc-region"
                    className="select"
                    value={vpcRegion}
                    onChange={(e) => setVpcRegion(e.target.value)}
                  >
                    {REGIONS.map((region) => (
                      <option key={region}>{region}</option>
                    ))}
                  </select>
                </div>
                <div className="vpc-id">
                  <label className="small muted" htmlFor="vpc-id">
                    VPC ID
                  </label>
                  <input
                    id="vpc-id"
                    className="input"
                    placeholder="vpc-0123456789abcdef0"
                    value={vpcId}
                    onChange={(e) => setVpcId(e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>
          )}

          <div className="field last">
            <div className="lbl">Tier</div>
            <div className="hint">
              Choose the tier for this hosted zone. Advanced offers additional features to protect your hosted zone
              from risky changes.{" "}
              <a href="#pricing" onClick={(e) => e.preventDefault()} className="inline-ext-link">
                View pricing <Icon name="external" size={11} />
              </a>
            </div>
            <div className="zone-type-options">
              <div className="radio-card on">
                <input type="radio" name="tier" checked readOnly />
                <div>
                  <b>Standard</b>
                  <span>A container for records that route traffic to your domain and its subdomains. Includes:</span>
                  <ul className="tier-list">
                    <li>Record set protection</li>
                    <li>Name server integrity checks</li>
                  </ul>
                </div>
              </div>
              <div className="radio-card">
                <input type="radio" name="tier" checked={false} disabled />
                <div>
                  <b>Advanced</b>
                  <span>Offers additional guardrails and resilience features:</span>
                  <ul className="tier-list">
                    <li>Record/delegation deletion checks</li>
                    <li>365 days of change history</li>
                  </ul>
                </div>
              </div>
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
        <button type="button" className="btn btn-cancel" onClick={() => router.push("/hosted-zones")}>
          Cancel
        </button>
        <button className="btn btn-primary" disabled={saving}>
          Create hosted zone
        </button>
      </div>
    </form>
  );
}
