"""S3-совместимое хранилище: подписанные ссылки на объекты контента.

Сервис НЕ проксирует байты: клиенту отдаётся коротко-живущая подписанная ссылка,
а сам объект (картинка задания, позже видео) тянется прямо из хранилища. Ключи и
ответы остаются на сервере. В проде меняются только креды/endpoint в настройках.
"""

from functools import lru_cache

import boto3
from botocore.client import BaseClient, Config
from botocore.exceptions import ClientError

from app.core.config import Settings, get_settings


@lru_cache
def _client() -> BaseClient:
    """Один boto3-клиент на процесс (потокобезопасен)."""
    s = get_settings()
    return boto3.client(
        "s3",
        endpoint_url=s.s3_endpoint,
        aws_access_key_id=s.s3_access_key,
        aws_secret_access_key=s.s3_secret_key,
        region_name=s.s3_region,
        use_ssl=s.s3_secure,
        config=Config(signature_version="s3v4"),
    )


def presigned_get_url(key: str, settings: Settings) -> str:
    """Подписанная GET-ссылка на объект бакета (живёт ``s3_url_ttl`` секунд)."""
    url = _client().generate_presigned_url(
        "get_object",
        Params={"Bucket": settings.s3_bucket, "Key": key},
        ExpiresIn=settings.s3_url_ttl,
    )
    return str(url)


def get_object_bytes(key: str, settings: Settings) -> bytes | None:
    """Скачать объект целиком; None, если ключа нет (для сид-файлов и т.п.)."""
    try:
        obj = _client().get_object(Bucket=settings.s3_bucket, Key=key)
    except ClientError:
        return None
    body: bytes = obj["Body"].read()
    return body


def put_object_bytes(key: str, data: bytes, settings: Settings, content_type: str) -> None:
    """Залить объект в бакет (для сид-файлов, не картинок задач)."""
    _client().put_object(
        Bucket=settings.s3_bucket, Key=key, Body=data, ContentType=content_type
    )
