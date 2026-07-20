const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const spec = swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: { title: 'BullCars Express API', version: '0.1.0' },
    servers: [{ url: 'http://localhost:3000/api/v1' }],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
      }
    },
    security: [{ bearerAuth: [] }],
    paths: {
      '/journey/start/request': {
        post: {
          tags: ['V3.1 Journey'],
          summary: 'Owner requests dual-verification journey start',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['bookingId'],
                  properties: {
                    bookingId: { type: 'string' },
                    startOdometer: { type: 'number' },
                    startFuelLevel: { type: 'number' },
                    startImages: { type: 'array', items: { type: 'string' } },
                    interiorImages: { type: 'array', items: { type: 'string' } },
                    odometerImages: { type: 'array', items: { type: 'string' } },
                    fuelImages: { type: 'array', items: { type: 'string' } },
                    existingDamageImages: { type: 'array', items: { type: 'string' } },
                    rcVerificationImages: { type: 'array', items: { type: 'string' } },
                    verificationMode: { type: 'string', enum: ['customer_id', 'qr_scan', 'mobile_number', 'booking_qr'] },
                    accessoriesChecklist: { type: 'object' }
                  }
                }
              }
            }
          },
          responses: { 201: { description: 'Start pending or running after dual confirmation' } }
        }
      },
      '/journey/start/confirm': {
        post: {
          tags: ['V3.1 Journey'],
          summary: 'Customer accepts vehicle state and starts journey',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object', required: ['journeyId'], properties: { journeyId: { type: 'string' }, customerStartSignature: { type: 'string' } } } } }
          },
          responses: { 200: { description: 'Journey becomes running only after both confirmations' } }
        }
      },
      '/journey/end/request': {
        post: {
          tags: ['V3.1 Journey'],
          summary: 'Owner requests dual-verification journey end',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object', required: ['journeyId'], properties: { journeyId: { type: 'string' }, endOdometer: { type: 'number' }, endFuelLevel: { type: 'number' }, endImages: { type: 'array', items: { type: 'string' } }, damageImages: { type: 'array', items: { type: 'string' } }, cleaningStatus: { type: 'string' }, accessoriesChecklist: { type: 'object' } } } } }
          },
          responses: { 200: { description: 'End pending or waiting for inspection after dual confirmation' } }
        }
      },
      '/journey/end/confirm': {
        post: {
          tags: ['V3.1 Journey'],
          summary: 'Customer accepts return condition and ends journey',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object', required: ['journeyId'], properties: { journeyId: { type: 'string' }, customerEndSignature: { type: 'string' } } } } }
          },
          responses: { 200: { description: 'Journey becomes completed waiting for inspection' } }
        }
      },
      '/journeys/{id}/location': {
        post: {
          tags: ['V3.1 Tracking'],
          summary: 'Store live journey location while running',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['latitude', 'longitude'], properties: { latitude: { type: 'number' }, longitude: { type: 'number' }, speed: { type: 'number' }, heading: { type: 'number' }, distanceTravelled: { type: 'number' }, source: { type: 'string', enum: ['vehicle_gps', 'customer_app_gps'] } } } } } },
          responses: { 201: { description: 'Location stored' } }
        },
        get: {
          tags: ['V3.1 Tracking'],
          summary: 'Get journey route history',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Location history fetched' } }
        }
      },
      '/inspection/create': {
        post: {
          tags: ['V3.1 Inspection'],
          summary: 'Create owner inspection',
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['journeyId', 'inspectionType'], properties: { journeyId: { type: 'string' }, inspectionType: { type: 'string', enum: ['before_delivery', 'after_return'] } } } } } },
          responses: { 201: { description: 'Inspection created' } }
        }
      },
      '/inspection/submit': {
        post: {
          tags: ['V3.1 Inspection'],
          summary: 'Owner submits inspection report for customer review',
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['inspectionId'], properties: { inspectionId: { type: 'string' }, result: { type: 'string', enum: ['pass', 'fail', 'damage_found'] }, remarks: { type: 'string' } } } } } },
          responses: { 200: { description: 'Inspection submitted' } }
        }
      },
      '/inspection/customer/accept': {
        post: {
          tags: ['V3.1 Inspection'],
          summary: 'Customer accepts inspection and completes journey',
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['inspectionId'], properties: { inspectionId: { type: 'string' } } } } } },
          responses: { 200: { description: 'Inspection accepted' } }
        }
      },
      '/inspection/customer/reject': {
        post: {
          tags: ['V3.1 Inspection'],
          summary: 'Customer rejects inspection and auto-opens dispute',
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['inspectionId'], properties: { inspectionId: { type: 'string' }, remarks: { type: 'string' }, images: { type: 'array', items: { type: 'string' } } } } } } },
          responses: { 200: { description: 'Inspection rejected and dispute created' } }
        }
      },
      '/disputes/create': {
        post: {
          tags: ['V3.1 Disputes'],
          summary: 'Create dispute ticket',
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['reason'], properties: { journeyId: { type: 'string' }, bookingId: { type: 'string' }, raisedAgainst: { type: 'string' }, reason: { type: 'string' }, description: { type: 'string' }, proofImages: { type: 'array', items: { type: 'string' } } } } } } },
          responses: { 201: { description: 'Ticket created with TKT-SD-YYYY-000001 format' } }
        }
      },
      '/disputes/reply': {
        post: {
          tags: ['V3.1 Disputes'],
          summary: 'Owner or customer replies to dispute',
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['disputeId', 'statement'], properties: { disputeId: { type: 'string' }, statement: { type: 'string' }, images: { type: 'array', items: { type: 'string' } } } } } } },
          responses: { 200: { description: 'Reply saved' } }
        }
      },
      '/disputes/{id}': {
        get: {
          tags: ['V3.1 Disputes'],
          summary: 'Get dispute by Mongo id, disputeId, or ticketId',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Dispute fetched' } }
        }
      },
      '/disputes/{id}/admin/resolve': {
        patch: {
          tags: ['V3.1 Admin'],
          summary: 'Resolve dispute as admin',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { adminDecision: { type: 'string' }, resolutionNotes: { type: 'string' }, status: { type: 'string', enum: ['resolved', 'closed', 'rejected', 'admin_review'] }, updateTrustScore: { type: 'boolean' } } } } } },
          responses: { 200: { description: 'Dispute resolved' } }
        }
      }
    }
  },
  apis: ['./src/routes/*.js']
});

function setupSwagger(app) {
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(spec));
}

module.exports = { setupSwagger };
