import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Billing V4 API',
      version: '4.0.0',
      description: 'Microservicio de facturación híbrida (Facturapi + FiscalAPI) con estrategia de Fallback.',
    },
    servers: [
      {
        url: 'http://localhost:3000/api/v1',
        description: 'Servidor de Desarrollo',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./src/controllers/*.ts', './src/routes/*.ts', './src/docs/*.ts'], 
};

export const swaggerSpec = swaggerJsdoc(options);