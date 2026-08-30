import httpx
import pytest


@pytest.mark.asyncio
async def test_health_with_real_db(client: httpx.AsyncClient, test_secret: str) -> None:
    response = await client.get("/health", headers={"Authorization": f"Bearer {test_secret}"})
    assert response.status_code == 200

    data = response.json()
    assert data["db_connected"] is True
    assert data["wal_mode"] is True
    assert data["migration_version"] is not None


@pytest.mark.asyncio
async def test_health_unreachable_db(client: httpx.AsyncClient, test_secret: str) -> None:
    # Intentionally corrupt the engine url in the app state
    from ausbildung_automator.db.engine import create_async_engine
    client._transport.app._app.state.engine = create_async_engine("/non/existent/dir/db.sqlite")

    response = await client.get("/health", headers={"Authorization": f"Bearer {test_secret}"})
    assert response.status_code == 503
    assert "Database unreachable" in response.json()["detail"]


@pytest.mark.asyncio
async def test_health_no_auth_header(client: httpx.AsyncClient) -> None:
    """GET /health without Authorization header returns 401."""
    response = await client.get("/health")

    assert response.status_code == 401
    assert response.json() == {"detail": "Unauthorized"}


@pytest.mark.asyncio
async def test_health_wrong_secret(client: httpx.AsyncClient) -> None:
    """GET /health with an invalid secret returns 401."""
    response = await client.get(
        "/health",
        headers={"Authorization": "Bearer wrong-secret-value"},
    )

    assert response.status_code == 401
    assert response.json() == {"detail": "Unauthorized"}


@pytest.mark.asyncio
async def test_auth_rejects_other_endpoints(client: httpx.AsyncClient) -> None:
    """Shared-secret middleware applies to ALL routes, not just /health.

    We hit a non-existent path — the middleware should reject before
    routing even happens, so we get 401, not 404.
    """
    response = await client.get("/some/other/endpoint")

    assert response.status_code == 401
    assert response.json() == {"detail": "Unauthorized"}
