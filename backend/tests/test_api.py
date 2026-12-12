import os
import tempfile

# The app reads DATABASE_URL at import time, so point it at a throwaway file first.
os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.mkdtemp()}/test.db"

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402

ADMIN_LOGIN = {"account_id": "1234-5678-9012", "username": "admin", "password": "admin123"}


def logged_in_client() -> TestClient:
    client = TestClient(app)
    client.__enter__()  # runs the lifespan handler so tables exist and the seed data is loaded
    response = client.post("/api/auth/login", json=ADMIN_LOGIN)
    assert response.status_code == 200
    client.headers["Authorization"] = f"Bearer {response.json()['token']}"
    return client


def create_zone(client: TestClient, name: str) -> str:
    response = client.post("/api/hosted-zones", json={"name": name})
    assert response.status_code == 201
    return response.json()["id"]


def test_auth_required_and_bad_login():
    with TestClient(app) as client:
        assert client.get("/api/hosted-zones").status_code == 401

        bad_login = {"account_id": "1", "username": "x", "password": "y"}
        assert client.post("/api/auth/login", json=bad_login).status_code == 401


def test_logout_invalidates_the_session():
    client = logged_in_client()
    assert client.get("/api/auth/me").json()["username"] == "admin"

    assert client.post("/api/auth/logout").status_code == 204
    assert client.get("/api/auth/me").status_code == 401


def test_zone_crud_and_delete_rules():
    client = logged_in_client()

    zone = client.post("/api/hosted-zones", json={"name": "Test-Zone.com.", "comment": "hi"}).json()
    zone_url = f"/api/hosted-zones/{zone['id']}"
    # the name is normalised, and new zones come with NS + SOA and four name servers
    assert zone["name"] == "test-zone.com"
    assert zone["record_count"] == 2
    assert len(zone["name_servers"]) == 4

    assert client.put(zone_url, json={"comment": "new"}).json()["comment"] == "new"

    record = client.post(f"{zone_url}/records", json={"name": "www", "type": "A", "values": ["1.2.3.4"]})
    assert record.status_code == 201
    assert record.json()["name"] == "www.test-zone.com"

    # can't delete a zone that still has records of its own
    assert client.delete(zone_url).status_code == 400

    client.delete(f"{zone_url}/records/{record.json()['id']}")
    assert client.delete(zone_url).status_code == 204
    assert client.get(zone_url).status_code == 404


def test_private_zone_needs_a_vpc():
    client = logged_in_client()
    response = client.post("/api/hosted-zones", json={"name": "private.io", "is_private": True})
    assert response.status_code == 400


def test_record_validation_and_conflicts():
    client = logged_in_client()
    records_url = f"/api/hosted-zones/{create_zone(client, 'val.io')}/records"

    def post(**record):
        return client.post(records_url, json=record)

    # bad values
    assert post(name="a", type="A", values=["999.1.1.1"]).status_code == 400
    assert post(name="m", type="MX", values=["mail.val.io"]).status_code == 400

    # TXT values get quoted automatically
    assert post(name="t", type="TXT", values=["hello"]).json()["values"] == ['"hello"']

    # duplicates and CNAME clashes
    assert post(name="a", type="A", values=["1.1.1.1"]).status_code == 201
    assert post(name="a", type="A", values=["1.1.1.2"]).status_code == 409
    assert post(name="a", type="CNAME", values=["x.com"]).status_code == 409

    # no CNAME at the apex
    assert post(name="", type="CNAME", values=["x.com"]).status_code == 400


def test_default_records_are_protected():
    client = logged_in_client()
    zone_id = create_zone(client, "protected.io")
    records_url = f"/api/hosted-zones/{zone_id}/records"

    default_records = client.get(records_url).json()["items"]
    assert [r["type"] for r in default_records] == ["NS", "SOA"]
    assert all(r["is_default"] for r in default_records)

    assert client.delete(f"{records_url}/{default_records[0]['id']}").status_code == 400

    # bulk delete skips them instead of failing
    result = client.post(f"{records_url}/bulk-delete", json={"ids": [r["id"] for r in default_records]})
    assert result.json() == {"deleted": 0, "skipped": 2}


def test_alias_record_roundtrip():
    client = logged_in_client()
    zone_id = create_zone(client, "alias.io")
    records_url = f"/api/hosted-zones/{zone_id}/records"

    created = client.post(
        records_url,
        json={"name": "app", "type": "A", "alias": True, "alias_target": "lb.example.com"},
    ).json()
    assert created["alias"] is True
    assert created["ttl"] is None
    assert created["values"] == []

    # alias only works for A, AAAA and CNAME
    bad = client.post(
        records_url,
        json={"name": "x", "type": "TXT", "alias": True, "alias_target": "lb.example.com"},
    )
    assert bad.status_code == 400


def test_search_filter_pagination_and_export():
    client = logged_in_client()
    zone_id = create_zone(client, "bind.io")
    records_url = f"/api/hosted-zones/{zone_id}/records"

    assert client.post(records_url, json={"name": "", "type": "A", "ttl": 3600, "values": ["192.0.2.1"]}).status_code == 201
    assert client.post(records_url, json={"name": "www", "type": "CNAME", "ttl": 3600, "values": ["bind.io"]}).status_code == 201
    assert client.post(records_url, json={"name": "", "type": "MX", "ttl": 3600, "values": ["10 mail.bind.io"]}).status_code == 201
    assert client.post(records_url, json={"name": "", "type": "TXT", "ttl": 3600, "values": ['"v=spf1 -all"']}).status_code == 201

    page = client.get(records_url, params={"search": "mail", "page_size": 1}).json()
    assert page["total"] == 1
    assert page["items"][0]["type"] == "MX"

    assert client.get(records_url, params={"type": "A"}).json()["total"] == 1

    bind_export = client.get(f"/api/hosted-zones/{zone_id}/export", params={"format": "bind"}).text
    assert "www.bind.io.\t3600\tIN\tCNAME\tbind.io." in bind_export

    json_export = client.get(f"/api/hosted-zones/{zone_id}/export").json()
    assert json_export["HostedZone"]["Name"] == "bind.io."
