import { z } from "zod"

const constructionSchemas = new WeakMap<z.ZodType, z.ZodType>()

/** Reuse the optional-name schema while still validating every instance. */
export const getConstructionPropsSchema = (schema: z.ZodType): z.ZodType => {
  let constructionSchema = constructionSchemas.get(schema)
  if (!constructionSchema) {
    // As in zod 3, only a plain object schema with a name gets it made
    // optional. Zod 4's partial() throws on a missing key, and on an object
    // with refinements (which zod 3 wrapped, so it had no partial()).
    constructionSchema =
      schema instanceof z.ZodObject &&
      "name" in schema.shape &&
      !schema._zod.def.checks?.length
        ? schema.partial({ name: true })
        : schema
    constructionSchemas.set(schema, constructionSchema)
  }
  return constructionSchema
}
