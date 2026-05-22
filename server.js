/*  server.js  —  UserWise frontend server
    Serves the frontend with clean URLs (no .html extension)

    Install:  npm install express
    Run:      node server.js
    Access:   http://192.168.3.140:8080/
              http://192.168.3.140:8080/login
              http://192.168.3.140:8080/dashboard
*/

const express = require('express');
const path = require('path');
const app = express();

const PORT = 8080;
const FRONTEND = path.join(__dirname); // server.js lives in the frontend folder

/* ── Serve static assets (css, js, images, etc.) ── */
app.use(express.static(FRONTEND, { extensions: [] }));

/* ── Clean URL routes ── */

// Root → dashboard (redirect to login if no session handled client-side)
app.get('/', (req, res) => {
    res.sendFile(path.join(FRONTEND, 'index.html'));
});

// /login → login.html
app.get('/login', (req, res) => {
    res.sendFile(path.join(FRONTEND, 'login.html'));
});

// /dashboard → index.html
app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(FRONTEND, 'index.html'));
});

/* ── Catch-all: redirect unknown routes to login ── */
app.use((req, res) => {
    res.redirect('/login');
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`UserWise frontend running at:`);
    console.log(`  http://localhost:${PORT}/`);
    console.log(`  http://192.168.3.140:${PORT}/`);
    console.log(`\nRoutes:`);
    console.log(`  /        → dashboard`);
    console.log(`  /login   → login page`);
    console.log(`  /dashboard → dashboard`);
});
