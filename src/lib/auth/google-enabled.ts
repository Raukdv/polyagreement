/**
 * "Continue with Google" shows only when NEXT_PUBLIC_GOOGLE_SIGNIN is "true".
 * While the Google app is still in Testing, only listed test users can sign
 * in, so production keeps the button hidden until the app is published.
 * NEXT_PUBLIC_ values are inlined at build time: redeploy after changing it.
 */
export const GOOGLE_SIGNIN_ENABLED = process.env.NEXT_PUBLIC_GOOGLE_SIGNIN === "true";
