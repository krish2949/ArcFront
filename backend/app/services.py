"""Domain logic shared by the routers and the seeder."""
import random
import secrets
import string
from typing import Optional

from sqlalchemy.orm import Session

from .models import DnsRecord, HostedZone, ZoneTag

ZONE_ID_ALPHABET = string.ascii_uppercase + string.digits


def new_zone_id() -> str:
    """Route 53 zone IDs look like Z + 20 uppercase alphanumerics."""
    return "Z" + "".join(secrets.choice(ZONE_ID_ALPHABET) for _ in range(20))


def generate_name_servers() -> list[str]:
    """Fake a set of four awsdns name servers, one per TLD like the real thing."""
    def server(low: int, high: int, tld: str) -> str:
        return f"ns-{random.randint(low, high)}.awsdns-{random.randint(10, 63)}.{tld}"

    return [
        server(1, 1023, "org"),
        server(1024, 1535, "co.uk"),
        server(1536, 2047, "com"),
        server(100, 999, "net"),
    ]


def create_zone(
    db: Session,
    *,
    name: str,
    comment: str = "",
    is_private: bool = False,
    vpc_region: Optional[str] = None,
    vpc_id: Optional[str] = None,
    tags: Optional[list] = None,
    created_by: str = "Route 53",
) -> HostedZone:
    """Create a zone together with the default NS and SOA records every zone starts with."""
    zone = HostedZone(
        id=new_zone_id(),
        name=name,
        comment=comment,
        is_private=is_private,
        vpc_region=vpc_region if is_private else None,
        vpc_id=vpc_id if is_private else None,
        caller_reference=secrets.token_hex(16),
        created_by=created_by,
    )
    for tag in tags or []:
        zone.tags.append(ZoneTag(key=tag.key, value=tag.value))

    name_servers = generate_name_servers()
    zone.records.append(DnsRecord(name=name, type="NS", ttl=172800, record_values=name_servers))

    soa_value = f"{name_servers[0]}. awsdns-hostmaster.amazon.com. 1 7200 900 1209600 86400"
    zone.records.append(DnsRecord(name=name, type="SOA", ttl=900, record_values=[soa_value]))

    db.add(zone)
    db.commit()
    return zone
