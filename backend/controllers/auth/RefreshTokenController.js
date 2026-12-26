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
const { refreshTokenUserId, tokenStanding, rotateSession, endSessions, setRefreshCookie } = require('../../utils/refreshTokens');

route.post('/reqtoken', async (req, res) => {
  try {
    // The phone app sends its token in the body; the website has it only in a cookie.
    // The body goes first: the app's own cookie store may still hold an older one.
    const bodyToken = typeof req?.body?.token === 'string' ? req.body.token : null;
    const refreshToken = bodyToken || req?.cookies?.rt
    if(!refreshToken || typeof refreshToken !== 'string') {
        return res.status(401).send({message: "Unauthorized"});
    }
    const userId = refreshTokenUserId(refreshToken);
    if (!userId) return res.sendStatus(403);
    const user = await User.findOne({
        where: { id: userId },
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

    const standing = user ? tokenStanding(user, refreshToken) : null;
    if (standing === 'reused') {
        // A token replaced a while ago came back: a copy of it is in someone else's hands.
        console.warn(`Refresh token of user ${user.id} was used again after it was replaced: signed out everywhere`);
        await endSessions(user.id);
    }
    // Unknown (signed out, or signed in elsewhere), reused, or a disabled or blocked account: no new access.
    if(!user || !standing || standing === 'reused' || !user.active || user.blocked) {
        return res.status(403).send({error: true, message: "You are forbidden"});
    }

    // The website always gets a new token, in its cookie. The app gets one in the answer when it says it
    // keeps it (older app versions do not, and keep their token). A tab whose request crossed another
    // tab's ('recent') keeps the cookie that tab got: setting one now could leave the browser with the wrong one.
    const fromCookie = !bodyToken;
    const rotate = fromCookie ? standing === 'current' : req?.body?.rotate === true;
    const newRefreshToken = rotate ? await rotateSession(user, standing) : null;
    if (newRefreshToken && fromCookie) setRefreshCookie(res, newRefreshToken);

    // Merge direct permissions and role permissions
    const directPermissions = user.Permissions?.map(p => p.permission) || [];
    const rolePermissions = user.roles?.Permissions?.map(p => p.permission) || [];
    const permissions = [...new Set([...directPermissions, ...rolePermissions])];
    
    const allCompanies = await buildCompaniesPayload(req, user, permissions);
    const branding = await getBrandingForClient(user?.record_client_id);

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
          ...(newRefreshToken && !fromCookie ? { rt: newRefreshToken } : {}),
        })
  } catch (e) {
    console.error('Token refresh failed:', e.message);
    res.status(500).json({ error: true, message: 'Something went wrong' });
  }
})


module.exports = route
