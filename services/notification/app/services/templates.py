"""Email content rendering — pure functions, no I/O, so they're easy to test.

Copy follows the house style: plain, no long dashes, one clear call to action.
"""

from dataclasses import dataclass
from html import escape


@dataclass(frozen=True)
class RenderedEmail:
    """A ready-to-send message: subject plus plain-text and HTML bodies."""

    subject: str
    text: str
    html: str


def _code_block_html(code: str) -> str:
    """A large, easy-to-read rendering of the six-digit confirmation code."""
    safe_code = escape(code)
    return (
        '<p style="margin:28px 0">'
        f'<span style="display:inline-block;background:#F3F6F4;color:#18231D;'
        "font-size:30px;font-weight:700;letter-spacing:8px;padding:14px 24px;"
        f'border-radius:12px">{safe_code}</span>'
        "</p>"
    )


def render_verification_email(*, full_name: str, code: str, product_name: str) -> RenderedEmail:
    """Build the "confirm your email" message for registration or email change."""
    subject = f"Код подтверждения на {product_name}"

    text = (
        f"Здравствуйте, {full_name}!\n\n"
        f"Ваш код подтверждения почты на {product_name}:\n"
        f"{code}\n\n"
        "Введите его на сайте. Код действует ограниченное время. "
        "Если вы не регистрировались, просто проигнорируйте это письмо.\n"
    )

    safe_name = escape(full_name)
    safe_product = escape(product_name)
    html = (
        '<div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;'
        'color:#18231D;line-height:1.5">'
        f"<p>Здравствуйте, {safe_name}!</p>"
        f"<p>Ваш код подтверждения почты на {safe_product}. Введите его на сайте.</p>"
        f"{_code_block_html(code)}"
        '<p style="color:#5b665f;font-size:14px">Код действует ограниченное время. '
        "Если вы не регистрировались, просто проигнорируйте это письмо.</p>"
        "</div>"
    )

    return RenderedEmail(subject=subject, text=text, html=html)


def render_password_reset_email(*, full_name: str, code: str, product_name: str) -> RenderedEmail:
    """Build the "reset your password" message."""
    subject = f"Код для сброса пароля на {product_name}"

    text = (
        f"Здравствуйте, {full_name}!\n\n"
        f"Вы запросили сброс пароля на {product_name}. Код для смены пароля:\n"
        f"{code}\n\n"
        "Введите его на сайте. Код действует ограниченное время. "
        "Если вы не запрашивали сброс, просто проигнорируйте это письмо, пароль останется прежним.\n"
    )

    safe_name = escape(full_name)
    safe_product = escape(product_name)
    html = (
        '<div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;'
        'color:#18231D;line-height:1.5">'
        f"<p>Здравствуйте, {safe_name}!</p>"
        f"<p>Вы запросили сброс пароля на {safe_product}. Введите этот код на сайте, "
        "чтобы задать новый пароль.</p>"
        f"{_code_block_html(code)}"
        '<p style="color:#5b665f;font-size:14px">Код действует ограниченное время. '
        "Если вы не запрашивали сброс, просто проигнорируйте это письмо.</p>"
        "</div>"
    )

    return RenderedEmail(subject=subject, text=text, html=html)
