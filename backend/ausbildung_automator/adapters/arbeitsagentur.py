import asyncio
import json
from collections.abc import AsyncGenerator
from datetime import UTC, datetime

from curl_cffi.requests import AsyncSession

from ausbildung_automator.adapters.base import (
    NormalizedOpportunity,
    ScrapeQuery,
    ScraperAdapter,
    ScrapeResult,
    SourceHealth,
    SourceHealthError,
    SourceHealthOk,
    SourceHealthTimeout,
)

ANGEBOTSART_AUSBILDUNG = 4
MAX_RESULTS_PER_SCRAPE = 500
PAGE_SIZE = 100
MAX_RETRIES = 3
BACKOFF_BASE = 2.0
GOOD_CITIZEN_DELAY = 0.3


def construct_source_url(referenznummer: str) -> str:
    """Pure function to build dedup URL."""
    return f"https://www.arbeitsagentur.de/jobsuche/suche?angebotsart=4&referenznummer={referenznummer}"


def normalize_opportunity(raw: dict) -> NormalizedOpportunity:
    """Pure function mapping API payload to domain schema."""
    ref = raw.get("referenznummer", "")

    stellenlokationen = raw.get("stellenlokationen", [])
    ort = "Unbekannt"
    plz = None
    if stellenlokationen and isinstance(stellenlokationen, list):
        adresse = stellenlokationen[0].get("adresse", {})
        ort = adresse.get("ort", "Unbekannt")
        plz = adresse.get("plz")

    return NormalizedOpportunity(
        title=raw.get("stellenangebotsTitel", "Unbekannt"),
        company_name=raw.get("firma", "Unbekannt"),
        city=ort,
        zip=plz,
        salary_min=raw.get("gehaltsspanneVon"),
        salary_max=raw.get("gehaltsspanneBis"),
        contract_duration=raw.get("vertragsdauer"),
        source_url=construct_source_url(ref),
        raw_payload=json.dumps(raw),
        last_seen_at=datetime.now(UTC),
    )


class ArbeitsagenturAdapter(ScraperAdapter):
    def __init__(self, api_key: str = "jobboerse-jobsuche"):
        self.api_key = api_key
        self.base_url = "https://rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v6/jobs"

    async def _fetch_page(self, session: AsyncSession, query: ScrapeQuery, page: int) -> dict:
        params = {
            "was": query.job_title,
            "wo": query.city,
            "umkreis": query.radius_km,
            "angebotsart": ANGEBOTSART_AUSBILDUNG,
            "page": page,
            "size": PAGE_SIZE,
        }
        headers = {"X-API-Key": self.api_key}

        for attempt in range(1, MAX_RETRIES + 1):
            resp = await session.get(self.base_url, params=params, headers=headers, timeout=10.0)
            if resp.status_code == 503 and attempt < MAX_RETRIES:
                await asyncio.sleep(BACKOFF_BASE ** attempt)
                continue
            resp.raise_for_status()
            return resp.json()

    async def _stream_opportunities(
        self, session: AsyncSession, query: ScrapeQuery
    ) -> AsyncGenerator[NormalizedOpportunity]:
        for page in range(1, (MAX_RESULTS_PER_SCRAPE // PAGE_SIZE) + 1):
            if page > 1:
                await asyncio.sleep(GOOD_CITIZEN_DELAY)
            data = await self._fetch_page(session, query, page)
            ergebnisliste = data.get("ergebnisliste", [])

            if not ergebnisliste:
                break

            for raw in ergebnisliste:
                yield normalize_opportunity(raw)

    async def scrape(self, query: ScrapeQuery) -> ScrapeResult:
        opportunities = []
        errors = []

        try:
            async with AsyncSession(impersonate="chrome") as session:
                async for opp in self._stream_opportunities(session, query):
                    opportunities.append(opp)
        except Exception as e:
            errors.append(str(e))

        return ScrapeResult(opportunities=opportunities, errors=errors)

    async def health(self) -> SourceHealth:
        try:
            async with AsyncSession(impersonate="chrome") as session:
                resp = await session.get(
                    self.base_url,
                    params={"angebotsart": ANGEBOTSART_AUSBILDUNG, "size": 1},
                    headers={"X-API-Key": self.api_key},
                    timeout=5.0,
                )
                resp.raise_for_status()
                return SourceHealthOk()
        except TimeoutError:
            return SourceHealthTimeout()
        except Exception as e:
            return SourceHealthError(error_message=str(e))
