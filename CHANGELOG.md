# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.0] - 2026-01-26

### Security
- Removed insecure localStorage fallback for API keys (Tauri-only now)
- Added input validation for all API calls using Zod schemas
- Added input sanitization for integrations (Notion, Slack, Teams)
- Improved error handling - no sensitive data in logs

### Fixed
- Race condition in setSelectedMode (atomic state updates)
- Memory leak in audio recording (sourceNode cleanup)
- Async cleanup race condition in useHotkey
- ESLint configuration (was not working)
- Division by zero in Whisper resampling
- Deprecated substr() usage replaced with substring()
- React hooks exhaustive-deps warnings in useSounds cleanup

### Added
- Zod schemas for runtime validation (`src/lib/schemas.ts`)
- Validation utilities (`src/lib/validation.ts`)
- Central constants file (`src/lib/constants.ts`)
- Error handler with logging (`src/lib/errorHandler.ts`)
- Integration error types (`src/lib/integrations/errors.ts`)
- Comprehensive accessibility (aria-labels, roles, keyboard navigation)
- 483 unit tests (from 40) - massive test coverage improvement
- E2E tests for all major features
- New npm scripts: `validate`, `typecheck`, `lint:fix`

### Changed
- Stricter TypeScript configuration (noUncheckedIndexedAccess, etc.)
- Improved hash function for cache (SHA-256)
- All async operations properly handle cleanup
- All Rust functions use proper error handling
- Consistent error handling patterns across codebase
- Updated README with new scripts and architecture documentation

### Removed
- Web mode fallbacks (application is now Tauri-only)
- Unused imports and dead code

## [0.1.0] - 2025-12-01

### Added
- Initial release
- Voice recording with WebAudio API
- Google Gemini integration for transcription
- Enrichment modes: Note, Email, Tasks, Summary, Polish, Translate, Code
- Global hotkeys support
- Auto-paste functionality
- Export to Markdown/Text
- History management
- Settings persistence via Tauri
- Custom templates support
- Journal feature
- Continuous recording mode
- Multi-speaker diarization
- Notion, Slack, and Teams integrations
