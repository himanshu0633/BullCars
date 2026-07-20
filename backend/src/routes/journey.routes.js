const router = require('express').Router();
const journeys = require('../controllers/journey.controller');
const { auth } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/error.middleware');
const journeyValidation = require('../validations/journey.validation');

router.post('/start', auth, journeyValidation.requestStart, validate, journeys.start);
router.post('/start/request', auth, journeyValidation.requestStart, validate, journeys.requestStart);
router.post('/start/confirm', auth, journeyValidation.confirmStart, validate, journeys.confirmStart);
router.post('/end/request', auth, journeyValidation.requestEnd, validate, journeys.requestEnd);
router.post('/end/confirm', auth, journeyValidation.requestEnd, validate, journeys.confirmEnd);
router.patch('/:id/start-images', auth, (req, res, next) => {
  req.params.type = 'start-images';
  return journeys.updateMedia(req, res, next);
});
router.patch('/:id/start-videos', auth, (req, res, next) => {
  req.params.type = 'start-videos';
  return journeys.updateMedia(req, res, next);
});
router.patch('/:id/start-km', auth, (req, res, next) => {
  req.params.type = 'start-km';
  return journeys.updateMetric(req, res, next);
});
router.patch('/:id/start-fuel', auth, (req, res, next) => {
  req.params.type = 'start-fuel';
  return journeys.updateMetric(req, res, next);
});
router.patch('/:id/end-images', auth, (req, res, next) => {
  req.params.type = 'end-images';
  return journeys.updateMedia(req, res, next);
});
router.patch('/:id/end-videos', auth, (req, res, next) => {
  req.params.type = 'end-videos';
  return journeys.updateMedia(req, res, next);
});
router.patch('/:id/end-km', auth, (req, res, next) => {
  req.params.type = 'end-km';
  return journeys.updateMetric(req, res, next);
});
router.patch('/:id/end-fuel', auth, (req, res, next) => {
  req.params.type = 'end-fuel';
  return journeys.updateMetric(req, res, next);
});
router.patch('/:id/media/:type', auth, journeys.updateMedia);
router.patch('/:id/metric/:type', auth, journeys.updateMetric);
router.post('/:id/verify-start-otp', auth, journeys.verifyOtp);
router.post('/:id/end', auth, journeys.end);
router.post('/:id/end/confirm', auth, journeyValidation.requestEnd, validate, journeys.confirmEnd);
router.post('/:id/complete', auth, journeys.complete);
router.post('/:id/location', auth, journeyValidation.location, validate, journeys.addLocation);
router.get('/:id/location', auth, journeyValidation.idParam, validate, journeys.locationHistory);
router.post('/:id/dispute-missing-step', auth, journeyValidation.idParam, validate, journeys.createMissingStepDispute);
router.get('/:id/report', auth, journeys.report);

module.exports = router;
