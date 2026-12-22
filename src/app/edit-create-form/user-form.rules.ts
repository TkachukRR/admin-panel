import { AbstractControl, ValidationErrors } from '@angular/forms';

/** Latin letters and numbers. */
export const NICK_PATTERN = /^[a-zA-Z0-9]+$/;
/** Latin and Cyrillic letters, including Ukrainian і, ї, є, ґ and Russian ё. */
export const NAME_PATTERN = /^[a-zA-Zа-яА-ЯіїєґІЇЄҐёЁ]+$/;

const PASSWORD_CHARACTERS = /^[A-Za-z\d@#$!%*?&]*$/;
/** Password rules with the hint shown when a rule is not met. */
const PASSWORD_RULES: { test: RegExp; hint: string }[] = [
  { test: /[A-Z]/, hint: 'an uppercase letter' },
  { test: /[a-z]/, hint: 'a lowercase letter' },
  { test: /\d/, hint: 'a number' },
  { test: /[@#$!%*?&]/, hint: 'a symbol @#$!%*?&' },
];

/** What is wrong with the password, or '' when it meets every rule. */
export function passwordError(password: string): string {
  if (!PASSWORD_CHARACTERS.test(password)) {
    return 'Use only Latin letters, numbers and @#$!%*?&';
  }
  const missing = PASSWORD_RULES.filter(rule => !rule.test.test(password)).map(rule => rule.hint);

  return missing.length ? `Add ${missing.join(', ')}` : '';
}

/** The error value is the text to show, so the rules are checked in one place. */
export function passwordValidator(control: AbstractControl<string>): ValidationErrors | null {
  const error = passwordError(control.value);

  return error ? { password: error } : null;
}

export type UserFormField =
  'nick' | 'firstName' | 'lastName' | 'email' | 'type' | 'password' | 'repeatPassword';

/** The text for each error of a field, the most important first. */
const ERROR_TEXTS: Record<UserFormField, Record<string, string>> = {
  nick: {
    required: 'Enter a username',
    taken: 'This username is already taken',
    pattern: 'Use only Latin letters and numbers',
    minlength: 'Use at least 8 characters',
  },
  firstName: {
    required: 'Enter a first name',
    pattern: 'Use only Latin or Cyrillic letters',
  },
  lastName: {
    required: 'Enter a last name',
    pattern: 'Use only Latin or Cyrillic letters',
  },
  email: {
    required: 'Enter an email',
    email: 'Enter an email like name@example.com',
  },
  type: { required: 'Choose a type' },
  password: { required: 'Enter a password' },
  repeatPassword: {
    required: 'Repeat the password',
    passwordsMismatch: 'The passwords do not match',
  },
};

export function errorText(field: UserFormField, errors: ValidationErrors): string {
  const texts = ERROR_TEXTS[field];
  const key = Object.keys(texts).find(error => error in errors);

  return key ? texts[key] : (errors['password'] ?? '');
}
