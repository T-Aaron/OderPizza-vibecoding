import { toMenuDto } from './menu.dto.js';

export function createMenuController(service) {
  return {
    async list(_req, res) {
      res.json(toMenuDto(await service.getMenu()));
    },
  };
}
