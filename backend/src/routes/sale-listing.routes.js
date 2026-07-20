const router = require('express').Router();
const saleListings = require('../controllers/sale-listing.controller');
const { auth } = require('../middlewares/auth.middleware');

router.post('/', auth, saleListings.create);
router.get('/', saleListings.list);
router.get('/mine', auth, saleListings.mine);
router.patch('/:id/sold', auth, saleListings.markSold);

module.exports = router;
