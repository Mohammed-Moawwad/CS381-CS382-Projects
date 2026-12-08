/* Modal dialog with a body, optional footer buttons, and promise-based confirm */
class Modal {
  static stack = [];

  constructor({ title, body, footer = '', wide = false }) {
    this.$backdrop = $(`
      <div class="modal-backdrop">
        <div class="modal ${wide ? 'modal--wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div class="modal__header">
            <h2 id="modal-title"></h2>
            <button type="button" class="modal__close" aria-label="Close">&times;</button>
          </div>
          <div class="modal__body"></div>
          ${footer ? '<div class="modal__footer"></div>' : ''}
        </div>
      </div>`);
    this.$backdrop.find('#modal-title').text(title);
    this.$backdrop.find('.modal__body').html(body);
    if (footer) this.$backdrop.find('.modal__footer').html(footer);
    this.onKey = (e) => {
      if (Modal.stack[Modal.stack.length - 1] !== this) return; // only the top-most dialog reacts
      if (e.key === 'Escape') { this.close(); return; }
      if (e.key !== 'Tab') return;
      // Keep keyboard focus inside the dialog while it is open
      const $items = this.$el.find('a[href], button:not(:disabled), input:not(:disabled), select, textarea').filter(':visible');
      if (!$items.length) return;
      const first = $items[0];
      const last = $items[$items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
  }

  get $el() { return this.$backdrop.find('.modal'); }

  open() {
    this.previousFocus = document.activeElement;
    Modal.stack.push(this);
    $('#modal-root').append(this.$backdrop);
    this.$backdrop.on('click', (e) => { if (e.target === this.$backdrop[0]) this.close(); });
    this.$backdrop.find('.modal__close').on('click', () => this.close());
    $(document).on('keydown', this.onKey);
    this.$backdrop.find('input, select, textarea, button').not('.modal__close').first().trigger('focus');
    return this;
  }

  close() {
    $(document).off('keydown', this.onKey);
    Modal.stack = Modal.stack.filter((m) => m !== this);
    this.$backdrop.remove();
    if (this.previousFocus && document.contains(this.previousFocus)) this.previousFocus.focus();
    if (this.onClose) this.onClose();
  }

  static confirm(message, confirmLabel = 'Confirm') {
    return new Promise((resolve) => {
      const modal = new Modal({
        title: 'Please confirm',
        body: `<p></p>`,
        footer: `<button type="button" class="btn btn--secondary" data-act="cancel">Cancel</button>
                 <button type="button" class="btn btn--danger" data-act="ok"></button>`
      });
      modal.$el.find('.modal__body p').text(message);
      modal.$el.find('[data-act="ok"]').text(confirmLabel);
      let answered = false;
      const answer = (v) => { answered = true; modal.close(); resolve(v); };
      modal.onClose = () => { if (!answered) resolve(false); };
      modal.open();
      modal.$el.on('click', '[data-act="ok"]', () => answer(true));
      modal.$el.on('click', '[data-act="cancel"]', () => answer(false));
    });
  }
}
YIC.Modal = Modal;
