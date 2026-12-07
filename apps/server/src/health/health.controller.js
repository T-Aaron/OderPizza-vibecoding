export function createHealthController(service) {
  return {
    liveness(_req, res) {
      res.json({ status: 'ok' });
    },
    async readiness(_req, res) {
      const ready = await service.isReady();
      res
        .status(ready ? 200 : 503)
        .json({ status: ready ? 'ready' : 'unavailable' });
    },
  };
}
