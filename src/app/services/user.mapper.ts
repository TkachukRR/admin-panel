import { User } from '../interfaces/user';
import { UserResponse } from '../interfaces/user-response';

export function toUser(response: UserResponse): User {
  return {
    nick: response.username,
    firstName: response.first_name,
    lastName: response.last_name,
    email: response.email,
    password: response.password,
    type: response.user_type,
  };
}

export function toUserResponse(user: User): UserResponse {
  return {
    username: user.nick,
    first_name: user.firstName,
    last_name: user.lastName,
    email: user.email,
    password: user.password,
    user_type: user.type,
  };
}
