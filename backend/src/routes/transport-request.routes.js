const router = require('express').Router();
const transportRequests = require('../controllers/transport-request.controller');
const { auth } = require('../middlewares/auth.middleware');

router.post('/', auth, transportRequests.create);
router.get('/', auth, transportRequests.list);
router.get('/mine', auth, transportRequests.mine);
router.post('/:id/offers', auth, transportRequests.createOffer);
router.get('/:id/offers/competitors', auth, transportRequests.competitorOffers);
router.patch('/:id/offers/:offerId/accept', auth, transportRequests.acceptOffer);
router.patch('/:id/close', auth, transportRequests.close);

module.exports = router;
