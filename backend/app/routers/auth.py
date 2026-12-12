from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import AuthSession, User
from ..schemas import LoginIn, LoginOut, UserOut
from ..security import create_session, current_session, current_user, verify_password

router = APIRouter(prefix="/api/auth", tags=["Auth"])


@router.post("/login", response_model=LoginOut)
def login(body: LoginIn, db: Session = Depends(get_db)):
    # People type account IDs as 1234-5678-9012, but we store the bare digits.
    account_id = body.account_id.replace("-", "").strip()
    user = db.scalar(
        select(User).where(User.account_id == account_id, User.username == body.username.strip())
    )
    if user is None or not verify_password(body.password, user.password_hash):
        raise HTTPException(401, "Your authentication information is incorrect. Please try again.")

    session = create_session(db, user)
    return LoginOut(token=session.token, user=UserOut.model_validate(user))


@router.post("/logout", status_code=204)
def logout(session: AuthSession = Depends(current_session), db: Session = Depends(get_db)):
    db.delete(session)
    db.commit()
    return Response(status_code=204)


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(current_user)):
    return user
