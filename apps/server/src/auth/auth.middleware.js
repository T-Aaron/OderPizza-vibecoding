export function createStaffAuthentication(service) {
  return async (req, _res, next) => {
    req.staff = await service.authenticate(req.cookies.pizza_session);
    next();
  };
}
