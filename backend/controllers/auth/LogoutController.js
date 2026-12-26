const  User  = require("../../models/User");
const { Op } = require("sequelize");
const { hashToken } = require("../../utils/refreshTokens");
const express = require('express')
const route = express.Router()

route.delete('/logout', async (req, res) => {
    try {
        // The website sends its token in a cookie, the phone app in the body (first: see RefreshTokenController).
        const token = (typeof req?.body?.token === 'string' && req.body.token) || req?.cookies?.rt;
        if(!token || typeof token !== 'string') return res.status(200).send({message: "Already Logged Out!"})
        // Only fingerprints are stored. The one just replaced counts too: its answer may not have arrived.
        const hash = hashToken(token);
        const user = await User.findOne({
            where: { [Op.or]: [{ refresh_token: hash }, { previous_refresh_token: hash }] }
        })
        if(user) {
            user.refresh_token = "";
            user.previous_refresh_token = "";
            user.refresh_rotated_at = null;
            await user.save()
            res.clearCookie('rt', { httpOnly: true, sameSite: 'None', secure: true });
            return res.status(200).send({message: "Successfully Logged Out"})
        }
        else {
            res.clearCookie('rt', { httpOnly: true, sameSite: 'None', secure: true });
            return res.status(200).send({message: "Already Logged Out!"});
        }
    
    } catch(error) {
        console.error('Logout failed:', error.message)
        res.send({error: true, message: 'Something went wrong'})
    }
})

module.exports = route
