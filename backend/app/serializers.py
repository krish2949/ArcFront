"""Helpers that turn ORM rows into API response models."""
from .models import DnsRecord, HostedZone
from .schemas import RecordOut, TagIO, ZoneOut


def is_default_name_and_type(name: str, record_type: str, zone_name: str) -> bool:
    """The apex NS and SOA records are created with the zone and can't be removed."""
    return record_type in ("NS", "SOA") and name == zone_name


def is_default_record(record: DnsRecord, zone_name: str) -> bool:
    return is_default_name_and_type(record.name, record.type, zone_name)


def record_out(record: DnsRecord, zone_name: str) -> RecordOut:
    return RecordOut(
        id=record.id,
        zone_id=record.zone_id,
        name=record.name,
        type=record.type,
        ttl=record.ttl,
        values=list(record.record_values or []),
        alias=record.alias,
        alias_target=record.alias_target,
        evaluate_target_health=record.evaluate_target_health,
        routing_policy=record.routing_policy,
        set_identifier=record.set_identifier or None,
        weight=record.weight,
        failover=record.failover,
        region=record.region,
        health_check_id=record.health_check_id,
        is_default=is_default_record(record, zone_name),
        created_at=record.created_at,
        updated_at=record.updated_at,
    )


def zone_out(zone: HostedZone, record_count: int, name_servers: list[str] | None = None) -> ZoneOut:
    return ZoneOut(
        id=zone.id,
        name=zone.name,
        comment=zone.comment or "",
        is_private=zone.is_private,
        vpc_region=zone.vpc_region,
        vpc_id=zone.vpc_id,
        created_by=zone.created_by,
        created_at=zone.created_at,
        updated_at=zone.updated_at,
        record_count=record_count,
        tags=[TagIO(key=tag.key, value=tag.value) for tag in zone.tags],
        name_servers=name_servers or [],
    )
