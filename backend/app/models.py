"""SQLAlchemy ORM models (see README for the ER diagram)."""
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import (JSON, Boolean, DateTime, ForeignKey, Index, Integer, String,
                        UniqueConstraint)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class User(Base):
    __tablename__ = "users"
    __table_args__ = (UniqueConstraint("account_id", "username"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    account_id: Mapped[str] = mapped_column(String(12))
    username: Mapped[str] = mapped_column(String(64))
    display_name: Mapped[str] = mapped_column(String(128))
    password_hash: Mapped[str] = mapped_column(String(256))


class AuthSession(Base):
    __tablename__ = "sessions"

    token: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    expires_at: Mapped[datetime] = mapped_column(DateTime)
    user: Mapped[User] = relationship(lazy="joined")


class HostedZone(Base):
    __tablename__ = "hosted_zones"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    name: Mapped[str] = mapped_column(String(255), index=True)
    comment: Mapped[str] = mapped_column(String(256), default="")
    is_private: Mapped[bool] = mapped_column(Boolean, default=False)
    vpc_region: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    vpc_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    caller_reference: Mapped[str] = mapped_column(String(64))
    created_by: Mapped[str] = mapped_column(String(64), default="Route 53")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, onupdate=utcnow)

    records: Mapped[list["DnsRecord"]] = relationship(
        back_populates="zone", cascade="all, delete-orphan", passive_deletes=True)
    tags: Mapped[list["ZoneTag"]] = relationship(
        cascade="all, delete-orphan", passive_deletes=True, lazy="selectin")


class ZoneTag(Base):
    __tablename__ = "hosted_zone_tags"
    __table_args__ = (UniqueConstraint("zone_id", "key"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    zone_id: Mapped[str] = mapped_column(ForeignKey("hosted_zones.id", ondelete="CASCADE"))
    key: Mapped[str] = mapped_column(String(128))
    value: Mapped[str] = mapped_column(String(256), default="")


class DnsRecord(Base):
    __tablename__ = "dns_records"
    __table_args__ = (
        UniqueConstraint("zone_id", "name", "type", "set_identifier", name="uq_record_identity"),
        Index("ix_record_zone_name", "zone_id", "name"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    zone_id: Mapped[str] = mapped_column(ForeignKey("hosted_zones.id", ondelete="CASCADE"))
    name: Mapped[str] = mapped_column(String(255))
    type: Mapped[str] = mapped_column(String(10))
    ttl: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    record_values: Mapped[list[str]] = mapped_column(JSON, default=list)
    alias: Mapped[bool] = mapped_column(Boolean, default=False)
    alias_target: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    evaluate_target_health: Mapped[bool] = mapped_column(Boolean, default=False)
    routing_policy: Mapped[str] = mapped_column(String(32), default="Simple")
    set_identifier: Mapped[str] = mapped_column(String(128), default="")
    weight: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    failover: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)
    region: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    health_check_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, onupdate=utcnow)

    zone: Mapped[HostedZone] = relationship(back_populates="records")
