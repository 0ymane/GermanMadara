# Static scoring — scores stored, not recomputed on profile change

We store the Match Score as a static field on the Opportunity at scoring time, rather than recomputing it on every read or when the user changes their Criteria Profile.

The reasoning: Opportunity data doesn't change (the posting is frozen at scrape time), but the user's preferences do. If scores were recomputed on read, every preference change would trigger a re-score of all stored Opportunities — expensive, unpredictable, and the user can't tell which Opportunities were scored under which profile.

By storing the score at scrape-time, we get:
- Predictable, auditable scores (user knows exactly when and under which profile a score was computed)
- Fast reads (no computation on display)
- Clean separation: scoring is a batch job that runs after scraping, not a read-time concern

The trade-off: if the user updates their profile, existing Opportunities keep their old scores. New Opportunities scraped after the profile change get scored with the new profile. The UI should display which Criteria Profile was active when each batch was scored.

Alternative rejected: recomputing on read. This would make "what's my score for this Opportunity" a function of when you ask, not when it was scraped. That's confusing for users comparing Opportunities from different scrape batches.
