import json
import uuid

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncEngine

from ausbildung_automator.adapters.arbeitsagentur import ArbeitsagenturAdapter
from ausbildung_automator.adapters.base import ScrapeQuery


async def run_scrape(job_id: str, query: ScrapeQuery, engine: AsyncEngine) -> None:
    """Background coroutine to execute the scrape and persist results."""
    adapter = ArbeitsagenturAdapter()

    # 1. Run the adapter
    result = await adapter.scrape(query)

    # 2. Persist results
    async with engine.begin() as conn:
        if result.errors:
            status = "failed"
            error_msg = "; ".join(result.errors)

            # update job
            await conn.execute(
                text("""
                    UPDATE scrape_jobs
                    SET status = :status, error_message = :err, completed_at = CURRENT_TIMESTAMP
                    WHERE id = :id
                """),
                {"status": status, "err": error_msg, "id": job_id}
            )
            # log audit event
            await conn.execute(
                text("""
                    INSERT INTO audit_events
                        (id, event_type, entity_type, entity_id, actor, metadata)
                    VALUES
                        (:eid, 'scrape_failed', 'source', 'arbeitsagentur', 'system', :meta)
                """),
                {
                    "eid": str(uuid.uuid4()),
                    "meta": json.dumps({"job_id": job_id, "errors": result.errors})
                }
            )
            return

        # success branch
        for opp in result.opportunities:
            # upsert opportunity
            await conn.execute(
                text("""
                    INSERT INTO opportunities (
                        id, source_id, source_url, title, raw_payload,
                        company_name, city, zip, salary_min, salary_max,
                        contract_duration, last_seen_at
                    ) VALUES (
                        :id, 'arbeitsagentur', :url, :title, :raw,
                        :company, :city, :zip, :smin, :smax, :duration, :last_seen
                    )
                    ON CONFLICT(source_url) DO UPDATE SET
                        title=excluded.title,
                        raw_payload=excluded.raw_payload,
                        company_name=excluded.company_name,
                        city=excluded.city,
                        zip=excluded.zip,
                        salary_min=excluded.salary_min,
                        salary_max=excluded.salary_max,
                        contract_duration=excluded.contract_duration,
                        last_seen_at=excluded.last_seen_at
                """),
                {
                    "id": str(uuid.uuid4()),
                    "url": opp.source_url,
                    "title": opp.title,
                    "raw": opp.raw_payload,
                    "company": opp.company_name,
                    "city": opp.city,
                    "zip": opp.zip,
                    "smin": opp.salary_min,
                    "smax": opp.salary_max,
                    "duration": opp.contract_duration,
                    "last_seen": (
                        opp.last_seen_at.strftime("%Y-%m-%d %H:%M:%S")
                        if opp.last_seen_at
                        else None
                    )
                }
            )

        # update job
        await conn.execute(
            text("""
                UPDATE scrape_jobs
                SET status = 'completed', result_count = :count, completed_at = CURRENT_TIMESTAMP
                WHERE id = :id
            """),
            {"count": len(result.opportunities), "id": job_id}
        )

        # audit event
        await conn.execute(
            text("""
                INSERT INTO audit_events (id, event_type, entity_type, entity_id, actor, metadata)
                VALUES (:eid, 'scrape_completed', 'source', 'arbeitsagentur', 'system', :meta)
            """),
            {
                "eid": str(uuid.uuid4()),
                "meta": json.dumps({"job_id": job_id, "found": len(result.opportunities)})
            }
        )
