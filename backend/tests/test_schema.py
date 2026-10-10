import pytest
from sqlalchemy import inspect, text
from sqlalchemy.exc import IntegrityError

pytestmark = pytest.mark.asyncio


async def test_all_15_tables_exist(db_engine):
    async with db_engine.begin() as conn:
        def get_tables(connection):
            return inspect(connection).get_table_names()

        tables = await conn.run_sync(get_tables)

    expected_tables = {
        "users", "sources", "opportunities", "scrape_jobs",
        "criteria_profiles", "match_evaluations", "applications",
        "cover_letters", "correspondence", "document_versions",
        "status_history", "audit_events", "ai_usage",
        "subscriptions", "usage_limits", "alembic_version"
    }
    assert set(tables) == expected_tables


async def _assert_columns(db_engine, table_name: str, expected_columns: set[str]):
    async with db_engine.begin() as conn:
        def get_columns(connection):
            return [col["name"] for col in inspect(connection).get_columns(table_name)]

        columns = await conn.run_sync(get_columns)
        assert set(columns) == expected_columns


async def test_users_columns(db_engine):
    await _assert_columns(db_engine, "users", {"id", "email", "created_at"})

async def test_sources_columns(db_engine):
    await _assert_columns(db_engine, "sources", {"id", "name", "health_status", "last_check"})

async def test_opportunities_columns(db_engine):
    await _assert_columns(db_engine, "opportunities", {
        "id", "source_id", "title", "company_name", "city",
        "zip", "salary_min", "salary_max", "contract_duration",
        "source_url", "raw_payload", "scraped_at", "last_seen_at"
    })

async def test_scrape_jobs_columns(db_engine):
    await _assert_columns(db_engine, "scrape_jobs", {
        "id", "source_id", "query", "status", "started_at",
        "completed_at", "result_count", "error_message"
    })

async def test_criteria_profiles_columns(db_engine):
    await _assert_columns(db_engine, "criteria_profiles", {
        "id", "name", "is_active", "hard_filters", "soft_weights", "created_at"
    })

async def test_match_evaluations_columns(db_engine):
    await _assert_columns(db_engine, "match_evaluations", {
        "id", "opportunity_id", "criteria_profile_id", "rule_score",
        "rule_details", "model_score", "model_explanation",
        "user_override", "user_notes", "final_score", "scored_at"
    })

async def test_applications_columns(db_engine):
    await _assert_columns(db_engine, "applications", {
        "id", "opportunity_id", "current_status", "date_applied", "created_at"
    })

async def test_cover_letters_columns(db_engine):
    await _assert_columns(db_engine, "cover_letters", {
        "id", "application_id", "draft_status", "created_at"
    })

async def test_correspondence_columns(db_engine):
    await _assert_columns(db_engine, "correspondence", {
        "id", "application_id", "correspondence_type", "draft_status", "created_at"
    })

async def test_document_versions_columns(db_engine):
    await _assert_columns(db_engine, "document_versions", {
        "id", "entity_type", "entity_id", "version_number", "content",
        "was_edited", "edit_distance", "generated_by_provider",
        "generated_by_model", "created_at"
    })

async def test_status_history_columns(db_engine):
    await _assert_columns(db_engine, "status_history", {
        "id", "application_id", "status", "changed_by", "source_email_id",
        "changed_at", "notes"
    })

async def test_audit_events_columns(db_engine):
    await _assert_columns(db_engine, "audit_events", {
        "id", "event_type", "entity_type", "entity_id", "metadata",
        "actor", "created_at"
    })

async def test_ai_usage_columns(db_engine):
    await _assert_columns(db_engine, "ai_usage", {
        "id", "entity_type", "entity_id", "provider", "model",
        "was_fallback", "prompt_tokens", "completion_tokens", "cost_usd", "created_at"
    })

async def test_subscriptions_columns(db_engine):
    await _assert_columns(db_engine, "subscriptions", {
        "id", "user_id", "tier", "started_at", "expires_at", "is_active"
    })

async def test_usage_limits_columns(db_engine):
    await _assert_columns(db_engine, "usage_limits", {
        "id", "subscription_id", "limit_type", "max_value", "current_value",
        "period_start", "period_end"
    })


async def test_audit_events_insert_succeeds(db_session):
    await db_session.execute(text(
        "INSERT INTO audit_events (id, event_type, entity_type, entity_id, actor, metadata) "
        "VALUES ('id1', 'CREATE', 'user', 'user1', 'system', '{}')"
    ))
    await db_session.commit()

    result = await db_session.execute(text("SELECT id FROM audit_events WHERE id = 'id1'"))
    assert result.scalar() == "id1"


async def test_audit_events_update_blocked(db_session):
    await db_session.execute(text(
        "INSERT INTO audit_events (id, event_type, entity_type, entity_id, actor, metadata) "
        "VALUES ('id2', 'CREATE', 'user', 'user1', 'system', '{}')"
    ))
    await db_session.commit()

    with pytest.raises(IntegrityError, match="audit_events is append-only: UPDATE not permitted"):
        await db_session.execute(text("UPDATE audit_events SET actor = 'hacker' WHERE id = 'id2'"))
        await db_session.commit()


async def test_audit_events_delete_blocked(db_session):
    await db_session.execute(text(
        "INSERT INTO audit_events (id, event_type, entity_type, entity_id, actor, metadata) "
        "VALUES ('id3', 'CREATE', 'user', 'user1', 'system', '{}')"
    ))
    await db_session.commit()

    with pytest.raises(IntegrityError, match="audit_events is append-only: DELETE not permitted"):
        await db_session.execute(text("DELETE FROM audit_events WHERE id = 'id3'"))
        await db_session.commit()


