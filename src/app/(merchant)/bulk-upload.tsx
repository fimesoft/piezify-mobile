import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import { useEffect, useState } from 'react';
import { Alert, Text } from 'react-native';
import { manageApi } from '@/features/manage/api';
import { manageErrorMessage } from '@/features/manage/errors';
import { Card, ErrorText } from '@/features/manage/ui';
import { Button, Screen } from '@/shared/ui';
import { typography } from '@/shared/theme';

const POLL_MS = 2000;

export default function BulkUpload() {
  const queryClient = useQueryClient();
  const [jobId, setJobId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Encolar un CSV no es idempotente: no se reintenta solo.
  const upload = useMutation({ mutationFn: manageApi.bulkUpload, onSuccess: (r) => setJobId(r.jobId) });
  const job = useQuery({
    queryKey: ['panel', 'bulk', jobId],
    queryFn: ({ signal }) => manageApi.bulkStatus(jobId ?? '', signal),
    enabled: !!jobId,
    refetchInterval: (q) => (q.state.data?.status === 'done' || q.state.data?.status === 'failed' ? false : POLL_MS),
  });
  const finished = job.data?.status === 'done' || job.data?.status === 'failed';
  useEffect(() => {
    if (finished) void queryClient.invalidateQueries({ queryKey: ['panel', 'products'] });
  }, [finished, queryClient]);

  const pick = async () => {
    setError(null);
    const result = await DocumentPicker.getDocumentAsync({ type: ['text/csv', 'text/comma-separated-values', 'public.comma-separated-values-text'], copyToCacheDirectory: true });
    const file = result.canceled ? undefined : result.assets[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv')) return setError('El archivo tiene que ser .csv.');
    Alert.alert('Cargar productos', `Se van a importar los productos de «${file.name}».`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Cargar',
        onPress: () => {
          setJobId(null);
          upload.mutate({ uri: file.uri, name: file.name, mimeType: file.mimeType ?? 'text/csv' }, { onError: (err) => setError(manageErrorMessage(err)) });
        },
      },
    ]);
  };

  const d = job.data;
  return (
    <Screen scroll>
      <Text style={typography.body}>
        Columnas: nombre, marca, tipo, precio_costo, precio_venta, stock. El tipo y el stock son opcionales. Máximo 5 MB.
      </Text>
      <Button label="Elegir archivo CSV" loading={upload.isPending} disabled={!!jobId && !finished} onPress={() => void pick()} />
      <ErrorText message={error ?? (job.isError ? manageErrorMessage(job.error) : null)} />
      {d ? (
        <Card>
          <Text accessibilityLiveRegion="polite" style={typography.heading}>
            {d.status === 'queued' ? 'En cola…' : d.status === 'processing' ? 'Procesando…' : d.status === 'done' ? 'Carga terminada' : 'La carga falló'}
          </Text>
          {d.total != null ? (
            <Text style={typography.body}>
              {d.succeeded ?? 0} de {d.total} filas cargadas · {d.failed ?? 0} con errores
            </Text>
          ) : null}
          {d.brandsCreated ? <Text style={typography.caption}>{d.brandsCreated} marcas nuevas.</Text> : null}
          {d.typeFallbackLines?.length ? (
            <Text style={typography.caption}>Filas con tipo «Otros»: {d.typeFallbackLines.join(', ')}</Text>
          ) : null}
          {d.errors?.map((e) => (
            <Text key={`${e.line}-${e.reason}`} style={typography.caption}>
              Fila {e.line}: {e.reason}
            </Text>
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}
