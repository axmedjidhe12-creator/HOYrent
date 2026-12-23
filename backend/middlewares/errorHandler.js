const { logEvents } = require('./logEvents');

const errorHandler = (err, req, res, next) => {
    logEvents(`${err.name}: ${err.message}`, 'errLog.txt');
    console.error(err.stack)
    // The details stay in the log: they can name files, tables and queries.
    const status = err.status >= 400 && err.status < 500 ? err.status : 500;
    res.status(status).json({ error: true, message: status === 413 ? 'The request is too large' : 'Something went wrong' });
}

module.exports = errorHandler;