import json

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import and_, func, not_, or_, select
from sqlalchemy.orm import Session

from ..bind import export_bind
from ..database import get_db
from ..models import DnsRecord, HostedZone, ZoneTag
from ..schemas import ZoneCreate, ZoneOut, ZonePage, ZoneUpdate
from ..security import current_user
from ..serializers import zone_out
from ..services import create_zone
from ..validators import ValidationFailed, normalize_zone_name

router = APIRouter(
    prefix="/api/hosted-zones",
    tags=["Hosted zones"],
    dependencies=[Depends(current_user)],
)


def get_zone_or_404(db: Session, zone_id: str) -> HostedZone:
    zone = db.get(HostedZone, zone_id)
    if zone is None:
        raise HTTPException(404, f"No hosted zone found with ID: {zone_id}")
    return zone


def count_records(db: Session, zone_id: str) -> int:
    query = select(func.count(DnsRecord.id)).where(DnsRecord.zone_id == zone_id)
    return db.scalar(query) or 0


def get_name_servers(db: Session, zone: HostedZone) -> list[str]:
    apex_ns = db.scalar(
        select(DnsRecord).where(
            DnsRecord.zone_id == zone.id,
            DnsRecord.name == zone.name,
            DnsRecord.type == "NS",
        )
    )
    return list(apex_ns.record_values) if apex_ns else []


def zone_response(db: Session, zone: HostedZone) -> ZoneOut:
    return zone_out(zone, count_records(db, zone.id), get_name_servers(db, zone))


@router.get("", response_model=ZonePage)
def list_zones(
    search: str = "",
    zone_type: str = Query("all", alias="type", pattern="^(all|public|private)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db),
):
    filters = []

    term = search.strip().lower()
    if term:
        pattern = f"%{term}%"
        filters.append(
            or_(
                func.lower(HostedZone.name).like(pattern),
                func.lower(HostedZone.comment).like(pattern),
                func.lower(HostedZone.id).like(pattern),
            )
        )
    if zone_type != "all":
        filters.append(HostedZone.is_private == (zone_type == "private"))

    total = db.scalar(select(func.count(HostedZone.id)).where(*filters)) or 0

    # Count records in the same query rather than once per zone.
    record_count = (
        select(func.count(DnsRecord.id))
        .where(DnsRecord.zone_id == HostedZone.id)
        .correlate(HostedZone)
        .scalar_subquery()
    )
    rows = db.execute(
        select(HostedZone, record_count)
        .where(*filters)
        .order_by(HostedZone.name, HostedZone.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()

    items = [zone_out(zone, count) for zone, count in rows]
    return ZonePage(items=items, total=total, page=page, page_size=page_size)


@router.post("", response_model=ZoneOut, status_code=201)
def create_hosted_zone(body: ZoneCreate, db: Session = Depends(get_db)):
    try:
        name = normalize_zone_name(body.name)
    except ValidationFailed as error:
        raise HTTPException(400, str(error))

    if body.is_private and not (body.vpc_id and body.vpc_region):
        raise HTTPException(400, "A VPC region and VPC ID are required for private hosted zones.")

    zone = create_zone(
        db,
        name=name,
        comment=body.comment,
        is_private=body.is_private,
        vpc_region=body.vpc_region,
        vpc_id=(body.vpc_id or "").strip() or None,
        tags=body.tags,
    )
    return zone_response(db, zone)


@router.get("/{zone_id}", response_model=ZoneOut)
def get_hosted_zone(zone_id: str, db: Session = Depends(get_db)):
    return zone_response(db, get_zone_or_404(db, zone_id))


@router.put("/{zone_id}", response_model=ZoneOut)
def update_hosted_zone(zone_id: str, body: ZoneUpdate, db: Session = Depends(get_db)):
    zone = get_zone_or_404(db, zone_id)
    zone.comment = body.comment

    # tags=None means "leave the tags alone"; an empty list clears them.
    if body.tags is not None:
        zone.tags.clear()
        zone.tags.extend(ZoneTag(key=tag.key, value=tag.value) for tag in body.tags)

    db.commit()
    return zone_response(db, zone)


@router.delete("/{zone_id}", status_code=204)
def delete_hosted_zone(zone_id: str, db: Session = Depends(get_db)):
    zone = get_zone_or_404(db, zone_id)

    # Like real Route 53, a zone can only be deleted once everything except
    # the default apex NS/SOA records has been removed.
    is_default = and_(DnsRecord.name == zone.name, DnsRecord.type.in_(["NS", "SOA"]))
    non_default_count = db.scalar(
        select(func.count(DnsRecord.id)).where(DnsRecord.zone_id == zone.id, not_(is_default))
    )
    if non_default_count:
        raise HTTPException(
            400,
            "The specified hosted zone contains non-required resource record sets "
            "and so cannot be deleted.",
        )

    db.delete(zone)
    db.commit()
    return Response(status_code=204)


def build_json_export(zone: HostedZone, records: list[DnsRecord]) -> str:
    """Zone export in the same shape as `aws route53 list-resource-record-sets`."""
    record_sets = []
    for record in records:
        item = {"Name": record.name + ".", "Type": record.type}

        if record.set_identifier:
            item["SetIdentifier"] = record.set_identifier
        if record.weight is not None:
            item["Weight"] = record.weight
        if record.failover:
            item["Failover"] = record.failover.upper()
        if record.region:
            item["Region"] = record.region

        if record.alias:
            item["AliasTarget"] = {
                "DNSName": record.alias_target + ".",
                "EvaluateTargetHealth": record.evaluate_target_health,
            }
        else:
            item["TTL"] = record.ttl
            item["ResourceRecords"] = [{"Value": value} for value in record.record_values]

        if record.health_check_id:
            item["HealthCheckId"] = record.health_check_id
        record_sets.append(item)

    document = {
        "HostedZone": {
            "Id": f"/hostedzone/{zone.id}",
            "Name": zone.name + ".",
            "Config": {"Comment": zone.comment, "PrivateZone": zone.is_private},
            "ResourceRecordSetCount": len(record_sets),
        },
        "ResourceRecordSets": record_sets,
    }
    return json.dumps(document, indent=2)


@router.get("/{zone_id}/export")
def export_hosted_zone(
    zone_id: str,
    export_format: str = Query("json", alias="format", pattern="^(json|bind)$"),
    db: Session = Depends(get_db),
):
    zone = get_zone_or_404(db, zone_id)
    records = db.scalars(
        select(DnsRecord)
        .where(DnsRecord.zone_id == zone.id)
        .order_by(DnsRecord.name != zone.name, DnsRecord.name, DnsRecord.type)
    ).all()

    if export_format == "bind":
        body, media_type, extension = export_bind(zone.name, records), "text/plain", "zone"
    else:
        body, media_type, extension = build_json_export(zone, records), "application/json", "json"

    return Response(
        body,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{zone.name}.{extension}"'},
    )
