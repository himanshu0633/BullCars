const router = require('express').Router();
const reviews = require('../controllers/review.controller');
const { auth } = require('../middlewares/auth.middleware');

router.post('/', auth, reviews.create);
router.get('/user/:userId', auth, reviews.forUser);
router.post('/:id/reply', auth, reviews.createReply);

module.exports = router;
