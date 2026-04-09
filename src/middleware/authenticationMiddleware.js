const jwt = require('jsonwebtoken');
const config = require('../config');

const authenticationMiddleware = (req, res, next) => {
    const token = req.header('Authorization');

    if (!token) {
        return res.status(401).json({message: 'Authorization token not found'});
    }

    try {
        const decoded = jwt.verify(token, config.jwtSecret);
        console.log(decoded)
        req.user = decoded.user;
        next();
    } catch (err) {
        return res.status(401).json({
            message: 'Invalid token',
        });
    }
};

module.exports = authenticationMiddleware;
