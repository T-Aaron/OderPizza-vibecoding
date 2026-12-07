import {
  parseCreateOrderInput,
  parseLookupToken,
  parseOrderId,
  parseOrderListQuery,
  parseStatusUpdate,
  toCreatedOrderDto,
  toOrderListDto,
  toPublicOrderDto,
  toStaffOrderDto,
} from './order.dto.js';

export function createOrderController(service) {
  return {
    async create(req, res) {
      const result = await service.create(
        parseCreateOrderInput(req.body, req.get('idempotency-key')),
      );
      res.status(result.replayed ? 200 : 201).json(toCreatedOrderDto(result));
    },
    async getPublic(req, res) {
      res.json(
        toPublicOrderDto(
          await service.getPublic(parseLookupToken(req.params.token)),
        ),
      );
    },
    async getStaff(req, res) {
      res.json(
        toStaffOrderDto(await service.getStaff(parseOrderId(req.params.id))),
      );
    },
    async list(req, res) {
      res.json(
        toOrderListDto(await service.list(parseOrderListQuery(req.query))),
      );
    },
    async updateStatus(req, res) {
      res.json(
        toStaffOrderDto(
          await service.updateStatus(
            parseOrderId(req.params.id),
            parseStatusUpdate(req.body),
            req.staff.id,
          ),
        ),
      );
    },
  };
}
