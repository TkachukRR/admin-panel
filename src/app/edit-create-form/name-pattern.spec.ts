import { NAME_PATTERN, passwordError } from './edit-create-form.component';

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
