import { z } from "zod";

/** Upstream OpenAQ v3 locations response subset. */
export const OpenAqLocationsSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.number().int().positive(),
        name: z.string().max(200).optional(),
        distance: z.number().finite().min(0).optional(),
        sensors: z
          .array(
            z.object({
              id: z.number().int().positive(),
              parameter: z.object({
                name: z.string().max(64),
              }),
            })
          )
          .max(50)
          .optional(),
      })
    )
    .max(20),
});

/** Upstream OpenAQ v3 latest measurements response subset. */
export const OpenAqLatestSchema = z.object({
  results: z
    .array(
      z.object({
        sensorsId: z.number().int().positive(),
        value: z.number().finite().min(0).max(2000),
      })
    )
    .max(50),
});
