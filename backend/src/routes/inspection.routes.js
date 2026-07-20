const router = require('express').Router();
const inspections = require('../controllers/inspection.controller');
const { auth } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/error.middleware');
const inspectionValidation = require('../validations/inspection.validation');

router.post('/', auth, inspectionValidation.create, validate, inspections.create);
router.post('/create', auth, inspectionValidation.create, validate, inspections.create);
router.patch('/:id/checklist', auth, inspections.updateChecklist);
router.patch('/:id/images', auth, (req, res, next) => {
  req.params.type = 'images';
  return inspections.uploadMedia(req, res, next);
});
router.patch('/:id/videos', auth, (req, res, next) => {
  req.params.type = 'videos';
  return inspections.uploadMedia(req, res, next);
});
router.patch('/:id/media/:type', auth, inspections.uploadMedia);
router.post('/:id/submit', auth, inspectionValidation.submit, validate, inspections.submit);
router.post('/submit', auth, inspectionValidation.submit, validate, inspections.submit);
router.post('/customer/accept', auth, inspectionValidation.customerDecision, validate, inspections.customerAccept);
router.post('/customer/reject', auth, inspectionValidation.customerDecision, validate, inspections.customerReject);
router.post('/:id/customer/accept', auth, inspectionValidation.customerDecision, validate, inspections.customerAccept);
router.post('/:id/customer/reject', auth, inspectionValidation.customerDecision, validate, inspections.customerReject);
router.get('/:id/report', auth, inspections.report);

module.exports = router;
