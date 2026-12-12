const jwt = require('jsonwebtoken');

const verifyJWT = (req, res, next) => {
    const authHeader = req.headers.authorization || req.headers.Authorization;
    if (!authHeader?.startsWith('Bearer ')) return res.status(401).send({error: true, message: "You are forbidden from accessing!"});
    const token = authHeader.split(' ')[1];
    jwt.verify(
        token,
        process.env.ACCESS_TOKEN_SECRET,
        { algorithms: ['HS256'] },
        (err, decoded) => {
            if (err) return res.status(403).send({message: err}); 
            req.user = decoded;
            next();
        }
    );
}

module.exports = verifyJWT