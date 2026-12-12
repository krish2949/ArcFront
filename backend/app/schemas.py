"""Pydantic request / response models."""
from datetime import datetime
from typing import Annotated, Optional

from pydantic import BaseModel, ConfigDict, Field, PlainSerializer

UtcDateTime = Annotated[datetime, PlainSerializer(lambda d: d.isoformat() + "Z", return_type=str)]


# ---- auth -------------------------------------------------------------
class LoginIn(BaseModel):
    account_id: str
    username: str
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    account_id: str
    username: str
    display_name: str


class LoginOut(BaseModel):
    token: str
    user: UserOut


# ---- hosted zones -----------------------------------------------------
class TagIO(BaseModel):
    key: str = Field(min_length=1, max_length=128)
    value: str = Field("", max_length=256)


class ZoneCreate(BaseModel):
    name: str
    comment: str = Field("", max_length=256)
    is_private: bool = False
    vpc_region: Optional[str] = None
    vpc_id: Optional[str] = None
    tags: list[TagIO] = Field(default_factory=list)


class ZoneUpdate(BaseModel):
    comment: str = Field("", max_length=256)
    tags: Optional[list[TagIO]] = None


class ZoneOut(BaseModel):
    id: str
    name: str
    comment: str
    is_private: bool
    vpc_region: Optional[str]
    vpc_id: Optional[str]
    created_by: str
    created_at: UtcDateTime
    updated_at: UtcDateTime
    record_count: int
    tags: list[TagIO]
    name_servers: list[str] = Field(default_factory=list)


class ZonePage(BaseModel):
    items: list[ZoneOut]
    total: int
    page: int
    page_size: int


# ---- records ----------------------------------------------------------
class RecordIn(BaseModel):
    name: str = ""
    type: str
    ttl: Optional[int] = 300
    values: list[str] = Field(default_factory=list)
    alias: bool = False
    alias_target: Optional[str] = None
    evaluate_target_health: bool = False
    routing_policy: str = "Simple"
    set_identifier: Optional[str] = None
    weight: Optional[int] = None
    failover: Optional[str] = None
    region: Optional[str] = None
    health_check_id: Optional[str] = None


class RecordOut(BaseModel):
    id: int
    zone_id: str
    name: str
    type: str
    ttl: Optional[int]
    values: list[str]
    alias: bool
    alias_target: Optional[str]
    evaluate_target_health: bool
    routing_policy: str
    set_identifier: Optional[str]
    weight: Optional[int]
    failover: Optional[str]
    region: Optional[str]
    health_check_id: Optional[str]
    is_default: bool
    created_at: UtcDateTime
    updated_at: UtcDateTime


class RecordPage(BaseModel):
    items: list[RecordOut]
    total: int
    page: int
    page_size: int


class BulkDeleteIn(BaseModel):
    ids: list[int]
