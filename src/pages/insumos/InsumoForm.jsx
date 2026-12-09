import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Save, X } from 'lucide-react';
import { Field } from '../../components/ui';
import { CATEGORIAS_INSUMO, UNIDADES_MEDIDA } from './constants';
import { formatPrecioUnitario } from '../../utils/format';

const schema = z.object({
  nombre: z.string().min(1, 'Ingrese el nombre del insumo'),
  // Stock: ningún costo lo usa.
  cantidad: z.coerce.number({ message: 'Ingrese el stock' }),
  unidad_medida: z.string().min(1, 'Seleccione la unidad'),
  // Unidades que trae la presentación de compra (una bolsa de 25000 GR).
  presentacion_cantidad: z.coerce
    .number({ message: 'Ingrese la presentación' })
    .gt(0, 'La presentación debe ser mayor que cero'),
  // Precio de la presentación, no de una unidad.
  precio: z.coerce.number({ message: 'Ingrese el precio' }),
  categoria: z.enum(['MATERIA_PRIMA', 'EMPAQUE']),
});

const precioUnitario = (precio, presentacion) => {
  const p = Number(precio);
  const q = Number(presentacion);
  return q > 0 && Number.isFinite(p) ? p / q : null;
};

export const InsumoForm = ({ initialData, onSubmit, onCancel, saving }) => {
  const { register, handleSubmit, control, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      nombre: '', cantidad: '', unidad_medida: '', precio: '', categoria: 'MATERIA_PRIMA',
      ...initialData,
      // Un insumo sin presentación llega con null: se deja vacío para que la carguen.
      presentacion_cantidad: initialData?.presentacion_cantidad ?? '',
    },
  });
  const [unidad, precio, presentacion] = useWatch({
    control, name: ['unidad_medida', 'precio', 'presentacion_cantidad'],
  });
  const unitario = precioUnitario(precio, presentacion);

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div className="card">
        <div className="card-header"><h3 className="card-title">Información del Insumo</h3></div>
        <div className="card-body form-row">
          {initialData?.id != null && (
            <Field label="Id" size="xs">
              <input className="form-input" value={initialData.id} readOnly style={{ background: 'var(--gray-50)' }} />
            </Field>
          )}
          <Field label="Nombre" required error={errors.nombre?.message}>
            <input {...register('nombre')} className={`form-input ${errors.nombre ? 'error' : ''}`} placeholder="Nombre del insumo" />
          </Field>
          <Field label="Stock" required error={errors.cantidad?.message} size="sm">
            <input
              {...register('cantidad')}
              type="number"
              step="any"
              className={`form-input ${errors.cantidad ? 'error' : ''}`}
            />
          </Field>
          <Field label="Unidad de Medida" required error={errors.unidad_medida?.message} size="md">
            <select {...register('unidad_medida')} className={`form-select ${errors.unidad_medida ? 'error' : ''}`}>
              <option value="">Seleccione unidad</option>
              {UNIDADES_MEDIDA.map(u => <option key={u.value} value={u.value}>{u.label}</option>)}
            </select>
          </Field>
          <Field label="Categoría" required size="sm" hint="El empaque se informa aparte y no lleva merma">
            <select {...register('categoria')} className="form-select">
              {CATEGORIAS_INSUMO.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </Field>
          <Field label="Presentación" required error={errors.presentacion_cantidad?.message} size="sm">
            <input
              {...register('presentacion_cantidad')}
              type="number"
              step="any"
              min="0"
              className={`form-input ${errors.presentacion_cantidad ? 'error' : ''}`}
              placeholder={unidad ? `${unidad} por presentación` : 'Unidades por presentación'}
            />
          </Field>
          <Field label="Precio de la presentación" required error={errors.precio?.message} size="sm">
            <input {...register('precio')} type="number" step="0.01" className={`form-input ${errors.precio ? 'error' : ''}`} placeholder="0.00" />
          </Field>
          <Field label={unidad ? `Precio unitario (por ${unidad})` : 'Precio unitario'} size="sm">
            <input
              className="form-input"
              value={unitario == null ? '—' : formatPrecioUnitario(unitario)}
              readOnly
              tabIndex={-1}
              style={{ background: 'var(--gray-50)' }}
            />
          </Field>
        </div>
        <div className="card-footer">
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={saving}>
              <X size={16} /> Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <span className="spinner" style={{ width: 16, height: 16 }} /> : <Save size={16} />}
              {saving ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
};
