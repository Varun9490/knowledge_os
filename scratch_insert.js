const { Client } = require('pg');

const client = new Client('postgresql://neondb_owner:npg_Lk47PFeTjovh@ep-muddy-hall-adg14qlu-pooler.c-2.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require');

client.connect()
  .then(() => client.query("INSERT INTO workspaces (id, name, slack_team_id) VALUES ('00000000-0000-0000-0000-000000000000', 'Knowledge OS Dev', 'T0BB5S7DC1W') ON CONFLICT DO NOTHING"))
  .then(() => {
    console.log('Inserted default workspace');
    return client.end();
  })
  .catch(err => {
    console.log(err);
    return client.end();
  });
