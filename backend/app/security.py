"""Mocked authentication: PBKDF2 password hashes and opaque bearer-token sessions."""
import hashlib
import hmac
import secrets
from datetime import timedelta

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from .database import get_db
from .models import AuthSession, User, utcnow

SESSION_TTL = timedelta(days=7)
PBKDF2_ROUNDS = 60_000

# auto_error=False so we can return our own 401 message instead of FastAPI's default 403
bearer_scheme = HTTPBearer(auto_error=False)


def hash_password(password: str, salt: str | None = None) -> str:
    """Return "salt$hexdigest". Pass an existing salt to re-hash for verification."""
    salt = salt or secrets.token_hex(8)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), PBKDF2_ROUNDS).hex()
    return f"{salt}${digest}"


def verify_password(password: str, stored_hash: str) -> bool:
    salt, _ = stored_hash.split("$", 1)
    return hmac.compare_digest(hash_password(password, salt), stored_hash)


def create_session(db: Session, user: User) -> AuthSession:
    session = AuthSession(
        token=secrets.token_urlsafe(32),
        user_id=user.id,
        expires_at=utcnow() + SESSION_TTL,
    )
    db.add(session)
    db.commit()
    return session


def current_session(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> AuthSession:
    if credentials is None:
        raise HTTPException(401, "Not authenticated")

    session = db.get(AuthSession, credentials.credentials)
    if session is None or session.expires_at < utcnow():
        raise HTTPException(401, "Session expired. Please sign in again.")
    return session


def current_user(session: AuthSession = Depends(current_session)) -> User:
    return session.user
