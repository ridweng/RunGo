# Contributing

Thanks for contributing to RunGo.

## Development Setup

1. Install dependencies: `npm install`
2. Copy env templates (`.env.example` and app-level `.env.example` files)
3. Start dependencies: `docker compose up postgres redis`
4. Run apps as needed (`npm run dev:api`, `npm run dev:admin`, etc.)

## Quality Requirements

Before opening a PR, run:

```sh
npm run lint
npm run typecheck
npm run test
npm run build
```

## Pull Requests

- Keep changes scoped to the problem
- Include docs updates when behavior/config changes
- Do not commit secrets, `.env`, or generated artifacts
- Add/adjust tests for changed behavior

