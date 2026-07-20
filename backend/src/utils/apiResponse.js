function success(res, message = 'Success', data = {}, status = 200) {
  return res.status(status).json({ success: true, message, data });
}

function error(res, message = 'Error', errors = [], status = 500) {
  return res.status(status).json({ success: false, message, errors });
}

module.exports = { success, error };
