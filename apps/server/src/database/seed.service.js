import { transaction } from '../shared/db.js';
import { prepareSeedStaff, seedStaff } from '../auth/auth.service.js';
import { seedMenu } from '../menu/menu.service.js';

export async function seed(pool, username, password) {
  const staff = await prepareSeedStaff(username, password);
  await transaction(pool, async (client) => {
    await seedMenu(client);
    await seedStaff(client, staff);
  });
}
