from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import datetime
from enum import Enum


class SourceHealthStatus(Enum):
    OK = "ok"
    TIMEOUT = "timeout"
    ERROR = "error"


@dataclass(frozen=True, slots=True)
class SourceHealthOk:
    kind: SourceHealthStatus = SourceHealthStatus.OK


@dataclass(frozen=True, slots=True)
class SourceHealthTimeout:
    kind: SourceHealthStatus = SourceHealthStatus.TIMEOUT


@dataclass(frozen=True, slots=True)
class SourceHealthError:
    error_message: str
    kind: SourceHealthStatus = SourceHealthStatus.ERROR


SourceHealth = SourceHealthOk | SourceHealthTimeout | SourceHealthError


@dataclass(frozen=True, slots=True)
class ScrapeQuery:
    job_title: str
    city: str
    radius_km: int = 25


@dataclass(frozen=True, slots=True)
class NormalizedOpportunity:
    title: str
    company_name: str
    city: str
    zip: str | None
    salary_min: int | None
    salary_max: int | None
    contract_duration: str | None
    source_url: str
    raw_payload: str
    last_seen_at: datetime | None


@dataclass(frozen=True, slots=True)
class ScrapeResult:
    opportunities: list[NormalizedOpportunity]
    errors: list[str]


class ScraperAdapter(ABC):
    @abstractmethod
    async def scrape(self, query: ScrapeQuery) -> ScrapeResult:
        """Scrape the source for opportunities matching the query."""
        pass

    @abstractmethod
    async def health(self) -> SourceHealth:
        """Check the health of the source."""
        pass
