"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import {
  ALIAS_TYPES,
  RECORD_TYPES,
  REGIONS,
  ROUTING_POLICIES,
  TYPE_HELP,
  TYPE_PLACEHOLDER,
} from "@/lib/constants";
import { useFlash } from "@/lib/flash";
import type { DnsRecord, HostedZone, RecordInput } from "@/lib/types";
import { useRecordList } from "@/lib/useRecordList";
import Alert from "./Alert";
import Icon from "./Icon";
import RecordsPanel from "./RecordsPanel";

const DEFAULT_TTL = 300;
const TTL_SHORTCUTS: [label: string, seconds: number][] = [
  ["1m", 60],
  ["1h", 3600],
  ["1d", 86400],
];

interface RecordFormState {
  id: number;
  expanded: boolean;
  name: string;
  type: string;
  alias: boolean;
  values: string;
  aliasTarget: string;
  evaluateTargetHealth: boolean;
  ttl: string;
  routingPolicy: string;
  setIdentifier: string;
  weight: string;
  failover: string;
  region: string;
  healthCheckId: string;
}

function subdomainOf(recordName: string, zoneName: string): string {
  if (recordName === zoneName) return "";
  return recordName.slice(0, -(zoneName.length + 1));
}

function createFormState(id: number, zone: HostedZone, record?: DnsRecord): RecordFormState {
  return {
    id,
    expanded: true,
    name: record ? subdomainOf(record.name, zone.name) : "",
    type: record?.type || "A",
    alias: record?.alias || false,
    values: (record?.values || []).join("\n"),
    aliasTarget: record?.alias_target || "",
    evaluateTargetHealth: record?.evaluate_target_health || false,
    ttl: String(record?.ttl ?? DEFAULT_TTL),
    routingPolicy: record?.routing_policy || "Simple",
    setIdentifier: record?.set_identifier || "",
    weight: String(record?.weight ?? 100),
    failover: record?.failover || "Primary",
    region: record?.region || "us-east-1",
    healthCheckId: record?.health_check_id || "",
  };
}

function toPayload(form: RecordFormState): RecordInput {
  const { alias, routingPolicy } = form;
  return {
    name: form.name,
    type: form.type,
    alias,
    alias_target: alias ? form.aliasTarget : null,
    evaluate_target_health: alias && form.evaluateTargetHealth,
    values: alias ? [] : form.values.split("\n").map((line) => line.trim()).filter(Boolean),
    ttl: alias ? null : Number(form.ttl),
    routing_policy: routingPolicy,
    set_identifier: routingPolicy === "Simple" ? null : form.setIdentifier,
    weight: routingPolicy === "Weighted" ? Number(form.weight) : null,
    failover: routingPolicy === "Failover" ? form.failover : null,
    region: routingPolicy === "Latency" ? form.region : null,
    health_check_id: routingPolicy === "Simple" ? null : form.healthCheckId || null,
  };
}

interface RecordFormProps {
  zone: HostedZone;
  record?: DnsRecord;
}

export default function RecordForm({ zone, record }: RecordFormProps) {
  const router = useRouter();
  const flash = useFlash();
  const editing = !!record;
  const existingList = useRecordList(zone.id);

  const [forms, setForms] = useState<RecordFormState[]>(() => [createFormState(1, zone, record)]);
  const [nextId, setNextId] = useState(2);
  const [existingOpen, setExistingOpen] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const updateAt = <K extends keyof RecordFormState>(index: number, key: K, value: RecordFormState[K]) => {
    setForms((prev) => prev.map((item, i) => (i === index ? { ...item, [key]: value } : item)));
  };

  const changeTypeAt = (index: number, type: string) => {
    setForms((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, type, alias: ALIAS_TYPES.includes(type) ? item.alias : false } : item
      )
    );
  };

  const addRecord = () => {
    setForms((prev) => [...prev, createFormState(nextId, zone)]);
    setNextId((n) => n + 1);
  };

  const removeRecord = (index: number) => {
    if (forms.length <= 1) return;
    setForms((prev) => prev.filter((_, i) => i !== index));
  };

  const zonePath = `/hosted-zones/${zone.id}`;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      if (editing && record) {
        const saved = await api<DnsRecord>(`/api/hosted-zones/${zone.id}/records/${record.id}`, {
          method: "PUT",
          body: toPayload(forms[0]),
        });
        flash.push("success", `Record ${saved.name} was successfully updated.`);
      } else {
        const created: DnsRecord[] = [];
        for (const item of forms) {
          created.push(
            await api<DnsRecord>(`/api/hosted-zones/${zone.id}/records`, {
              method: "POST",
              body: toPayload(item),
            })
          );
        }
        flash.push(
          "success",
          created.length === 1
            ? `Record ${created[0].name} was successfully created.`
            : `${created.length} records were successfully created.`
        );
      }
      router.push(zonePath);
    } catch (e) {
      setError((e as Error).message);
      setSaving(false);
      window.scrollTo(0, 0);
    }
  };

  const identityLocked = !!record?.is_default;

  return (
    <div className="workflow-form">
      <form onSubmit={submit}>
        <h1 className="page-title">
          {editing ? "Edit record" : "Create record"} <span className="info-link">Info</span>
        </h1>
        {error && <Alert>{error}</Alert>}

        <div className="card record-editor">
          <div className="card-head">
            <div className="h2">{editing ? record.name : "Quick create record"}</div>
            {!editing && (
              <button type="button" className="btn btn-link">
                Switch to wizard
              </button>
            )}
          </div>

          {forms.map((form, index) => (
            <RecordItemEditor
              key={form.id}
              index={index}
              form={form}
              zoneName={zone.name}
              editing={editing}
              canDelete={forms.length > 1}
              identityLocked={identityLocked}
              onUpdate={(key, val) => updateAt(index, key, val)}
              onChangeType={(type) => changeTypeAt(index, type)}
              onRemove={() => removeRecord(index)}
            />
          ))}

          {!editing && (
            <div className="record-add-row">
              <button type="button" className="btn" onClick={addRecord}>
                Add another record
              </button>
            </div>
          )}
        </div>

        <div className="form-footer">
          <button type="button" className="btn btn-cancel" onClick={() => router.push(zonePath)}>
            Cancel
          </button>
          <button className="btn btn-primary" disabled={saving}>
            {editing ? "Save changes" : "Create records"}
          </button>
        </div>
      </form>

      <section className="existing-records-section">
        <button
          type="button"
          className="disclosure existing-toggle"
          onClick={() => setExistingOpen((open) => !open)}
          aria-expanded={existingOpen}
        >
          <Icon name={existingOpen ? "chevDown" : "chevRight"} size={14} />
          <span>View existing records</span>
        </button>
        <div className="muted existing-subtitle">
          The following table lists the existing records in {zone.name}.
        </div>

        {existingOpen && <RecordsPanel zone={zone} list={existingList} readOnly />}
      </section>
    </div>
  );
}

