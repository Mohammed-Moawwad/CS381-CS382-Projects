/* Profile: edit name and change password */
class ProfileView extends YIC.BaseView {
  template() {
    const u = this.user;
    return `
      ${this.header('My profile')}
      <div class="grid grid--2">
        <section class="card">
          <h2>Account</h2>
          <dl class="kv mb-4">
            <dt>Email</dt><dd>${YIC.util.escapeHtml(u.email)}</dd>
            <dt>Role</dt><dd>${YIC.util.escapeHtml(u.roleLabel)}</dd>
            <dt>Department</dt><dd>${YIC.util.escapeHtml(u.department)}</dd>
            ${u.student_no ? `<dt>Student no.</dt><dd>${YIC.util.escapeHtml(u.student_no)}</dd>` : ''}
          </dl>
          <form class="form" id="profile-form">
            <div class="field">
              <label for="full_name">Full name</label>
              <input type="text" id="full_name" name="full_name" value="${YIC.util.escapeHtml(u.full_name)}">
            </div>
            <button class="btn" type="submit">Save changes</button>
          </form>
        </section>
        <section class="card">
          <h2>Change password</h2>
          <form class="form" id="password-form">
            <div class="field">
              <label for="current_password">Current password</label>
              <input type="password" id="current_password" name="current_password" autocomplete="current-password">
            </div>
            <div class="field">
              <label for="new_password">New password</label>
              <input type="password" id="new_password" name="new_password" autocomplete="new-password">
            </div>
            <div class="field">
              <label for="confirm">Confirm new password</label>
              <input type="password" id="confirm" name="confirm" autocomplete="new-password">
            </div>
            <button class="btn" type="submit">Update password</button>
          </form>
        </section>
      </div>`;
  }

  bindEvents() {
    const profile = new YIC.FormValidator(this.$container.find('#profile-form'), { full_name: { label: 'Full name', required: true, min: 3, max: 100 } });
    this.$container.find('#profile-form').on('submit', async (e) => {
      e.preventDefault();
      if (!profile.validate()) return;
      try {
        const updated = await this.api.put('profile', profile.data());
        this.app.auth.user = new YIC.User(updated);
        this.app.renderChrome();
        YIC.Toast.success('Profile updated.');
      } catch (err) {
        if (err.fields) profile.showServerErrors(err.fields); else this.handleError(err);
      }
    });

    const $pw = this.$container.find('#password-form');
    const password = new YIC.FormValidator($pw, {
      current_password: { label: 'Current password', required: true },
      new_password: { label: 'New password', required: true, min: 8 },
      confirm: { label: 'Confirmation', required: true, match: 'new_password' }
    });
    $pw.on('submit', async (e) => {
      e.preventDefault();
      if (!password.validate()) return;
      const { confirm, ...payload } = password.data();
      try {
        await this.api.put('profile/password', payload);
        $pw[0].reset();
        YIC.Toast.success('Password updated.');
      } catch (err) {
        if (err.fields) password.showServerErrors(err.fields); else this.handleError(err);
      }
    });
  }
}
YIC.ProfileView = ProfileView;
