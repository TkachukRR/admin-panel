import { StorageService } from './storage.service';
import { UserResponse } from '../interfaces/user-response';
import { UserType } from '../enums/user-type';

describe('StorageService', () => {
  let storage: StorageService;

  const newUser: UserResponse = {
    username: 'jdoe12345',
    first_name: 'John',
    last_name: 'Doe',
    email: 'john@mail.com',
    user_type: UserType.Driver,
    password: 'Qwerty1!',
  };

  const getAll = (): UserResponse[] => {
    let users: UserResponse[] = [];
    storage.getAll().subscribe(result => (users = result));
    vi.advanceTimersByTime(2000);
    return users;
  };

  afterEach(() => vi.useRealTimers());

  beforeEach(() => {
    vi.useFakeTimers();
    storage = new StorageService();
  });

  it('getAll emits the seeded users after a 2 s delay', () => {
    let users: UserResponse[] | undefined;
    storage.getAll().subscribe(result => (users = result));

    vi.advanceTimersByTime(1999);
    expect(users).toBeUndefined();
    vi.advanceTimersByTime(1);
    expect(users!.length).toBe(48);
  });

  it('getUser returns the user by username and errors for an unknown one', () => {
    let user: UserResponse | undefined;
    storage.getUser('tnowak1988').subscribe(result => (user = result));
    vi.advanceTimersByTime(1000);

    expect(user!.user_type).toBe(UserType.Driver);
    let error: Error | undefined;
    storage.getUser('nobody').subscribe({ error: (e: Error) => (error = e) });
    expect(error?.message).toBe('User nobody not found');
  });

  it('createUser prepends a new user and rejects a duplicate username', () => {
    storage.createUser(newUser).subscribe();
    vi.advanceTimersByTime(1000);

    const users = getAll();
    expect(users.length).toBe(49);
    expect(users[0]).toEqual(newUser);
    let error: Error | undefined;
    storage.createUser(newUser).subscribe({ error: (e: Error) => (error = e) });
    expect(error?.message).toBe('Username jdoe12345 is already taken');
  });

  it('updateUser replaces the stored user and deleteUser removes it', () => {
    let updated: UserResponse | undefined;
    storage
      .updateUser('mperry1992', { ...newUser, username: 'mperry1992' })
      .subscribe(result => (updated = result));
    vi.advanceTimersByTime(1000);
    expect(updated!.first_name).toBe('John');

    let deleted: UserResponse | undefined;
    storage.deleteUser('mperry1992').subscribe(result => (deleted = result));
    vi.advanceTimersByTime(1000);
    expect(deleted!.first_name).toBe('John');
    expect(getAll().some(user => user.username === 'mperry1992')).toBe(false);
  });

  it('seeds different users that pass the form validation', () => {
    const users = getAll();
    expect(new Set(users.map(user => user.username)).size).toBe(48);
    expect(new Set(users.map(user => user.last_name)).size).toBe(48);
    expect(users.every(user => /^[a-zA-Z0-9]{8,}$/.test(user.username))).toBe(true);
  });
});
