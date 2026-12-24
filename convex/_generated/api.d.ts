/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as access from "../access.js";
import type * as assets from "../assets.js";
import type * as audit from "../audit.js";
import type * as auth from "../auth.js";
import type * as comments from "../comments.js";
import type * as filePreview from "../filePreview.js";
import type * as files from "../files.js";
import type * as folders from "../folders.js";
import type * as identity from "../identity.js";
import type * as libraries from "../libraries.js";
import type * as limits from "../limits.js";
import type * as locks from "../locks.js";
import type * as notifications from "../notifications.js";
import type * as orgs from "../orgs.js";
import type * as presence from "../presence.js";
import type * as shapeOps from "../shapeOps.js";
import type * as sharePublic from "../sharePublic.js";
import type * as shareToken from "../shareToken.js";
import type * as shares from "../shares.js";
import type * as users from "../users.js";
import type * as versions from "../versions.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  access: typeof access;
  assets: typeof assets;
  audit: typeof audit;
  auth: typeof auth;
  comments: typeof comments;
  filePreview: typeof filePreview;
  files: typeof files;
  folders: typeof folders;
  identity: typeof identity;
  libraries: typeof libraries;
  limits: typeof limits;
  locks: typeof locks;
  notifications: typeof notifications;
  orgs: typeof orgs;
  presence: typeof presence;
  shapeOps: typeof shapeOps;
  sharePublic: typeof sharePublic;
  shareToken: typeof shareToken;
  shares: typeof shares;
  users: typeof users;
  versions: typeof versions;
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

export declare const components: {
  auth: import("@convex-dev/auth/_generated/component.js").ComponentApi<"auth">;
  authPassword: import("@convex-dev/auth/components/password/_generated/component.js").ComponentApi<"authPassword">;
  authUsername: import("@convex-dev/auth/components/username/_generated/component.js").ComponentApi<"authUsername">;
};
