const Booking = require('../models/booking.model');
const Damage = require('../models/damage.model');
const Dispute = require('../models/dispute.model');
const Inspection = require('../models/inspection.model');
const Review = require('../models/review.model');
const TrustScore = require('../models/trust-score.model');

function gradeFor(score) {
  if (score >= 90) return 'Excellent';
  if (score >= 75) return 'Trusted';
  if (score >= 60) return 'Average';
  if (score >= 40) return 'Risky';
  return 'High Risk';
}

function clamp(score) {
  return Math.max(0, Math.min(100, Math.round(score)));
}

async function calculate(entityType, entityId, overrideFactors = {}) {
  const factors = { ...overrideFactors };
  let score = 60;

  if (entityType === 'customer') {
    factors.completedBookings = await Booking.countDocuments({ customerId: entityId, status: 'completed' });
    factors.cancelledBookings = await Booking.countDocuments({ customerId: entityId, status: 'cancelled' });
    factors.damageCases = await Damage.countDocuments({ customerId: entityId, status: { $ne: 'closed' } });
    factors.disputes = await Dispute.countDocuments({ raisedBy: entityId, status: { $in: ['open', 'under_review'] } });
    score += Math.min(factors.completedBookings * 3, 18) - factors.cancelledBookings * 5 - factors.damageCases * 8 - factors.disputes * 5;
  }

  if (entityType === 'owner') {
    factors.completedBookings = await Booking.countDocuments({ ownerId: entityId, status: 'completed' });
    factors.cancelledBookings = await Booking.countDocuments({ ownerId: entityId, status: 'cancelled' });
    factors.disputes = await Dispute.countDocuments({ againstUser: entityId, status: { $in: ['open', 'under_review'] } });
    const reviews = await Review.find({ reviewTo: entityId, status: 'active' });
    factors.averageReview = reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0;
    score += Math.min(factors.completedBookings * 2, 16) + (factors.averageReview ? (factors.averageReview - 3) * 8 : 0) - factors.cancelledBookings * 4 - factors.disputes * 5;
  }

  if (entityType === 'driver') {
    factors.completedTrips = await Booking.countDocuments({ driverId: entityId, status: 'completed' });
    const reviews = await Review.find({ reviewTo: entityId, status: 'active' });
    factors.averageReview = reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0;
    score += Math.min(factors.completedTrips * 2, 18) + (factors.averageReview ? (factors.averageReview - 3) * 8 : 0);
  }

  if (entityType === 'vehicle') {
    factors.completedBookings = await Booking.countDocuments({ vehicleId: entityId, status: 'completed' });
    factors.damageHistory = await Damage.countDocuments({ vehicleId: entityId });
    factors.failedInspections = await Inspection.countDocuments({ vehicleId: entityId, result: { $in: ['fail', 'damage_found'] } });
    score += Math.min(factors.completedBookings * 2, 18) - factors.damageHistory * 6 - factors.failedInspections * 5;
  }

  const finalScore = clamp(score);
  const grade = gradeFor(finalScore);
  const existing = await TrustScore.findOne({ entityType, entityId });
  const historyItem = { score: finalScore, grade, factors, calculatedAt: new Date() };
  if (existing) {
    existing.score = finalScore;
    existing.grade = grade;
    existing.factors = factors;
    existing.lastCalculatedAt = new Date();
    existing.history.push(historyItem);
    return existing.save();
  }
  return TrustScore.create({ entityType, entityId, score: finalScore, grade, factors, history: [historyItem], lastCalculatedAt: new Date() });
}

module.exports = { calculate, gradeFor };
