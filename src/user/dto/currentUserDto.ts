import { UserRole } from '../../common/enums/index.js';

export class currentUserDto {
  userId: number;
  email: string;
  role: UserRole;
  sid: number;
}
