const Wallet = require('../models/wallet.model');
const WalletTransaction = require('../models/wallet-transaction.model');
const makeId = require('../utils/id');

async function getOrCreateWallet(userId) {
  let wallet = await Wallet.findOne({ userId });
  if (!wallet) wallet = await Wallet.create({ userId, walletId: makeId('WAL') });
  return wallet;
}

async function createTransaction(wallet, data) {
  return WalletTransaction.create({
    transactionId: makeId('WTX'),
    walletId: wallet._id,
    userId: wallet.userId,
    ...data
  });
}

async function credit(userId, amount, meta = {}) {
  const wallet = await getOrCreateWallet(userId);
  wallet.balance += Number(amount);
  wallet.totalCredit += Number(amount);
  await wallet.save();
  await createTransaction(wallet, { type: meta.type || 'credit', amount, ...meta });
  return wallet;
}

async function debit(userId, amount, meta = {}) {
  const wallet = await getOrCreateWallet(userId);
  if (wallet.balance < Number(amount)) throw new Error('Insufficient wallet balance');
  wallet.balance -= Number(amount);
  wallet.totalDebit += Number(amount);
  await wallet.save();
  await createTransaction(wallet, { type: meta.type || 'debit', amount, ...meta });
  return wallet;
}

async function hold(userId, amount, meta = {}) {
  const wallet = await getOrCreateWallet(userId);
  if (wallet.balance < Number(amount)) throw new Error('Insufficient wallet balance for hold');
  wallet.balance -= Number(amount);
  wallet.lockedBalance += Number(amount);
  await wallet.save();
  await createTransaction(wallet, { type: 'hold', amount, ...meta });
  return wallet;
}

async function release(userId, amount, meta = {}) {
  const wallet = await getOrCreateWallet(userId);
  if (wallet.lockedBalance < Number(amount)) throw new Error('Insufficient locked balance');
  wallet.lockedBalance -= Number(amount);
  wallet.balance += Number(amount);
  await wallet.save();
  await createTransaction(wallet, { type: 'release', amount, ...meta });
  return wallet;
}

module.exports = { getOrCreateWallet, credit, debit, hold, release };
