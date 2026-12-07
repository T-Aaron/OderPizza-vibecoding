export class Order {
  constructor({
    id,
    code,
    lookupToken,
    idempotencyKey,
    requestHash,
    customerName,
    phone,
    address,
    note,
    total,
    status,
    cancellationReason,
    createdAt,
    updatedAt,
    items = [],
    history = [],
  }) {
    this.id = id;
    this.code = code;
    this.lookupToken = lookupToken;
    this.idempotencyKey = idempotencyKey;
    this.requestHash = requestHash;
    this.customerName = customerName;
    this.phone = phone;
    this.address = address;
    this.note = note;
    this.total = total;
    this.status = status;
    this.cancellationReason = cancellationReason;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
    this.items = items;
    this.history = history;
  }
}

export class OrderItem {
  constructor({ pizzaId, name, unitPrice, quantity }) {
    this.pizzaId = pizzaId;
    this.name = name;
    this.unitPrice = unitPrice;
    this.quantity = quantity;
  }
}

export class OrderHistoryEntry {
  constructor({ fromStatus, toStatus, reason, createdAt, username }) {
    this.fromStatus = fromStatus;
    this.toStatus = toStatus;
    this.reason = reason;
    this.createdAt = createdAt;
    this.username = username;
  }
}

export class OrderSummary {
  constructor({ id, code, customerName, total, status, createdAt }) {
    this.id = id;
    this.code = code;
    this.customerName = customerName;
    this.total = total;
    this.status = status;
    this.createdAt = createdAt;
  }
}
