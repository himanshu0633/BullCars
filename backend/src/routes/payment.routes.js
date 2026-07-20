const router = require('express').Router();
const payments = require('../controllers/payment.controller');
const { auth, roles } = require('../middlewares/auth.middleware');

router.post('/orders', auth, payments.createOrder);
router.post('/:id/verify', auth, payments.verify);
router.post('/cash', auth, payments.markCash);
router.post('/manual-admin', auth, roles('admin'), payments.adminManual);
router.get('/history', auth, payments.history);
router.get('/history/:userId', auth, roles('admin'), payments.history);
router.get('/booking/:bookingId', auth, payments.byBooking);
router.get('/:id/receipt', auth, payments.receipt);

module.exports = router;
