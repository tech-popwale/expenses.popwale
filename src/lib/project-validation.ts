import { z } from "zod";

export const phoneNumberSchema = z.string().regex(/^[0-9]{10}$/, "Phone number must contain exactly 10 digits");

export const normalizePhoneNumber = (value: string) => value.replace(/\D/g, "").slice(0, 10);