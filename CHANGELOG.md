# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

### Added

- FortisBC gas and electricity devices (daily consumption in kWh and cost), read from the FortisBC portal (cloud, Canada).
- Scene triggers `new_reading` and `high_consumption`, scene action `refresh_usage`, dashboard widget `energy_status`, and a "Test the connection" button.
- Manifest texts and documentation in English, French, German and Spanish; new cover image.

### Changed

- The SDK is already at its latest version (0.16.1).

### Removed

- The template's demo devices, weather provider, scene entries and tests.

[Unreleased]: https://github.com/gboulvin/gladys-fortisbc/commits/main
