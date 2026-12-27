# La cheie online

Jocul „La cheie, jocul antreprenorilor, ediția 2027”, cu camere online.

- `server.js`: serverul. Ține camerele în memorie și aplică regulile din `engine.js`. Nu are dependențe.
- `public/index.html`: pagina jocului. Merge și singură, fără server, pentru joc pe același ecran.
- `public/sunet/`: melodia și sunetele de zaruri.

Pornire locală: `npm start`, apoi deschide `http://localhost:8430`.

Pe Render: Web Service, runtime Node, build command gol, start command `node server.js`.
Fiecare pagină păstrează o copie criptată a camerei și o dă înapoi serverului după o repornire. Pentru asta serverul are nevoie de variabila de mediu `SECRET`, cu o valoare lungă, aleatoare, care rămâne aceeași între reporniri.
