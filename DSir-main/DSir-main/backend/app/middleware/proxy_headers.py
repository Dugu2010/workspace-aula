"""Keep generated URLs on the public origin when running behind a proxy.

A reverse proxy forwards requests to the API with its own upstream ``Host``
header (e.g. ``127.0.0.1:8010``). FastAPI embeds that host in absolute URLs it
generates — most visibly the trailing-slash redirect — so a browser following
the redirect is sent to an address it cannot reach. That breaks the app when it
is served behind Next.js rewrites, Cloudflare Tunnel or any other proxy.

Honouring ``X-Forwarded-Host`` / ``X-Forwarded-Proto`` keeps those URLs on the
public origin. The values only shape the request's base URL; they never grant
access, so a spoofed header can at most alter the origin used in generated
links.
"""

from __future__ import annotations

from starlette.types import ASGIApp, Receive, Scope, Send

_HOST_HEADER = b"host"
_FORWARDED_HOST = b"x-forwarded-host"
_FORWARDED_PROTO = b"x-forwarded-proto"


class ForwardedHeadersMiddleware:
    """ASGI middleware: adopt proxy-supplied host and scheme."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] in ("http", "websocket"):
            self._apply(scope)
        await self.app(scope, receive, send)

    @staticmethod
    def _apply(scope: Scope) -> None:
        headers = scope.get("headers") or []
        forwarded: dict[bytes, bytes] = {}
        for key, value in headers:
            forwarded.setdefault(key.lower(), value)

        proto = forwarded.get(_FORWARDED_PROTO, b"").strip().lower()
        if proto in (b"http", b"https"):
            scope["scheme"] = proto.decode()

        raw_host = forwarded.get(_FORWARDED_HOST, b"").decode("latin-1")
        # Proxies may append a hop list ("public.example, internal:3000").
        host = raw_host.split(",")[0].strip()
        if not host:
            return

        scope["headers"] = [
            (key, value) for key, value in headers if key.lower() != _HOST_HEADER
        ] + [(_HOST_HEADER, host.encode("latin-1"))]


class RelativeRedirectMiddleware:
    """Keep internal redirects relative so any proxy can serve them.

    FastAPI answers a missing trailing slash with a 308 whose Location is an
    absolute URL built from the request host. Behind Next.js rewrites that host
    is the upstream loopback address, which the browser cannot follow. A
    relative Location resolves against the public origin the browser is on and
    is correct for every proxy configuration.
    """

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        async def send_wrapper(message):
            if message.get("type") == "http.response.start":
                headers = list(message.get("headers") or [])
                rewritten = []
                for key, value in headers:
                    if key.lower() == b"location":
                        value = _relative_location(value)
                    rewritten.append((key, value))
                message = {**message, "headers": rewritten}
            await send(message)

        await self.app(scope, receive, send_wrapper)


_INTERNAL_HOSTS = (b"127.0.0.1", b"localhost", b"0.0.0.0", b"[::1]", b"::1")


def _relative_location(value: bytes) -> bytes:
    text = value.decode("latin-1")
    if not text.startswith(("http://", "https://")):
        return value
    try:
        scheme, rest = text.split("://", 1)
        authority, _, path = rest.partition("/")
    except ValueError:
        return value
    host = authority.rsplit(":", 1)[0].lower()
    if host in {entry.decode() for entry in _INTERNAL_HOSTS} or ":" not in authority and "." not in host:
        return ("/" + path).encode("latin-1")
    return value
