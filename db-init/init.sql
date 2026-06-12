-- 1. Tablas independientes (Sin llaves foráneas)
CREATE TABLE public.categorias_insumo (
  id SERIAL PRIMARY KEY,
  nombre text NOT NULL UNIQUE,
  unidad text NOT NULL,
  creado_en timestamp with time zone DEFAULT now()
);

CREATE TABLE public.categorias_producto (
  id SERIAL PRIMARY KEY, 
  nombre text NOT NULL UNIQUE
);

CREATE TABLE public.categorias_gasto (
  id SERIAL PRIMARY KEY,
  nombre text NOT NULL UNIQUE
);

CREATE TABLE public.proveedores (
  id SERIAL PRIMARY KEY,
  nombre text NOT NULL,
  ubicacion text,
  telefono text,
  condicion_pago text DEFAULT 'Al contado'::text,
  activo boolean DEFAULT true,
  creado_en timestamp with time zone DEFAULT now()
);

CREATE TABLE public.trabajadores (
  id SERIAL PRIMARY KEY,
  nombre text NOT NULL,
  rol text,
  salario_mensual numeric NOT NULL,
  horas_dia numeric DEFAULT 8,
  activo boolean DEFAULT true,
  creado_en timestamp with time zone DEFAULT now()
);

CREATE TABLE public.clientes (
  id SERIAL PRIMARY KEY,
  nombre text NOT NULL,
  telefono text,
  direccion text,
  nit_ci text,
  creado_en timestamp with time zone DEFAULT now()
);

-- 2. Tablas de Inventario y Productos
CREATE TABLE public.insumos (
  id SERIAL PRIMARY KEY,
  categoria_id integer NOT NULL REFERENCES public.categorias_insumo(id),
  proveedor_id integer REFERENCES public.proveedores(id),
  nombre text NOT NULL,
  descripcion text,
  precio_unitario numeric NOT NULL,
  stock_actual numeric DEFAULT 0,
  stock_minimo numeric DEFAULT 5,
  creado_en timestamp with time zone DEFAULT now(),
  actualizado_en timestamp with time zone DEFAULT now()
);

CREATE TABLE public.movimientos_inventario (
  id SERIAL PRIMARY KEY,
  insumo_id integer NOT NULL REFERENCES public.insumos(id),
  tipo text NOT NULL CHECK (tipo IN ('entrada', 'salida', 'ajuste')),
  cantidad numeric NOT NULL,
  stock_antes numeric,
  stock_despues numeric,
  motivo text,
  referencia_id integer,
  registrado_en timestamp with time zone DEFAULT now()
);

CREATE TABLE public.productos_terminados (
  id SERIAL PRIMARY KEY,
  nombre text NOT NULL,
  categoria text NOT NULL, -- Se eliminó el CHECK constraint para permitir cualquier categoría
  descripcion text,
  tiempo_produccion integer NOT NULL,
  precio_venta numeric,
  stock_actual integer DEFAULT 0,
  activo boolean DEFAULT true,
  creado_en timestamp with time zone DEFAULT now()
);

CREATE TABLE public.receta_producto (
  id SERIAL PRIMARY KEY,
  producto_id integer NOT NULL REFERENCES public.productos_terminados(id),
  insumo_id integer NOT NULL REFERENCES public.insumos(id),
  cantidad numeric NOT NULL,
  notas text,
  margen_error numeric DEFAULT 5.00
);

-- 3. Tablas de Ventas y Pedidos
CREATE TABLE public.pedidos_cliente (
  id SERIAL PRIMARY KEY,
  cliente_id integer NOT NULL REFERENCES public.clientes(id),
  trabajador_id integer REFERENCES public.trabajadores(id), -- Añadido desde el ALTER TABLE
  fecha_pedido date DEFAULT CURRENT_DATE,
  fecha_entrega date,
  estado text DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'en_produccion', 'entregado', 'cancelado')),
  notas text,
  total_bs numeric,
  creado_en timestamp with time zone DEFAULT now()
);

CREATE TABLE public.detalle_pedido_cliente (
  id SERIAL PRIMARY KEY,
  pedido_id integer NOT NULL REFERENCES public.pedidos_cliente(id),
  producto_id integer NOT NULL REFERENCES public.productos_terminados(id),
  cantidad integer NOT NULL CHECK (cantidad > 0),
  precio_unitario numeric,
  subtotal_bs numeric
);

