from fastapi import APIRouter

from ..model.persona_model import PersonaModel
from ..service.persona_service import PersonaService

router = APIRouter(prefix="/persona")


@router.get("/status", response_model=PersonaModel)
async def persona_status() -> PersonaModel:
    service = PersonaService()
    return await service.check_status()
