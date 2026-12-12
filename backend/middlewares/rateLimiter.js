const { rateLimit } = require('express-rate-limit')

const rateLimiter = rateLimit({
  windowMs: 60 * 1000, 
  max: 100,
  message: 'You have exceeded the 100 requests in 1 minute limit!', 
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});

module.exports = rateLimiter