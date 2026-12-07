import { checkConnection } from './health.repo.js';

export function createHealthService({ pool }) {
  return {
    async isReady() {
      try {
        await checkConnection(pool);
        return true;
      } catch {
        return false;
      }
    },
  };
}
