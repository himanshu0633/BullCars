const router = require('express').Router();
const crm = require('../controllers/crm.controller');
const { auth } = require('../middlewares/auth.middleware');

router.get('/customers', auth, crm.list);
router.post('/customers/:customerId/notes', auth, crm.addNote);
router.patch('/customers/:customerId/notes', auth, crm.updateNote);
router.post('/customers/:customerId/tags', auth, crm.addTag);
router.delete('/customers/:customerId/tags/:tag', auth, crm.removeTag);
router.post('/customers/:customerId/favourite/:action(mark|remove)', auth, crm.markFavourite);
router.post('/customers/:customerId/blacklist/:action(add|remove)', auth, crm.blacklist);
router.post('/customers/:customerId/follow-up', auth, crm.followUp);

module.exports = router;
