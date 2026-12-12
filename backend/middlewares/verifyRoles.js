const verifyRoles = (roles) => {
   return async (req, res, next) => {
      try {
         const userPermissions = req?.user?.permissions ?? [];
         const allowed = Array.isArray(roles) ? roles : [];
         const found = userPermissions.filter((permission) =>
            allowed.includes(permission)
         );

         if (found.length <= 0) {
            return res.json({ error: true, message: "You are not authorized!" });
         }

         next();
      } catch (err) {
         return res.json({ error: true, message: "You are not authorized!" });
      }
   };
};

module.exports = verifyRoles;
