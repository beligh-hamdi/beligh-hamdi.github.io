/** True for a link the SPA router must not handle: a file served as-is (such as the resume PDF) or another site (LinkedIn). */
export const isFileUrl = (url: string) => /^(\/data\/|https?:\/\/)/.test(url);
