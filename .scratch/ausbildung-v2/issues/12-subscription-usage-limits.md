# 12: Subscription + usage limits (Post-MVP)

**What to build:** Revenue layer. Free tier with usage caps (scrapes per month, letters per month). Paid tier with unlimited access. Usage counter shown in the UI so the user knows when they'll hit limits. Subscription management (upgrade, cancel). `subscription_changed` audit event logged. This is post-MVP — the core pipeline (scrape → score → generate → send → track → follow-up) works without it.

**Blocked by:** 06 (Send approved Cover Letter via Gmail API).

**Status:** ready-for-agent

- [ ] `subscriptions` table: user_id, tier (free/paid), started_at, expires_at, is_active
- [ ] `usage_limits` table: user_id, period (month), scrapes_used, scrapes_limit, letters_used, letters_limit
- [ ] Free tier defaults: configurable caps (e.g., 50 scrapes/month, 20 letters/month)
- [ ] Paid tier: unlimited (or very high caps)
- [ ] Usage counter incremented on each scrape and letter generation
- [ ] Cap enforcement: scrape/generate requests rejected with clear error when cap reached
- [ ] React UI: usage dashboard showing current usage vs. limits
- [ ] React UI: upgrade prompt when approaching or hitting limits
- [ ] React UI: subscription management (upgrade, cancel)
- [ ] `subscription_changed` audit event logged with tier from/to
- [ ] Test: cap enforcement blocks operations at limit
- [ ] Test: paid tier bypasses caps
- [ ] Test: usage counter increments correctly
