import { parseLoginInput, toUserDto, toLogoutDto } from './auth.dto.js';

export const SESSION_COOKIE = 'pizza_session';

export function createAuthController(service, { secureCookies }) {
  const cookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure: secureCookies,
    path: '/',
  };
  return {
    async login(req, res) {
      const result = await service.login(parseLoginInput(req.body));
      res
        .cookie(SESSION_COOKIE, result.token, {
          ...cookieOptions,
          maxAge: result.maxAge,
        })
        .json(toUserDto(result.actor));
    },
    me(req, res) {
      res.json(toUserDto(req.staff));
    },
    async logout(req, res) {
      await service.logout(req.cookies[SESSION_COOKIE]);
      res.clearCookie(SESSION_COOKIE, cookieOptions).json(toLogoutDto());
    },
  };
}
