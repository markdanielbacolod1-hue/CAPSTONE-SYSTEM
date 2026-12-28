# Backend and database setup

The API uses MySQL. Create the database tables once before starting the API:

1. Make sure MySQL Server is installed and running.
2. Open `database/schema.sql` in MySQL Workbench and execute it. It creates the
   `culinary_archive_db` database and all tables used by the API.
   For an existing database, run any unapplied migration from `database/migrations/`
   once, in order: recipe visibility, purge notifications, ingredient details,
   then subject class ID.
3. Create `back/.env` from `.env.example` if you do not already have one. Set
   `DB_USER` and `DB_PASSWORD` to a MySQL account that can access the database.
   Replace `JWT_SECRET` with a long, private random value. Do not commit `.env`.
4. In PowerShell, from the project root, run:

   ```powershell
   Set-Location .\back
   npm install
   npm run dev
   ```

Students can submit recipes as public or private; faculty review is required
for both. A regular private recipe is visible to reviewers while pending and
only to its uploader after review unless the uploader makes it public. Third-year
students can also submit a recipe for a subject by entering the assigned
faculty member's full name (matched case-insensitively) and class ID. Only the
uploader and assigned instructor can access a subject-private recipe; an
unassigned administrator cannot view it. Private recipe files are served only
after the API verifies access.

The API listens on `http://localhost:5000`. Check the database connection at
`http://localhost:5000/api/health`; a successful response includes
`"database":"connected"`.

The registration endpoint only allows self-registration as a student or
community member. To create the first administrator, register an account and
then promote it in MySQL Workbench:

```sql
UPDATE culinary_archive_db.`user`
SET Role = 'Admin'
WHERE Email = 'the-account-email';
```

To run the frontend in a second PowerShell window:

```powershell
Set-Location .\front
npm install
npm run dev
```
