import { z } from 'zod'

export function zodToJsonSchema(schema: z.ZodTypeAny): {
  type: 'object'
  properties: Record<string, unknown>
  required?: string[]
  additionalProperties?: boolean
} {
  if (schema instanceof z.ZodObject) {
    const shape = schema._def.shape()
    const properties: Record<string, unknown> = {}
    const required: string[] = []

    for (const [key, value] of Object.entries(shape)) {
      const fieldSchema = value as z.ZodTypeAny
      properties[key] = convertZodType(fieldSchema)

      if (!fieldSchema.isOptional()) {
        required.push(key)
      }
    }

    return {
      type: 'object',
      properties,
      ...(required.length > 0 && { required }),
      additionalProperties: false,
    }
  }

  throw new Error('Schema must be a ZodObject')
}

function convertZodType(schema: z.ZodTypeAny): unknown {
  if (schema instanceof z.ZodString) {
    return {
      type: 'string',
      ...getDescription(schema),
    }
  }

  if (schema instanceof z.ZodNumber) {
    return {
      type: 'number',
      ...getDescription(schema),
    }
  }

  if (schema instanceof z.ZodBoolean) {
    return {
      type: 'boolean',
      ...getDescription(schema),
    }
  }

  if (schema instanceof z.ZodArray) {
    return {
      type: 'array',
      items: convertZodType(schema._def.type),
      ...getDescription(schema),
    }
  }

  if (schema instanceof z.ZodEnum) {
    return {
      type: 'string',
      enum: schema._def.values,
      ...getDescription(schema),
    }
  }

  if (schema instanceof z.ZodOptional) {
    return convertZodType(schema._def.innerType)
  }

  if (schema instanceof z.ZodNullable) {
    return {
      ...convertZodType(schema._def.innerType),
      nullable: true,
    }
  }

  if (schema instanceof z.ZodObject) {
    return zodToJsonSchema(schema)
  }

  return {
    type: 'string',
    ...getDescription(schema),
  }
}

function getDescription(schema: z.ZodTypeAny) {
  const description = schema.description
  return description ? { description } : {}
}
