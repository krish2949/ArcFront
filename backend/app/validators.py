"""Route 53 style validation and normalisation for hosted zones and records."""
import ipaddress
import re
from typing import TypedDict

RECORD_TYPES = ["A", "AAAA", "CAA", "CNAME", "MX", "NS", "PTR", "SRV", "TXT"]
ALIAS_TYPES = {"A", "AAAA", "CNAME"}
ROUTING_POLICIES = ["Simple", "Weighted", "Failover", "Latency", "Multivalue answer"]

MAX_NAME_LENGTH = 253
MAX_TTL = 2_147_483_647
MAX_TXT_LENGTH = 4000

# Record labels may also contain underscores (_dmarc, _sip) and a wildcard (*).
# Zone names are stricter: lowercase letters, digits and hyphens only.
RECORD_LABEL_RE = re.compile(r"^[A-Za-z0-9_*]([A-Za-z0-9_-]{0,61}[A-Za-z0-9_*])?$")
ZONE_LABEL_RE = re.compile(r"^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$")


class ValidationFailed(ValueError):
    pass


class CleanedRecord(TypedDict):
    name: str
    type: str
    routing_policy: str
    health_check_id: str | None
    set_identifier: str
    weight: int | None
    failover: str | None
    region: str | None
    ttl: int | None
    record_values: list[str]
    alias: bool
    alias_target: str | None
    evaluate_target_health: bool


def is_hostname(name: str) -> bool:
    name = name[:-1] if name.endswith(".") else name
    if not 0 < len(name) <= MAX_NAME_LENGTH:
        return False
    return all(RECORD_LABEL_RE.match(label) for label in name.split("."))


def normalize_zone_name(raw: str) -> str:
    name = (raw or "").strip().lower().rstrip(".")
    if not name:
        raise ValidationFailed("Domain name is required.")

    labels = name.split(".")
    if len(name) > MAX_NAME_LENGTH or not all(ZONE_LABEL_RE.match(label) for label in labels):
        raise ValidationFailed(
            f"Invalid domain name '{raw}'. Use only a-z, 0-9 and hyphens in each label."
        )
    if len(labels) < 2:
        raise ValidationFailed("Domain name must contain at least one dot, e.g. example.com.")
    return name


def normalize_record_name(raw: str, zone_name: str) -> str:
    """Turn what the user typed into a full name inside the zone.

    "" and "@" mean the apex, "www" becomes "www.<zone>", and names that
    already end with the zone are left alone.
    """
    name = (raw or "").strip().lower().rstrip(".")
    if name in ("", "@"):
        return zone_name
    if name == zone_name or name.endswith("." + zone_name):
        return name
    return f"{name}.{zone_name}"


# ---- per-type value validators -----------------------------------------
# Each takes one raw value and returns the cleaned value, or raises ValidationFailed.

def _require_hostname(value: str, what: str) -> str:
    if not is_hostname(value):
        raise ValidationFailed(f"'{value}' is not a valid domain name for {what}.")
    return value


def _parse_uint16(text: str, label: str) -> int:
    if not text.isdigit() or int(text) > 65535:
        raise ValidationFailed(f"{label} must be a number between 0 and 65535.")
    return int(text)


def _clean_ipv4(value: str) -> str:
    try:
        return str(ipaddress.IPv4Address(value))
    except ValueError:
        raise ValidationFailed(f"'{value}' is not a valid IPv4 address.")


def _clean_ipv6(value: str) -> str:
    try:
        return str(ipaddress.IPv6Address(value))
    except ValueError:
        raise ValidationFailed(f"'{value}' is not a valid IPv6 address.")


def _clean_hostname_value(record_type: str):
    def clean(value: str) -> str:
        return _require_hostname(value, record_type)
    return clean


def _clean_mx(value: str) -> str:
    match = re.fullmatch(r"(\d+)\s+(\S+)", value)
    if not match:
        raise ValidationFailed(f"MX value '{value}' must look like '10 mail.example.com'.")
    priority = _parse_uint16(match[1], "MX priority")
    host = _require_hostname(match[2], "MX")
    return f"{priority} {host}"


def _clean_srv(value: str) -> str:
    match = re.fullmatch(r"(\d+)\s+(\d+)\s+(\d+)\s+(\S+)", value)
    if not match:
        raise ValidationFailed(f"SRV value '{value}' must look like 'priority weight port target'.")

    for index, label in enumerate(("priority", "weight", "port"), start=1):
        _parse_uint16(match[index], f"SRV {label}")

    # A lone "." is allowed and means "this service is not available here".
    target = match[4]
    if target != ".":
        _require_hostname(target, "SRV target")
    return " ".join(match.groups())


