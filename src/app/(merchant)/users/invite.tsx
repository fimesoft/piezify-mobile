import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { isGod } from '@/features/auth/roles';
import { useSession } from '@/features/auth/session';
import { manageApi } from '@/features/manage/api';
import { manageErrorMessage } from '@/features/manage/errors';
import { ErrorText, Segmented } from '@/features/manage/ui';
import { Button, Screen, TextField } from '@/shared/ui';
import { typography } from '@/shared/theme';

type InviteRole = 'SELLER' | 'MODERATOR';
const ROLES: readonly { value: InviteRole; label: string }[] = [
  { value: 'SELLER', label: 'Vendedor' },
  { value: 'MODERATOR', label: 'Encargado' },
];

export default function Invite() {
  const { user } = useSession();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<InviteRole>('SELLER');
  // Un encargado solo invita a su propio local (regla de la API); el administrador elige.
  const [branchId, setBranchId] = useState<string>(user?.branchId ?? '');
  const [error, setError] = useState<string | null>(null);
  const branches = useQuery({ queryKey: ['panel', 'branches'], queryFn: ({ signal }) => manageApi.branches(signal), enabled: isGod(user?.role) });
  const invite = useMutation({
    mutationFn: manageApi.inviteUser,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['panel', 'users'] });
      router.back();
    },
  });

  const submit = () => {
    const value = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(value)) return setError('Ingresá un correo válido.');
    setError(null);
    invite.mutate({ email: value, role, branchId: branchId || undefined }, { onError: (err) => setError(manageErrorMessage(err)) });
  };

  return (
    <Screen scroll>
      <Text style={typography.body}>Le enviamos un correo para que active su cuenta.</Text>
      <TextField label="Correo" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="off" />
      <Segmented label="Rol" options={ROLES} value={role} onChange={setRole} />
      {branches.data?.length ? (
        <Segmented
          label="Local"
          options={branches.data.map((b) => ({ value: b.id, label: b.name }))}
          value={branchId}
          onChange={setBranchId}
        />
      ) : null}
      <ErrorText message={error} />
      <Button label="Invitar" loading={invite.isPending} onPress={submit} />
    </Screen>
  );
}
