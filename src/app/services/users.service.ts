import { inject, Injectable, signal } from '@angular/core';
import { catchError, defer, finalize, map, Observable, of, Subject, switchMap, tap } from 'rxjs';
import { User } from '../interfaces/user';
import { UserResponse } from '../interfaces/user-response';
import { MessageService } from './message.service';
import { StorageService } from './storage.service';
import { toUser, toUserResponse } from './user.mapper';

/** The users and the one opened in the form. Components read the signals and call the methods. */
@Injectable({
  providedIn: 'root',
})
export class UsersService {
  private readonly storage = inject(StorageService);
  private readonly messages = inject(MessageService);

  private readonly users = signal<User[]>([]);
  private readonly listLoaded = signal(false);
  private readonly nick = signal<string | null>(null);
  private readonly user = signal<User | null>(null);
  private readonly userLoading = signal(false);
  private readonly requestRunning = signal(false);
  private readonly selections = new Subject<string | null>();

  public readonly allUsers = this.users.asReadonly();
  /** False until the first list arrives: tells "still loading" from "no users". */
  public readonly loaded = this.listLoaded.asReadonly();
  public readonly selectedNick = this.nick.asReadonly();
  /** The selected user with all details. While the next one loads, it is still the previous one. */
  public readonly selectedUser = this.user.asReadonly();
  public readonly loadingUser = this.userLoading.asReadonly();
  /** True while a create, update or delete request is running. */
  public readonly saving = this.requestRunning.asReadonly();

  constructor() {
    this.storage.getAll().subscribe(users => {
      this.users.set(users.map(toUser));
      this.listLoaded.set(true);
    });

    // A new selection cancels the request for the previous one.
    this.selections
      .pipe(switchMap(nick => (nick ? this.loadUser(nick) : of(null))))
      .subscribe(user => {
        this.user.set(user);
        this.userLoading.set(false);
      });
  }

  public select(nick: string): void {
    if (nick === this.nick()) return;

    this.nick.set(nick);
    this.userLoading.set(true);
    this.selections.next(nick);
  }

  public clearSelection(): void {
    this.nick.set(null);
    this.selections.next(null);
  }

  /** The list and the message are updated here; the caller gets the result or the error. */
  public createUser(user: User): Observable<User> {
    return this.save(this.storage.createUser(toUserResponse(user)), created => {
      this.users.update(users => [created, ...users]);
      this.messages.success(`${created.firstName} ${created.lastName} created`);
    });
  }

  public updateUser(nick: string, user: User): Observable<User> {
    return this.save(this.storage.updateUser(nick, toUserResponse(user)), updated => {
      this.users.update(users => users.map(item => (item.nick === nick ? updated : item)));
      this.messages.success(`${updated.firstName} ${updated.lastName} updated`);
    });
  }

  /** Deletes by the stored username, not by the (possibly edited) form value. */
  public deleteUser(nick: string): Observable<User> {
    return this.save(this.storage.deleteUser(nick), deleted => {
      this.users.update(users => users.filter(user => user.nick !== deleted.nick));
      this.messages.success(`${deleted.firstName} ${deleted.lastName} deleted`);
    });
  }

  private loadUser(nick: string): Observable<User | null> {
    return this.storage.getUser(nick).pipe(
      map(toUser),
      // Handled here, so that one failed request does not end the outer stream.
      catchError((error: Error) => {
        this.messages.error(error.message);

        return of(null);
      })
    );
  }

  /** Runs a mock API request with the `saving` flag on and reports its error as a message. */
  private save(
    request: Observable<UserResponse>,
    onSuccess: (user: User) => void
  ): Observable<User> {
    return defer(() => {
      this.requestRunning.set(true);

      return request;
    }).pipe(
      map(toUser),
      tap({ next: onSuccess, error: (error: Error) => this.messages.error(error.message) }),
      finalize(() => this.requestRunning.set(false))
    );
  }
}
