import { Injectable } from '@angular/core';
import { delay, Observable, of, throwError } from 'rxjs';
import { UserResponse } from '../interfaces/user-response';
import { createDemoUsers } from './demo-users';
import { UsernameTakenError } from './username-taken.error';

@Injectable({
  providedIn: 'root',
})
export class StorageService {
  private users: UserResponse[] = createDemoUsers();

  public getAll(): Observable<UserResponse[]> {
    return of(this.users).pipe(delay(2000));
  }

  public getUser(userName: string): Observable<UserResponse> {
    const userIndex = this.users.findIndex(user => user.username === userName);
    if (userIndex === -1) return throwError(() => new Error(`User ${userName} not found`));

    return of(this.users[userIndex]).pipe(delay(1000));
  }

  public updateUser(userName: string, updatingUser: UserResponse): Observable<UserResponse> {
    const userIndex = this.users.findIndex(user => user.username === userName);
    if (userIndex === -1) return throwError(() => new Error(`User ${userName} not found`));
    const renamedTo = updatingUser.username;
    if (renamedTo !== userName && this.users.some(user => user.username === renamedTo)) {
      return throwError(() => new UsernameTakenError(renamedTo));
    }
    this.users[userIndex] = updatingUser;

    return of(this.users[userIndex]).pipe(delay(1000));
  }

  public deleteUser(userName: string): Observable<UserResponse> {
    const userIndex = this.users.findIndex(user => user.username === userName);
    if (userIndex === -1) return throwError(() => new Error(`User ${userName} not found`));

    const deletedUser = this.users[userIndex];
    this.users.splice(userIndex, 1);

    return of(deletedUser).pipe(delay(1000));
  }

  public createUser(newUser: UserResponse): Observable<UserResponse> {
    const userIndex = this.users.findIndex(user => user.username === newUser.username);
    if (userIndex !== -1) return throwError(() => new UsernameTakenError(newUser.username));

    this.users = [newUser, ...this.users];
    return of(newUser).pipe(delay(1000));
  }
}
