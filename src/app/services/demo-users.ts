import { UserType } from '../enums/user-type';
import { UserResponse } from '../interfaces/user-response';

const { Administrator, Driver } = UserType;

/** Fictional people. The password only has to pass the form validation. */
const PEOPLE: [username: string, firstName: string, lastName: string, type: UserType][] = [
  ['mperry1992', 'Matthew', 'Perry', Administrator],
  ['okovalenko', 'Olena', 'Kovalenko', Administrator],
  ['tnowak1988', 'Tomasz', 'Nowak', Driver],
  ['scarter21', 'Sophie', 'Carter', Administrator],
  ['dmelnyk77', 'Dmytro', 'Melnyk', Driver],
  ['akowalska', 'Anna', 'Kowalska', Administrator],
  ['lfischer90', 'Lukas', 'Fischer', Driver],
  ['ishevchuk', 'Iryna', 'Shevchuk', Driver],
  ['jbennett84', 'James', 'Bennett', Driver],
  ['mrossi1995', 'Marta', 'Rossi', Administrator],
  ['pzielinski', 'Piotr', 'Zielinski', Driver],
  ['ebondar2001', 'Eva', 'Bondar', Driver],
];

export const createDemoUsers = (): UserResponse[] =>
  PEOPLE.map(([username, first_name, last_name, user_type]) => ({
    username,
    first_name,
    last_name,
    email: `${first_name}.${last_name}@example.com`.toLowerCase(),
    user_type,
    password: 'asd%F1gf',
  }));
