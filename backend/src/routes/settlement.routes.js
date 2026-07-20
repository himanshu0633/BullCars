const router = require('express').Router();
const settlements = require('../controllers/settlement.controller');
const { auth, roles } = require('../middlewares/auth.middleware');

router.post('/calculate', auth, settlements.calculate);
router.patch('/:id/charges', auth, settlements.updateCharges);
router.post('/:id/:action(approve|accept|reject|complete)', auth, settlements.transition);
router.get('/:id/pdf', auth, settlements.report);

module.exports = router;
