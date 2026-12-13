/* eslint-disable @typescript-eslint/no-require-imports */
require("dotenv").config();
const { Client } = require("pg");

(async () => {
  const client = new Client({
    connectionString: process.env.DATABASE_URL_UNPOOLED,
  });
  await client.connect();
  const users = await client.query('select count(*)::int as n from "User"');
  const violations = await client.query(
    'select count(*)::int as n from "Violation"',
  );
  const payments = await client.query(
    'select count(*)::int as n from "Payment"',
  );
  console.log(
    `users=${users.rows[0].n} violations=${violations.rows[0].n} payments=${payments.rows[0].n}`,
  );
  const pending = await client.query(
    `select "referenceNumber", status, "fineAmountSnapshot"::text as amount
     from "Violation" where status = 'PENDING'
     order by "createdAt" desc limit 5`,
  );
  console.log(JSON.stringify(pending.rows, null, 2));
  const e2ePayments = await client.query(
    `select p."paymentReference", p.amount::text, p.status, v."referenceNumber", p.notes
     from "Payment" p join "Violation" v on v.id = p."violationId"
     where p.notes like 'E2E navigateur%'
     order by p."createdAt"`,
  );
  console.log(JSON.stringify(e2ePayments.rows, null, 2));
  await client.end();
})().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
