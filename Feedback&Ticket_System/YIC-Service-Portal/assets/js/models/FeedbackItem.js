class FeedbackItem extends YIC.BaseModel {
  get isLocked() { return this.status !== 'new'; }
  canEdit(user) { return user.role === 'student' && this.mine && !this.isLocked; }
  canDelete(user) { return this.canEdit(user); }
  get shortComment() { return this.comment.length > 90 ? this.comment.slice(0, 90) + '...' : this.comment; }
}
YIC.FeedbackItem = FeedbackItem;
