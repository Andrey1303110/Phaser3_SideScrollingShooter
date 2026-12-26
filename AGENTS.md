# Bug fixes

Identify and fix the root cause of every defect. Never mask it by covering up visual flaws, suppressing errors, or hiding symptoms. Verify the fix against the original reproduction case and check related cases that share the same cause.

# Game dialogue

Every written dialogue line in this game must have matching ElevenLabs voice audio in each supported language. When adding or changing a line, generate or regenerate its audio using the established voice for that speaker and language. Ship the text and matching audio together. Follow the project’s existing dialogue paths, line indices, and audio export settings.

# Releases

Whenever the user asks to push changes to a remote in this project, prepare a new version before pushing. Choose the bump independently based on all changes in the release. Use a patch for fixes, visual polish, and small improvements to existing features. Use a minor version for new features, substantial new content, or significant gameplay changes. Follow any explicit version requested by the user.

Update the version in `package.json` and `package-lock.json`, add a release entry to `CHANGELOG.md`, and rebuild and verify the tracked `dist` output.

For every new release, including releases prepared for a push, build fresh signed Android APK and AAB files using `npm run build:android`. Verify that `android-output/app-release.apk` and `android-output/app-release.aab` both match the release version and version code. Report both file paths and the version code. If either build or verification fails, report the blocker and mark the release as incomplete.

When pushing, commit the release using the version number as the commit title, push it, and verify the remote branch. Keep unrelated local changes out of the release.
