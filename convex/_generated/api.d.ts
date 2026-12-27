/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as catches from "../catches.js";
import type * as descriptions from "../descriptions.js";
import type * as grammar from "../grammar.js";
import type * as notes from "../notes.js";
import type * as seed from "../seed.js";
import type * as translations from "../translations.js";
import type * as validators from "../validators.js";
import type * as vocab from "../vocab.js";
import type * as writings from "../writings.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  catches: typeof catches;
  descriptions: typeof descriptions;
  grammar: typeof grammar;
  notes: typeof notes;
  seed: typeof seed;
  translations: typeof translations;
  validators: typeof validators;
  vocab: typeof vocab;
  writings: typeof writings;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
