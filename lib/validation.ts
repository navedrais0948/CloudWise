import { z } from "zod";

// Accept JSON numbers and non-empty numeric form values, but reject booleans,
// null, blank strings, and strings that do not represent a finite number.
function numberInput(schema: z.ZodNumber) {
  return z.preprocess((value) => {
    if (typeof value === "string") {
      const trimmed = value.trim();
      return trimmed === "" ? Number.NaN : Number(trimmed);
    }
    if (value === null || typeof value === "boolean") {
      return Number.NaN;
    }
    return value;
  }, schema);
}

export const workloadInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Workload name must be at least 2 characters.")
    .max(80, "Workload name must be 80 characters or fewer.")
    .refine(
      (value) => !/[\\u0000-\\u001F\\u007F]/.test(value),
      "Workload name cannot contain control characters."
    ),
  users: numberInput(
    z
      .number({ invalid_type_error: "Expected users must be a valid number." })
      .int("Expected users must be a whole number.")
      .min(1, "Expected users must be at least 1.")
      .max(5_000_000, "Expected users cannot exceed 5,000,000.")
  ),
  template: z.enum(["college-erp", "food-delivery", "e-commerce", "custom"]),
  hourlyTrafficRps: z
    .array(
      numberInput(
        z
          .number({ invalid_type_error: "Each hourly traffic value must be a number." })
          .min(0, "Traffic cannot be negative.")
          .max(50_000, "Traffic per hour cannot exceed 50,000 req/s.")
      )
    )
    .length(24, "Please provide exactly 24 hourly traffic values (00:00 to 23:00)."),
  storageGb: numberInput(
    z
      .number({ invalid_type_error: "Storage must be a valid number." })
      .min(0, "Storage cannot be negative.")
      .max(1_000_000, "Storage cannot exceed 1,000,000 GB.")
  ),
  dataTransferGb: numberInput(
    z
      .number({ invalid_type_error: "Data transfer out must be a valid number." })
      .min(0, "Data transfer out cannot be negative.")
      .max(1_000_000, "Data transfer out cannot exceed 1,000,000 GB.")
  ),
  osLevelControl: z.boolean(),
  dataMustStayOnCampus: z.boolean(),
}).strict("Unknown workload fields are not allowed.");

export type ValidatedWorkloadInput = z.infer<typeof workloadInputSchema>;
