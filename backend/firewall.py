import ipaddress
import json
import math
import os
import threading
import time
from collections import OrderedDict, deque
from collections.abc import Awaitable, Callable
from typing import Any

ASGIMessage = dict[str, Any]
ASGIReceive = Callable[[], Awaitable[ASGIMessage]]
ASGISend = Callable[[ASGIMessage], Awaitable[None]]


class SecurityHeadersMiddleware:
    def __init__(self, app: Callable[..., Awaitable[None]]) -> None:
        self.app = app

    async def __call__(
        self, scope: dict[str, Any], receive: ASGIReceive, send: ASGISend
    ) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        async def send_with_security_headers(message: ASGIMessage) -> None:
            if message["type"] == "http.response.start":
                response_headers = list(message.get("headers", []))
                response_headers.extend(
                    [
                        (b"x-content-type-options", b"nosniff"),
                        (b"x-frame-options", b"DENY"),
                        (b"referrer-policy", b"strict-origin-when-cross-origin"),
                        (b"permissions-policy", b"camera=(), microphone=(), geolocation=()"),
                        (b"cache-control", b"no-store"),
                    ]
                )
                message["headers"] = response_headers
            await send(message)

        await self.app(scope, receive, send_with_security_headers)


class ApiFirewallMiddleware:
    def __init__(
        self,
        app: Callable[..., Awaitable[None]],
        max_requests: int = 60,
        window_seconds: int = 60,
        max_body_bytes: int = 1024 * 1024,
    ) -> None:
        self.app = app
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self.max_body_bytes = max_body_bytes
        self._requests: OrderedDict[str, deque[float]] = OrderedDict()
        self._requests_lock = threading.Lock()
        configured_proxies = os.environ.get("BIOSEQ_TRUSTED_PROXY_IPS", "")
        self._trusted_proxy_ips = {
            str(ipaddress.ip_address(value.strip()))
            for value in configured_proxies.split(",")
            if value.strip()
        }

    async def __call__(
        self, scope: dict[str, Any], receive: ASGIReceive, send: ASGISend
    ) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        headers = dict(scope.get("headers", []))
        path = scope.get("path", "")
        method = scope.get("method", "")

        if method in {"GET", "POST"} and self._is_protected_path(path):
            retry_after = self._consume_request(self._client_ip(scope, headers))
            if retry_after is not None:
                await self._reject(
                    send,
                    429,
                    "Too many requests. Please retry later.",
                    [(b"retry-after", str(retry_after).encode("ascii"))],
                )
                return

        if method == "POST" and path in {"/analyze", "/analyze-fasta"}:
            content_length = headers.get(b"content-length")
            if content_length is not None:
                try:
                    declared_size = int(content_length)
                except ValueError:
                    await self._reject(
                        send, 400, "Invalid Content-Length header."
                    )
                    return
                if declared_size < 0:
                    await self._reject(
                        send, 400, "Invalid Content-Length header."
                    )
                    return
                if declared_size > self.max_body_bytes:
                    await self._reject(
                        send, 413, "Request body exceeds the upload limit."
                    )
                    return

            body_chunks: list[bytes] = []
            total_size = 0
            while True:
                message = await receive()
                if message["type"] == "http.disconnect":
                    return
                chunk = message.get("body", b"")
                total_size += len(chunk)
                if total_size > self.max_body_bytes:
                    await self._reject(
                        send, 413, "Request body exceeds the upload limit."
                    )
                    return
                body_chunks.append(chunk)
                if not message.get("more_body", False):
                    break

            request_body = b"".join(body_chunks)
            original_receive = receive
            body_sent = False

            async def replay_body() -> ASGIMessage:
                nonlocal body_sent
                if not body_sent:
                    body_sent = True
                    return {"type": "http.request", "body": request_body, "more_body": False}
                return await original_receive()

            receive = replay_body

        await self.app(scope, receive, send)

    @staticmethod
    def _is_protected_path(path: str) -> bool:
        return path in {"/analyze", "/analyze-fasta", "/history"} or path.startswith(
            "/history/"
        )

    def _client_ip(self, scope: dict[str, Any], headers: dict[bytes, bytes]) -> str:
        client = scope.get("client")
        peer_ip = str(client[0]) if client else "unknown"
        if peer_ip not in self._trusted_proxy_ips:
            return peer_ip

        real_ip = headers.get(b"x-real-ip", b"").decode("ascii", errors="ignore").strip()
        try:
            return str(ipaddress.ip_address(real_ip))
        except ValueError:
            return peer_ip

    def _consume_request(self, client_ip: str) -> int | None:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._requests_lock:
            requests = self._requests.setdefault(client_ip, deque())
            self._requests.move_to_end(client_ip)
            while requests and requests[0] <= cutoff:
                requests.popleft()
            if len(requests) >= self.max_requests:
                return max(1, math.ceil(requests[0] + self.window_seconds - now))
            requests.append(now)
            while len(self._requests) > 10_000:
                self._requests.popitem(last=False)
        return None

    @staticmethod
    async def _reject(
        send: ASGISend,
        status_code: int,
        detail: str,
        headers: list[tuple[bytes, bytes]] | None = None,
    ) -> None:
        body = json.dumps({"detail": detail}).encode("utf-8")
        response_headers = [
            (b"content-type", b"application/json"),
            (b"content-length", str(len(body)).encode("ascii")),
        ]
        if headers:
            response_headers.extend(headers)
        await send(
            {
                "type": "http.response.start",
                "status": status_code,
                "headers": response_headers,
            }
        )
        await send({"type": "http.response.body", "body": body})
