---
paths:
  - "src/INuStore.NotificationWorker/**"
  - "src/**/Notification*/**"
  - "src/**/*Notification*.cs"
  - "src/**/*Email*.cs"
---

# Notification pipeline

Email is an outbox across two processes. The first login stores a pending welcome email
(`FirstLoginNotificationService`). The worker's Hangfire job runs `PendingNotificationService` every 6 seconds.

- The worker has no transaction middleware, so its services call `SaveChangesAsync` themselves.
- It has separate DI entry points (`AddNotificationWorkerInfrastructure`, `AddNotificationWorkerUseCase`).
  Register shared dependencies for both processes.
- The application parameter `EmailProvider` (`resend`/`ses`) is read from the database.
