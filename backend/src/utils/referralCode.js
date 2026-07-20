function referralCode(name = 'BC') {
  const prefix = name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'BC';
  return `${prefix}${Math.floor(1000 + Math.random() * 9000)}`;
}

module.exports = { referralCode };
