# 05: Gmail OAuth2 flow

**What to build:** Gmail authentication. User clicks "Connect Gmail" in settings. Electron opens the OAuth2 PKCE authorization flow in the system browser. User grants `gmail.send` + `gmail.readonly` scopes. Access token and refresh token stored securely in Electron's safeStorage (ADR-0004). Gmail connection status (connected/disconnected/expired) shown in the UI. Python backend is a stateless consumer — Electron passes the access token to FastAPI per request; Python never stores credentials. Token refresh handled by Electron before expiry.

**Blocked by:** 01 (Scaffold Electron + FastAPI + SQLite skeleton).

**Status:** ready-for-agent

- [ ] React UI: "Connect Gmail" button in settings
- [ ] Clicking opens OAuth2 PKCE flow in system browser (not an in-app window)
- [ ] OAuth2 scopes: `gmail.send`, `gmail.readonly`
- [ ] Single shared Google Cloud Client ID (configured in the app, not per-user)
- [ ] Authorization code exchanged for access token + refresh token
- [ ] Tokens stored in Electron's safeStorage (encrypted, per-user, no plaintext on disk)
- [ ] Gmail connection status shown in React UI: connected (with email address), disconnected, or token expired
- [ ] Electron refreshes access token before expiry using the refresh token
- [ ] FastAPI receives access token as a header on email-related requests (stateless)
- [ ] "Disconnect Gmail" button clears tokens from safeStorage
- [ ] `login` audit event logged when Gmail is connected
- [ ] Test (mock OAuth): authorization code exchange returns expected tokens
- [ ] Test: expired token triggers refresh flow before API call
- [ ] Test: missing/invalid token shows "disconnected" status, blocks email operations
