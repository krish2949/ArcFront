from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import String, case, cast, func, or_, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import DnsRecord, HostedZone
from ..schemas import BulkDeleteIn, RecordIn, RecordOut, RecordPage
from ..security import current_user
from ..serializers import is_default_record, record_out
from ..validators import CleanedRecord, ValidationFailed, clean_record
from .zones import get_zone_or_404

router = APIRouter(
    prefix="/api/hosted-zones/{zone_id}/records",
    tags=["Records"],
    dependencies=[Depends(current_user)],
)


def validate_or_400(body: RecordIn, zone: HostedZone) -> CleanedRecord:
    """Run the Route 53 validation rules and turn failures into HTTP 400s."""
    try:
        return clean_record(body, zone.name)
    except ValidationFailed as error:
        raise HTTPException(400, str(error))


def check_conflicts(
    db: Session,
    zone: HostedZone,
    cleaned: CleanedRecord,
    exclude_id: int | None = None,
) -> None:
    """Raise a 409 if the record would clash with another record in the zone.

    Two rules apply: the (name, type, set identifier) combination must be unique,
    and a CNAME can't share its name with any other record type.
    """
    same_name = db.scalars(
        select(DnsRecord).where(DnsRecord.zone_id == zone.id, DnsRecord.name == cleaned["name"])
    ).all()

    for other in same_name:
        if other.id == exclude_id:
            continue

        same_identity = (
            other.type == cleaned["type"]
            and (other.set_identifier or "") == cleaned["set_identifier"]
        )
        if same_identity:
            suffix = f", SetIdentifier {cleaned['set_identifier']}" if cleaned["set_identifier"] else ""
            raise HTTPException(
                409,
                f"RRSet with DNS name {cleaned['name']}, type {cleaned['type']}{suffix} "
                f"already exists in zone {zone.name}.",
            )

        # Exactly one of the two being a CNAME is a conflict (both CNAME is caught above).
        if (cleaned["type"] == "CNAME") != (other.type == "CNAME"):
            raise HTTPException(
                409,
                f"RRSet of type {cleaned['type']} with DNS name {cleaned['name']} is not permitted "
                f"because it conflicts with another record using the same name "
                f"(CNAME records cannot coexist with other record types).",
            )


def get_record_or_404(db: Session, zone: HostedZone, record_id: int) -> DnsRecord:
    record = db.get(DnsRecord, record_id)
    if record is None or record.zone_id != zone.id:
        raise HTTPException(404, "Record not found.")
    return record


def apply_values(record: DnsRecord, cleaned: CleanedRecord) -> None:
    for column, value in cleaned.items():
        setattr(record, column, value)


@router.get("", response_model=RecordPage)
def list_records(
    zone_id: str,
    search: str = "",
    record_type: str = Query("all", alias="type"),
    routing_policy: str = "all",
    alias: str = Query("all", pattern="^(all|yes|no)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db),
):
    zone = get_zone_or_404(db, zone_id)
    filters = [DnsRecord.zone_id == zone.id]

    term = search.strip().lower()
    if term:
        pattern = f"%{term}%"
        filters.append(
            or_(
                func.lower(DnsRecord.name).like(pattern),
                func.lower(DnsRecord.type).like(pattern),
                # record_values is a JSON column; casting to text lets us LIKE over it
                func.lower(cast(DnsRecord.record_values, String)).like(pattern),
                func.lower(func.coalesce(DnsRecord.alias_target, "")).like(pattern),
                func.lower(DnsRecord.set_identifier).like(pattern),
            )
        )
    if record_type != "all":
        filters.append(DnsRecord.type == record_type.upper())
    if routing_policy != "all":
        filters.append(DnsRecord.routing_policy == routing_policy)
    if alias != "all":
        filters.append(DnsRecord.alias == (alias == "yes"))

    total = db.scalar(select(func.count(DnsRecord.id)).where(*filters)) or 0

    # Same ordering as the Route 53 console: apex first, with NS then SOA at the top.
    ordering = [
        case((DnsRecord.name == zone.name, 0), else_=1),
        DnsRecord.name,
        case((DnsRecord.type == "NS", 0), (DnsRecord.type == "SOA", 1), else_=2),
        DnsRecord.type,
        DnsRecord.set_identifier,
    ]
    rows = db.scalars(
        select(DnsRecord)
        .where(*filters)
        .order_by(*ordering)
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()

    items = [record_out(row, zone.name) for row in rows]
    return RecordPage(items=items, total=total, page=page, page_size=page_size)


@router.post("", response_model=RecordOut, status_code=201)
def create_record(zone_id: str, body: RecordIn, db: Session = Depends(get_db)):
    zone = get_zone_or_404(db, zone_id)
    cleaned = validate_or_400(body, zone)
    check_conflicts(db, zone, cleaned)

    record = DnsRecord(zone_id=zone.id)
    apply_values(record, cleaned)
    db.add(record)
    db.commit()
    return record_out(record, zone.name)


@router.post("/bulk-delete")
def bulk_delete(zone_id: str, body: BulkDeleteIn, db: Session = Depends(get_db)):
    zone = get_zone_or_404(db, zone_id)
    deleted = 0
    skipped = 0

    for record_id in set(body.ids):
        record = db.get(DnsRecord, record_id)
        if record is None or record.zone_id != zone.id:
            continue
        if is_default_record(record, zone.name):
            skipped += 1
            continue
        db.delete(record)
        deleted += 1

    db.commit()
    return {"deleted": deleted, "skipped": skipped}


@router.get("/{record_id}", response_model=RecordOut)
def get_record(zone_id: str, record_id: int, db: Session = Depends(get_db)):
    zone = get_zone_or_404(db, zone_id)
    return record_out(get_record_or_404(db, zone, record_id), zone.name)


@router.put("/{record_id}", response_model=RecordOut)
def update_record(zone_id: str, record_id: int, body: RecordIn, db: Session = Depends(get_db)):
    zone = get_zone_or_404(db, zone_id)
    record = get_record_or_404(db, zone, record_id)
    cleaned = validate_or_400(body, zone)

    renamed = (cleaned["name"], cleaned["type"]) != (record.name, record.type)
    if is_default_record(record, zone.name) and renamed:
        raise HTTPException(400, "The default NS and SOA records cannot be renamed or change type.")

    check_conflicts(db, zone, cleaned, exclude_id=record.id)
    apply_values(record, cleaned)
    db.commit()
    return record_out(record, zone.name)


@router.delete("/{record_id}", status_code=204)
def delete_record(zone_id: str, record_id: int, db: Session = Depends(get_db)):
    zone = get_zone_or_404(db, zone_id)
    record = get_record_or_404(db, zone, record_id)
    if is_default_record(record, zone.name):
        raise HTTPException(400, "The default NS and SOA records of a hosted zone cannot be deleted.")

    db.delete(record)
    db.commit()
    return Response(status_code=204)
