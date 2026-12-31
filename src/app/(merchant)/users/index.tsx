import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, RefreshControl, Switch, Text, View } from 'react-native';
import { ROLE_LABEL } from '@/features/auth/api';
import { useSession } from '@/features/auth/session';
import { manageApi, type UserRecord } from '@/features/manage/api';
import { manageErrorMessage } from '@/features/manage/errors';
import { ErrorText, listStyles } from '@/features/manage/ui';
import { Button, StateView } from '@/shared/ui';
import { typography } from '@/shared/theme';

export default function Users() {
  const { user: me } = useSession();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const users = useQuery({ queryKey: ['panel', 'users'], queryFn: ({ signal }) => manageApi.users(signal) });
  const onSettled = () => queryClient.invalidateQueries({ queryKey: ['panel', 'users'] });
  const toggle = useMutation({ mutationFn: (u: UserRecord) => manageApi.updateUser(u.id, { active: !u.active }), onSettled });
  const remove = useMutation({ mutationFn: (u: UserRecord) => manageApi.deleteUser(u.id), onSettled });
  const fail = (err: unknown) => setError(manageErrorMessage(err));

  return (
    <FlatList
      data={users.data ?? []}
      keyExtractor={(u) => u.id}
      contentContainerStyle={listStyles.list}
      contentInsetAdjustmentBehavior="automatic"
      ListHeaderComponent={
        <View style={{ gap: 12 }}>
          <Stack.Screen options={{ title: 'Usuarios' }} />
          <Button label="Invitar usuario" onPress={() => router.push('/users/invite')} />
          <ErrorText message={error} />
        </View>
      }
      refreshControl={<RefreshControl refreshing={users.isRefetching} onRefresh={() => void users.refetch()} />}
      renderItem={({ item }) => {
        const self = item.id === me?.id;
        return (
          <View style={listStyles.row}>
            <Text style={typography.label}>{item.email}</Text>
            <Text style={typography.caption}>
              {ROLE_LABEL[item.role] ?? item.role}
              {item.branch ? ` · ${item.branch.name}` : ''}
              {item.isEmailVerified ? '' : ' · Invitación pendiente'}
            </Text>
            {self ? null : (
              <View style={listStyles.between}>
                <View style={[listStyles.between, { flex: 1 }]}>
                  <Text style={typography.body}>Activo</Text>
                  <Switch
                    accessibilityLabel={`Activo: ${item.email}`}
                    value={item.active}
                    disabled={toggle.isPending}
                    onValueChange={() => {
                      setError(null);
                      toggle.mutate(item, { onError: fail });
                    }}
                  />
                </View>
                <Button
                  label="Eliminar"
                  variant="secondary"
                  disabled={remove.isPending}
                  onPress={() =>
                    Alert.alert('Eliminar usuario', item.email, [
                      { text: 'Volver', style: 'cancel' },
                      { text: 'Eliminar', style: 'destructive', onPress: () => remove.mutate(item, { onError: fail }) },
                    ])
                  }
                />
              </View>
            )}
          </View>
        );
      }}
      ListEmptyComponent={
        users.isPending ? (
          <StateView kind="loading" />
        ) : users.isError ? (
          <StateView kind="error" error={users.error} onRetry={() => void users.refetch()} />
        ) : (
          <StateView kind="empty" title="Sin usuarios" />
        )
      }
    />
  );
}
