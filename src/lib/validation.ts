import { z } from "zod";
import { isVerhoeffValid } from "./verhoeff";

export const heartfulnessId = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{4,20}$/, "Enter 4–20 letters or digits.");

export const aadhaar = z
  .string()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .pipe(
    z
      .string()
      .regex(/^\d{12}$/, "Enter the 12 digits of your Aadhaar number.")
      .refine(isVerhoeffValid, "Check your Aadhaar number for a typo."),
  );

/** Stored as +91XXXXXXXXXX */
export const phone = z
  .string()
  .transform((v) => v.replace(/[\s-]/g, "").replace(/^\+91/, ""))
  .pipe(z.string().regex(/^\d{10}$/, "Enter a 10-digit phone number."))
  .transform((v) => `+91${v}`);

export const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email address.").max(254));

export const newPassword = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(128, "Use at most 128 characters.");

const heartfulnessLogin = {
  idType: z.literal("heartfulness"),
  idNumber: heartfulnessId,
};
const aadhaarLogin = { idType: z.literal("aadhaar"), idNumber: aadhaar };

const signupFields = {
  name: z.string().trim().min(1, "Enter your full name.").max(100),
  phone,
  email,
  password: newPassword,
  confirmPassword: z.string(),
  consent: z.literal("on", "Please agree before signing up."),
};

const passwordsMatch = {
  path: ["confirmPassword"],
  message: "The passwords don't match.",
};

export const signupSchema = z
  .discriminatedUnion("idType", [
    z.object({ ...signupFields, ...heartfulnessLogin }),
    z.object({ ...signupFields, ...aadhaarLogin }),
  ])
  .refine((v) => v.password === v.confirmPassword, passwordsMatch);

const loginFields = {
  phone,
  password: z.string().min(1, "Enter your password.").max(128),
  remember: z.literal("on").optional(),
};

export const loginSchema = z.discriminatedUnion("idType", [
  z.object({ ...loginFields, ...heartfulnessLogin }),
  z.object({ ...loginFields, ...aadhaarLogin }),
]);

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({
    token: z.string().regex(/^[\w-]{43}$/),
    password: newPassword,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, passwordsMatch);

export type FieldErrors = Record<string, string>;

/** The first message for each field. */
export function fieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    errors[issue.path.join(".")] ??= issue.message;
  }
  return errors;
}
