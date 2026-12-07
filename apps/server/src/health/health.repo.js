export async function checkConnection(client) {
  await client.query('SELECT 1');
}
