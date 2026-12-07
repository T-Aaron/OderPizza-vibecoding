import bcrypt from 'bcryptjs';

const dummyHash = bcrypt.hashSync('not-a-real-staff-password', 12);
export const hashPassword = (password) => bcrypt.hash(password, 12);
export const verifyPassword = (password, hash) =>
  bcrypt.compare(password, hash || dummyHash);
