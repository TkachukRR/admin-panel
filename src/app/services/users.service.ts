import { inject, Injectable, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { User } from '../interfaces/user';
import { StorageService } from './storage.service';
import { catchError, defer, finalize, map, Observable, of, switchMap, tap } from 'rxjs';
import { UserResponse } from '../interfaces/user-response';
import { Message } from '../interfaces/message';
import { MessageType } from '../enums/message-type';

@Injectable({
  providedIn: 'root',
})
export class UsersService {
  private _store = inject(StorageService);
  private _messageExpTime = 3000;

  public allUsers = signal([] as User[]);
  public selectedName = signal<string>('');
  public userSelected = signal<User>({} as User);

  /** False until the first list arrives: tells "still loading" from "no users". */
  public loaded = signal(false);
  public loadingUserInfo = signal(false);
  /** True while a create, update or delete request is running. */
  public saving = signal(false);
  public message = signal<Message>({} as Message);

  private _allUsersSub = this._store
    .getAll()
    .pipe(map((users: UserResponse[]) => users.map(user => this.convertToUser(user))))
    .subscribe(users => {
      this.allUsers.set(users);
      this.loaded.set(true);
    });

  private _userSelectedSub = toObservable(this.selectedName)
    .pipe(
      tap(selectedName => this.loadingUserInfo.set(!!selectedName)),
      switchMap(selectedName => {
        if (!selectedName) return of({} as User);

        return this._store.getUser(selectedName).pipe(
          map(user => this.convertToUser(user)),
          // Handled here, so that one failed request does not end the outer stream.
          catchError((error: Error) => {
            this.notify(MessageType.error, error.message, false);
            return of({} as User);
          })
        );
      })
    )
    .subscribe(user => {
      this.userSelected.set(user);
      this.loadingUserInfo.set(false);
    });

  private _messageTimer?: ReturnType<typeof setTimeout>;

  /**
   * Shows a message; by default it hides after 3 s. Every new message cancels
   * the previous timer, so an older message's timer cannot hide it early.
   */
  private notify(type: MessageType, info: string, autoHide = true) {
    clearTimeout(this._messageTimer);
    this.message.set({ type, info });
    if (autoHide) {
      this._messageTimer = setTimeout(() => this.message.set({} as Message), this._messageExpTime);
    }
  }

  private clearMessage() {
    clearTimeout(this._messageTimer);
    this.message.set({} as Message);
  }

  private convertToUser(userResp: UserResponse): User {
    return {
      nick: userResp.username,
      firstName: userResp.first_name,
      lastName: userResp.last_name,
      email: userResp.email,
      password: userResp.password,
      type: userResp.user_type,
    };
  }
  private convertToUserResponse(userResp: User): UserResponse {
    return {
      username: userResp.nick,
      first_name: userResp.firstName,
      last_name: userResp.lastName,
      email: userResp.email,
      password: userResp.password,
      user_type: userResp.type,
    };
  }

  /** The list and the message are updated here; the caller gets the result or the error. */
  public updateUser(nick: string, user: User): Observable<User> {
    return this.save(this._store.updateUser(nick, this.convertToUserResponse(user)), updated => {
      this.allUsers.update(users => users.map(item => (item.nick === nick ? updated : item)));
      this.notify(MessageType.success, `${updated.firstName} ${updated.lastName} updated`);
    });
  }

  /** Deletes by the stored username, not by the (possibly edited) form value. */
  public deleteUser(nick: string): Observable<User> {
    return this.save(this._store.deleteUser(nick), deleted => {
      this.allUsers.update(users => users.filter(user => user.nick !== deleted.nick));
      this.notify(MessageType.success, `${deleted.firstName} ${deleted.lastName} deleted`);
    });
  }

  public createUser(user: User): Observable<User> {
    return this.save(this._store.createUser(this.convertToUserResponse(user)), created => {
      this.allUsers.update(users => [created, ...users]);
      this.notify(MessageType.success, `${created.firstName} ${created.lastName} created`);
    });
  }

  /** Error messages stay until the next message or until the form is closed. */
  public clearError() {
    if (this.message().type === MessageType.error) this.clearMessage();
  }

  /** Runs a mock API request with the `saving` flag on and reports its error as a message. */
  private save(request: Observable<UserResponse>, onSuccess: (user: User) => void) {
    return defer(() => {
      this.saving.set(true);
      return request;
    }).pipe(
      map(user => this.convertToUser(user)),
      tap({
        next: onSuccess,
        error: (error: Error) => this.notify(MessageType.error, error.message, false),
      }),
      finalize(() => this.saving.set(false))
    );
  }
}
