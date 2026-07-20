const router = require('express').Router();
const agreements = require('../controllers/agreement.controller');
const { auth, roles } = require('../middlewares/auth.middleware');

router.post('/templates', auth, roles('admin'), agreements.createTemplate);
router.patch('/templates/:id', auth, roles('admin'), agreements.updateTemplate);
router.post('/generate', auth, agreements.generate);
router.post('/:id/sign', auth, agreements.sign);
router.get('/:id/download', auth, agreements.download);
router.get('/booking/:bookingId', auth, agreements.byBooking);

router.post('/:id/send-otp', auth, agreements.sendOtp);
router.post('/:id/verify-otp-and-sign', auth, agreements.verifyOtpAndSign);

module.exports = router;
