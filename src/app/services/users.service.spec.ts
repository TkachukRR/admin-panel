import { Component, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { UsersService } from './users.service';
import { UserType } from '../enums/user-type';
import { MessageType } from '../enums/message-type';
import { User } from '../interfaces/user';
import { UsernameTakenError } from './username-taken.error';

// Angular 16 runs effects (and so toObservable()) during a component's change detection.
@Component({
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class EffectFlushHostComponent {}

describe('UsersService', () => {
  let service: UsersService;

  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [EffectFlushHostComponent],
    })
  );

  afterEach(() => vi.useRealTimers());

  // The service starts loading in its constructor, so fake timers are installed first.
  const createService = () => {
    vi.useFakeTimers();
    service = TestBed.inject(UsersService);
  };

  it('loads all users and maps API fields to the User model', () => {
    createService();
    expect(service.allUsers()).toEqual([]);

    vi.advanceTimersByTime(2000);

    expect(service.allUsers().length).toBe(12);
    expect(service.allUsers()[0]).toEqual({
      nick: 'mperry1992',
      firstName: 'Matthew',
      lastName: 'Perry',
      email: 'matthew@mail.com',
      password: 'asd%F1gf',
      type: UserType.Administrator,
    });
    expect(service.message()).toEqual({
      type: MessageType.success,
      info: 'All users loaded',
    });

    vi.advanceTimersByTime(3000);
    expect(service.message()).toEqual({} as never);
  });

  it('loads the selected user when selectedName changes', () => {
    createService();
    vi.advanceTimersByTime(2000);
    service.selectedName.set('mperry1994');
    TestBed.createComponent(EffectFlushHostComponent).detectChanges();

    expect(service.loadingUserInfo()).toBe(true);
    vi.advanceTimersByTime(1000);

    expect(service.loadingUserInfo()).toBe(false);
    expect(service.userSelected().nick).toBe('mperry1994');
    expect(service.userSelected().type).toBe(UserType.Driver);
    vi.advanceTimersByTime(3000);
  });

  it('still loads the next user after a request for a user failed', () => {
    createService();
    vi.advanceTimersByTime(2000);
    const host = TestBed.createComponent(EffectFlushHostComponent);
    service.selectedName.set('nobody');
    host.detectChanges();
    expect(service.message().info).toBe('User nobody not found');
    expect(service.loadingUserInfo()).toBe(false);

    service.selectedName.set('mperry1994');
    TestBed.tick();
    vi.advanceTimersByTime(1000);
    expect(service.userSelected().nick).toBe('mperry1994');
  });

  it('createUser and deleteUser update the allUsers signal', () => {
    createService();
    vi.advanceTimersByTime(2000);
    const user: User = {
      nick: 'jdoe12345',
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@mail.com',
      password: 'Qwerty1!',
      type: UserType.Driver,
    };

    service.createUser(user).subscribe();
    expect(service.saving()).toBe(true);
    vi.advanceTimersByTime(1000);
    expect(service.saving()).toBe(false);
    expect(service.allUsers()[0]).toEqual(user);
    expect(service.allUsers().length).toBe(13);

    service.deleteUser(user.nick).subscribe();
    vi.advanceTimersByTime(1000);
    expect(service.allUsers().some(u => u.nick === 'jdoe12345')).toBe(false);
    expect(service.message().info).toBe('User deleted');
    vi.advanceTimersByTime(3000);
  });

  it('shows an error instead of throwing for a duplicate username or an unknown user', () => {
    createService();
    vi.advanceTimersByTime(2000);
    const existing = service.allUsers()[0];

    const failed: Error[] = [];
    const observer = { error: (error: Error) => failed.push(error) };
    service.createUser({ ...existing }).subscribe(observer);
    expect(failed[0]).toBeInstanceOf(UsernameTakenError);
    expect(service.saving()).toBe(false);
    expect(service.message()).toEqual({
      type: MessageType.error,
      info: `Username ${existing.nick} is already taken`,
    });
    expect(service.allUsers().length).toBe(12);

    service.deleteUser('nobody').subscribe(observer);
    expect(service.message()).toEqual({ type: MessageType.error, info: 'User nobody not found' });
  });

  it('refuses to rename a user to a username that is taken', () => {
    createService();
    vi.advanceTimersByTime(2000);
    const [first, second] = service.allUsers();

    service
      .updateUser(first.nick, { ...first, nick: second.nick })
      .subscribe({ error: () => undefined });
    expect(service.message().type).toBe(MessageType.error);
    expect(service.allUsers()[0].nick).toBe(first.nick);
  });

  it("a new message restarts the timer, so the previous message's timer does not hide it", () => {
    createService();
    vi.advanceTimersByTime(2000); // "All users loaded" at 2000, its timer fires at 5000
    vi.advanceTimersByTime(1000);
    service.deleteUser(service.allUsers()[0].nick).subscribe();
    vi.advanceTimersByTime(1000); // "User deleted" at 4000

    vi.advanceTimersByTime(1100); // 5100: the first timer must not have hidden it
    expect(service.message().info).toBe('User deleted');
    vi.advanceTimersByTime(1900); // 7000: hidden 3 s after it appeared
    expect(service.message()).toEqual({});
  });
});
