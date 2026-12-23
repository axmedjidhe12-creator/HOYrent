const  User  = require("../../models/User");
const express = require('express')
const route = express.Router()

route.delete('/logout', async (req, res) => {
    try {
        // The website sends its token in a cookie, the phone app in the body.
        const token = req?.cookies?.rt || req?.body?.token;
        if(!token || typeof token !== 'string') return res.status(200).send({message: "Already Logged Out!"})
        const user = await User.findOne({
            where: {refresh_token: token}
        })
        if(user) {
            user.refresh_token = "";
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
