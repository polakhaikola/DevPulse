/**
 * Returns an error message if value is null, undefined, or empty string.
 */
export const validateRequired = (
  value: unknown,
  fieldName: string
): string | null => {
  if (value === null || value === undefined) {
    return `${fieldName} is required`;
  }
  if (typeof value === 'string' && value.trim() === '') {
    return `${fieldName} is required`;
  }
  return null;
};

/**
 * Returns an error message if email does not match a basic email pattern.
 */
export const validateEmail = (email: string): string | null => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return 'Invalid email format';
  }
  return null;
};

/**
 * Returns an error message if string is shorter than min length.
 */
export const validateMinLength = (
  value: string,
  min: number,
  fieldName: string
): string | null => {
  if (value.length < min) {
    return `${fieldName} must be at least ${min} characters`;
  }
  return null;
};

/**
 * Returns an error message if string exceeds max length.
 */
export const validateMaxLength = (
  value: string,
  max: number,
  fieldName: string
): string | null => {
  if (value.length > max) {
    return `${fieldName} must not exceed ${max} characters`;
  }
  return null;
};

/**
 * Returns an error message if value is not in the allowed list.
 */
export const validateEnum = (
  value: string,
  allowed: string[],
  fieldName: string
): string | null => {
  if (!allowed.includes(value)) {
    return `${fieldName} must be one of: ${allowed.join(', ')}`;
  }
  return null;
};

/**
 * Collects non-null validation error messages into an array.
 */
export const collectErrors = (
  ...results: (string | null)[]
): string[] => {
  return results.filter((result): result is string => result !== null);
};
