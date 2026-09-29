# Practice

Exercise 1, starter: Given event sessions `s1` and `s2`, predict the selected rows and side-effect counts for requests `['s1']`, `['s2','s2']`, and `['s1','gone']`. Write the prediction before reading the test output. Explain whether duplicate IDs are treated as two seats or one logical selection.

Exercise 2, intermediate: Change the test repository so the event contains no sessions. Add a case for `sessionIds: ['gone']` and assert status 422, zero creates, zero notifications, and zero audits. Then add a valid event with an empty request and decide, from the product contract, whether it should proceed. Record the policy choice in the test name rather than hiding it in a fixture.

Exercise 3, advanced review: Propose a second guard for duplicate IDs if the product wants to reject repeated selections instead of deduplicating them. State where it belongs, what error status it should use, and which existing behavior it would change. Do not change capacity arithmetic until you can explain how session-level and event-level capacity interact.

Exercise 4, failure analysis: Make `createRegistration` throw after the guard. Observe that no notification or audit follows, but also explain why the lab cannot prove rollback of a real Prisma transaction. Your answer should name the next integration boundary, the database constraint that protects duplicate attendees, and the unresolved notification retry question.

