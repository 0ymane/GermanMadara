# Application entity design — status lives on Application, not Opportunity

The absence of an Application row IS the "not yet applied" signal. We do not add a nullable status field to Opportunity, and we do not create a phantom Application with a "not yet applied" status.

This resolves a category error: "not yet applied" is not a status an Application can have — it's the state of the world before an Application exists. An Application that doesn't exist can't have a status, so putting "not yet applied" inside an Application status enum is semantically wrong.

The data model becomes:
- Opportunity: has id, job_title, company_id, source, url, match_score, scored_at, criteria_profile_id, raw_data, scraped_at
- Application: has id, opportunity_id (FK), current_status, date_applied, created_at
- Status History: has id, application_id (FK), status, changed_by, source_email_id, changed_at, notes

Query pattern: "show me unapplied Opportunities" = SELECT * FROM opportunities LEFT JOIN applications ON ... WHERE applications.id IS NULL

Query pattern: "show me my Applications by status" = SELECT * FROM applications WHERE current_status = 'sent'

The LEFT JOIN pattern is efficient on SQLite with proper indexing, and it keeps the two entities' lifecycles cleanly separated.
