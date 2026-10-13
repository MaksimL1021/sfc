"""Application settings loaded from environment / .env."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration for the payment service."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Shared infra database (the payment service owns the ``payments`` table).
    database_url: str
    # Потолок соединений с базой на процесс: pool_size + max_overflow. Базу делят
    # все сервисы, поэтому сумма потолков должна влезать в её max_connections
    # (100): семь сервисов с базой по 10 = 70, остальное остаётся миграциям,
    # бэкапу и ручному psql.
    db_pool_size: int = 5
    db_max_overflow: int = 5
    # Не держим соединение в пуле дольше получаса: так из него уходят те, что
    # молча умерли на стороне сети или постгреса.
    db_pool_recycle: int = 1800
    # Same JWT secret as auth, so access tokens validate here without a network hop.
    secret_key: str
    jwt_algorithm: str = "HS256"

    root_path: str = ""

    # Sibling services the payment flow orchestrates.
    course_url: str = "http://localhost:8003"
    access_url: str = "http://localhost:8004"
    # Нужен только ради почты покупателя в чеке по 54-ФЗ (в токене её нет).
    user_url: str = "http://localhost:8002"
    # Shared secret sent to the access service's internal grant endpoint.
    internal_token: str

    # Интернет-эквайринг Т-Банка. Пока ключей нет, сервис работает заглушкой:
    # платёж «проходит» сразу и выдаёт доступ, как было до провайдера. Это
    # нужно локально и в тестах — терминал есть не у каждого разработчика.
    tbank_terminal_key: str = ""
    tbank_password: str = ""
    tbank_api_url: str = "https://securepay.tinkoff.ru/v2"
    # Внешний адрес сайта: из него собираются ссылки возврата и адрес вебхука,
    # по которому банк сообщает об оплате. Должен быть доступен из интернета.
    site_url: str = "http://localhost:8088"
    # Чек по 54-ФЗ. Пустая система налогообложения = чек не отправляем: у кого
    # фискализация на стороне банка не подключена, лишний Receipt валит Init.
    tbank_taxation: str = ""
    tbank_vat: str = "none"

    @property
    def provider_configured(self) -> bool:
        """Есть ли боевой терминал. Нет — покупка идёт заглушкой."""
        return bool(self.tbank_terminal_key and self.tbank_password)


@lru_cache
def get_settings() -> Settings:
    """Return a process-wide cached Settings instance."""
    return Settings()
