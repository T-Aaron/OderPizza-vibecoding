export class Staff {
  constructor({ id, username, passwordHash }) {
    this.id = id;
    this.username = username;
    this.passwordHash = passwordHash;
  }
}

export class StaffActor {
  constructor({ id, username }) {
    this.id = id;
    this.username = username;
  }
}

export class Session {
  constructor({ tokenHash, staffId, expiresAt }) {
    this.tokenHash = tokenHash;
    this.staffId = staffId;
    this.expiresAt = expiresAt;
  }
}
