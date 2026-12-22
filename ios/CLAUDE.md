# Neon Tanks for iPhone: Xcode notes

The game itself is in `game/`, and the phone controls are in `phone/`; see `phone/CLAUDE.md`. This folder is the native shell around it.

- A Capacitor 9 project using Swift Package Manager. From the top of the repo, `npx cap sync ios` builds the phone game into `dist/phone/` and copies it in, and `npx cap open ios` opens Xcode. Run the sync after every change to the game.
- Native tweaks: landscape only, status bar hidden, home indicator auto-hides, edge swipes go to the game first, screen stays awake, iPhone only.
- The app ID is `io.github.njacklin.neontanks`. Changing it would make a second app on the phone and leave saved runs behind in the old one.
- `App/Signing.xcconfig` reads the Apple team ID from `App/Team.xcconfig`, which Git ignores. Never commit a `DEVELOPMENT_TEAM` line in `project.pbxproj`; this repo is public.
- `App/CapApp-SPM/Package.swift` is written by Capacitor and points at `node_modules` at the top of the repo, so `ios/` has to stay where it is.
- The full build steps are in `phone/README.md`.
