import { z } from "zod"

const constructionSchemas = new WeakMap<z.ZodType, z.ZodType>()

/** Reuse the optional-name schema while still validating every instance. */
export const getConstructionPropsSchema = (schema: z.ZodType): z.ZodType => {
  let constructionSchema = constructionSchemas.get(schema)
  if (!constructionSchema) {
    // Zod 4's partial() throws on a key the shape lacks; zod 3 ignored it.
    constructionSchema =
      schema instanceof z.ZodObject && "name" in schema.shape
        ? schema.partial({ name: true })
        : schema
    constructionSchemas.set(schema, constructionSchema)
  }
  return constructionSchema
}
