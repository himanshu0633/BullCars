const router = require('express').Router();
const trustScores = require('../controllers/trust-score.controller');
const { auth, roles } = require('../middlewares/auth.middleware');

router.post('/calculate', auth, trustScores.calculate);
router.get('/:entityType/:entityId', auth, trustScores.get);
router.post('/:entityType/:entityId/recalculate', auth, trustScores.recalculate);
router.post('/:entityType/:entityId/override', auth, roles('admin'), trustScores.override);
router.get('/:entityType/:entityId/history', auth, trustScores.history);

module.exports = router;
