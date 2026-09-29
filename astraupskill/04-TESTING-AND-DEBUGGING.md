# Testing and debugging

Start by reading the failure boundary rather than the final returned status. In this feature, a useful regression test records `createRegistration`, `enqueueNotification`, and `recordAudit`. If the assertion only checks that an error was thrown, a future implementation could still write first and fail later. The lab keeps those calls in arrays and asserts all three remain empty for unknown and mixed selections.

The loader executes the real TypeScript module in a VM. Its stubs cover the database singleton, audit adapter and unused NextResponse/zod exports; the real permission and AppError modules execute. The repository object is a test double at the injected service boundary, so the test is fast and deterministic. A first debugging trap is using `instanceof AppError` across VM realms; this lab instead checks `statusCode` and message shape. Another trap is passing a relative root through a URL pathname on Windows, which can create a duplicated drive prefix. The test uses `fileURLToPath` so the loader receives a portable absolute directory.

When extending the lab, add a case that proves an empty session list remains valid if product policy allows it, or tighten the service contract if empty selections should be rejected. Keep that decision separate from the missing-row invariant. Also consider a repository failure after the guard: the service currently has no explicit transaction around registration, notification, and audit, so a persistence integration test would be needed before claiming atomicity.

