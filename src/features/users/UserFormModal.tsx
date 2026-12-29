import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { createUser, updateUser } from '@/api/users';
import { Button } from '@/components/ui/Button';
import { Field, FormGrid, Input, Select } from '@/components/ui/Form';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { getErrorMessage } from '@/lib/errors';
import type { Role, UserCreatePayload, UserDTO, UserUpdatePayload } from '@/types';

const ROLES: Role[] = ['ADMIN', 'STAFF', 'SALER'];

interface UserFormModalProps {
  open: boolean;
  /** null means "create a new user". */
  user: UserDTO | null;
  onClose: () => void;
  onSaved: () => void;
}

export function UserFormModal({ open, user, onClose, onSaved }: UserFormModalProps) {
  const toast = useToast();
  const isEdit = user !== null;

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('SALER');
  const [enabled, setEnabled] = useState(true);
  const [usernameError, setUsernameError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setUsername(user?.username ?? '');
    setPassword('');
    setRole(user?.role ?? 'SALER');
    setEnabled(user?.enabled ?? true);
    setUsernameError('');
    setPasswordError('');
    setBusy(false);
  }, [open, user]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanUsername = username.trim();

    if (!isEdit) {
      if (!cleanUsername) {
        setUsernameError('Username is required.');
        return;
      }
      if (!password) {
        setPasswordError('Password is required.');
        return;
      }
    }
    if (password && password.length < 6) {
      setPasswordError('Password must be at least 6 characters.');
      return;
    }

    setBusy(true);
    try {
      if (isEdit && user) {
        const payload: UserUpdatePayload = { role, enabled };
        if (password) payload.password = password;
        await updateUser(user.id, payload);
        toast.success(`User "${user.username}" updated.`);
      } else {
        const payload: UserCreatePayload = { username: cleanUsername, password, role };
        await createUser(payload);
        toast.success(`User "${cleanUsername}" created with role ${role}.`);
      }
      onSaved();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={busy ? () => undefined : onClose}
      title={isEdit ? `Edit user #${user?.id}` : 'New user'}
      description={
        isEdit
          ? `Update role, status or password for ${user?.username}. Role changes apply immediately.`
          : 'Only ADMIN can create ADMIN, STAFF, or SALER accounts here.'
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="user-form" loading={busy}>
            {isEdit ? 'Save changes' : 'Create user'}
          </Button>
        </>
      }
    >
      <form id="user-form" className="form" onSubmit={handleSubmit} noValidate>
        <FormGrid>
          <Field
            label="Username"
            htmlFor="user-username"
            required={!isEdit}
            error={usernameError}
            hint={isEdit ? 'Username cannot be changed.' : undefined}
          >
            <Input
              id="user-username"
              value={username}
              disabled={isEdit}
              onChange={(event) => {
                setUsername(event.target.value);
                if (usernameError) setUsernameError('');
              }}
              placeholder="e.g. staff2"
              maxLength={100}
              invalid={Boolean(usernameError)}
              autoFocus={!isEdit}
            />
          </Field>

          <Field label="Role" htmlFor="user-role" required hint="ADMIN, STAFF, or SALER.">
            <Select
              id="user-role"
              value={role}
              onChange={(event) => setRole(event.target.value as Role)}
            >
              {ROLES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
          </Field>
        </FormGrid>

        <Field
          label={isEdit ? 'New password' : 'Password'}
          htmlFor="user-password"
          required={!isEdit}
          error={passwordError}
          hint={isEdit ? 'Leave blank to keep the current password.' : 'At least 6 characters.'}
        >
          <Input
            id="user-password"
            type="password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              if (passwordError) setPasswordError('');
            }}
            placeholder={isEdit ? 'Leave blank to keep current' : 'Minimum 6 characters'}
            invalid={Boolean(passwordError)}
            autoComplete="new-password"
          />
        </Field>

        {isEdit && (
          <Field label="Account status" htmlFor="user-enabled">
            <Select
              id="user-enabled"
              value={String(enabled)}
              onChange={(event) => setEnabled(event.target.value === 'true')}
            >
              <option value="true">Active — can log in</option>
              <option value="false">Disabled — blocked immediately</option>
            </Select>
          </Field>
        )}
      </form>
    </Modal>
  );
}
