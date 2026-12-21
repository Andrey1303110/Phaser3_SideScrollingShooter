# Game dialogue

Every written dialogue line in this game must have matching ElevenLabs voice audio in each supported language. When adding or changing a line, generate or regenerate its audio using the established voice for that speaker and language. Ship the text and matching audio together. Follow the project’s existing dialogue paths, line indices, and audio export settings.

# Releases

Whenever the user asks to push changes to a remote in this project, prepare a new version before pushing. Choose the bump independently based on all changes in the release. Use a patch for fixes, visual polish, and small improvements to existing features. Use a minor version for new features, substantial new content, or significant gameplay changes. Follow any explicit version requested by the user.

Update the version in `package.json` and `package-lock.json`, add a release entry to `CHANGELOG.md`, and rebuild and verify the tracked `dist` output. Commit the release using the version number as the commit title, push it, and verify the remote branch. Keep unrelated local changes out of the release.
