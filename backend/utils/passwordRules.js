// One rule for every place a password is chosen: sign-up, a reset link, a person's own change,
// and an admin creating or editing an account. Passwords set before keep working.
const MIN_PASSWORD_LENGTH = 8;
const PASSWORD_TOO_SHORT = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;

const passwordTooShort = (password) => String(password ?? '').length < MIN_PASSWORD_LENGTH;

/** Middleware: refuses a password shorter than the rule. Without `required`, a blank field passes (nothing to change). */
const requireLongPassword = (field, { required = false } = {}) => (req, res, next) => {
    const value = req.body?.[field];
    const blank = value === undefined || value === null || value === '';
    if ((blank && required) || (!blank && passwordTooShort(value))) {
        return res.json({ error: true, message: PASSWORD_TOO_SHORT });
    }
    next();
};

module.exports = { MIN_PASSWORD_LENGTH, PASSWORD_TOO_SHORT, passwordTooShort, requireLongPassword };
