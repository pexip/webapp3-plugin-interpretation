# Change Log

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](http://keepachangelog.com/) and this
project adheres to [Semantic Versioning](http://semver.org/).

## [Unreleased]

### Added

- Plugin name, version, git hash and build date in the browser console on
  startup, and in a `version.json` file included in the build.
- `PluginError` class to identify the errors thrown by the plugin.
- CI workflow that runs lint, formatting check, tests and build on every pull
  request.
- Release workflow that packages the plugin and creates a GitHub release when a
  version tag is pushed.
- `format` and `format:check` npm scripts.
- `AGENTS.md` with guidance for coding agents.

### Changed

- Register the plugin with the name and major version from `package.json`. The
  plugin ID changes from `interpretation` to `webapp3-plugin-interpretation`.
- Configure the development server through environment variables
  (`VITE_INFINITY_TARGET` and `VITE_DEV_SERVER_PORT`) instead of `vite.json`.
- Generate the development manifest and the configuration of each variant
  instead of using static files, and assign a different default port to each
  variant so they can run at the same time.
- Require Node.js 22.22.2 or higher in the 22.x line, 24.15.0 or higher in the
  24.x line, or 26 and later, and npm 10 or higher.
- Replace Pino with a console logger that adds the plugin name as a prefix.
- Migrate the tests from Jest to Vitest.
- Check the types before creating the production build.
- Update dependencies, including ESLint 10.
- Update the development, logging, testing and build documentation.

### Removed

- Unused dependencies, obsolete configuration files and editor settings.

### Fixed

- Keep the dialog below the Web App 3 header, both initially and when it's
  moved.
- Add the missing space between the drag button and the dialog title.
- Prevent touch scrolling when using the drag button.
- Move the dialog only while the drag button is held, instead of after releasing
  it.
- Replace iframe-resizer with a content ResizeObserver to avoid messages sent
  back to the plugin itself while preserving automatic iframe sizing.
- Keep the dialog below the header when it's moved while the header is hidden by
  inactivity.
- Keep the drag button reachable when the dialog doesn't fit in the viewport.
- Lint all the TypeScript files again, instead of only three of them.

## [1.2.0] 2026-02-18

### Added

- Support for using callTag for joining an interpretation session without the
  need of entering a PIN.
- Support for displaying a subset of available languages based on the VMR
  description field.

## [1.1.0] 2025-11-04

### Added

- i18n support for English, Spanish, and French languages.

### Changed

- Updated dependencies to their latest versions for improved security and
  performance.

### Fixed

- Disable the main room mute button when the user is in interpretation mode to
  prevent conflicts.
- Disconnect interpretation audio streams when the user leaves the meeting.

## [1.0.0] 2024-07-03

### Added

- Initial release of the interpretation plugin.