CREATE TABLE public.ventas (
  id SERIAL PRIMARY KEY,
  pedido_id integer REFERENCES public.pedidos_cliente(id),
  cliente_id integer NOT NULL REFERENCES public.clientes(id),
  fecha_venta date DEFAULT CURRENT_DATE,
  subtotal_bs numeric NOT NULL DEFAULT 0,
  descuento_bs numeric DEFAULT 0,
  total_bs numeric GENERATED ALWAYS AS (subtotal_bs - descuento_bs) STORED,
  estado_cobro text DEFAULT 'pendiente' CHECK (estado_cobro IN ('pendiente', 'cobrado_parcial', 'cobrado_total')),
  notas text,
  creado_en timestamp with time zone DEFAULT now()
);

CREATE TABLE public.cobros (
  id SERIAL PRIMARY KEY,
  venta_id integer NOT NULL REFERENCES public.ventas(id),
  fecha date DEFAULT CURRENT_DATE,
  monto_bs numeric NOT NULL CHECK (monto_bs > 0),
  forma_pago text NOT NULL CHECK (forma_pago IN ('efectivo', 'QR', 'transferencia', 'crédito', 'otro')),
  referencia text,
  notas text,
  registrado_en timestamp with time zone DEFAULT now()
);

-- 4. Tablas de Costos, Gastos y Producción
CREATE TABLE public.gastos_operativos (
  id SERIAL PRIMARY KEY,
  categoria_id integer NOT NULL REFERENCES public.categorias_gasto(id),
  fecha date DEFAULT CURRENT_DATE,
  descripcion text,
  monto_bs numeric NOT NULL CHECK (monto_bs > 0),
  comprobante text,
  registrado_en timestamp with time zone DEFAULT now()
);

CREATE TABLE public.cif_mensual (
  id SERIAL PRIMARY KEY,
  mes date NOT NULL,
  luz_bs numeric DEFAULT 0,
  agua_bs numeric DEFAULT 0,
  internet_bs numeric DEFAULT 0,
  transp_compras_bs numeric DEFAULT 0,
  transp_entregas_bs numeric DEFAULT 0,
  tiempo_perdido_bs numeric DEFAULT 0,
  depreciacion_bs numeric DEFAULT 0,
  mantenimiento_bs numeric DEFAULT 0,
  arriendo_bs numeric DEFAULT 0,
  otros_bs numeric DEFAULT 0,
  minutos_producidos integer DEFAULT 1,
  total_bs numeric GENERATED ALWAYS AS (
    luz_bs + agua_bs + internet_bs + transp_compras_bs + transp_entregas_bs + tiempo_perdido_bs + depreciacion_bs + mantenimiento_bs + arriendo_bs + otros_bs
  ) STORED,
  cif_por_minuto_bs numeric GENERATED ALWAYS AS (
    CASE
      WHEN minutos_producidos > 0 THEN (luz_bs + agua_bs + internet_bs + transp_compras_bs + transp_entregas_bs + tiempo_perdido_bs + depreciacion_bs + mantenimiento_bs + arriendo_bs + otros_bs) / minutos_producidos::numeric
      ELSE 0::numeric
    END
  ) STORED
);

CREATE TABLE public.cuotas_rts (
  id SERIAL PRIMARY KEY,
  bimestre text NOT NULL,
  mes_inicio date NOT NULL,
  mes_fin date NOT NULL,
  ventas_acumuladas_bs numeric DEFAULT 0,
  categoria_rts text,
  cuota_bs numeric,
  fecha_vencimiento date,
  fecha_pago date,
  monto_pagado_bs numeric,
  comprobante text,
  estado text DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'pagado', 'vencido')),
  notas text,
  creado_en timestamp with time zone DEFAULT now()
);

CREATE TABLE public.ordenes_produccion (
  id SERIAL PRIMARY KEY,
  numero text NOT NULL UNIQUE,
  tipo_orden text DEFAULT 'anticipada' CHECK (tipo_orden IN ('por_pedido', 'anticipada')),
  pedido_id integer REFERENCES public.pedidos_cliente(id),
  trabajador_id integer REFERENCES public.trabajadores(id), -- Añadido desde el ALTER TABLE
  fecha_inicio date DEFAULT CURRENT_DATE,
  fecha_entrega date,
  estado text DEFAULT 'abierta' CHECK (estado IN ('abierta', 'en_proceso', 'completada', 'cancelada')),
  notas text,
  creado_en timestamp with time zone DEFAULT now()
);

CREATE TABLE public.detalle_orden_produccion (
  id SERIAL PRIMARY KEY,
  orden_id integer NOT NULL REFERENCES public.ordenes_produccion(id),
  producto_id integer NOT NULL REFERENCES public.productos_terminados(id),
  cantidad integer NOT NULL CHECK (cantidad > 0),
  costo_mp_bs numeric,
  costo_mo_bs numeric,
  costo_cif_bs numeric,
  costo_total_bs numeric
);