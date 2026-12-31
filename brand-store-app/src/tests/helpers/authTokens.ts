import { signAccessToken } from '../../middleware/auth.js';

/** Token JWT bertanda tangan untuk test route. Identitasnya sama dengan token mock lama. */
export const testTokens = {
  get superAdmin() {
    return signAccessToken({
      id: 'super-admin-uuid-001',
      email: 'owner@brandstore.com',
      role: 'super_admin',
    });
  },
  get admin() {
    return signAccessToken({
      id: 'admin-uuid-001',
      email: 'admin@brandstore.com',
      role: 'admin',
    });
  },
  get customer() {
    return signAccessToken({
      id: 'customer-uuid-001',
      email: 'customer@brandstore.com',
      role: 'customer',
    });
  },
  branchAdmin(branchId: string | null = 'branch-jogja') {
    return signAccessToken({
      id: 'branch-admin-uuid-001',
      email: 'branch@brandstore.com',
      role: 'branch_admin',
      branchId,
    });
  },
};
