CREATE TABLE "disponibilidad" (
	"casa_id" integer NOT NULL,
	"dia" date NOT NULL,
	CONSTRAINT "disponibilidad_casa_id_dia_pk" PRIMARY KEY("casa_id","dia")
);
--> statement-breakpoint
ALTER TABLE "disponibilidad" ADD CONSTRAINT "disponibilidad_casa_id_casas_id_fk" FOREIGN KEY ("casa_id") REFERENCES "public"."casas"("id") ON DELETE cascade ON UPDATE no action;