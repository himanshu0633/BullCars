const router = require('express').Router();
const { body } = require('express-validator');
const auth = require('../controllers/auth.controller');
const { validate } = require('../middlewares/error.middleware');

router.post('/register', [
  body('name').notEmpty(),
  body('mobile').notEmpty(),
  body('email').isEmail(),
  body('password').isLength({ min: 6 }),
  body('accountType').isIn(['personal', 'business'])
], validate, auth.register);
router.post('/login', [body('identifier').notEmpty(), body('password').notEmpty()], validate, auth.login);
router.post('/verify-email', [body('email').isEmail(), body('otp').isLength({ min: 4 })], validate, auth.verifyEmail);
router.post('/resend-email-otp', [body('email').isEmail()], validate, auth.resendEmailOtp);
router.post('/refresh', [body('refreshToken').notEmpty()], validate, auth.refresh);

module.exports = router;
