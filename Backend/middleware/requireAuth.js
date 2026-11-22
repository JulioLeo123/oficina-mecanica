function createRequireAuth(auth) {
  return async function requireAuth(req, res, next) {
    const authorization = req.get('authorization') || '';
    const match = authorization.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      return res.status(401).json({ erro: 'Autenticacao necessaria.' });
    }

    try {
      const { data, error } = await auth.getUser(match[1]);
      if (error || !data.user) {
        return res.status(401).json({ erro: 'Sessao invalida ou expirada.' });
      }
      req.user = data.user;
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

module.exports = { createRequireAuth };
