export interface ContactInput {
  name: string;
  email: string;
  message: string;
}

export interface ContactValidationErrors {
  name?: string;
  email?: string;
  message?: string;
}

export interface ContactValidationResult {
  valid: boolean;
  errors: ContactValidationErrors;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateContactInput(input: ContactInput): ContactValidationResult {
  const errors: ContactValidationErrors = {};

  const name = input.name.trim();
  const email = input.email.trim();
  const message = input.message.trim();

  if (!name) {
    errors.name = 'Please enter your name.';
  } else if (name.length < 2) {
    errors.name = 'Name must be at least 2 characters.';
  } else if (name.length > 100) {
    errors.name = 'Name must be 100 characters or fewer.';
  }

  if (!email) {
    errors.email = 'Please enter your email address.';
  } else if (!EMAIL_PATTERN.test(email) || email.length > 160) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!message) {
    errors.message = 'Please write a short message.';
  } else if (message.length < 10) {
    errors.message = 'Message must be at least 10 characters.';
  } else if (message.length > 3000) {
    errors.message = 'Message must be 3000 characters or fewer.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function buildMailtoHref(toEmail: string, input: ContactInput): string {
  const cleanName = input.name.trim() || 'Visitor';
  const cleanEmail = input.email.trim();
  const cleanMessage = input.message.trim();
  const subject = encodeURIComponent(`Portfolio Inquiry from ${cleanName}`);
  const bodyLines = [
    `Name: ${cleanName}`,
    cleanEmail ? `Reply Email: ${cleanEmail}` : '',
    '',
    cleanMessage,
  ].filter((line, idx, arr) => !(line === '' && idx === 1 && arr[0] === ''));
  const body = encodeURIComponent(bodyLines.join('\n'));
  return `mailto:${toEmail}?subject=${subject}&body=${body}`;
}
