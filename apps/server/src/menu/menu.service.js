import * as repo from './menu.repo.js';
import { menuSeed } from './menu.seed-data.js';

export function createMenuService({ pool }) {
  return {
    getMenu: () => repo.listActivePizzas(pool),
    getAvailablePizzas: (client) => repo.listActivePizzas(client),
  };
}

export async function seedMenu(client) {
  for (const pizza of menuSeed) await repo.insertPizzaIfAbsent(client, pizza);
}
