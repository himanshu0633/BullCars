const router = require('express').Router();
const refunds = require('../controllers/refund.controller');
const { auth, roles } = require('../middlewares/auth.middleware');

router.post('/', auth, refunds.create);
router.post('/:id/approve', auth, roles('admin'), refunds.approve);
router.post('/:id/reject', auth, roles('admin'), refunds.reject);
router.post('/:id/process', auth, roles('admin'), refunds.process);
router.get('/history', auth, refunds.history);
router.get('/history/:userId', auth, roles('admin'), refunds.history);
router.get('/:id/receipt', auth, refunds.receipt);

module.exports = router;
