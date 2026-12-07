import { Pizza } from './menu.entity.js';

export async function listActivePizzas(client) {
  const { rows } = await client.query(
    'SELECT * FROM pizzas WHERE active=TRUE ORDER BY id',
  );
  return rows.map((row) => new Pizza(row));
}

export async function insertPizzaIfAbsent(client, pizza) {
  await client.query(
    'INSERT INTO pizzas(slug,name,description,price,category,artwork) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(slug) DO NOTHING',
    pizza,
  );
}
