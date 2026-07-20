const { v4: uuid } = require('uuid');

function makeId(prefix) {
  return `${prefix}-${uuid().slice(0, 8).toUpperCase()}`;
}

module.exports = makeId;
