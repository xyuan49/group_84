from uuid import uuid4
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Communication, Patient
from app.routers.patients import get_patient
from app.schemas import (
    MessageCreate,
    MessageOut,
    MessagesOut,
)

router = APIRouter(
    prefix="/api/patients/{patient_id}",
    tags=["messages"],
)


@router.get(
    "/messages",
    response_model=MessagesOut,
)
def list_messages(
    patient: Patient = Depends(get_patient),
    db: Session = Depends(get_db),
):
    stmt = (
        select(Communication)
        .where(Communication.patient_id == patient.id)
        .order_by(Communication.sent_at.asc())
    )

    messages = db.scalars(stmt).all()

    return {
        "messages": [
            {
                "id": message.id,
                "sender": message.sender_type,
                "content": message.content,
                "created_at": message.sent_at,
            }
            for message in messages
        ]
    }


@router.post(
    "/messages",
    response_model=MessageOut,
)
def create_message(
    payload: MessageCreate,
    patient: Patient = Depends(get_patient),
    db: Session = Depends(get_db),
):
    content = payload.content.strip()

    if not content:
        raise HTTPException(
            status_code=400,
            detail="Message cannot be empty",
        )

    communication = Communication(
        id=str(uuid4()),
        patient_id=patient.id,
        status="completed",
        sender_type="patient",
        sender_id=patient.id,
        recipient_type="provider",
        recipient_id="assigned-provider",
        sent_at=datetime.utcnow(),
        content=content
    )

    db.add(communication)
    db.commit()
    db.refresh(communication)

    return {
        "id": communication.id,
        "sender": communication.sender_type,
        "content": communication.content,
        "created_at": communication.sent_at,
    }