CREATE EXTENSION IF NOT EXISTS btree_gist;--> statement-breakpoint
ALTER TABLE reservas ADD CONSTRAINT reservas_sin_solape
  EXCLUDE USING gist (casa_id WITH =, daterange(desde, hasta, '[]') WITH &&)
  WHERE (estado IN ('pendiente', 'aprobada'));
