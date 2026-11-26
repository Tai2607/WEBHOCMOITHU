-- Creates the RESTRICTED runtime role used by the running application.
-- Run it as the database OWNER / a superuser (the same role that runs `prisma migrate deploy`), because
-- ALTER DEFAULT PRIVILEGES applies to objects created later BY THE ROLE THAT EXECUTES THIS SCRIPT.
--
--   npm run db:app-user
--
-- Placeholders (substituted safely, quoted, by scripts/apply-app-user.ts):
--   {{APP_ROLE}}      role name, default ia_app            (env APP_DB_USER)
--   {{APP_PASSWORD}}  role password, REQUIRED              (env APP_DB_PASSWORD)
--   {{DB_NAME}}       database name                        (taken from the migrate URL)
--
-- The role gets: CONNECT on the database, USAGE on schema public, SELECT/INSERT/UPDATE/DELETE on tables,
-- USAGE/SELECT on sequences. It gets NO CREATE, is not superuser, cannot create roles/databases, and cannot TRUNCATE/DROP.

DO $do$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '{{APP_ROLE}}') THEN
    CREATE ROLE "{{APP_ROLE}}" LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION PASSWORD '{{APP_PASSWORD}}';
  ELSE
    ALTER ROLE "{{APP_ROLE}}" LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION PASSWORD '{{APP_PASSWORD}}';
  END IF;
END
$do$;

REVOKE ALL ON DATABASE "{{DB_NAME}}" FROM PUBLIC;
GRANT CONNECT ON DATABASE "{{DB_NAME}}" TO "{{APP_ROLE}}";

REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE CREATE ON SCHEMA public FROM "{{APP_ROLE}}";
GRANT USAGE ON SCHEMA public TO "{{APP_ROLE}}";

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO "{{APP_ROLE}}";
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO "{{APP_ROLE}}";

-- future tables/sequences created by migrations run by the current (owner) role
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO "{{APP_ROLE}}";
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO "{{APP_ROLE}}";
