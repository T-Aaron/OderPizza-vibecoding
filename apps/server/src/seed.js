import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { transaction } from './db.js';

export const menu = [
  [
    'margherita',
    'Margherita',
    'Cà chua, mozzarella tươi, húng quế. Đơn giản mà trọn vị.',
    99000,
    'classic',
    'margherita',
  ],
  [
    'pepperoni',
    'Pepperoni',
    'Pepperoni đậm đà, mozzarella và sốt cà chua nhà làm.',
    139000,
    'classic',
    'pepperoni',
  ],
  [
    'seafood',
    'Hải sản nhiệt đới',
    'Tôm, mực, thanh cua cùng sốt kem thơm béo.',
    179000,
    'seafood',
    'seafood',
  ],
  [
    'four-cheese',
    'Bốn loại phô mai',
    'Mozzarella, cheddar, parmesan và phô mai xanh.',
    159000,
    'vegetarian',
    'cheese',
  ],
  [
    'bbq-chicken',
    'Gà BBQ',
    'Gà nướng, hành tím, ngô ngọt và sốt BBQ khói.',
    149000,
    'classic',
    'chicken',
  ],
  [
    'garden',
    'Khu vườn xanh',
    'Nấm, ớt chuông, ô liu và cà chua tươi theo mùa.',
    119000,
    'vegetarian',
    'garden',
  ],
];
export async function seed(pool, username, password) {
  if (!username || !/^[a-zA-Z0-9_.-]{3,50}$/.test(username))
    throw new Error(
      'STAFF_USERNAME must be 3–50 letters, numbers, dot, dash or underscore.',
    );
  if (!password || password.length < 12 || password.length > 72)
    throw new Error('STAFF_PASSWORD must be 12–72 characters.');
  const hash = await bcrypt.hash(password, 12);
  await transaction(pool, async (client) => {
    for (const pizza of menu)
      await client.query(
        'INSERT INTO pizzas(slug,name,description,price,category,artwork) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(slug) DO NOTHING',
        pizza,
      );
    await client.query(
      'INSERT INTO staff(id,username,password_hash) VALUES($1,$2,$3) ON CONFLICT(username) DO NOTHING',
      [randomUUID(), username, hash],
    );
  });
}
