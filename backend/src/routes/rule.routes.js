const router = require('express').Router();
const rules = require('../controllers/rule.controller');
const { auth, roles } = require('../middlewares/auth.middleware');

router.get('/', auth, rules.list);
router.post('/', auth, roles('admin'), rules.create);
router.patch('/:id', auth, roles('admin'), rules.update);
router.patch('/:id/deactivate', auth, roles('admin'), rules.deactivate);

module.exports = router;
