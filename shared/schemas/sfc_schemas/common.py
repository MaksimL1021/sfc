"""Base schema building blocks reused across services."""

from pydantic import BaseModel, ConfigDict


class ORMModel(BaseModel):
    """Base for response schemas built from SQLAlchemy ORM objects."""

    model_config = ConfigDict(from_attributes=True)


class ErrorResponse(BaseModel):
    """Uniform error body returned by every service's HTTPException handler."""

    detail: str
