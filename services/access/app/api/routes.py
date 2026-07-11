"""Access HTTP endpoints. Routes stay thin — they only translate to/from schemas."""

from fastapi import APIRouter

from app.api.deps import AccessServiceDep, CurrentUserIdDep, InternalAuthDep
from sfc_schemas.access import AccessGrantRequest, AccessGrantSchema

router = APIRouter(prefix="/access", tags=["access"])


@router.get("/me", response_model=list[AccessGrantSchema])
async def read_my_access(
    user_id: CurrentUserIdDep, service: AccessServiceDep
) -> list[AccessGrantSchema]:
    """Return the current user's course access grants."""
    grants = await service.list_my_access(user_id)
    return [AccessGrantSchema.model_validate(grant) for grant in grants]


@router.post("/grant", response_model=AccessGrantSchema, dependencies=[InternalAuthDep])
async def grant_access(data: AccessGrantRequest, service: AccessServiceDep) -> AccessGrantSchema:
    """Grant or extend access after a paid purchase (internal: payment → access)."""
    grant = await service.grant(data)
    return AccessGrantSchema.model_validate(grant)
