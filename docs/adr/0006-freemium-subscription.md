# Freemium with subscription for revenue model

We chose freemium with a monthly subscription as the paid tier, rejecting one-time purchase (which AutomatoPro used) and pure BYO-API-keys.

One-time purchase was rejected because the cost structure doesn't match: scrapers need ongoing maintenance when target sites change HTML, and a single payment at t=0 doesn't fund indefinite maintenance. BYO-API-keys was rejected because the target audience (16-19 year old Ausbildung seekers) won't navigate API provider signups, usage-based billing, or key management.

Free tier: N scrapes/month, N letters/month, basic scoring. This caps free-tier AI API cost exposure and serves as the distribution channel (school career counselors can recommend "try this, it's free"). Paid tier: unlimited usage, monthly subscription, low price, easy cancellation.

The subscription model is designed with a natural end point: users cancel when they get hired. Fighting this churn is the wrong instinct — a job-search tool should lose subscribers when it succeeds.
