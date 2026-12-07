/** @typedef {{ id: number, slug: string, name: string, description: string, price: number, category: string, artwork: string }} MenuItemDto */
export function toMenuDto(pizzas) {
  return pizzas.map(
    ({ id, slug, name, description, price, category, artwork }) => ({
      id,
      slug,
      name,
      description,
      price,
      category,
      artwork,
    }),
  );
}