def _clean_caa(value: str) -> str:
    match = re.fullmatch(r'(\d{1,3})\s+(issue|issuewild|iodef)\s+("[^"]*")', value)
    if not match or int(match[1]) > 255:
        raise ValidationFailed(
            f"CAA value '{value}' must look like '0 issue \"letsencrypt.org\"'."
        )
    return " ".join(match.groups())


def _clean_txt(value: str) -> str:
    # Route 53 wants TXT values wrapped in double quotes, so add them when missing.
    already_quoted = len(value) >= 2 and value.startswith('"') and value.endswith('"')
    if not already_quoted:
        value = '"' + value.replace('"', '\\"') + '"'
    if len(value) > MAX_TXT_LENGTH + 2:
        raise ValidationFailed(f"TXT value is too long (max {MAX_TXT_LENGTH} characters).")
    return value


VALUE_CLEANERS = {
    "A": _clean_ipv4,
    "AAAA": _clean_ipv6,
    "CNAME": _clean_hostname_value("CNAME"),
    "PTR": _clean_hostname_value("PTR"),
    "NS": _clean_hostname_value("NS"),
    "MX": _clean_mx,
    "SRV": _clean_srv,
    "CAA": _clean_caa,
    "TXT": _clean_txt,
}


def _clean_routing(data, policy: str) -> dict[str, str | int | None]:
    """Validate the fields that depend on the routing policy."""
    fields = {"set_identifier": "", "weight": None, "failover": None, "region": None}
    if policy == "Simple":
        return fields

    set_identifier = (data.set_identifier or "").strip()
    if not set_identifier or len(set_identifier) > 128:
        raise ValidationFailed(f"Record ID is required (1-128 chars) for {policy} routing.")
    fields["set_identifier"] = set_identifier

    if policy == "Weighted":
        if data.weight is None or not 0 <= data.weight <= 255:
            raise ValidationFailed("Weight must be between 0 and 255.")
        fields["weight"] = data.weight
    elif policy == "Failover":
        if data.failover not in ("Primary", "Secondary"):
            raise ValidationFailed("Failover record type must be Primary or Secondary.")
        fields["failover"] = data.failover
    elif policy == "Latency":
        if not data.region:
            raise ValidationFailed("Region is required for Latency routing.")
        fields["region"] = data.region
    return fields


def _clean_values(record_type: str, raw_values: list[str]) -> list[str]:
    values = [value.strip() for value in raw_values if value and value.strip()]
    if not values:
        raise ValidationFailed("At least one value is required.")

    clean_value = VALUE_CLEANERS[record_type]
    cleaned: list[str] = []
    for value in values:
        result = clean_value(value)
        if result not in cleaned:  # silently drop duplicates, keeping the original order
            cleaned.append(result)

    if record_type in ("CNAME", "PTR") and len(cleaned) != 1:
        raise ValidationFailed(f"{record_type} records accept exactly one value.")
    return cleaned


def clean_record(data, zone_name: str) -> CleanedRecord:
    """Validate a RecordIn and return the column values to store on a DnsRecord."""
    record_type = (data.type or "").strip().upper()
    if record_type not in RECORD_TYPES:
        raise ValidationFailed(
            f"Unsupported record type '{data.type}'. Supported: {', '.join(RECORD_TYPES)}."
        )

    name = normalize_record_name(data.name, zone_name)
    if not is_hostname(name):
        raise ValidationFailed(f"Invalid record name '{name}'.")
    if record_type == "CNAME" and name == zone_name:
        raise ValidationFailed(f"CNAME records are not permitted at the zone apex ({zone_name}).")

    policy = data.routing_policy or "Simple"
    if policy not in ROUTING_POLICIES:
        raise ValidationFailed(f"Unsupported routing policy '{policy}'.")

    cleaned: CleanedRecord = {
        "name": name,
        "type": record_type,
        "routing_policy": policy,
        "health_check_id": (data.health_check_id or "").strip() or None,
        **_clean_routing(data, policy),
    }

    if data.alias:
        if record_type not in ALIAS_TYPES:
            raise ValidationFailed(
                f"Alias is only supported for {', '.join(sorted(ALIAS_TYPES))} records."
            )
        target = (data.alias_target or "").strip()
        if not target or not is_hostname(target):
            raise ValidationFailed("A valid alias target (domain name) is required.")
        cleaned.update(
            ttl=None,
            record_values=[],
            alias=True,
            alias_target=target,
            evaluate_target_health=bool(data.evaluate_target_health),
        )
        return cleaned

    ttl = 300 if data.ttl is None else data.ttl
    if not 0 <= ttl <= MAX_TTL:
        raise ValidationFailed(f"TTL must be between 0 and {MAX_TTL} seconds.")

    cleaned.update(
        ttl=ttl,
        record_values=_clean_values(record_type, data.values),
        alias=False,
        alias_target=None,
        evaluate_target_health=False,
    )
    return cleaned