interface RecordItemEditorProps {
  index: number;
  form: RecordFormState;
  zoneName: string;
  editing: boolean;
  canDelete: boolean;
  identityLocked: boolean;
  onUpdate: <K extends keyof RecordFormState>(key: K, value: RecordFormState[K]) => void;
  onChangeType: (type: string) => void;
  onRemove: () => void;
}

function RecordItemEditor({
  index,
  form,
  zoneName,
  editing,
  canDelete,
  identityLocked,
  onUpdate,
  onChangeType,
  onRemove,
}: RecordItemEditorProps) {
  const aliasAllowed = ALIAS_TYPES.includes(form.type);

  return (
    <div className="record-item">
      {!editing && (
        <div className="record-section-title">
          <button
            type="button"
            className="record-collapse-btn"
            onClick={() => onUpdate("expanded", !form.expanded)}
            aria-expanded={form.expanded}
          >
            <Icon name={form.expanded ? "chevDown" : "chevRight"} size={13} />
            <span>Record {index + 1}</span>
          </button>
          <button type="button" className="btn" disabled={!canDelete} onClick={onRemove}>
            Delete
          </button>
        </div>
      )}

      {form.expanded && (
        <div className="card-body record-grid">
          <div className="field record-name-field">
            <label htmlFor={`record-name-${form.id}`}>
              Record name <span className="info-link">Info</span>
            </label>
            <div className="input-suffix">
              <input
                id={`record-name-${form.id}`}
                className="input"
                value={form.name}
                onChange={(e) => onUpdate("name", e.target.value)}
                placeholder="subdomain"
                autoFocus={index === 0}
                disabled={identityLocked}
              />
              <span>{zoneName}</span>
            </div>
            <div className="hint tight">Keep blank to create a record for the root domain.</div>
          </div>

          <div className="field record-type-field">
            <label htmlFor={`record-type-${form.id}`}>
              Record type <span className="info-link">Info</span>
            </label>
            <select
              id={`record-type-${form.id}`}
              className="select"
              value={form.type}
              onChange={(e) => onChangeType(e.target.value)}
              disabled={identityLocked}
            >
              {RECORD_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type} – {TYPE_HELP[type]}
                </option>
              ))}
            </select>
          </div>

          <div className="field record-alias-field">
            <div className="switch-row">
              <button
                type="button"
                role="switch"
                aria-checked={form.alias}
                disabled={!aliasAllowed}
                className={`switch-pill ${form.alias ? "on" : ""}`}
                onClick={() => onUpdate("alias", !form.alias)}
                aria-label="Alias"
              >
                <span className="switch-knob" />
              </button>
              <span className={`switch-label ${!aliasAllowed ? "muted" : ""}`}>Alias</span>
            </div>
            {!aliasAllowed && (
              <div className="hint tight">Alias is available for A, AAAA and CNAME records.</div>
            )}
          </div>

          {form.alias ? (
            <div className="field record-value-field">
              <label htmlFor={`alias-target-${form.id}`}>
                Route traffic to <span className="info-link">Info</span>
              </label>
              <input
                id={`alias-target-${form.id}`}
                className="input"
                value={form.aliasTarget}
                onChange={(e) => onUpdate("aliasTarget", e.target.value)}
                placeholder="d111111abcdef8.cloudfront.net"
                required
              />
              <label className="toggle normal spaced">
                <input
                  type="checkbox"
                  checked={form.evaluateTargetHealth}
                  onChange={(e) => onUpdate("evaluateTargetHealth", e.target.checked)}
                />
                <span>Evaluate target health</span>
              </label>
            </div>
          ) : (
            <>
              <div className="field record-value-field">
                <label htmlFor={`record-values-${form.id}`}>
                  Value <span className="info-link">Info</span>
                </label>
                <textarea
                  id={`record-values-${form.id}`}
                  className="textarea"
                  value={form.values}
                  onChange={(e) => onUpdate("values", e.target.value)}
                  placeholder={TYPE_PLACEHOLDER[form.type]}
                  required
                />
                <div className="hint tight">Enter multiple values on separate lines.</div>
              </div>

              <div className="field record-ttl-field">
                <label htmlFor={`record-ttl-${form.id}`}>
                  TTL (seconds) <span className="info-link">Info</span>
                </label>
                <div className="ttl-row">
                  <input
                    id={`record-ttl-${form.id}`}
                    type="number"
                    min={0}
                    max={2147483647}
                    className="input"
                    value={form.ttl}
                    onChange={(e) => onUpdate("ttl", e.target.value)}
                    required
                  />
                  <div className="chips">
                    {TTL_SHORTCUTS.map(([label, seconds]) => (
                      <button
                        type="button"
                        className="chip"
                        key={label}
                        onClick={() => onUpdate("ttl", String(seconds))}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="hint tight">Recommended values: 60 to 172800 (two days)</div>
              </div>
            </>
          )}

          <div className="field record-routing-field">
            <label htmlFor={`routing-policy-${form.id}`}>
              Routing policy <span className="info-link">Info</span>
            </label>
            <select
              id={`routing-policy-${form.id}`}
              className="select"
              value={form.routingPolicy}
              onChange={(e) => onUpdate("routingPolicy", e.target.value)}
            >
              {ROUTING_POLICIES.map((policy) => (
                <option key={policy.value} value={policy.value}>
                  {policy.label}
                </option>
              ))}
            </select>
          </div>

          {form.routingPolicy !== "Simple" && <RoutingFields form={form} update={onUpdate} />}

          <div className="field last record-protection-field">
            <div className="lbl">
              Record protection <span className="info-link">Info</span>
            </div>
            <label className="prot-check">
              <input type="checkbox" disabled />
              <div>
                <b>Enable record protection</b>
                <div className="hint tight">
                  Prevent the record from being modified or deleted. The record protection must be removed to make
                  changes to the record.
                </div>
              </div>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}

interface RoutingFieldsProps {
  form: RecordFormState;
  update: <K extends keyof RecordFormState>(key: K, value: RecordFormState[K]) => void;
}

function RoutingFields({ form, update }: RoutingFieldsProps) {
  return (
    <div className="field record-value-field routing-extra">
      <div className="routing-extra-grid">
        <div>
          <label htmlFor={`set-identifier-${form.id}`}>Record ID</label>
          <div className="hint">
            Describes this record and differentiates it from others with the same name and type.
          </div>
          <input
            id={`set-identifier-${form.id}`}
            className="input"
            value={form.setIdentifier}
            onChange={(e) => update("setIdentifier", e.target.value)}
            required
          />
        </div>

        {form.routingPolicy === "Weighted" && (
          <div>
            <label htmlFor={`weight-${form.id}`}>Weight</label>
            <div className="hint">Value between 0 and 255.</div>
            <input
              id={`weight-${form.id}`}
              type="number"
              min={0}
              max={255}
              className="input"
              value={form.weight}
              onChange={(e) => update("weight", e.target.value)}
              required
            />
          </div>
        )}

        {form.routingPolicy === "Failover" && (
          <div>
            <label htmlFor={`failover-${form.id}`}>Failover record type</label>
            <div className="hint">Primary or Secondary target.</div>
            <select
              id={`failover-${form.id}`}
              className="select"
              value={form.failover}
              onChange={(e) => update("failover", e.target.value)}
            >
              <option>Primary</option>
              <option>Secondary</option>
            </select>
          </div>
        )}

        {form.routingPolicy === "Latency" && (
          <div>
            <label htmlFor={`region-${form.id}`}>Region</label>
            <div className="hint">AWS region for latency-based routing.</div>
            <select
              id={`region-${form.id}`}
              className="select"
              value={form.region}
              onChange={(e) => update("region", e.target.value)}
            >
              {REGIONS.map((region) => (
                <option key={region}>{region}</option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label htmlFor={`health-check-${form.id}`}>
            Health check ID <span className="opt">- optional</span>
          </label>
          <div className="hint">Associate a Route 53 health check.</div>
          <input
            id={`health-check-${form.id}`}
            className="input"
            value={form.healthCheckId}
            onChange={(e) => update("healthCheckId", e.target.value)}
          />
        </div>
      </div>
    </div>
  );
}
