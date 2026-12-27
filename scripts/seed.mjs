#!/usr/bin/env node
import { randomBytes, scryptSync } from "node:crypto";
import pg from "pg";

const DEMO_PASSWORD = "LexiaDemo2026!";

function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$16384$8$1$${salt.toString("hex")}$${hash.toString("hex")}`;
}

const clients = [
  ["cli-andinas", "Inversiones Andinas del Pacífico S.A.C.", "20512345678", "Persona Jurídica", "Carla Mendoza", "carla.mendoza@andinas.pe", "+51 1 445 2100", "Cliente corporativo. Prefiere comunicaciones por correo y reuniones quincenales."],
  ["cli-pacifico", "Corporación Pacífico Andino S.A.C.", "20487654321", "Persona Jurídica", "Jorge Salazar", "jorge.salazar@pacificoandino.pe", "+51 1 612 3344", "Grupo con asuntos laborales y de contratos de servicios."],
  ["cli-austral", "Fondo Austral Partners", "20611223344", "Persona Jurídica", "Patricia León", "patricia.leon@australpartners.pe", "+51 1 700 8899", "Fondo en evaluación de adquisición. Data room restringido."],
  ["cli-costaverde", "Inmobiliaria Costa Verde S.A.C.", "20599887766", "Persona Jurídica", "Luis Herrera", "luis.herrera@costaverde.pe", "+51 1 255 7788", "Arrendadora. Encargó el desalojo de Av. Arequipa."],
];

const cases = [
  ["mat-0142", "cli-andinas", "EXP-2026-0142", "Arrendamiento de local comercial en Miraflores", "Arrendamiento Miraflores", "Asesorado", "Inmobiliaria Costa Verde S.A.C.", "Corporativo / inmobiliario", "Centro de Arbitraje de la Cámara de Comercio de Lima", "en espera", "Mateo Ríos", "Revisión y negociación del arrendamiento de la oficina 802 de Av. José Pardo 610.", "El cliente rechazó la renta en dólares. Pendiente carta fianza y cláusula de datos."],
  ["mat-0118", "cli-pacifico", "EXP-2026-0118", "Locación de servicios de implementación ERP", "Implementación ERP", "Asesorado", "Andes Digital Consulting S.A.C.", "Contratos comerciales", "Jueces civiles de Lima", "activo", "Mateo Ríos", "Ajuste de honorarios, hitos y cronograma de la implementación del ERP.", "Hay dos montos de honorarios en el borrador. Pedir aclaración antes de firmar."],
  ["mat-0097", "cli-austral", "EXP-2026-0097", "NDA para adquisición", "NDA adquisición", "Asesorado", "Inversiones Andinas del Pacífico S.A.C.", "M&A", "Cámara de Comercio de Lima", "activo", "Elena Vargas", "Confidencialidad y data room para evaluar una potencial adquisición.", "La penalidad de US$ 250,000 y el fuero abierto siguen observados."],
  ["mat-0064", "cli-costaverde", "EXP-2026-0064", "Desalojo por falta de pago en Av. Arequipa", "Desalojo Av. Arequipa", "Demandante", "Comercial Andina S.R.L.", "Litigio civil", "12.° Juzgado Civil de Lima", "activo", "Lucía Paredes", "Demanda de desalojo. El juzgado observó el petitorio y la liquidación.", "Contrastar acta de entrega, carta notarial y factura antes de subsanar."],
  ["mat-0081", "cli-pacifico", "EXP-2026-0081", "Contrato de trabajo sujeto a modalidad", "Contrato modal", "Asesorado", "Rosa Quispe Huamán", "Laboral", "Juzgados laborales de Lima", "cerrado", "Elena Vargas", "Contrato modal y liquidación de beneficios al cierre del plazo.", "Boletas y liquidación entregadas el 15 de diciembre de 2026."],
];

async function main() {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    console.error("Configure DATABASE_URL para ejecutar el seed.");
    process.exit(1);
  }

  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `INSERT INTO firms (id, name) VALUES ($1, $2) ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name`,
      ["firm-vargas", "Vargas & Asociados"],
    );

    const passwordHash = hashPassword(DEMO_PASSWORD);
    const users = [
      ["usr-elena", "elena.vargas@estudio.pe", "Elena Vargas", "socio"],
      ["usr-mateo", "mateo.rios@estudio.pe", "Mateo Ríos", "abogado"],
      ["usr-lucia", "lucia.paredes@estudio.pe", "Lucía Paredes", "practicante"],
    ];
    for (const [id, email, name, role] of users) {
      await client.query(
        `INSERT INTO users (id, firm_id, email, name, role, password_hash)
         VALUES ($1, 'firm-vargas', $2, $3, $4, $5)
         ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, name = EXCLUDED.name, role = EXCLUDED.role`,
        [id, email, name, role, passwordHash],
      );
    }

    for (const row of clients) {
      await client.query(
        `INSERT INTO clients (id, firm_id, name, tax_id, kind, contact, email, phone, notes)
         VALUES ($1, 'firm-vargas', $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name, tax_id = EXCLUDED.tax_id, kind = EXCLUDED.kind,
           contact = EXCLUDED.contact, email = EXCLUDED.email, phone = EXCLUDED.phone, notes = EXCLUDED.notes`,
        row,
      );
    }

    for (const row of cases) {
      await client.query(
        `INSERT INTO cases (
           id, firm_id, client_id, code, title, tag, represented_party, counterparty,
           area, forum, status, lawyer, description, notes
         ) VALUES ($1, 'firm-vargas', $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         ON CONFLICT (id) DO UPDATE SET
           client_id = EXCLUDED.client_id, code = EXCLUDED.code, title = EXCLUDED.title, tag = EXCLUDED.tag,
           represented_party = EXCLUDED.represented_party, counterparty = EXCLUDED.counterparty,
           area = EXCLUDED.area, forum = EXCLUDED.forum, status = EXCLUDED.status, lawyer = EXCLUDED.lawyer,
           description = EXCLUDED.description, notes = EXCLUDED.notes`,
        row,
      );
    }

    await client.query("COMMIT");
    console.log("Seed listo: estudio Vargas & Asociados, usuarios, clientes y casos.");
    console.log("Acceso demo: elena.vargas@estudio.pe / LexiaDemo2026!");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
