"""Demo data, loaded once when the database is empty."""
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .models import DnsRecord, HostedZone, User
from .schemas import TagIO
from .security import hash_password
from .services import create_zone

ACCOUNT_ID = "123456789012"
DEMO_VPC_ID = "vpc-0a1b2c3d4e5f67890"
DEMO_VPC_REGION = "us-east-1"

DEMO_USERS = [
    # (username, display name, password)
    ("admin", "Admin", "admin123"),
    ("demo", "Demo User", "demo123"),
]

DEMO_ZONES = [
    # (name, description, is_private)
    ("example.com", "Primary public website", False),
    ("acme-corp.net", "Corporate domain", False),
    ("internal.example.local", "Private zone for production VPC", True),
    ("shop.example.org", "Online store", False),
    ("blog.example.io", "", False),
    ("mail.example.net", "Mail infrastructure", False),
    ("staging.example.com", "Staging environment", False),
    ("api.example.dev", "Public API", False),
    ("corp.example.internal", "Private corporate zone", True),
    ("docs.example.co", "Documentation site", False),
    ("cdn.example.app", "CDN aliases", False),
    ("legacy-site.org", "Legacy - scheduled for removal", False),
]


def add_record(db, zone, subdomain, record_type, values, ttl=300, **options):
    """Add a record under `zone`. An empty subdomain means the zone apex.

    Alias records have no TTL or values, so those are dropped for them.
    """
    name = f"{subdomain}.{zone.name}" if subdomain else zone.name
    is_alias = options.get("alias", False)
    db.add(
        DnsRecord(
            zone_id=zone.id,
            name=name,
            type=record_type,
            ttl=None if is_alias else ttl,
            record_values=[] if is_alias else values,
            **options,
        )
    )


def seed_users(db: Session) -> None:
    for username, display_name, password in DEMO_USERS:
        db.add(
            User(
                account_id=ACCOUNT_ID,
                username=username,
                display_name=display_name,
                password_hash=hash_password(password),
            )
        )
    db.commit()


def seed_zones(db: Session) -> None:
    for name, comment, is_private in DEMO_ZONES:
        environment = "staging" if "staging" in name else "production"
        create_zone(
            db,
            name=name,
            comment=comment,
            is_private=is_private,
            vpc_region=DEMO_VPC_REGION if is_private else None,
            vpc_id=DEMO_VPC_ID if is_private else None,
            tags=[TagIO(key="Environment", value=environment)],
        )


def find_zone(db: Session, name: str) -> HostedZone:
    return db.scalar(select(HostedZone).where(HostedZone.name == name))


def seed_example_com_records(db: Session) -> None:
    zone = find_zone(db, "example.com")

    # apex
    add_record(db, zone, "", "A", ["192.0.2.10"])
    add_record(db, zone, "", "AAAA", ["2001:db8::10"])
    add_record(db, zone, "", "MX", ["10 mail1.example.com", "20 mail2.example.com"], 3600)
    add_record(
        db, zone, "", "TXT",
        ['"v=spf1 include:_spf.google.com ~all"', '"google-site-verification=abc123xyz"'],
    )
    add_record(db, zone, "", "CAA", ['0 issue "letsencrypt.org"', '0 issuewild ";"'], 3600)

    # mail and web hosts
    add_record(db, zone, "mail1", "A", ["192.0.2.25"], 3600)
    add_record(db, zone, "mail2", "A", ["192.0.2.26"], 3600)
    add_record(db, zone, "api", "A", ["192.0.2.50", "192.0.2.51"], 60)
    add_record(db, zone, "vpn", "A", ["198.51.100.7"], 300)
    add_record(db, zone, "dev", "A", ["10.0.0.15"], 300)

    # CNAMEs
    add_record(db, zone, "www", "CNAME", ["example.com"])
    add_record(db, zone, "ftp", "CNAME", ["files.example.com"], 3600)
    add_record(db, zone, "docs", "CNAME", ["example.github.io"])
    add_record(db, zone, "status", "CNAME", ["stats.uptimerobot.com"])
    add_record(db, zone, "blog", "CNAME", ["blog.example.io"])
    add_record(db, zone, "shop", "CNAME", ["shops.myshopify.com"])
    add_record(db, zone, "assets", "CNAME", ["assets.example.com.s3.amazonaws.com"])

    # alias records
    add_record(
        db, zone, "app", "CNAME", [],
        alias=True, alias_target="d111111abcdef8.cloudfront.net", evaluate_target_health=False,
    )
    add_record(
        db, zone, "cdn", "A", [],
        alias=True, alias_target="my-lb-123456.us-east-1.elb.amazonaws.com",
        evaluate_target_health=True,
    )

    # one of each of the less common types
    add_record(db, zone, "_dmarc", "TXT", ['"v=DMARC1; p=none; rua=mailto:dmarc@example.com"'])
    add_record(db, zone, "_sip._tcp", "SRV", ["10 60 5060 sip.example.com"], 3600)
    add_record(db, zone, "10.2.0.192.in-addr", "PTR", ["host.example.com"], 3600)
    add_record(db, zone, "staging", "NS", ["ns1.staging-dns.com", "ns2.staging-dns.com"], 172800)

    # weighted routing example: 70/30 blue-green split
    add_record(
        db, zone, "web", "A", ["192.0.2.101"], 60,
        routing_policy="Weighted", set_identifier="web-blue", weight=70,
    )
    add_record(
        db, zone, "web", "A", ["192.0.2.102"], 60,
        routing_policy="Weighted", set_identifier="web-green", weight=30,
    )


def seed_other_zone_records(db: Session) -> None:
    private_zone = find_zone(db, "internal.example.local")
    add_record(db, private_zone, "db", "A", ["10.0.1.20"], 60)
    add_record(db, private_zone, "cache", "A", ["10.0.1.30"], 60)
    add_record(db, private_zone, "queue", "CNAME", ["queue.internal.example.local"], 60)

    acme = find_zone(db, "acme-corp.net")
    add_record(db, acme, "", "A", ["203.0.113.5"])
    add_record(db, acme, "www", "CNAME", ["acme-corp.net"])


def seed(db: Session) -> None:
    # Only seed a fresh database; an existing user table means this already ran.
    if db.scalar(select(func.count(User.id))):
        return

    seed_users(db)
    seed_zones(db)
    seed_example_com_records(db)
    seed_other_zone_records(db)
    db.commit()
