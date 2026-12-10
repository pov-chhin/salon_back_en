# MySQL reports and document records

Google Docs API and Google Sheets API are not used in this version.

- Product, service, booking, order and payment data are stored in MySQL.
- Reports are calculated from MySQL using Prisma aggregate/count queries.
- `GET /api/reports/summary?from=YYYY-MM-DD&to=YYYY-MM-DD` returns summary KPIs.
- `GET /api/reports/orders?from=YYYY-MM-DD&to=YYYY-MM-DD` returns order details.
- `DocumentRecord` stores document metadata and optional text content in MySQL.
- `ReportSnapshot` stores optional report snapshots in MySQL.

For binary files (PDFs, images, DOCX), store the file in durable file/object storage and keep its metadata/path in `DocumentRecord`; avoid storing large binary files directly in MySQL unless there is a specific requirement.
