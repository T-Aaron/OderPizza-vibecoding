const { readFileSync } = require('node:fs');
const { join } = require('node:path');

exports.up = (pgm) => {
  pgm.sql(
    readFileSync(join(__dirname, 'sql/1733440000000-initial.sql'), 'utf8'),
  );
};
exports.down = (pgm) => {
  pgm.sql(
    'DROP TABLE order_history, order_items, orders, sessions, staff, pizzas',
  );
};
