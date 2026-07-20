const router = require('express').Router();
const bookings = require('../controllers/booking.controller');
const { auth } = require('../middlewares/auth.middleware');

router.post('/', auth, bookings.create);
router.get('/mine', auth, bookings.mine);
router.patch('/:id/status', auth, bookings.updateStatus);

module.exports = router;
