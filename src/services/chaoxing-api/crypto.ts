import { createCipheriv } from "node:crypto";

const TransferKey = "u2oh6Vu^HWe4_AES" as const;

export const encryptChaoxing = (value: string): string => {
  const key = Buffer.from(TransferKey, "utf8");
  const cipher = createCipheriv("aes-128-cbc", key, key);

  return Buffer.concat([cipher.update(value, "utf8"), cipher.final()]).toString("base64");
};
