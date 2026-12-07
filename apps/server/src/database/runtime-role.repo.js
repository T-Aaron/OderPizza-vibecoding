import { RuntimeRole } from './runtime-role.entity.js';

// Administrative SQL only. Transaction ownership and role policies live in the service/entity.
export async function lockRuntimeRole(client, role) {
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
    `pizza-house-runtime:${role}`,
  ]);
}

export async function getProvisioningNames(client, role, password) {
  const { rows } = await client.query(
    `SELECT current_user AS admin, quote_ident(current_database()) AS database,
            quote_ident($1) AS role, quote_literal($2) AS password`,
    [role, password],
  );
  return rows[0];
}

export async function findRuntimeRole(client, role) {
  const { rows } = await client.query(
    `SELECT oid, rolsuper, rolcreatedb, rolcreaterole, rolreplication, rolbypassrls,
            shobj_description(oid, 'pg_authid') AS marker
     FROM pg_roles WHERE rolname=$1`,
    [role],
  );
  return rows[0] ? new RuntimeRole(rows[0]) : undefined;
}

export async function listRoleMemberships(client, oid) {
  const { rows } = await client.query(
    'SELECT 1 FROM pg_auth_members WHERE member=$1 OR roleid=$1',
    [oid],
  );
  return rows;
}

export async function listRoleOwnership(client, oid) {
  const { rows } = await client.query(
    `SELECT 1 FROM pg_database WHERE datdba=$1
    UNION ALL SELECT 1 FROM pg_class WHERE relowner=$1
    UNION ALL SELECT 1 FROM pg_namespace WHERE nspowner=$1`,
    [oid],
  );
  return rows;
}

export async function saveRuntimeRole(client, names, { exists, marker }) {
  await client.query(
    `${exists ? 'ALTER' : 'CREATE'} ROLE ${names.role} WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS PASSWORD ${names.password}`,
  );
  // Marker is fixed application metadata, but quote it server-side as well.
  const {
    rows: [quoted],
  } = await client.query('SELECT quote_literal($1) AS marker', [marker]);
  await client.query(`COMMENT ON ROLE ${names.role} IS ${quoted.marker}`);
}

export async function revokeRuntimePrivileges(client, names) {
  await client.query(
    `REVOKE ALL PRIVILEGES ON DATABASE ${names.database} FROM PUBLIC, ${names.role}`,
  );
  await client.query(
    `REVOKE ALL PRIVILEGES ON SCHEMA public FROM PUBLIC, ${names.role}`,
  );
  await client.query(
    `REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM ${names.role}`,
  );
  await client.query(
    `REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM ${names.role}`,
  );
  const { rows: tables } =
    await client.query(`SELECT quote_ident(table_name) AS name,
      string_agg(quote_ident(column_name), ', ' ORDER BY ordinal_position) AS columns
      FROM information_schema.columns WHERE table_schema='public' GROUP BY table_name`);
  // A table-level REVOKE does not remove column ACLs from previous runs.
  for (const table of tables)
    await client.query(
      `REVOKE ALL PRIVILEGES (${table.columns}) ON TABLE public.${table.name} FROM ${names.role}`,
    );
}

export async function grantRuntimePrivileges(client, names) {
  await client.query(
    `GRANT CONNECT ON DATABASE ${names.database} TO ${names.role}`,
  );
  await client.query(`GRANT USAGE ON SCHEMA public TO ${names.role}`);
  await client.query(
    `GRANT SELECT ON public.pizzas, public.staff, public.sessions, public.orders, public.order_items, public.order_history TO ${names.role}`,
  );
  await client.query(
    `GRANT INSERT ON public.sessions, public.orders, public.order_items, public.order_history TO ${names.role}`,
  );
  await client.query(`GRANT DELETE ON public.sessions TO ${names.role}`);
  await client.query(
    `GRANT UPDATE (status, cancellation_reason, updated_at) ON public.orders TO ${names.role}`,
  );
  await client.query(
    `GRANT USAGE ON SEQUENCE public.order_items_id_seq, public.order_history_id_seq TO ${names.role}`,
  );
}

export async function readRuntimePrivileges(client) {
  const {
    rows: [result],
  } = await client.query(`
    SELECT current_user AS role,
           rolsuper AS superuser, rolcreatedb AS createdb, rolcreaterole AS createrole,
           rolreplication AS replication, rolbypassrls AS bypassrls,
           has_database_privilege(current_user, current_database(), 'CREATE') AS database_create,
           has_database_privilege(current_user, current_database(), 'TEMP') AS database_temp,
           has_schema_privilege(current_user, 'public', 'CREATE') AS schema_create,
           has_table_privilege(current_user, 'public.orders', 'DELETE') AS delete_orders,
           has_table_privilege(current_user, 'public.orders', 'TRUNCATE') AS truncate_orders,
           has_column_privilege(current_user, 'public.orders', 'customer_name', 'UPDATE') AS update_customer,
           has_table_privilege(current_user, 'public.pgmigrations', 'SELECT') AS read_migrations
    FROM pg_roles WHERE rolname=current_user`);
  return result;
}
