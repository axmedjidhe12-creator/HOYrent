const mobileCredentials = (req, res, next) => {
    if (!req.headers.origin) {
        const isReactNativeApp = req.headers['x-react-native-app'] === '8f30cc7e-4b7b-4f57-8c14-9c6a6f6a4f5c';
        const isExpectedUserAgent = req.headers['user-agent'] && req.headers['user-agent']?.includes('rnafm');

        if (isReactNativeApp && isExpectedUserAgent) {
            next();
        } else {
            res.status(403).json({ error: true, message: "You are not authorized to access the server" });
        }
    } else {
        next();
    }
}

module.exports = mobileCredentials
