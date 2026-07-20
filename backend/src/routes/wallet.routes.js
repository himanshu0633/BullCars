const router = require('express').Router();
const wallets = require('../controllers/wallet.controller');
const { auth, roles } = require('../middlewares/auth.middleware');

router.get('/mine', auth, wallets.getWallet);
router.get('/mine/history', auth, wallets.history);
router.get('/mine/statement', auth, wallets.statement);
router.post('/mine/hold', auth, wallets.hold);
router.post('/mine/release', auth, wallets.release);
router.get('/:userId', auth, roles('admin'), wallets.getWallet);
router.get('/:userId/history', auth, roles('admin'), wallets.history);
router.get('/:userId/statement', auth, roles('admin'), wallets.statement);
router.post('/:userId/credit', auth, roles('admin'), wallets.credit);
router.post('/:userId/debit', auth, roles('admin'), wallets.debit);
router.post('/:userId/hold', auth, roles('admin'), wallets.hold);
router.post('/:userId/release', auth, roles('admin'), wallets.release);
router.post('/:userId/refund', auth, roles('admin'), wallets.refund);

module.exports = router;
