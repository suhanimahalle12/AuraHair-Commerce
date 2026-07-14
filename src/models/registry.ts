import { model, models, type Model, type Schema } from "mongoose";

/**
 * Hot-reload-safe model registration. Every model in src/models registers
 * through this helper so Next.js dev-mode re-imports never throw
 * OverwriteModelError.
 *
 * `model` is pre-cast to a minimal signature: calling mongoose's overloaded
 * `model<T>()` directly makes the checker expand its InferSchemaType overload
 * machinery, which OOMs tsc at this project's scale (see DECISIONS.md).
 */
const compile = model as unknown as <T>(name: string, schema: Schema<T>) => Model<T>;

export function getModel<T>(name: string, schema: Schema<T>): Model<T> {
  const existing = (models as Record<string, unknown>)[name] as Model<T> | undefined;
  return existing ?? compile(name, schema);
}
