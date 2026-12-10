import { sql } from 'drizzle-orm';
import {
  boolean, check, date, integer, pgEnum, pgTable, primaryKey, serial, text, timestamp, varchar,
} from 'drizzle-orm/pg-core';

export const organizaEnum = pgEnum('organiza', ['delegacion', 'otro']);
export const estadoEnum = pgEnum('estado_reserva', ['pendiente', 'aprobada', 'denegada', 'cancelada']);
export const origenEnum = pgEnum('origen_reserva', ['web', 'panel', 'actividad']);
export const tipoRecursoEnum = pgEnum('tipo_recurso', ['pdf', 'video', 'web', 'imagen']);

export const casas = pgTable('casas', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nombre: text('nombre').notNull(),
  codigo: varchar('codigo', { length: 2 }).notNull(),
  color: text('color').notNull(),
  zona: text('zona').notNull(),
  lugar: text('lugar').notNull(),
  plazas: integer('plazas'),
  descripcion: text('descripcion').notNull().default(''),
  fotos: text('fotos').array().notNull().default(sql`'{}'::text[]`),
  contacto: text('contacto'),
  solicitable: boolean('solicitable').notNull().default(false),
  urlExterna: text('url_externa'),
  visible: boolean('visible').notNull().default(true),
  orden: integer('orden').notNull().default(0),
});

export const centros = pgTable('centros', {
  id: serial('id').primaryKey(),
  nombre: text('nombre').notNull().unique(),
  activo: boolean('activo').notNull().default(true),
});

export const actividades = pgTable('actividades', {
  id: serial('id').primaryKey(),
  titulo: text('titulo').notNull(),
  desde: date('desde', { mode: 'string' }).notNull(),
  hasta: date('hasta', { mode: 'string' }).notNull(),
  lugar: text('lugar').notNull(),
  casaId: integer('casa_id').references(() => casas.id),
  organiza: organizaEnum('organiza').notNull(),
  para: text('para').notNull(),
  descripcion: text('descripcion').notNull().default(''),
  enlace: text('enlace'),
  visible: boolean('visible').notNull().default(true),
  claveImport: text('clave_import').unique(),
});

export const reservas = pgTable('reservas', {
  id: serial('id').primaryKey(),
  casaId: integer('casa_id').notNull().references(() => casas.id),
  desde: date('desde', { mode: 'string' }).notNull(),
  hasta: date('hasta', { mode: 'string' }).notNull(),
  tipoActividad: text('tipo_actividad').notNull(),
  centroId: integer('centro_id').references(() => centros.id),
  centroOtro: text('centro_otro'),
  contactoNombre: text('contacto_nombre'),
  contactoEmail: text('contacto_email'),
  estado: estadoEnum('estado').notNull(),
  motivo: text('motivo'),
  origen: origenEnum('origen').notNull(),
  actividadId: integer('actividad_id').unique().references(() => actividades.id, { onDelete: 'cascade' }),
  correoPendiente: boolean('correo_pendiente').notNull().default(false),
  creada: timestamp('creada', { withTimezone: true }).notNull().defaultNow(),
  resuelta: timestamp('resuelta', { withTimezone: true }),
  claveImport: text('clave_import').unique(),
}, (t) => [check('reservas_desde_hasta', sql`${t.desde} <= ${t.hasta}`)]);

export const disponibilidad = pgTable('disponibilidad', {
  casaId: integer('casa_id').notNull().references(() => casas.id, { onDelete: 'cascade' }),
  dia: date('dia', { mode: 'string' }).notNull(),
}, (t) => [primaryKey({ columns: [t.casaId, t.dia] })]);

export const categoriasRecurso = pgTable('categorias_recurso', {
  id: serial('id').primaryKey(),
  nombre: text('nombre').notNull(),
  orden: integer('orden').notNull().default(0),
});

export const recursos = pgTable('recursos', {
  id: serial('id').primaryKey(),
  categoriaId: integer('categoria_id').notNull().references(() => categoriasRecurso.id),
  titulo: text('titulo').notNull(),
  descripcion: text('descripcion').notNull().default(''),
  tipo: tipoRecursoEnum('tipo').notNull(),
  url: text('url').notNull(),
  orden: integer('orden').notNull().default(0),
  visible: boolean('visible').notNull().default(true),
});

export const intentosSolicitud = pgTable('intentos_solicitud', {
  id: serial('id').primaryKey(),
  ipHash: text('ip_hash').notNull(),
  creado: timestamp('creado', { withTimezone: true }).notNull().defaultNow(),
});

export type Casa = typeof casas.$inferSelect;
export type NuevaCasa = typeof casas.$inferInsert;
export type Centro = typeof centros.$inferSelect;
export type NuevoCentro = typeof centros.$inferInsert;
export type Actividad = typeof actividades.$inferSelect;
export type NuevaActividad = typeof actividades.$inferInsert;
export type Reserva = typeof reservas.$inferSelect;
export type NuevaReserva = typeof reservas.$inferInsert;
export type Disponibilidad = typeof disponibilidad.$inferSelect;
export type CategoriaRecurso = typeof categoriasRecurso.$inferSelect;
export type NuevaCategoriaRecurso = typeof categoriasRecurso.$inferInsert;
export type Recurso = typeof recursos.$inferSelect;
export type NuevoRecurso = typeof recursos.$inferInsert;
export type EstadoReserva = Reserva['estado'];
