function requireAdmin(req, res, next) {
  if (req.session.user && req.session.user.is_admin) return next();
  return res.redirect('/gestao/login');
}

module.exports = { requireAdmin };
