import { FastifyInstance } from 'fastify';

// Register global JSON Schemas for Swagger ($id based refs)
export async function registerSchemas(app: FastifyInstance): Promise<void> {
  // Basic entities
  app.addSchema({
    $id: 'Source',
    type: 'object',
    properties: {
      id: { type: 'string' },
      name: { type: 'string' },
      type: { type: 'string', enum: ['RSS', 'API', 'HTML'] },
      config: { type: 'object', additionalProperties: true },
      interval: { type: 'integer' },
      enabled: { type: 'boolean' },
      createdAt: { type: 'string' },
      updatedAt: { type: 'string' }
    },
    required: ['id', 'name', 'type']
  });

  app.addSchema({
    $id: 'News',
    type: 'object',
    properties: {
      id: { type: 'string' },
      sourceId: { type: 'string' },
      externalId: { type: 'string', nullable: true },
      title: { type: 'string' },
      summary: { type: 'string', nullable: true },
      url: { type: 'string' },
      mobileUrl: { type: 'string', nullable: true },
      publishedAt: { type: 'string', nullable: true },
      crawledAt: { type: 'string' },
      updatedAt: { type: 'string' },
      category: { type: 'string', nullable: true },
      tags: { type: 'string', nullable: true },
      status: { type: 'string' },
      language: { type: 'string' }
    },
    required: ['id', 'sourceId', 'title', 'url', 'crawledAt', 'updatedAt', 'status', 'language']
  });

  app.addSchema({
    $id: 'Tag',
    type: 'object',
    properties: {
      id: { type: 'string' },
      slug: { type: 'string' },
      label: { type: 'string' },
      region: { type: 'string', nullable: true }
    },
    required: ['id', 'slug', 'label']
  });

  app.addSchema({
    $id: 'TagRule',
    type: 'object',
    properties: {
      id: { type: 'string' },
      tagId: { type: 'string' },
      pattern: { type: 'string' },
      field: { type: 'string' },
      priority: { type: 'integer' }
    },
    required: ['id', 'tagId', 'pattern']
  });

  // Common response envelopes
  app.addSchema({
    $id: 'ErrorResponse',
    type: 'object',
    properties: { success: { type: 'boolean', const: false }, error: { type: 'string' } },
    required: ['success', 'error']
  });

  app.addSchema({
    $id: 'PaginatedSources',
    type: 'object',
    properties: {
      success: { type: 'boolean' },
      page: { type: 'integer' },
      limit: { type: 'integer' },
      total: { type: 'integer' },
      items: { type: 'array', items: { $ref: 'Source#' } }
    }
  });

  app.addSchema({
    $id: 'PaginatedNews',
    type: 'object',
    properties: {
      success: { type: 'boolean' },
      page: { type: 'integer' },
      limit: { type: 'integer' },
      total: { type: 'integer' },
      items: { type: 'array', items: { $ref: 'News#' } }
    }
  });

  app.addSchema({
    $id: 'PaginatedTags',
    type: 'object',
    properties: {
      success: { type: 'boolean' },
      page: { type: 'integer' },
      limit: { type: 'integer' },
      total: { type: 'integer' },
      items: { type: 'array', items: { $ref: 'Tag#' } }
    }
  });

  // Simple examples (used by Swagger UI)
  app.addSchema({
    $id: 'CreateSourceBody',
    type: 'object',
    properties: {
      id: { type: 'string' },
      name: { type: 'string' },
      type: { type: 'string', enum: ['RSS', 'API', 'HTML'] },
      config: { type: 'object' },
      interval: { type: 'integer' },
      enabled: { type: 'boolean' }
    },
    required: ['id', 'name', 'type']
  });
}