async def test_fk_violation_raises(db_session):
    with pytest.raises(IntegrityError, match="FOREIGN KEY constraint failed"):
        await db_session.execute(text(
            "INSERT INTO opportunities (id, source_id, title, company_name, city, source_url) "
            "VALUES ('opp1', 'bogus_source', 'Dev', 'ACME', 'Berlin', 'http://acme.com')"
        ))
        await db_session.commit()


async def test_application_opportunity_id_unique(db_session):
    await db_session.execute(text(
        "INSERT INTO sources (id, name, health_status) VALUES ('src1', 'Test', 'ok')"
    ))
    await db_session.execute(text(
        "INSERT INTO opportunities (id, source_id, title, company_name, city, source_url) "
        "VALUES ('opp1', 'src1', 'Dev', 'ACME', 'Berlin', 'http://acme.com')"
    ))
    await db_session.execute(text(
        "INSERT INTO applications (id, opportunity_id, current_status) "
        "VALUES ('app1', 'opp1', 'sent')"
    ))
    await db_session.commit()

    with pytest.raises(
        IntegrityError, match=r"UNIQUE constraint failed: applications\.opportunity_id"
    ):
        await db_session.execute(text(
            "INSERT INTO applications (id, opportunity_id, current_status) "
            "VALUES ('app2', 'opp1', 'sent')"
        ))
        await db_session.commit()


async def test_cover_letter_application_id_unique(db_session):
    await db_session.execute(text(
        "INSERT INTO sources (id, name, health_status) VALUES ('src1', 'Test', 'ok')"
    ))
    await db_session.execute(text(
        "INSERT INTO opportunities (id, source_id, title, company_name, city, source_url) "
        "VALUES ('opp1', 'src1', 'Dev', 'ACME', 'Berlin', 'http://acme.com')"
    ))
    await db_session.execute(text(
        "INSERT INTO applications (id, opportunity_id, current_status) "
        "VALUES ('app1', 'opp1', 'sent')"
    ))
    await db_session.execute(text(
        "INSERT INTO cover_letters (id, application_id, draft_status) "
        "VALUES ('cl1', 'app1', 'draft')"
    ))
    await db_session.commit()

    with pytest.raises(
        IntegrityError, match=r"UNIQUE constraint failed: cover_letters\.application_id"
    ):
        await db_session.execute(text(
            "INSERT INTO cover_letters (id, application_id, draft_status) "
            "VALUES ('cl2', 'app1', 'draft')"
        ))
        await db_session.commit()


async def test_document_version_entity_version_unique(db_session):
    await db_session.execute(text(
        "INSERT INTO document_versions (id, entity_type, entity_id, version_number, content, was_edited) "
        "VALUES ('dv1', 'cover_letter', 'cl1', 1, 'Hello', 0)"
    ))
    await db_session.commit()

    with pytest.raises(
        IntegrityError,
        match=r"UNIQUE constraint failed: document_versions\.entity_id, document_versions\.version_number",
    ):
        await db_session.execute(text(
            "INSERT INTO document_versions (id, entity_type, entity_id, version_number, content, was_edited) "
            "VALUES ('dv2', 'cover_letter', 'cl1', 1, 'Hello again', 1)"
        ))
        await db_session.commit()


async def test_wal_mode_active(db_engine):
    async with db_engine.begin() as conn:
        result = await conn.execute(text("PRAGMA journal_mode"))
        assert result.scalar() == "wal"


async def test_audit_event_garbage_entity_id_does_not_crash(db_session):
    # Polymorphic ID that points nowhere
    await db_session.execute(text(
        "INSERT INTO audit_events (id, event_type, entity_type, entity_id, actor, metadata) "
        "VALUES ('id99', 'UPDATE', 'doesnt_exist', 'bogus99', 'system', '{}')"
    ))
    await db_session.commit()

    result = await db_session.execute(text("SELECT entity_type, entity_id FROM audit_events WHERE id = 'id99'"))
    row = result.fetchone()
    assert row[0] == "doesnt_exist"
    assert row[1] == "bogus99"


async def test_opportunity_source_url_unique(db_session):
    await db_session.execute(text(
        "INSERT INTO sources (id, name, health_status) VALUES ('src1', 'Test', 'ok')"
    ))
    await db_session.execute(text(
        "INSERT INTO opportunities (id, source_id, title, company_name, city, source_url) "
        "VALUES ('opp1', 'src1', 'Dev', 'ACME', 'Berlin', 'http://acme.com')"
    ))
    await db_session.commit()

    with pytest.raises(
        IntegrityError, match=r"UNIQUE constraint failed: opportunities\.source_url"
    ):
        await db_session.execute(text(
            "INSERT INTO opportunities (id, source_id, title, company_name, city, source_url) "
            "VALUES ('opp2', 'src1', 'Dev', 'ACME', 'Berlin', 'http://acme.com')"
        ))
        await db_session.commit()


async def test_match_evaluations_fk_enforcement(db_session):
    # Insert with bogus opportunity_id and criteria_profile_id
    with pytest.raises(IntegrityError, match="FOREIGN KEY constraint failed"):
        await db_session.execute(text(
            "INSERT INTO match_evaluations (id, opportunity_id, criteria_profile_id, final_score) "
            "VALUES ('me1', 'bogus_opp', 'bogus_crit', 85.5)"
        ))
        await db_session.commit()
