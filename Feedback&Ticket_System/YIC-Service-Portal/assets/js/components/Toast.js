/* Toast notifications */
class Toast {
  static show(type, message, duration = 3500) {
    const $t = $('<div class="toast" role="alert"></div>').addClass(`toast--${type}`).text(message);
    $('#toasts').append($t);
    setTimeout(() => $t.fadeOut(200, () => $t.remove()), duration);
  }

  static success(message) { Toast.show('success', message); }
  static error(message) { Toast.show('error', message, 5000); }
  static info(message) { Toast.show('info', message); }
}
YIC.Toast = Toast;
