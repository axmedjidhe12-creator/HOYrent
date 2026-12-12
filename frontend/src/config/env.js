export const env = {
  apiUrl: import.meta.env.VITE_API_URL || "http://localhost:5000",
  enableEncryption: import.meta.env.VITE_ENABLE_ENCRYPTION === "true",
  secretKey: import.meta.env.VITE_SECRET_KEY || "",
};
