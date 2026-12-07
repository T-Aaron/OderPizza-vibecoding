export class Pizza {
  constructor({
    id,
    slug,
    name,
    description,
    price,
    category,
    artwork,
    active,
  }) {
    this.id = id;
    this.slug = slug;
    this.name = name;
    this.description = description;
    this.price = price;
    this.category = category;
    this.artwork = artwork;
    this.active = active;
  }
}
