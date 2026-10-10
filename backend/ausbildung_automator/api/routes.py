from __future__ import annotations

import uuid

from fastapi import APIRouter, BackgroundTasks, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy import text


class HealthReport(BaseModel, frozen=True):
    """Health check response shape.

    Stub values now — ticket 02 replaces with real DB state
    without changing this contract.
    """

    db_connected: bool
    wal_mode: bool
    migration_version: str | None


class SourceResponse(BaseModel, frozen=True):
    id: str
    name: str
    health_status: str
    last_check: str | None


router = APIRouter()


@router.get("/health")
async def health(request: Request) -> HealthReport:
    engine = request.app.state.engine
    try:
        async with engine.connect() as conn:
            # Check connection
            await conn.execute(text("SELECT 1"))

            # Check WAL mode
            wal_result = await conn.execute(text("PRAGMA journal_mode"))
            wal_mode = wal_result.scalar() == "wal"

            # Check migration version
            migration_result = await conn.execute(text("SELECT version_num FROM alembic_version"))
            migration_version = migration_result.scalar()

            return HealthReport(
                db_connected=True,
                wal_mode=wal_mode,
                migration_version=migration_version,
            )
    except Exception as e:
        raise HTTPException(
            status_code=503,
            detail=f"Database unreachable: {e}",
        ) from e


@router.get("/sources")
async def get_sources(request: Request) -> list[SourceResponse]:
    engine = request.app.state.engine
    try:
        async with engine.connect() as conn:
            result = await conn.execute(
                text("SELECT id, name, health_status, last_check FROM sources")
            )
            sources = []
            for row in result:
                sources.append(
                    SourceResponse(
                        id=row.id,
                        name=row.name,
                        health_status=row.health_status,
                        last_check=row.last_check,
                    )
                )
            return sources
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch sources: {e}",
        ) from e


class ScrapeRequest(BaseModel, frozen=True):
    job_title: str
    city: str
    radius_km: int = 25


class ScrapeTriggerResponse(BaseModel, frozen=True):
    scrape_job_id: str


class ScrapeStatusResponse(BaseModel, frozen=True):
    status: str
    items_found: int | None
    error_message: str | None


@router.post("/scrape", status_code=202)
async def trigger_scrape(
    request: Request, payload: ScrapeRequest, background_tasks: BackgroundTasks
) -> ScrapeTriggerResponse:
    job_id = str(uuid.uuid4())
    engine = request.app.state.engine

    async with engine.begin() as conn:
        await conn.execute(
            text(
                """
                INSERT INTO scrape_jobs (id, source_id, query, status, started_at)
                VALUES (:id, 'arbeitsagentur', :query, 'running', CURRENT_TIMESTAMP)
            """
            ),
            {"id": job_id, "query": payload.model_dump_json()},
        )

    from ausbildung_automator.adapters.base import ScrapeQuery
    from ausbildung_automator.core.scraper_service import run_scrape

    query = ScrapeQuery(
        job_title=payload.job_title,
        city=payload.city,
        radius_km=payload.radius_km,
    )

    background_tasks.add_task(run_scrape, job_id, query, engine)

    return ScrapeTriggerResponse(scrape_job_id=job_id)


@router.get("/scrape/{scrape_job_id}")
async def get_scrape_status(request: Request, scrape_job_id: str) -> ScrapeStatusResponse:
    engine = request.app.state.engine
    async with engine.connect() as conn:
        result = await conn.execute(
            text("SELECT status, result_count, error_message FROM scrape_jobs WHERE id = :id"),
            {"id": scrape_job_id},
        )
        row = result.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Scrape job not found")

        return ScrapeStatusResponse(
            status=row.status,
            items_found=row.result_count,
            error_message=row.error_message,
        )


class OpportunityResponse(BaseModel, frozen=True):
    id: str
    title: str
    company: str
    city: str
    salary_formatted: str
    salary_amount: int
    posted_date: str | None
    start_date: str | None
    match_score: int
    source: str
    source_label: str
    tags: list[str]
    description: str
    requirements: list[str]
    source_url: str


@router.get("/opportunities")
async def get_opportunities(request: Request) -> list[OpportunityResponse]:
    engine = request.app.state.engine
    try:
        async with engine.connect() as conn:
            result = await conn.execute(
                text(
                    """
                    SELECT
                        o.id, o.title, o.company_name, o.city, o.salary_min, o.salary_max,
                        o.scraped_at, o.source_id, s.name as source_label, o.source_url
                    FROM opportunities o
                    JOIN sources s ON o.source_id = s.id
                    ORDER BY o.scraped_at DESC
                    """
                )
            )

            opportunities = []
            for row in result:
                s_min = row.salary_min
                s_max = row.salary_max
                salary_amount = s_max or s_min or 0

                if s_min and s_max and s_min != s_max:
                    s_min_str = f"{s_min:,.0f}".replace(",", ".")
                    s_max_str = f"{s_max:,.0f}".replace(",", ".")
                    salary_fmt = f"{s_min_str} € - {s_max_str} € / Mt."
                elif s_min or s_max:
                    val = s_max or s_min
                    val_str = f"{val:,.0f}".replace(",", ".")
                    salary_fmt = f"{val_str} € / Mt."
                else:
                    salary_fmt = "Keine Angabe"

                posted_date = str(row.scraped_at)[:10] if row.scraped_at else None

                opportunities.append(
                    OpportunityResponse(
                        id=row.id,
                        title=row.title,
                        company=row.company_name,
                        city=row.city,
                        salary_formatted=salary_fmt,
                        salary_amount=salary_amount,
                        posted_date=posted_date,
                        start_date=None,
                        match_score=0,
                        source=row.source_id,
                        source_label=row.source_label,
                        tags=[],
                        description="",
                        requirements=[],
                        source_url=row.source_url,
                    )
                )
            return opportunities
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Failed to fetch opportunities: {e}"
        ) from e
