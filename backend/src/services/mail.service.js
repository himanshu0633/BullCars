const nodemailer = require('nodemailer');
const env = require('../config/env');

function hasSmtpConfig() {
  return !!(env.email.host && env.email.user && env.email.pass);
}

function createTransporter() {
  if (!hasSmtpConfig()) return null;
  return nodemailer.createTransport({
    host: env.email.host,
    port: env.email.port,
    secure: env.email.secure,
    auth: {
      user: env.email.user,
      pass: env.email.pass
    }
  });
}

async function sendEmail({ to, subject, text, html }) {
  const transporter = createTransporter();
  if (!transporter) {
    console.log(`[Mail simulated] To: ${to} | Subject: ${subject} | ${text}`);
    return { sent: false, simulated: true };
  }

  await transporter.sendMail({
    from: env.email.from,
    to,
    subject,
    text,
    html
  });
  return { sent: true, simulated: false };
}

async function sendEmailOtp(to, otp) {
  return sendEmail({
    to,
    subject: 'BullCars email verification OTP',
    text: `Your BullCars email verification OTP is ${otp}. It is valid for 10 minutes.`,
    html: `<p>Your BullCars email verification OTP is <strong>${otp}</strong>.</p><p>It is valid for 10 minutes.</p>`
  });
}

module.exports = { sendEmail, sendEmailOtp };
