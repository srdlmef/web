CREATE TYPE "public"."estado_reserva" AS ENUM('pendiente', 'aprobada', 'denegada', 'cancelada');--> statement-breakpoint
CREATE TYPE "public"."organiza" AS ENUM('delegacion', 'otro');--> statement-breakpoint
CREATE TYPE "public"."origen_reserva" AS ENUM('web', 'panel', 'actividad');--> statement-breakpoint
CREATE TYPE "public"."tipo_recurso" AS ENUM('pdf', 'video', 'web');--> statement-breakpoint
CREATE TABLE "actividades" (
	"id" serial PRIMARY KEY NOT NULL,
	"titulo" text NOT NULL,
	"desde" date NOT NULL,
	"hasta" date NOT NULL,
	"lugar" text NOT NULL,
	"casa_id" integer,
	"organiza" "organiza" NOT NULL,
	"para" text NOT NULL,
	"descripcion" text DEFAULT '' NOT NULL,
	"enlace" text,
	"visible" boolean DEFAULT true NOT NULL,
	"clave_import" text,
	CONSTRAINT "actividades_clave_import_unique" UNIQUE("clave_import")
);
--> statement-breakpoint
CREATE TABLE "casas" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"nombre" text NOT NULL,
	"codigo" varchar(2) NOT NULL,
	"color" text NOT NULL,
	"zona" text NOT NULL,
	"lugar" text NOT NULL,
	"plazas" integer,
	"descripcion" text DEFAULT '' NOT NULL,
	"fotos" text[] DEFAULT '{}'::text[] NOT NULL,
	"contacto" text,
	"solicitable" boolean DEFAULT false NOT NULL,
	"url_externa" text,
	"visible" boolean DEFAULT true NOT NULL,
	"orden" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "casas_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "categorias_recurso" (
	"id" serial PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	"orden" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "centros" (
	"id" serial PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	"activo" boolean DEFAULT true NOT NULL,
	CONSTRAINT "centros_nombre_unique" UNIQUE("nombre")
);
--> statement-breakpoint
CREATE TABLE "intentos_solicitud" (
	"id" serial PRIMARY KEY NOT NULL,
	"ip_hash" text NOT NULL,
	"creado" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recursos" (
	"id" serial PRIMARY KEY NOT NULL,
	"categoria_id" integer NOT NULL,
	"titulo" text NOT NULL,
	"descripcion" text DEFAULT '' NOT NULL,
	"tipo" "tipo_recurso" NOT NULL,
	"url" text NOT NULL,
	"orden" integer DEFAULT 0 NOT NULL,
	"visible" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reservas" (
	"id" serial PRIMARY KEY NOT NULL,
	"casa_id" integer NOT NULL,
	"desde" date NOT NULL,
	"hasta" date NOT NULL,
	"tipo_actividad" text NOT NULL,
	"centro_id" integer,
	"centro_otro" text,
	"contacto_nombre" text,
	"contacto_email" text,
	"estado" "estado_reserva" NOT NULL,
	"motivo" text,
	"origen" "origen_reserva" NOT NULL,
	"actividad_id" integer,
	"correo_pendiente" boolean DEFAULT false NOT NULL,
	"creada" timestamp with time zone DEFAULT now() NOT NULL,
	"resuelta" timestamp with time zone,
	"clave_import" text,
	CONSTRAINT "reservas_actividad_id_unique" UNIQUE("actividad_id"),
	CONSTRAINT "reservas_clave_import_unique" UNIQUE("clave_import"),
	CONSTRAINT "reservas_desde_hasta" CHECK ("reservas"."desde" <= "reservas"."hasta")
);
--> statement-breakpoint
ALTER TABLE "actividades" ADD CONSTRAINT "actividades_casa_id_casas_id_fk" FOREIGN KEY ("casa_id") REFERENCES "public"."casas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recursos" ADD CONSTRAINT "recursos_categoria_id_categorias_recurso_id_fk" FOREIGN KEY ("categoria_id") REFERENCES "public"."categorias_recurso"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservas" ADD CONSTRAINT "reservas_casa_id_casas_id_fk" FOREIGN KEY ("casa_id") REFERENCES "public"."casas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservas" ADD CONSTRAINT "reservas_centro_id_centros_id_fk" FOREIGN KEY ("centro_id") REFERENCES "public"."centros"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservas" ADD CONSTRAINT "reservas_actividad_id_actividades_id_fk" FOREIGN KEY ("actividad_id") REFERENCES "public"."actividades"("id") ON DELETE cascade ON UPDATE no action;