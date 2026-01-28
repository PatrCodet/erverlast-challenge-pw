# Contributing to Everlast

Thank you for your interest in contributing to Everlast! This document provides guidelines and information for contributors.

## Table of Contents

- [Development Setup](#development-setup)
- [Code Style](#code-style)
- [Testing Requirements](#testing-requirements)
- [Pull Request Process](#pull-request-process)
- [Architecture Guidelines](#architecture-guidelines)

## Development Setup

### Prerequisites

- **Node.js** 18+ ([Download](https://nodejs.org/))
- **Rust** 1.70+ ([Install](https://www.rust-lang.org/tools/install))
- **pnpm** or **npm** (npm comes with Node.js)

#### Platform-specific requirements

**Windows:**
- Visual Studio Build Tools with C++ workload
- WebView2 (usually pre-installed on Windows 10/11)

**macOS:**
- Xcode Command Line Tools: `xcode-select --install`

**Linux:**
```bash
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget libssl-dev libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev
```

### Getting Started

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd everlast
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start development**
   ```bash
   npm run tauri:dev
   ```

4. **Run validation before committing**
   ```bash
   npm run validate
   ```

## Code Style

### TypeScript

- **Strict mode is enabled** - all code must pass strict TypeScript checks
- Use explicit types for function parameters and return values
- Prefer `interface` over `type` for object shapes
- Use `const` assertions where appropriate

### Validation

- **Use Zod schemas** for runtime validation of external data
- Validate all API responses before use
- Use the validation utilities from `src/lib/validation.ts`

```typescript
import { validate, validateApiKey } from '@/lib/validation';
import { SettingsSchema } from '@/lib/schemas';

// Validate API responses
const settings = validate(SettingsSchema, apiResponse);

// Use specific validators
validateApiKey(userInput);
```

### Error Handling

- **Use the centralized error handler** for all error logging
- Never expose sensitive data in error messages
- Always provide user-friendly error messages

```typescript
import { logError, getUserFriendlyMessage } from '@/lib/errorHandler';

try {
  await riskyOperation();
} catch (error) {
  logError('OperationContext', error, { relevantData: value });
  showToast(getUserFriendlyMessage(error));
}
```

### Constants

- Define constants in `src/lib/constants.ts`
- Use UPPER_SNAKE_CASE for constant names
- Group related constants together

### Linting

- All code must pass ESLint: `npm run lint`
- Auto-fix issues when possible: `npm run lint:fix`
- Zero errors and zero warnings policy

## Testing Requirements

### Unit Tests

- **All new code must have tests**
- Place tests in `__tests__` directories next to the code
- Use Vitest for testing
- Aim for high coverage on business logic

```bash
# Run tests in watch mode
npm run test

# Run all tests once
npm run test:run

# Run with coverage
npm run test:coverage
```

### E2E Tests

- E2E tests are in `e2e/` directory
- Use Playwright for E2E testing

```bash
npm run test:e2e
```

### Test Structure

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('ModuleName', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('functionName', () => {
    it('should do expected behavior', () => {
      // Arrange
      const input = 'test';

      // Act
      const result = functionName(input);

      // Assert
      expect(result).toBe('expected');
    });
  });
});
```

## Pull Request Process

### Before Submitting

1. **Create a feature branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make your changes**
   - Follow the code style guidelines
   - Add tests for new functionality
   - Update documentation if needed

3. **Run validation**
   ```bash
   npm run validate
   ```
   This runs lint, typecheck, and tests.

4. **Commit with descriptive messages**
   ```bash
   git commit -m "feat: add new enrichment mode for bullet points"
   ```

### Commit Message Format

Follow conventional commits:

- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation only
- `style:` - Code style (formatting, semicolons, etc.)
- `refactor:` - Code refactoring
- `test:` - Adding or updating tests
- `chore:` - Maintenance tasks

### PR Description

Include in your PR description:

- **What** - Brief description of changes
- **Why** - Motivation for the changes
- **How** - Technical approach (if complex)
- **Testing** - How you tested the changes

### Review Process

1. Submit your PR
2. Ensure CI checks pass
3. Address review feedback
4. Squash commits if requested
5. Merge after approval

## Architecture Guidelines

### State Management

- Use Zustand for global state
- Keep state minimal and derived
- Use atomic updates for related state changes

### Component Structure

- Prefer functional components with hooks
- Keep components focused and small
- Extract complex logic into custom hooks

### File Organization

```
src/
  components/     # React components
  hooks/          # Custom React hooks
  lib/            # Utilities and business logic
    integrations/ # Third-party integrations
    __tests__/    # Unit tests
  stores/         # Zustand stores
  types/          # TypeScript types
```

### Adding New Features

1. **Plan the data model** - Define types in `src/types/`
2. **Add validation** - Create Zod schema in `src/lib/schemas.ts`
3. **Implement logic** - Add utilities in `src/lib/`
4. **Create UI** - Build components in `src/components/`
5. **Add state** - Update stores if needed
6. **Write tests** - Cover all new code
7. **Update docs** - Add to README if user-facing

## Questions?

If you have questions about contributing, please open an issue with the "question" label.
