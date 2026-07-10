"""Shared test fixtures."""

import pytest
from app.core.config import Settings


@pytest.fixture
def settings() -> Settings:
    """Settings instance with throwaway SMTP config for tests."""
    return Settings(smtp_host="localhost", smtp_port=1025, product_name="SFC")
