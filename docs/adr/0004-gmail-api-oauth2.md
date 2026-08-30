# Gmail API via OAuth2 PKCE for email sending

We chose Gmail API with OAuth2 PKCE flow for email sending and reply tracking, rejecting SMTP (which AutomatoPro used) and Playwright-based browser automation (also from AutomatoPro).

SMTP was rejected because it provides no read access — we cannot track replies, which is essential for the follow-up feature and semi-automatic status detection. Playwright browser automation was rejected because it's fragile (Gmail DOM changes frequently), violates Google ToS, and can't reliably track reply threads.

The OAuth2 flow is owned entirely by Electron: PKCE authorization in the OS browser, temporary loopback listener for the redirect, token exchange, refresh token stored in OS keychain via safeStorage. Python receives only short-lived access tokens per-request and never handles refresh logic.

Scopes are minimal: gmail.send + gmail.readonly. gmail.modify is considered for labeling but flagged as a potential trigger for Google's OAuth verification review, which has a non-trivial lead time.
