class User extends YIC.BaseModel {
  get isAdmin() { return this.role === 'admin'; }
  get isStudent() { return this.role === 'student'; }
  get isTechnician() { return this.role === 'staff' && !!Number(this.is_technician); }

  get roleLabel() {
    if (this.isTechnician) return 'IT technician';
    if (this.role === 'staff') return 'IT technician';
    return this.role;
  }

  get initials() { return YIC.util.initials(this.full_name); }
}
YIC.User = User;
