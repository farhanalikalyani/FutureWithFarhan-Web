// The short code in the watermark: the first 8 characters of the account id.
export const accountCode = (uid) => String(uid || "").slice(0, 8);
