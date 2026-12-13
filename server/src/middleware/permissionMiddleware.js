
const requirePermission = (permissionCode) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Potrebna je prijava.",
      });
    }

    const imaDopustenje =
      req.user.dopustenja?.includes(permissionCode);

    if (!imaDopustenje) {
      return res.status(403).json({
        success: false,
        message: "Nemate dopuštenje za ovu radnju.",
      });
    }

    next();
  };
};

export { requirePermission };
