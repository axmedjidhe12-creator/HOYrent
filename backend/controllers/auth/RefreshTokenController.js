require('dotenv').config()
const jwt = require('jsonwebtoken')
const User = require('../../models/User')
const Permission = require("../../models/Permission")
const Role = require("../../models/Role");
const UserUpload = require("../../models/UserUpload");

const express = require('express');
const route = express.Router()
const { buildCompaniesPayload } = require('../../utils/tenantHelpers');
const { getBrandingForClient } = require('../../utils/brandingHelpers');
const { resolveMediaUrl } = require('../../utils/r2Storage');

route.post('/reqtoken', async (req, res) => {
    const refreshToken = req?.cookies?.rt || req?.body?.token
    const devce = req?.body?.device
    if(!refreshToken || typeof refreshToken !== 'string') {
        return res.status(401).send({message: "Unauthorized"});
    }
    const user = await User.findOne({
        where: { refresh_token: refreshToken},
        include: [
            {
                model: Permission,
                attributes: [
                  "permission",
                ],
                through: { attributes: [] },
            },
            {
                model: Role,
                as: "roles",
                attributes: [
                  "role"
                ],
                include: [
                    {
                        model: Permission,
                        attributes: ["permission"],
                        through: { attributes: [] },
                    }
                ]
            },
            {
                model: UserUpload,
                as: "url",
                attributes: ["filepath"],
            }
        ] 
    });

    // A disabled or blocked account gets no new access, even with a token from before.
    if(!user || !user.active || user.blocked) {
        return res.status(403).send({error: true, message: "You are forbidden"});
    }

    // Merge direct permissions and role permissions
    const directPermissions = user.Permissions?.map(p => p.permission) || [];
    const rolePermissions = user.roles?.Permissions?.map(p => p.permission) || [];
    const permissions = [...new Set([...directPermissions, ...rolePermissions])];
    
    const allCompanies = await buildCompaniesPayload(req, user, permissions);
    const branding = await getBrandingForClient(user?.record_client_id);

    jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET, { algorithms: ['HS256'] }, (err, decoded) => {
        if (err || user.id != decoded.id) {
            return res.sendStatus(403);
        }
        
        var fullUrl = resolveMediaUrl(user?.url?.filepath, req);   

        const updatedUser =  {
          id: user.id,
          first_name: user.first_name,
          last_name: user.last_name,
          email: user.email,
          username: user.username,
          phone: user.phone,
          active: user.active,
          blocked: user.blocked,
          confirmed: user.confirmed,
          role: user.roles?.role,
          role_id: user.role_id,
          gender: user.gender,
          date_of_birth: user.date_of_birth,
          about_me: user.about_me,
          permissions: permissions,
          img_url: fullUrl,
          warehouse_id: user.warehouse_id,
          client_id: user?.record_client_id,
          company_id: user?.record_company_id,
          companies: allCompanies,
        }
  
        const userData = {
          id: user.id,
          role: updatedUser.role,
          permissions: updatedUser.permissions,
          client: updatedUser.client_id,
          company: updatedUser.company_id,
        }

        const accessToken = jwt.sign(userData, process.env.ACCESS_TOKEN_SECRET, { expiresIn: process.env.ACCESS_TOKEN_EXPIRES_IN, algorithm: 'HS256'})
        res.json({
          accessToken: accessToken,
          user: updatedUser,
          branding,
        })
    })
})


module.exports = route
