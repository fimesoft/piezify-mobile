import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { canManage } from '@/features/auth/roles';
import { useSession } from '@/features/auth/session';
import { manageApi, type ProductInput } from '@/features/manage/api';
import { manageErrorMessage } from '@/features/manage/errors';
import { Card, ErrorText, listStyles, Segmented } from '@/features/manage/ui';
import { type Product, toAmount } from '@/features/panel/api';
import { useProduct } from '@/features/panel/hooks';
import { optionLabel } from '@/features/storefront/format';
import { Button, Screen, StateView, TextField } from '@/shared/ui';
import { colors, radii, spacing, typography } from '@/shared/theme';

const MAX_IMAGES = 5;

export default function ProductEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { user } = useSession();
  if (!canManage(user?.role)) return <StateView kind="empty" title="Sin permiso para editar productos" />;
  return id ? <EditExisting id={id} /> : <ProductForm />;
}

function EditExisting({ id }: { id: string }) {
  const product = useProduct(id);
  if (product.isPending) return <StateView kind="loading" />;
  if (product.isError) return <StateView kind="error" error={product.error} onRetry={() => void product.refetch()} />;
  return <ProductForm product={product.data} />;
}

const num = (v: string) => Number(v.replace(',', '.'));

function ProductForm({ product }: { product?: Product }) {
  const { user } = useSession();
  const queryClient = useQueryClient();
  const g = product?.globalReplacement;
  const variants = product?.variants?.filter((v) => Object.keys(v.attributes).length > 0) ?? [];
  const [name, setName] = useState(g?.name ?? '');
  const [brand, setBrand] = useState<{ id: number; name: string } | null>(null);
  const [brandSearch, setBrandSearch] = useState(g?.brand?.name ?? '');
  const brandQ = useDeferredValue(brandSearch.trim());
  const [typeId, setTypeId] = useState('');
  const [sku, setSku] = useState(g?.sku ?? '');
  const [price, setPrice] = useState(product ? String(toAmount(product.price)) : '');
  const [cost, setCost] = useState('');
  const [stock, setStock] = useState(product ? String(product.stock) : '0');
  const [active, setActive] = useState(product?.active ?? true);
  const [images, setImages] = useState<string[]>(g?.imageUrl ?? []);
  const [variantEdits, setVariantEdits] = useState(() =>
    variants.map((v) => ({ id: v.id, label: optionLabel(v.attributes), price: String(toAmount(v.price)), stock: String(v.stock), active: v.active })),
  );
  const [error, setError] = useState<string | null>(null);

  const brands = useQuery({
    queryKey: ['panel', 'brands', brandQ],
    queryFn: ({ signal }) => manageApi.brands({ search: brandQ, page: 1, limit: 8 }, signal),
    enabled: brandQ.length >= 2 && brand?.name !== brandSearch,
  });
  const types = useQuery({
    queryKey: ['panel', 'product-types', 'mine'],
    queryFn: ({ signal }) => manageApi.productTypes({ onlyMine: true, isActive: true, page: 1, limit: 100 }, signal),
  });
  const upload = useMutation({ mutationFn: manageApi.uploadImage, onSuccess: (r) => setImages((prev) => [...prev, r.url]) });
  const save = useMutation({
    mutationFn: async (input: ProductInput) => {
      let brandId = brand?.id;
      if (!brandId && brandSearch.trim() && brandSearch.trim() !== g?.brand?.name) brandId = (await manageApi.createBrand(brandSearch.trim())).id;
      const body = { ...input, ...(brandId ? { brandId } : {}) };
      return product ? manageApi.updateProduct(product.id, body) : manageApi.createProduct(body);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['panel'] });
      router.back();
    },
  });
  const remove = useMutation({
    mutationFn: () => manageApi.deleteProduct(product?.id ?? ''),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['panel'] });
      router.dismissTo('/panel/products');
    },
  });

  const pickImage = async (camera: boolean) => {
    setError(null);
    if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return setError('Habilitá la cámara en Ajustes para sacar fotos.');
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };
    const result = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return;
    upload.mutate(
      { uri: asset.uri, name: asset.fileName ?? 'foto.jpg', mimeType: asset.mimeType ?? 'image/jpeg' },
      { onError: (err) => setError(manageErrorMessage(err)) },
    );
  };

  const submit = () => {
    if (!name.trim()) return setError('Ingresá el nombre.');
    if (!product && !brand && !brandSearch.trim()) return setError('Elegí o escribí una marca.');
    const hasVariants = variantEdits.length > 0;
    if (!hasVariants && !(num(price) > 0)) return setError('Ingresá un precio mayor a 0.');
    // La API no permite quitar un SKU: sin este aviso el cambio se ignoraría en silencio.
    if (g?.sku && !sku.trim()) return setError('El SKU no se puede borrar; reemplazalo por otro.');
    if (cost.trim() && !(num(cost) >= 0)) return setError('El costo no es válido.');
    const isStock = (v: string) => v.trim() !== '' && Number.isInteger(num(v)) && num(v) >= 0;
    if (hasVariants ? !variantEdits.every((v) => isStock(v.stock)) : !isStock(stock)) return setError('El stock tiene que ser un número entero, 0 o mayor.');
    if (hasVariants && !variantEdits.every((v) => num(v.price) > 0)) return setError('Cada variante necesita un precio mayor a 0.');
    if (!product && !user?.tenantCountry) return setError('No pudimos saber el país de tu comercio. Volvé a ingresar.');
    setError(null);
    const input: ProductInput = {
      name: name.trim(),
      sku: sku.trim().toUpperCase() || undefined,
      imageUrl: images,
      ...(typeId ? { productTypeId: Number(typeId) } : {}),
      ...(cost.trim() ? { cost: num(cost) } : {}),
      ...(hasVariants
        ? { variants: variantEdits.map((v) => ({ id: v.id, price: num(v.price), stock: num(v.stock), active: v.active })) }
        : { price: num(price), stock: num(stock) }),
      ...(product ? { active } : { countryCode: user?.tenantCountry ?? undefined }),
    };
    save.mutate(input, { onError: (err) => setError(manageErrorMessage(err)) });
  };

  const brandOptions = brands.data?.data ?? [];
  return (
    <Screen scroll>
      <ScrollView horizontal contentContainerStyle={{ gap: spacing.sm }}>
        {images.map((uri) => (
          <Pressable
            key={uri}
            accessibilityRole="button"
            accessibilityLabel="Quitar foto"
            onPress={() => Alert.alert('Quitar foto', undefined, [{ text: 'Volver', style: 'cancel' }, { text: 'Quitar', style: 'destructive', onPress: () => setImages((p) => p.filter((u) => u !== uri)) }])}
          >
            <Image source={{ uri }} style={{ width: 88, height: 88, borderRadius: radii.sm, backgroundColor: colors.surface }} />
          </Pressable>
        ))}
      </ScrollView>
      {images.length < MAX_IMAGES ? (
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <Button label="Sacar foto" variant="secondary" loading={upload.isPending} onPress={() => void pickImage(true)} />
          </View>
          <View style={{ flex: 1 }}>
            <Button label="Elegir foto" variant="secondary" disabled={upload.isPending} onPress={() => void pickImage(false)} />
          </View>
        </View>
      ) : null}
      <TextField label="Nombre" value={name} onChangeText={setName} maxLength={200} />
      <TextField
        label={product ? 'Marca (escribí para cambiarla)' : 'Marca'}
        value={brandSearch}
        onChangeText={(v) => {
          setBrandSearch(v);
          setBrand(null);
        }}
        autoCorrect={false}
      />
      {brandOptions.length && !brand ? (
        <Segmented
          label="Marcas encontradas (si no está, se crea)"
          options={brandOptions.map((b) => ({ value: String(b.id), label: b.name }))}
          value=""
          onChange={(v) => {
            const b = brandOptions.find((x) => String(x.id) === v);
            if (b) {
              setBrand({ id: b.id, name: b.name });
              setBrandSearch(b.name);
            }
          }}
        />
      ) : null}
      {types.data?.data.length ? (
        <Segmented
          label={product?.globalReplacement.productType ? `Tipo (actual: ${product.globalReplacement.productType.name})` : 'Tipo'}
          options={types.data.data.map((t) => ({ value: String(t.id), label: t.name }))}
          value={typeId}
          onChange={setTypeId}
        />
      ) : null}
      <TextField label="SKU (opcional)" value={sku} onChangeText={setSku} autoCapitalize="characters" autoCorrect={false} maxLength={40} />
      <TextField label={product ? 'Costo (vacío: no cambia)' : 'Costo (opcional)'} value={cost} onChangeText={setCost} keyboardType="decimal-pad" />
      {variantEdits.length ? (
        <Card>
          <Text accessibilityRole="header" style={typography.label}>
            Variantes
          </Text>
          {variantEdits.map((v, i) => {
            const set = (patch: Partial<typeof v>) => setVariantEdits((prev) => prev.map((x, j) => (j === i ? { ...x, ...patch } : x)));
            return (
              <View key={v.id} style={{ gap: spacing.xs }}>
                <View style={listStyles.between}>
                  <Text style={[typography.label, { flex: 1 }]}>{v.label}</Text>
                  <Switch accessibilityLabel={`${v.label} activa`} value={v.active} onValueChange={(a) => set({ active: a })} />
                </View>
                <TextField label={`Precio ${v.label}`} value={v.price} onChangeText={(p) => set({ price: p })} keyboardType="decimal-pad" />
                <TextField label={`Stock ${v.label}`} value={v.stock} onChangeText={(s) => set({ stock: s })} keyboardType="number-pad" />
              </View>
            );
          })}
        </Card>
      ) : (
        <>
          <TextField label="Precio" value={price} onChangeText={setPrice} keyboardType="decimal-pad" />
          <TextField label="Stock" value={stock} onChangeText={setStock} keyboardType="number-pad" />
        </>
      )}
      {product ? (
        <View style={listStyles.between}>
          <Text style={typography.label}>Activo</Text>
          <Switch accessibilityLabel="Producto activo" value={active} onValueChange={setActive} />
        </View>
      ) : null}
      <ErrorText message={error} />
      <Button label={product ? 'Guardar cambios' : 'Crear producto'} loading={save.isPending} disabled={upload.isPending} onPress={submit} />
      {product ? (
        <Button
          label="Eliminar producto"
          variant="destructive"
          disabled={remove.isPending}
          onPress={() =>
            Alert.alert('Eliminar producto', product.globalReplacement.name, [
              { text: 'Volver', style: 'cancel' },
              { text: 'Eliminar', style: 'destructive', onPress: () => remove.mutate(undefined, { onError: (err) => setError(manageErrorMessage(err)) }) },
            ])
          }
        />
      ) : null}
    </Screen>
  );
}
