import { errorText, NAME_PATTERN, passwordError } from './user-form.rules';

describe('NAME_PATTERN', () => {
  it.each(['John', 'Іван', 'Їжак', 'Євген', 'Ґрета', 'Ольга', 'Фёдор'])('accepts %s', name => {
    expect(NAME_PATTERN.test(name)).toBe(true);
  });

  it.each(['', 'Anna-Maria', 'John1', 'Łukasz', 'O Brien'])('rejects "%s"', name => {
    expect(NAME_PATTERN.test(name)).toBe(false);
  });
});

describe('passwordError', () => {
  it('lists only the rules a password misses', () => {
    expect(passwordError('Qwerty1!')).toBe('');
    expect(passwordError('qwerty1!')).toBe('Add an uppercase letter');
    expect(passwordError('QWERTY')).toBe('Add a lowercase letter, a number, a symbol @#$!%*?&');
    expect(passwordError('Qwerty1! ')).toBe('Use only Latin letters, numbers and @#$!%*?&');
  });
});
describe('errorText', () => {
  it('shows the most important error of a field', () => {
    expect(errorText('nick', { minlength: {}, pattern: {} })).toBe(
      'Use only Latin letters and numbers'
    );
    expect(errorText('repeatPassword', { required: true, passwordsMismatch: true })).toBe(
      'Repeat the password'
    );
    expect(errorText('password', { required: true, password: 'Add a number' })).toBe(
      'Enter a password'
    );
    expect(errorText('password', { password: 'Add a number' })).toBe('Add a number');
    expect(errorText('email', {})).toBe('');
  });
});
