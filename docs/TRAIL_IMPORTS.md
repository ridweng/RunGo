# Trail Imports

RunGo does not parse live internet trail data in v1. Manual seed data exists for London and Santiago.

Future imports should implement:

```text
apps/api/src/application/ports/external-trail-source.ts
apps/api/src/infrastructure/external/trail-import.service.ts
```

Recommended import flow:

1. Fetch source data through a dedicated external adapter.
2. Normalize to `ImportedTrail`.
3. Validate GeoJSON shape and distance.
4. Store source metadata and import audit events.
5. Run a dedupe pass against existing city trails.

Keep source parsing outside the domain layer. The domain should only receive normalized trail geometry and rules inputs.
