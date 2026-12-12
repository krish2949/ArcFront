"""BIND zone file export."""


def _fqdn(name: str) -> str:
    return name if name.endswith(".") else name + "."


def _rdata_for_export(record_type: str, value: str) -> str:
    """Names in BIND rdata need a trailing dot or they'd be treated as relative."""
    if record_type in ("CNAME", "NS", "PTR"):
        return _fqdn(value)
    if record_type == "MX":
        priority, host = value.split(" ", 1)
        return f"{priority} {_fqdn(host)}"
    if record_type == "SRV":
        priority, weight, port, target = value.split(" ", 3)
        return f"{priority} {weight} {port} {_fqdn(target)}"
    return value


def export_bind(zone_name: str, records) -> str:
    lines = [f"; Zone file for {zone_name}", f"$ORIGIN {zone_name}.", "$TTL 300", ""]
    for record in records:
        owner = f"{record.name}."
        if record.alias:
            # BIND has no alias record type, so leave a comment instead of dropping it silently
            lines.append(f"; ALIAS {owner} {record.type} -> {record.alias_target}")
            continue
        for value in record.record_values:
            rdata = _rdata_for_export(record.type, value)
            lines.append(f"{owner}\t{record.ttl}\tIN\t{record.type}\t{rdata}")
    return "\n".join(lines) + "\n"
