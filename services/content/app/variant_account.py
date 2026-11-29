"""Use the worker's own KompEGE profile for read-only archive imports."""

import argparse
import os
from pathlib import Path

from playwright.async_api import Error as BrowserError
from playwright.async_api import TimeoutError as BrowserTimeout
from playwright.async_api import async_playwright

HOME_URL = "https://kompege.ru/"


class LoginRequired(RuntimeError):
    pass


async def open_profile(browser, profile, *, headed=False):
    profile.mkdir(mode=0o700, parents=True, exist_ok=True)
    return await browser.chromium.launch_persistent_context(
        str(profile),
        headless=not headed,
        channel="chromium",
        accept_downloads=False,
    )


async def logged_in(page):
    await page.goto(HOME_URL, wait_until="domcontentloaded")
    avatar = page.get_by_alt_text("avatar", exact=True)
    try:
        await avatar.click(timeout=6000)
        await page.get_by_role("link", name="Личный кабинет").wait_for(timeout=4000)
        return await page.get_by_text("Выйти", exact=True).is_visible()
    except BrowserTimeout:
        return False


async def read_conditions(profile, kim):
    async with async_playwright() as browser:
        try:
            context = await open_profile(browser, profile)
        except BrowserError as exc:
            if "ProcessSingleton" in str(exc) or "profile is already in use" in str(exc):
                raise LoginRequired("Закройте окно входа импортёра") from exc
            raise
        try:
            page = await context.new_page()
            if not await logged_in(page):
                raise LoginRequired("Требуется вход в профиль импортёра")
            # Observe the first-party material delivered during normal navigation.
            endpoint = f"{HOME_URL}api/v1/variant/kim/{kim}"
            async with page.expect_response(lambda r: r.url == endpoint and r.ok) as captured:
                await page.goto(f"{HOME_URL}variant?kim={kim}", wait_until="domcontentloaded")
            payload = await (await captured.value).json()
            if str(payload.get("kim")) != str(kim) or payload.get("oneAttempt"):
                raise ValueError("КИМ недоступен для повторяемого чтения")
            await page.get_by_text(f"КИМ № {kim}", exact=True).wait_for(timeout=10000)
            await page.get_by_text("Завершить экзамен досрочно", exact=True).wait_for(timeout=10000)
            fields = ("number", "taskId", "text", "files", "table")
            return {
                "kim": kim,
                "description": payload.get("description"),
                "authRequired": True,
                "tasks": [{key: task.get(key) for key in fields} for task in payload["tasks"]],
            }
        finally:
            await context.close()


async def login(profile):
    async with async_playwright() as browser:
        context = await open_profile(browser, profile, headed=True)
        page = context.pages[0] if context.pages else await context.new_page()
        await page.goto(HOME_URL, wait_until="domcontentloaded")
        # Closing this dedicated window flushes the profile for the next headless run.
        await context.wait_for_event("close", timeout=0)


if __name__ == "__main__":
    import asyncio

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("profile", type=Path)
    args = parser.parse_args()
    os.umask(0o077)
    asyncio.run(login(args.profile))
