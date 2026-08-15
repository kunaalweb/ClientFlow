'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/lib/toast';
import { Loading, Error as ErrorState } from '@/components/ui/States';
import { initials, formatDate } from '@/lib/utils';
import type { User } from '@/types';

type Section = 'profile' | 'password';

export default function SettingsPage() {
  const { showToast } = useToast();
  const [section, setSection] = useState<Section>('profile');
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [profile, setProfile] = useState({ name: '', email: '' });
  const [profileError, setProfileError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [password, setPassword] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      const me = await apiFetch<User>('/api/users/me');
      setUser(me);
      setProfile({ name: me.name, email: me.email });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load profile. Please try again.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleProfileSubmit(e: FormEvent) {
    e.preventDefault();
    if (savingProfile) return;
    setProfileError(null);
    if (!profile.name.trim()) {
      setProfileError('Name is required');
      return;
    }
    setSavingProfile(true);
    try {
      const updated = await apiFetch<User>('/api/users/me', {
        method: 'PATCH',
        body: JSON.stringify({ name: profile.name.trim(), email: profile.email.trim() })
      });
      setUser(updated);
      setProfile({ name: updated.name, email: updated.email });
      showToast('Profile updated');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Unable to update profile. Please try again.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault();
    if (savingPassword) return;
    setPasswordError(null);

    if (password.newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters');
      return;
    }
    if (password.newPassword !== password.confirmPassword) {
      setPasswordError('Passwords do not match');
      return;
    }

    setSavingPassword(true);
    try {
      await apiFetch('/api/users/me/password', {
        method: 'PATCH',
        body: JSON.stringify({
          currentPassword: password.currentPassword,
          newPassword: password.newPassword
        })
      });
      setPassword({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast('Password updated');
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Unable to update password. Please try again.');
    } finally {
      setSavingPassword(false);
    }
  }

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!user) return <Loading label="Loading settings…" />;

  return (
    <>
      <div className="pg-hd" style={{ marginBottom: 28 }}>
        <div className="pg-eyebrow">Workspace</div>
        <h1 className="pg-title">
          Your <em>settings.</em>
        </h1>
      </div>

      <div className="settings-layout">
        <nav className="settings-nav">
          <button className={`sn-item ${section === 'profile' ? 'active' : ''}`} onClick={() => setSection('profile')}>
            Profile
          </button>
          <button className={`sn-item ${section === 'password' ? 'active' : ''}`} onClick={() => setSection('password')}>
            Change Password
          </button>
        </nav>

        <div className="settings-content">
          {section === 'profile' && (
            <section className="settings-section">
              <h2 className="ss-title">Profile</h2>
              <p className="ss-sub">This is how you appear across ClientFlow.</p>

              <div className="profile-av-wrap">
                <div className="profile-av-big">{initials(user.name)}</div>
                <div className="profile-av-info">
                  <h3>{user.name}</h3>
                  <p>
                    {user.email} · Member since {formatDate(user.createdAt)}
                  </p>
                </div>
              </div>

              <form onSubmit={handleProfileSubmit} noValidate>
                <div className="form-group">
                  <label>NAME</label>
                  <input value={profile.name} onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>EMAIL</label>
                  <input
                    type="email"
                    value={profile.email}
                    onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
                  />
                </div>

                {profileError && <div className="form-error" style={{ marginTop: 12 }}>{profileError}</div>}

                <div className="modal-footer">
                  <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                    {savingProfile ? 'Saving…' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </section>
          )}

          {section === 'password' && (
            <section className="settings-section">
              <h2 className="ss-title">Change Password</h2>
              <p className="ss-sub">Use a strong password you do not use anywhere else.</p>

              <form onSubmit={handlePasswordSubmit} noValidate>
                <div className="form-group">
                  <label>CURRENT PASSWORD</label>
                  <input
                    type="password"
                    value={password.currentPassword}
                    onChange={(e) => setPassword((p) => ({ ...p, currentPassword: e.target.value }))}
                  />
                </div>
                <div className="form-row" style={{ marginBottom: 0 }}>
                  <div className="form-group">
                    <label>NEW PASSWORD</label>
                    <input
                      type="password"
                      value={password.newPassword}
                      onChange={(e) => setPassword((p) => ({ ...p, newPassword: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label>CONFIRM NEW PASSWORD</label>
                    <input
                      type="password"
                      value={password.confirmPassword}
                      onChange={(e) => setPassword((p) => ({ ...p, confirmPassword: e.target.value }))}
                    />
                  </div>
                </div>

                {passwordError && <div className="form-error" style={{ marginTop: 12 }}>{passwordError}</div>}

                <div className="modal-footer">
                  <button type="submit" className="btn btn-primary" disabled={savingPassword}>
                    {savingPassword ? 'Updating…' : 'Update Password'}
                  </button>
                </div>
              </form>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
