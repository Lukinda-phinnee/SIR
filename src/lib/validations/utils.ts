import type { z } from "zod";

export function fieldErrorsFromZod(
  error: z.ZodError,
): Record<string, string[]> {
  const result: Record<string, string[]> = {};

  for (const issue of error.issues) {
    const field =
      issue.path.length > 0
        ? issue.path
            .map((segment) =>
              typeof segment === "symbol" ? segment.toString() : String(segment),
            )
            .join(".")
        : "_form";

    result[field] ??= [];
    if (!result[field].includes(issue.message)) {
      result[field].push(issue.message);
    }
  }

  return result;
}
