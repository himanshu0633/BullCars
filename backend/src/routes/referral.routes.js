const router = require('express').Router();
const referrals = require('../controllers/referral.controller');
const { auth } = require('../middlewares/auth.middleware');

router.get('/me', auth, referrals.mine);

module.exports = router;
