---
paths:
  - "src/**/Storage/**"
  - "src/**/*File*.cs"
  - "src/**/*Multipart*.cs"
  - "src/**/*Media*.cs"
---

# File storage

- The application parameter `FileStorageProvider` (local/S3) is read from the database.
- Presigned and multipart uploads require S3.
