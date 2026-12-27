# Backend and database setup

The API uses MySQL. Create the database tables once before starting the API:

1. Make sure MySQL Server is installed and running.
2. Open `database/schema.sql` in MySQL Workbench and execute it. It creates the
   `culinary_archive_db` database and all tables used by the API.
   If the database already exists, run `database/migrations/20261227_recipe_visibility.sql`
   once to add recipe visibility and assigned-instructor fields, then run
   `database/migrations/20261227_purge_notifications.sql` to add in-app notifications.
3. Create `back/.env` from `.env.example` if you do not already have one. Set
   `DB_USER` and `DB_PASSWORD` to a MySQL account that can access the database.
   Replace `JWT_SECRET` with a long, private random value. Do not commit `.env`.
4. In PowerShell, from the project root, run:

   ```powershell
   Set-Location .\back
   npm install
   npm run dev
   ```

Third-year students can submit a recipe for a subject by entering the assigned
faculty member's full name (matched case-insensitively). The assigned instructor
reviews that private submission; other recipes are submitted as public and
require faculty approval. After approval, the uploader can change a recipe's
visibility. Private subject recipes are accessible only to their uploader and
assigned instructor; an unassigned administrator cannot view them. Private
recipe files are served only after the API verifies access.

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
