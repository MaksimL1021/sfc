"""ORM models. Import models here so Alembic autogenerate sees them."""

from app.models.access_grant import AccessGrant

__all__ = ["AccessGrant"]
