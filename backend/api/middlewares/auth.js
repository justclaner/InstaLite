// ensureAuth middleware for route protection
const ensureAuth = (req, res, next) => {
    if (!req.session.user_id) {
        return res.status(403).json({
            success: false,
            session: req.session,
            error: 'Not currently logged in!',
            message: "Not authenticated"
        });
    }
    next();
};

export { ensureAuth };