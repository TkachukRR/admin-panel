import { Component, inject, Signal, ChangeDetectionStrategy } from '@angular/core';
import { UsersService } from '../services/users.service';
import { User } from '../interfaces/user';
import { UserType } from '../enums/user-type';
import { NgClass, UpperCasePipe, TitleCasePipe } from '@angular/common';

@Component({
  selector: 'app-user-list',
  imports: [NgClass, UpperCasePipe, TitleCasePipe],
  templateUrl: './user-list.component.html',
  styleUrls: ['./user-list.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserListComponent {
  private quantitySkeletonElements = 10;
  private _userService = inject(UsersService);

  public skeletonElements = new Array<User>(this.quantitySkeletonElements).fill({} as User);
  public tableHeaders: string[] = ['Username', 'First name', 'Last name', 'Email', 'Type'];
  public users: Signal<User[]> = this._userService.allUsers;
  public loaded = this._userService.loaded;

  public selectedUser = this._userService.selectedName;

  protected readonly UserType = UserType;

  onSelected(userName: string): void {
    // Until the list arrives the rows are skeletons; while saving, the form still needs its user.
    if (!this.loaded() || this._userService.saving()) return;
    this._userService.selectedName.set(userName);
  }
}
