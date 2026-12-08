class TicketItem extends YIC.BaseModel {
  static FLOW = { open: ['in_progress'], in_progress: ['resolved'], resolved: ['closed', 'open'] };

  get isActive() { return this.status === 'open' || this.status === 'in_progress'; }
  get isResolved() { return this.status === 'resolved' || this.status === 'closed'; }

  canEdit(user) { return this.reporter_id === user.id && this.status === 'open' && !this.assigned_to; }
  canAssign(user) { return user.role === 'admin' && this.status !== 'closed'; }

  // Status changes the given user may perform on this ticket
  nextStatuses(user) {
    const next = TicketItem.FLOW[this.status] || [];
    return next.filter((s) => {
      if (user.role === 'admin') return true;
      if (['in_progress', 'resolved'].includes(s)) return this.assigned_to === user.id;
      return this.reporter_id === user.id && this.status === 'resolved';
    });
  }

  canRate(user) { return this.reporter_id === user.id && this.isResolved && !this.satisfaction_rating; }
}
YIC.TicketItem = TicketItem;
