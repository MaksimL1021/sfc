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


def render_verification_email(
    *, full_name: str, verify_url: str, product_name: str
) -> RenderedEmail:
    """Build the "confirm your email" message for registration or email change."""
    subject = f"Подтвердите почту на {product_name}"

    text = (
        f"Здравствуйте, {full_name}!\n\n"
        f"Чтобы подтвердить почту на {product_name}, перейдите по ссылке:\n"
        f"{verify_url}\n\n"
        "Ссылка действует ограниченное время. "
        "Если вы не регистрировались, просто проигнорируйте это письмо.\n"
    )

    safe_name = escape(full_name)
    safe_url = escape(verify_url, quote=True)
    safe_product = escape(product_name)
    html = (
        '<div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;'
        'color:#18231D;line-height:1.5">'
        f"<p>Здравствуйте, {safe_name}!</p>"
        f"<p>Чтобы подтвердить почту на {safe_product}, нажмите на кнопку ниже.</p>"
        f'<p style="margin:28px 0">'
        f'<a href="{safe_url}" '
        'style="display:inline-block;background:#2F5A43;color:#fff;text-decoration:none;'
        'padding:12px 24px;border-radius:50px;font-weight:600">Подтвердить почту</a>'
        "</p>"
        '<p style="color:#5b665f;font-size:14px">Если кнопка не работает, '
        f'скопируйте ссылку:<br><a href="{safe_url}">{safe_url}</a></p>'
        '<p style="color:#5b665f;font-size:14px">Ссылка действует ограниченное время. '
        "Если вы не регистрировались, просто проигнорируйте это письмо.</p>"
        "</div>"
    )

    return RenderedEmail(subject=subject, text=text, html=html)


def render_password_reset_email(
    *, full_name: str, reset_url: str, product_name: str
) -> RenderedEmail:
    """Build the "reset your password" message."""
    subject = f"Сброс пароля на {product_name}"

    text = (
        f"Здравствуйте, {full_name}!\n\n"
        f"Вы запросили сброс пароля на {product_name}. Чтобы задать новый пароль, "
        f"перейдите по ссылке:\n"
        f"{reset_url}\n\n"
        "Ссылка действует ограниченное время. "
        "Если вы не запрашивали сброс, просто проигнорируйте это письмо, пароль останется прежним.\n"
    )

    safe_name = escape(full_name)
    safe_url = escape(reset_url, quote=True)
    safe_product = escape(product_name)
    html = (
        '<div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;'
        'color:#18231D;line-height:1.5">'
        f"<p>Здравствуйте, {safe_name}!</p>"
        f"<p>Вы запросили сброс пароля на {safe_product}. Нажмите на кнопку ниже, "
        "чтобы задать новый пароль.</p>"
        f'<p style="margin:28px 0">'
        f'<a href="{safe_url}" '
        'style="display:inline-block;background:#2F5A43;color:#fff;text-decoration:none;'
        'padding:12px 24px;border-radius:50px;font-weight:600">Задать новый пароль</a>'
        "</p>"
        '<p style="color:#5b665f;font-size:14px">Если кнопка не работает, '
        f'скопируйте ссылку:<br><a href="{safe_url}">{safe_url}</a></p>'
        '<p style="color:#5b665f;font-size:14px">Ссылка действует ограниченное время. '
        "Если вы не запрашивали сброс, просто проигнорируйте это письмо.</p>"
        "</div>"
    )

    return RenderedEmail(subject=subject, text=text, html=html)
