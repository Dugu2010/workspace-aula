"""The proxy-header middleware keeps generated URLs on the public origin."""

from starlette.applications import Starlette
from starlette.requests import Request
from starlette.responses import JSONResponse
from starlette.routing import Route
from starlette.testclient import TestClient

from app.middleware.proxy_headers import ForwardedHeadersMiddleware


def _build_app() -> Starlette:
    async def echo(request: Request) -> JSONResponse:
        return JSONResponse(
            {"url": str(request.url), "host": request.headers.get("host")}
        )

    app = Starlette(routes=[Route("/echo", echo)])
    app.add_middleware(ForwardedHeadersMiddleware)
    return app


def _get(headers: dict[str, str] | None = None) -> dict[str, str]:
    client = TestClient(_build_app(), base_url="http://127.0.0.1:8010")
    return client.get("/echo", headers=headers or {}).json()


def test_forwarded_host_and_proto_replace_the_upstream_origin():
    payload = _get(
        {"X-Forwarded-Host": "dsir.example.com", "X-Forwarded-Proto": "https"}
    )

    assert payload["host"] == "dsir.example.com"
    assert payload["url"] == "https://dsir.example.com/echo"


def test_first_hop_of_a_forwarded_host_list_is_used():
    payload = _get({"X-Forwarded-Host": "dsir.example.com, internal:3000"})

    assert payload["host"] == "dsir.example.com"


def test_request_is_untouched_without_forwarded_headers():
    payload = _get()

    assert payload["host"] == "127.0.0.1:8010"
    assert payload["url"] == "http://127.0.0.1:8010/echo"


def test_invalid_proto_is_ignored():
    payload = _get({"X-Forwarded-Proto": "gopher", "X-Forwarded-Host": "x.test"})

    assert payload["host"] == "x.test"
    assert payload["url"] == "http://x.test/echo"
