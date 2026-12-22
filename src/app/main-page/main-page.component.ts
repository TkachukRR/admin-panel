import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { UsersService } from '../services/users.service';
import { User } from '../interfaces/user';
import { MessageType } from '../enums/message-type';
import { UserListComponent } from '../user-list/user-list.component';
import { EditCreateFormComponent } from '../edit-create-form/edit-create-form.component';
import { NgClass } from '@angular/common';

@Component({
  selector: 'app-main-page',
  imports: [UserListComponent, EditCreateFormComponent, NgClass],
  templateUrl: './main-page.component.html',
  styleUrls: ['./main-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MainPageComponent {
  public _userService = inject(UsersService);
  private selectedUser = this._userService.userSelected;
  public selectedUserName = this._userService.selectedName;
  public message = this._userService.message;

  public saving = this._userService.saving;

  public formVisible = signal(false);

  public onCreateUser() {
    // Already creating: keep what is typed.
    if (this.formVisible() && !this.selectedUserName()) return;

    this._userService.clearError();
    this.selectedUserName.set('');
    this.selectedUser.set({} as User);
    this.formVisible.set(true);
  }

  public onClose() {
    this._userService.clearError();
    this.selectedUserName.set('');
    this.selectedUser.set({} as User);
    this.formVisible.set(false);
  }

  protected readonly MessageType = MessageType;
}
