/** True for a link to a file served as-is (such as the resume PDF), which the SPA router must not handle. */
export const isFileUrl = (url: string) => /^\/data\//.test(url);
