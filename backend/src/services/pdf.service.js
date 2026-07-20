const makeId = require('../utils/id');

function createPdfDocument(type, referenceId, payload = {}) {
  const documentId = makeId('PDF');
  return {
    documentId,
    type,
    referenceId,
    pdfUrl: `/generated-pdfs/${type}/${referenceId || documentId}.pdf`,
    templateData: payload,
    generatedAt: new Date()
  };
}

module.exports = { createPdfDocument };
