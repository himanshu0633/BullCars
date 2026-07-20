const router = require('express').Router();
const disputes = require('../controllers/dispute.controller');
const { auth, roles } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/error.middleware');
const disputeValidation = require('../validations/dispute.validation');

router.post('/', auth, disputeValidation.create, validate, disputes.raise);
router.post('/create', auth, disputeValidation.create, validate, disputes.raise);
router.post('/reply', auth, disputeValidation.reply, validate, disputes.reply);
router.patch('/:id/proof', auth, disputes.uploadProof);
router.get('/:id', auth, disputeValidation.get, validate, disputes.get);
router.post('/:id/reply', auth, disputeValidation.reply, validate, disputes.reply);
router.post('/:id/admin-review', auth, roles('admin'), disputes.adminReview);
router.post('/:id/admin-action', auth, roles('admin'), disputes.adminAction);
router.post('/:id/resolution', auth, roles('admin'), disputes.addResolution);
router.patch('/admin/resolve', auth, roles('admin'), disputeValidation.resolve, validate, disputes.adminResolve);
router.patch('/:id/admin/resolve', auth, roles('admin'), disputeValidation.resolve, validate, disputes.adminResolve);
router.post('/:id/close', auth, disputes.close);

module.exports = router;
