# 13: Auto-updater + code signing + distribution (Post-MVP)

**What to build:** Production distribution. electron-builder produces a signed Windows installer. Auto-updater checks GitHub Releases for new versions and prompts the user to update. Per-user install to %LOCALAPPDATA% (no admin rights required). Code signing with a Windows code signing certificate for SmartScreen trust. This is post-MVP — development and testing happen via `npm run dev` and direct PyInstaller builds until this ticket is done.

**Blocked by:** 07 (Application status tracking + state machine).

**Status:** ready-for-agent

- [ ] electron-builder configuration for Windows installer (NSIS or Squirrel)
- [ ] Install target: %LOCALAPPDATA% (per-user, no admin)
- [ ] Auto-updater configured to check GitHub Releases
- [ ] Update prompt shown to user when new version available
- [ ] Silent download + install-on-next-launch option
- [ ] Windows code signing certificate configured
- [ ] Signed installer passes SmartScreen without warnings
- [ ] PyInstaller-frozen Python binary bundled correctly in the installer
- [ ] Typst binary bundled correctly in the installer
- [ ] Manual test: install on a clean Windows machine → app launches → health check passes
- [ ] Manual test: publish a new GitHub Release → app detects update → updates successfully
