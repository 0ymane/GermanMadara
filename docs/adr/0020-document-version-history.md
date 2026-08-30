# Document version history — not a single mutable draft

Cover Letter and Correspondence entities track version history, not just a final state. Every generation, edit, and approval creates a new version row, not a mutation of the existing one.

This is stolen from the domain model research. The reasoning: if a user asks "what did my cover letter look like before I edited it?" or "which version did I actually send?", a single mutable draft can't answer. Version history gives you an explicit trail of what was generated, edited, and approved.

Implementation: A `document_versions` table:

```sql
CREATE TABLE document_versions (
    id UUID PRIMARY KEY,
    entity_type TEXT NOT NULL,          -- 'cover_letter' or 'correspondence'
    entity_id UUID NOT NULL,            -- FK to cover_letters or correspondence
    version_number INT NOT NULL,
    content TEXT NOT NULL,              -- the letter/email text at this version
    was_edited BOOLEAN DEFAULT false,
    edit_distance INT,                 -- character diff from previous version
    generated_by_provider TEXT,         -- which AI provider generated this
    generated_by_model TEXT,
    created_at TIMESTAMP DEFAULT now(),
    UNIQUE(entity_id, version_number)
);
```

The current version is the one with the highest `version_number` for a given `entity_id`. Previous versions are preserved for audit and debugging.

Draft lifecycle becomes: generate (v1) → edit (v2, v3, ...) → approve (marks final version as approved) → send (marks as sent).

This ties into the "show your work" trust requirement: the user can see exactly what changed between versions, which provider generated each version, and which version was actually sent.
