import { Staff, StaffActor } from './auth.entity.js';

export async function findStaffByUsername(client, username) {
  const { rows } = await client.query('SELECT * FROM staff WHERE username=$1', [
    username,
  ]);
  const row = rows[0];
  return row
    ? new Staff({
        id: row.id,
        username: row.username,
        passwordHash: row.password_hash,
      })
    : undefined;
}

export async function createStaffIfAbsent(client, staff) {
  await client.query(
    'INSERT INTO staff(id,username,password_hash) VALUES($1,$2,$3) ON CONFLICT(username) DO NOTHING',
    [staff.id, staff.username, staff.passwordHash],
  );
}

export async function deleteExpiredSessions(client) {
  await client.query('DELETE FROM sessions WHERE expires_at < NOW()');
}

export async function insertSession(client, session) {
  await client.query(
    'INSERT INTO sessions(token_hash,staff_id,expires_at) VALUES($1,$2,$3)',
    [session.tokenHash, session.staffId, session.expiresAt],
  );
}

export async function findSessionActor(client, tokenHash) {
  const { rows } = await client.query(
    'SELECT s.id,s.username FROM sessions t JOIN staff s ON s.id=t.staff_id WHERE t.token_hash=$1 AND t.expires_at>NOW()',
    [tokenHash],
  );
  return rows[0] ? new StaffActor(rows[0]) : undefined;
}

export async function deleteSession(client, tokenHash) {
  await client.query('DELETE FROM sessions WHERE token_hash=$1', [tokenHash]);
}
