import { expect, test } from "bun:test"
import { PrimitiveComponent } from "lib/components/base-components/PrimitiveComponent"
import { getConstructionPropsSchema } from "lib/components/base-components/PrimitiveComponent/get-construction-props-schema"
import { z } from "zod"

test("construction reuses an optional-name schema but parses each component independently", () => {
  const schema = z.object({ name: z.string(), value: z.number().positive() })
  class TestComponent extends PrimitiveComponent<typeof schema> {
    get config() {
      return { componentName: "TestComponent", zodProps: schema }
    }
  }
  const first = new TestComponent({ value: 1 } as any)
  const second = new TestComponent({ name: "second", value: 2 })
  expect(first._parsedProps.value).toBe(1)
  expect(first._parsedProps.name).toBeUndefined()
  expect(second._parsedProps).toEqual({ name: "second", value: 2 })
  expect(first._parsedProps).not.toBe(second._parsedProps)
  expect(() => new TestComponent({ name: "bad", value: -1 })).toThrow()
  // Zod 4 defines partial() as a getter, which spyOn cannot wrap; check the
  // cache directly instead.
  const construction = getConstructionPropsSchema(schema)
  expect(construction).not.toBe(schema)
  expect(getConstructionPropsSchema(schema)).toBe(construction)
  expect(schema.safeParse({ value: 1 }).success).toBe(false)
})
