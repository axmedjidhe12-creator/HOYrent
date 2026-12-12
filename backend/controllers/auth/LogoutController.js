const  User  = require("../../models/User");
const express = require('express')
const route = express.Router()

route.delete('/logout', async (req, res) => {
    try {
        const token = req?.cookies?.rt;
        if(!token) return res.status(200).send({message: "Already Logged Out!"})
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
        res.send({error: error.message})
    }
})

module.exports = route
