// =========================================================
// PORTFOLIO GAETAN DEMOY - version Persona 3
// =========================================================
document.addEventListener('DOMContentLoaded', () => {

    const body = document.body;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ==========================================
    // 1. HUD : date, moment de la journée, lune
    // ==========================================
    const JOURS = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.'];
    const PHASES = [
        'Nouvelle lune', 'Premier croissant', 'Premier quartier', 'Lune gibbeuse',
        'Pleine lune', 'Lune gibbeuse', 'Dernier quartier', 'Dernier croissant'
    ];

    let darkHourForced = null; // null = automatique (entre 0 h et 1 h)

    function momentDeLaJournee(h) {
        if (h === 0) return 'Heure Sombre';
        if (h < 6) return 'Nuit';
        if (h < 12) return 'Matin';
        if (h < 14) return 'Midi';
        if (h < 18) return 'Après-midi';
        if (h < 22) return 'Soir';
        return 'Nuit';
    }

    // âge de la lune en jours (0 = nouvelle lune), cycle synodique
    function ageDeLaLune(date) {
        const synodique = 29.530588853;
        const reference = Date.UTC(2000, 0, 6, 18, 14); // nouvelle lune connue
        const jours = (date.getTime() - reference) / 86400000;
        return ((jours % synodique) + synodique) % synodique;
    }

    // dessine la partie éclairée de la petite lune du HUD
    function dessinerLune(age) {
        const r = 16, cx = 20, cy = 20;
        const phase = age / 29.530588853;            // 0 -> 1
        const k = Math.cos(phase * 2 * Math.PI);     // 1 (nouvelle) -> -1 (pleine)
        const rx = Math.abs(k) * r;
        const croissant = phase < 0.5;               // la lumière vient de la droite
        const sweepOut = croissant ? 1 : 0;
        const sweepIn = (k > 0) === croissant ? 0 : 1;
        const d = `M ${cx} ${cy - r}
                   A ${r} ${r} 0 0 ${sweepOut} ${cx} ${cy + r}
                   A ${rx} ${r} 0 0 ${sweepIn} ${cx} ${cy - r} Z`;
        document.getElementById('moon-lit').setAttribute('d', d);
        const index = Math.round(phase * 8) % 8;
        document.getElementById('moon-label').textContent = PHASES[index];
    }

    // horloge à côté de la date : les aiguilles tournent toujours vers l'avant
    const horloge = document.getElementById('horloge');
    const aiguilles = { h: 0, m: 0, s: 0 }; // angle total de chaque aiguille

    function tourner(nom, angle) {
        const reste = (((angle - aiguilles[nom]) % 360) + 360) % 360;
        if (reste < 359.99) aiguilles[nom] += reste;
        horloge.querySelector('.aiguille-' + nom).style.transform = `rotate(${aiguilles[nom]}deg)`;
    }

    function majHorloge() {
        const now = new Date();
        const arret = body.classList.contains('dark-hour'); // Heure Sombre : bloquée sur minuit
        const h = now.getHours(), m = now.getMinutes(), sec = now.getSeconds();
        tourner('h', arret ? 0 : (h % 12) * 30 + m / 2);
        tourner('m', arret ? 0 : m * 6 + sec / 10);
        tourner('s', arret ? 0 : sec * 6);
    }

    // quelques tours complets pendant une transition, puis retour à la bonne heure
    let finFolie = 0;
    function affolerHorloge() {
        horloge.classList.add('folle');
        aiguilles.h += 360;
        aiguilles.m += 1080;
        aiguilles.s += 1440;
        majHorloge();
        clearTimeout(finFolie);
        finFolie = setTimeout(() => horloge.classList.remove('folle'), 1500);
    }

    function majHud() {
        const now = new Date();
        const h = now.getHours();
        document.getElementById('hud-month').textContent = now.getMonth() + 1;
        document.getElementById('hud-day').textContent = now.getDate();
        document.getElementById('hud-weekday').textContent = JOURS[now.getDay()];

        const darkHour = darkHourForced === null ? h === 0 : darkHourForced;
        body.classList.toggle('dark-hour', darkHour);
        document.getElementById('hud-time').textContent = darkHour ? 'Heure Sombre' : momentDeLaJournee(h);

        dessinerLune(ageDeLaLune(now));

        majHorloge();

        // aiguilles de l'horloge fantôme
        const min = now.getMinutes();
        document.querySelector('.hand-m').style.transform = `rotate(${min * 6}deg)`;
        document.querySelector('.hand-h').style.transform = `rotate(${(h % 12) * 30 + min / 2}deg)`;
    }

    // graduations de l'horloge
    const ticks = document.querySelector('.clockface .ticks');
    for (let i = 0; i < 12; i++) {
        const a = i * 30 * Math.PI / 180;
        const r1 = i % 3 === 0 ? 62 : 70;
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', 100 + Math.sin(a) * r1);
        line.setAttribute('y1', 100 - Math.cos(a) * r1);
        line.setAttribute('x2', 100 + Math.sin(a) * 78);
        line.setAttribute('y2', 100 - Math.cos(a) * 78);
        ticks.appendChild(line);
    }

    // clic sur le moment de la journée : bascule l'Heure Sombre
    document.getElementById('hud-time').addEventListener('click', e => {
        // clic souris : on rend la main au menu, pour que Entrée ouvre la rubrique
        if (e.detail) {
            e.currentTarget.blur();
            if (!body.classList.contains('is-title') && !panneauOuvert) selectionner(actif, true);
        }
        const actuel = body.classList.contains('dark-hour');
        darkHourForced = !actuel;
        jouer(actuel ? 'temps_repart' : 'heure_sombre');
        majHud();
    });

    majHud();
    setInterval(majHud, 30000);
    setInterval(() => {
        // pendant la folie, on ne touche pas aux aiguilles
        if (!horloge.classList.contains('folle')) majHorloge();
    }, 1000);

    // ==========================================
    // 2. FONDS + TRANSITIONS
    // ==========================================
    // ---------- vidéo de l'écran titre ----------
    // intro.mp4 joue une fois (le plongeon). Quand elle arrive au moment
    // DEBUT_BOUCLE, on bascule sur intro_boucle.mp4, dont la première image
    // est exactement celle-là : la bascule est invisible. La boucle a un
    // fondu fin/début intégré, donc elle tourne sans raccord ni flash.
    const DEBUT_BOUCLE = 2.8; // secondes dans intro.mp4 (= 1re image de intro_boucle.mp4)

    const titleVideo = document.getElementById('title-video');
    const loopVideo = document.getElementById('title-video-b');
    let devant = titleVideo;   // vidéo visible (sert aussi à la transition)
    let boucleOk = false;
    let surveillance = false;

    function videoOk() { body.classList.add('has-title-video'); }
    titleVideo.addEventListener('loadeddata', videoOk);
    if (titleVideo.readyState >= 2) videoOk();

    loopVideo.addEventListener('loadeddata', () => { boucleOk = true; });
    if (loopVideo.readyState >= 2) boucleOk = true;
    loopVideo.addEventListener('error', () => { boucleOk = false; });

    function basculerSurBoucle() {
        loopVideo.currentTime = 0;
        const p = loopVideo.play();
        const montrer = () => {
            loopVideo.style.opacity = 1;
            titleVideo.style.opacity = 0;
            titleVideo.pause();
            devant = loopVideo;
        };
        // on attend que la boucle affiche vraiment sa première image
        if (loopVideo.requestVideoFrameCallback) {
            loopVideo.requestVideoFrameCallback(montrer);
        } else if (p && p.then) {
            p.then(montrer).catch(montrer);
        } else {
            montrer();
        }
    }

    function surveillerIntro() {
        if (!surveillance) return;
        if (boucleOk && titleVideo.currentTime >= DEBUT_BOUCLE) {
            surveillance = false;
            basculerSurBoucle();
            return;
        }
        requestAnimationFrame(surveillerIntro);
    }

    // sans intro_boucle.mp4 : l'intro reste figée sur sa dernière image
    titleVideo.addEventListener('ended', () => {
        if (devant === titleVideo) titleVideo.pause();
    });

    function lancerVideoTitre() {
        if (reduceMotion) return;
        titleVideo.style.opacity = 1;
        loopVideo.style.opacity = 0;
        loopVideo.pause();
        loopVideo.currentTime = 0; // prête sur sa première image
        titleVideo.currentTime = 0;
        titleVideo.play().catch(() => {});
        devant = titleVideo;
        surveillance = true;
        requestAnimationFrame(surveillerIntro);
    }

    function arreterVideoTitre() {
        surveillance = false;
        titleVideo.pause();
        loopVideo.pause();
    }

    lancerVideoTitre();

    // ---------- fond animé (base.mp4, sinon base.gif) ----------
    let base = document.getElementById('base');
    function baseOk() { body.classList.add('has-base'); }

    function baseEnGif() {
        // base.mp4 absent : on remet le GIF d'origine à la place
        const img = document.createElement('img');
        img.className = 'base';
        img.id = 'base';
        img.alt = '';
        img.addEventListener('load', baseOk);
        img.src = '../assets/image/base.gif';
        base.replaceWith(img);
        base = img;
    }

    base.addEventListener('loadeddata', baseOk);
    base.addEventListener('error', baseEnGif);
    if (base.error) baseEnGif();
    else if (base.readyState >= 2) baseOk();
    if (!reduceMotion && base.play) base.play().catch(() => {});

    const shatter = document.getElementById('shatter');
    let enTransition = false;

    const hasard = (a, b) => a + Math.random() * (b - a);

    // ==========================================
    // SON (généré dans le navigateur, aucun fichier)
    // ==========================================
    let sonActif = true;
    try { sonActif = localStorage.getItem('p3-son') !== 'off'; } catch (e) { /* stockage indisponible */ }

    // sons du site : extraits courts rangés dans assets/son
    // (pour en changer un, remplace le fichier en gardant son nom)
    const VOLUMES = {
        curseur: 0.45,                                  // on change de ligne dans le menu
        valider: 0.5,                                   // on ouvre une rubrique
        titre: 0.65,                                    // on lance le site
        onglet: 0.5,                                    // année 1 / année 2
        ouverture: 0.6,                                 // la bande se déchire
        fissure: 0.6,                                   // les fissures courent
        bris: 1,                                        // la bande éclate
        retour: 0.45,                                   // retour au menu
        heure_sombre: 0.8, temps_repart: 0.5,           // Heure Sombre
        son_active: 0.5                                 // on remet le son
    };
    const sons = {};
    Object.keys(VOLUMES).forEach(nom => {
        const a = new Audio(`../assets/son/${nom}.mp3`);
        a.preload = 'auto';
        a.volume = VOLUMES[nom];
        sons[nom] = a;
    });

    function jouer(nom) {
        if (!sonActif) return;
        sons[nom].currentTime = 0;
        // refusé par le navigateur tant que la page n'a reçu ni clic ni touche
        sons[nom].play().catch(() => {});
    }

    // bouton pour couper / remettre le son
    const boutonSon = document.createElement('button');
    boutonSon.type = 'button';
    boutonSon.className = 'sound-toggle';
    function majBoutonSon() {
        boutonSon.classList.toggle('est-coupe', !sonActif);
        boutonSon.innerHTML = `<span class="son-barres" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="son-nom">Son</span><span class="son-etat">${sonActif ? 'On' : 'Off'}</span>`;
        boutonSon.setAttribute('aria-label', 'Son');
        boutonSon.setAttribute('aria-pressed', String(sonActif));
    }
    boutonSon.addEventListener('click', () => {
        sonActif = !sonActif;
        try { localStorage.setItem('p3-son', sonActif ? 'on' : 'off'); } catch (e) { /* rien */ }
        majBoutonSon();
        if (sonActif) jouer('son_active');
        else Object.values(sons).forEach(a => a.pause());
    });
    majBoutonSon();
    document.body.appendChild(boutonSon);

    // ==========================================
    // TRANSITION "REVEIL"
    // le site se déchire : le regard apparaît dans une banderole en papier
    // arraché, les "!!" claquent, puis tout vole en éclats et la page change
    // ==========================================
    // Pour changer l'image : remplace assets/image/regard.jpg, puis ajuste
    // la position des deux yeux ci-dessous (en pixels dans l'image)
    const regard = new Image();
    regard.src = '../assets/image/regard.jpg';
    if (regard.decode) regard.decode().catch(() => {}); // prête avant le premier clic
    const YEUX = { x: 1785, y: 861, ecart: 840 };

    // points d'exclamation, relevés sur une image de 736 x 414
    const EXCLAMATIONS = [
        [[[598, 28], [666, 50], [612, 208], [562, 190]], [[553, 213], [598, 226], [584, 256], [546, 243]]],
        [[[690, 110], [754, 148], [645, 272], [604, 248]], [[583, 270], [627, 297], [600, 330], [564, 302]]]
    ];

    const borne = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
    const sortie = t => 1 - Math.pow(1 - borne(t), 3);
    const rebond = t => { const u = borne(t) - 1; return 1 + 2.7 * u * u * u + 1.7 * u * u; };
    const entre = (a, b, t) => a + (b - a) * t;

    // fissures d'une vitre frappée en un point : des rayons irréguliers,
    // coupés par des anneaux de plus en plus espacés
    function fissurer(cx, cy, portee) {
        const n = 17, anneaux = [0];
        let r = portee * 0.022;
        while (r < portee) { anneaux.push(r); r *= hasard(1.45, 1.85); }
        anneaux.push(portee * 1.3);
        const angles = Array.from({ length: n }, (_, i) => (i + hasard(-0.36, 0.36)) / n * Math.PI * 2);
        // chaque sommet est partagé par ses voisins : les morceaux s'emboîtent exactement
        const sommets = anneaux.map((rayon, j) => angles.map(a => {
            const rr = rayon * hasard(0.8, 1.2), aa = a + (j > 1 ? hasard(-0.07, 0.07) : 0);
            return [cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr];
        }));
        const morceaux = [];
        for (let j = 0; j < anneaux.length - 1; j++) {
            for (let i = 0; i < n; i++) {
                const k = (i + 1) % n;
                const a = sommets[j][i], b = sommets[j + 1][i], d = sommets[j + 1][k], f = sommets[j][k];
                if (j === 0) morceaux.push([a, b, d]);
                else if (Math.random() < 0.45) morceaux.push(...(Math.random() < 0.5 ? [[a, b, d], [a, d, f]] : [[a, b, f], [b, d, f]]));
                else morceaux.push([a, b, d, f]);
            }
        }
        return morceaux;
    }

    function reveil(callback, longue) {
        enTransition = true;
        const W = window.innerWidth, H = window.innerHeight;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const toile = document.createElement('canvas');
        toile.width = W * dpr;
        toile.height = H * dpr;
        shatter.replaceChildren(toile);
        shatter.classList.add('on');
        const c = toile.getContext('2d');
        c.imageSmoothingQuality = 'high';

        // déroulé, en secondes
        const BRIS = longue ? 1.3 : 0.95;
        const IMPACT = BRIS - 0.16;       // les fissures courent avant que tout lâche
        const FIN = BRIS + 1.15;

        // la banderole monte de gauche à droite et s'élargit
        const ligneHaut = x => entre(0.53, 0.15, x / W) * H;
        const ligneBas = x => entre(0.78, 0.62, x / W) * H;
        const axe = x => (ligneHaut(x) + ligneBas(x)) / 2;

        // bord arraché : des pointes irrégulières, jamais deux fois les mêmes
        function arracher(ligne, sens, epaisseur) {
            const pts = [];
            let x = -40;
            while (x < W + 40) {
                const pointe = Math.random() < 0.22 ? hasard(1.2, 2.2) : hasard(0.2, 1);
                pts.push([x, ligne(x) + sens * epaisseur * pointe]);
                x += hasard(0.008, 0.034) * W;
            }
            pts.push([W + 40, ligne(W) + sens * epaisseur]);
            return pts;
        }
        const e = H * 0.016;
        const image = [arracher(ligneHaut, 1, e * 0.7), arracher(ligneBas, -1, e * 0.7)];
        const papier = [arracher(ligneHaut, -1, e), arracher(ligneBas, 1, e)];
        const encre = papier.map((bord, i) => bord.map(([x, y]) => [x + hasard(-4, 4), y + (i ? 1 : -1) * hasard(0.3, 1.1) * e]));

        function tracer([haut, bas], ouvert) {
            const plat = ([x, y]) => [x, entre(axe(x), y, ouvert)];
            c.beginPath();
            haut.forEach(p => c.lineTo(...plat(p)));
            [...bas].reverse().forEach(p => c.lineTo(...plat(p)));
            c.closePath();
        }

        // lambeaux de papier autour de la déchirure
        const lambeaux = Array.from({ length: 9 }, (_, i) => {
            const x = (0.05 + i * 0.08 + hasard(-0.025, 0.025)) * W, haut = i % 2 === 0;
            const l = hasard(0.02, 0.075) * W, h = l * hasard(0.16, 0.3);
            return {
                x, y: haut ? ligneHaut(x) - hasard(0.05, 0.12) * H : ligneBas(x) + hasard(0.04, 0.1) * H,
                a: hasard(-0.6, -0.1), vx: hasard(-30, 30), vy: haut ? -26 : 26,
                forme: [[-l, h], [-l * 0.4, -h * 0.5], [-l * 0.1, 0], [l * 0.3, -h], [l, -h * 0.5], [l * 0.35, h * 0.35], [l * 0.1, h * 0.1], [-l * 0.3, h]]
            };
        });
        const poussieres = Array.from({ length: 60 }, () => ({
            a: hasard(0, 6.3), v: hasard(0.15, 1), t: hasard(1, 3.5)
        }));
        let eclats = [], photo = null;

        function dessinerBande(t) {
            // la déchirure court de gauche à droite en s'ouvrant
            const avance = sortie(t / 0.2);
            const ouvert = Math.max(0.02, rebond((t - 0.05) / 0.26));
            c.save();
            c.beginPath();
            c.rect(0, 0, W * avance, H);
            c.clip();
            tracer(encre, ouvert);
            c.fillStyle = '#05060f';
            c.fill();
            tracer(papier, ouvert);
            c.fillStyle = '#fff';
            c.fill();
            tracer(image, ouvert);
            c.fillStyle = '#19b9ee';
            c.fill();
            c.clip();
            if (regard.naturalWidth) {
                const k = Math.max(W * 0.27 / YEUX.ecart, H * 0.45 / YEUX.y) * (1.12 - 0.1 * sortie(t / 0.5) + t * 0.025);
                c.drawImage(regard, W * 0.47 - YEUX.x * k, H * 0.5 - YEUX.y * k, regard.naturalWidth * k, regard.naturalHeight * k);
                // les yeux s'illuminent quand la bande s'ouvre, puis gardent une lueur
                const lueur = 0.06 + 0.6 * Math.exp(-Math.pow((t - 0.42) / 0.13, 2));
                c.globalCompositeOperation = 'screen';
                [[1367, 855], [2192, 850]].forEach(([ox, oy]) => {
                    const r = 285 * k;
                    c.save();
                    c.translate(W * 0.47 + (ox - YEUX.x) * k, H * 0.5 + (oy - YEUX.y) * k);
                    [[1, 1, 0.55], [2.1, 0.07, 1]].forEach(([large, haut, force]) => { // halo, puis trait de lumière
                        c.save();
                        c.scale(large, haut);
                        const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
                        g.addColorStop(0, `rgba(190, 255, 255, ${lueur * force})`);
                        g.addColorStop(0.35, `rgba(40, 220, 255, ${lueur * force * 0.4})`);
                        g.addColorStop(1, 'rgba(0, 120, 255, 0)');
                        c.fillStyle = g;
                        c.fillRect(-r, -r, r * 2, r * 2);
                        c.restore();
                    });
                    c.restore();
                });
            }
            c.restore();
        }

        function dessinerLambeaux(t, alpha) {
            const p = sortie((t - 0.12) / 0.25);
            if (p <= 0 || alpha <= 0) return;
            c.save();
            c.globalAlpha = alpha;
            c.lineJoin = 'miter';
            lambeaux.forEach(m => {
                c.save();
                c.translate(m.x + m.vx * t, entre(axe(m.x), m.y, p) + m.vy * t);
                c.rotate(m.a + t * 0.12);
                c.scale(p, p);
                c.beginPath();
                m.forme.forEach(q => c.lineTo(q[0], q[1]));
                c.closePath();
                c.strokeStyle = '#05060f';
                c.lineWidth = 5;
                c.stroke();
                c.fillStyle = '#fff';
                c.fill();
                c.restore();
            });
            c.restore();
        }

        // les "!!" arrivent l'un après l'autre, trop grands, et se calent d'un coup
        function dessinerExclamations(t, depart) {
            const k = Math.min(H / 414, W / 736 * 1.15);
            EXCLAMATIONS.forEach((formes, n) => {
                const p = borne((t - 0.26 - n * 0.09) / 0.13);
                if (p <= 0) return;
                const cx = W - (736 - (n ? 660 : 605)) * k, cy = H * (n ? 0.53 : 0.34);
                const tremble = p >= 1 && !depart ? Math.sin(t * 60 + n) * 1.5 : 0;
                c.save();
                c.globalAlpha = 1 - borne(depart / 0.3);
                c.translate(cx + tremble + depart * W * 0.5, cy - depart * H * (n ? 0.2 : 0.9));
                c.rotate((1 - p) * -0.35 + depart * (n ? 1.6 : -1.2));
                c.scale(entre(2.3, 1, sortie(p)) * k, entre(2.3, 1, sortie(p)) * k);
                c.lineJoin = 'miter';
                ['stroke', 'fill'].forEach(mode => formes.forEach(forme => {
                    c.beginPath();
                    forme.forEach(([x, y]) => c.lineTo(x - (n ? 660 : 605), y - (n ? 0.53 : 0.34) * 414));
                    c.closePath();
                    c.lineWidth = 19;
                    c.strokeStyle = '#05060f';
                    c.fillStyle = '#fff';
                    c[mode]();
                }));
                c.restore();
            });
        }

        // l'impact n'est jamais au même endroit
        const ix = W * hasard(0.42, 0.62), iy = axe(ix) + hasard(-0.05, 0.05) * H;
        const morceaux = fissurer(ix, iy, W * 0.75);

        // photo de la banderole au moment de l'impact
        function photographier() {
            c.clearRect(0, 0, W, H);
            dessinerBande(IMPACT);
            photo = document.createElement('canvas');
            photo.width = toile.width; photo.height = toile.height;
            photo.getContext('2d').drawImage(toile, 0, 0);
        }

        // découpe un morceau dans la photo, avec une tranche claire d'un côté et sombre de l'autre
        function tailler(poly) {
            const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
            const x0 = Math.max(0, Math.floor(Math.min(...xs))), x1 = Math.min(W, Math.ceil(Math.max(...xs)));
            const y0 = Math.max(0, Math.floor(Math.min(...ys)), Math.floor(Math.min(ligneHaut(x0), ligneHaut(x1)) - e * 4));
            const y1 = Math.min(H, Math.ceil(Math.max(...ys)), Math.ceil(Math.max(ligneBas(x0), ligneBas(x1)) + e * 4));
            const l = x1 - x0, h = y1 - y0;
            if (l < 3 || h < 3) return;
            const image = document.createElement('canvas');
            image.width = Math.ceil(l * dpr); image.height = Math.ceil(h * dpr);
            const g = image.getContext('2d');
            g.scale(dpr, dpr);
            g.translate(-x0, -y0);
            g.beginPath();
            poly.forEach(p => g.lineTo(p[0], p[1]));
            g.closePath();
            g.save();
            g.clip();
            g.drawImage(photo, 0, 0, W, H);
            g.restore();
            g.globalCompositeOperation = 'source-atop'; // rien ne dépasse du papier
            poly.forEach((p, i) => {
                const q = poly[(i + 1) % poly.length];
                const jour = (q[0] - p[0]) - (q[1] - p[1]) > 0;
                g.strokeStyle = jour ? 'rgba(235, 253, 255, .75)' : 'rgba(3, 14, 60, .5)';
                g.lineWidth = jour ? 2 : 3.5;
                g.beginPath();
                g.moveTo(p[0], p[1]);
                g.lineTo(q[0], q[1]);
                g.stroke();
            });
            const ombre = document.createElement('canvas'); // même forme, en bleu nuit
            ombre.width = image.width; ombre.height = image.height;
            const o = ombre.getContext('2d');
            o.drawImage(image, 0, 0);
            o.globalCompositeOperation = 'source-in';
            o.fillStyle = '#071b4d';
            o.fillRect(0, 0, ombre.width, ombre.height);

            const mx = x0 + l / 2, my = y0 + h / 2;
            const dx = mx - ix, dy = my - iy, d = Math.hypot(dx, dy) || 1;
            const loin = d / W, taille = borne(Math.sqrt(l * h) / (W * 0.16));
            // les petits morceaux près de l'impact partent fort, les grands basculent et tombent
            const elan = W * hasard(0.55, 1.25) * Math.exp(-loin * 4.5) * (1.25 - taille * 0.6);
            eclats.push({
                image, ombre, l, h, mx, my,
                vx: dx / d * elan + hasard(-0.03, 0.03) * W,
                vy: dy / d * elan * 0.8 - hasard(0, 0.2) * H,
                vz: hasard(-0.25, 0.5) + (Math.random() < 0.1 ? 1.3 : 0),
                retard: loin * 0.2 + hasard(0, 0.05),
                axe: hasard(0, Math.PI), bascule: hasard(-1, 1) * (7 - taille * 5), tour: hasard(-1, 1) * (3.2 - taille * 2.4)
            });
        }

        // les fissures courent depuis l'impact
        function dessinerFissures(p) {
            c.drawImage(photo, 0, 0, W, H);
            c.save();
            c.globalCompositeOperation = 'source-atop';
            c.beginPath();
            c.arc(ix, iy, W * 0.75 * p, 0, Math.PI * 2);
            c.clip();
            c.lineJoin = 'bevel';
            [['rgba(3, 14, 60, .55)', 2.4, 1.2], ['rgba(240, 254, 255, .95)', 1.1, 0]].forEach(([couleur, largeur, decale]) => {
                c.strokeStyle = couleur;
                c.lineWidth = largeur;
                c.beginPath();
                morceaux.forEach(poly => poly.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0] + decale, q[1] + decale)));
                c.stroke();
            });
            c.restore();
        }

        function dessinerEclats(t) {
            const fin = 1 - borne((t - 0.85) / 0.3);
            eclats.forEach(m => {
                const u = Math.max(0, t - m.retard);
                const frein = (1 - Math.exp(-2.6 * u)) / 2.6;     // l'air les ralentit
                const chute = H * 1.35 * u * u;                    // la gravité les emporte
                const y = m.my + m.vy * frein + chute;
                if (y - Math.max(m.l, m.h) > H) return;
                const bascule = Math.cos(m.bascule * u), lumiere = Math.sin(m.bascule * u);
                c.save();
                c.globalAlpha = fin;
                c.translate(m.mx + m.vx * frein, y);
                c.scale(1 + m.vz * u, 1 + m.vz * u);
                c.rotate(m.tour * u + m.axe);
                c.scale(1, Math.abs(bascule) < 0.04 ? 0.04 : bascule);
                c.rotate(-m.axe);
                c.drawImage(m.image, -m.l / 2, -m.h / 2, m.l, m.h);
                // le dos est sombre, la face s'assombrit en se tournant
                c.globalAlpha = fin * (bascule < 0 ? 0.72 : Math.abs(lumiere) * 0.5);
                c.drawImage(m.ombre, -m.l / 2, -m.h / 2, m.l, m.h);
                c.restore();
            });
            // poussière de verre, plus dense près de l'impact
            c.save();
            c.fillStyle = '#e8fbff';
            poussieres.forEach(p => {
                const frein = (1 - Math.exp(-3 * t)) / 3;
                const x = ix + Math.cos(p.a) * p.v * W * 1.1 * frein, y = iy + Math.sin(p.a) * p.v * W * 0.8 * frein + H * 1.1 * t * t;
                c.globalAlpha = fin * (0.35 + 0.65 * Math.abs(Math.sin(t * 14 * p.v + p.a)));
                c.beginPath();
                c.moveTo(x, y - p.t * 1.6);
                c.lineTo(x + p.t * 1.3, y + p.t);
                c.lineTo(x - p.t, y + p.t * 0.6);
                c.fill();
            });
            c.restore();
        }

        let t0 = null, casse = false, taille = 0;
        function etape(now) {
            if (t0 === null) t0 = now;
            const t = (now - t0) / 1000;
            c.setTransform(dpr, 0, 0, dpr, 0, 0);

            if (t >= IMPACT && !photo) {
                photographier();
                jouer('fissure');
            }
            // les morceaux sont taillés petit à petit pendant que les fissures avancent
            const but = t >= BRIS ? morceaux.length : photo ? taille + 14 : 0;
            while (taille < but && taille < morceaux.length) tailler(morceaux[taille++]);

            if (t >= BRIS && !casse) {
                eclats.sort((a, b) => a.vz - b.vz);
                casse = true;
                callback(); // la page change sous l'éclair blanc
                jouer('bris');
                body.classList.remove('shake-big');
                void body.offsetWidth;
                body.classList.add('shake-big');
            }

            // rien derrière : le site reste visible pendant toute l'animation
            c.clearRect(0, 0, W, H);
            if (!photo) dessinerBande(t);
            else if (!casse) dessinerFissures(sortie((t - IMPACT) / 0.14));
            else dessinerEclats(t - BRIS);
            dessinerLambeaux(t, casse ? 1 - borne((t - BRIS) / 0.25) : 1);
            dessinerExclamations(t, casse ? t - BRIS : 0);

            if (casse) {
                // l'éclair part du point d'impact
                const eclair = 1 - borne((t - BRIS - 0.03) / 0.24);
                if (eclair > 0) {
                    const g = c.createRadialGradient(ix, iy, 0, ix, iy, W * 0.8);
                    g.addColorStop(0, `rgba(240, 252, 255, ${eclair})`);
                    g.addColorStop(1, `rgba(190, 232, 255, ${eclair * 0.75})`);
                    c.fillStyle = g;
                    c.fillRect(0, 0, W, H);
                }
            }

            if (t < FIN) requestAnimationFrame(etape);
            else {
                shatter.classList.remove('on');
                shatter.replaceChildren();
                body.classList.remove('shake-big');
                enTransition = false;
            }
        }
        jouer(longue ? 'titre' : 'valider');
        if (!longue) jouer('ouverture');
        requestAnimationFrame(etape);
    }

    function vague(callback, longue) {
        if (reduceMotion) { callback(); return; }
        if (enTransition) return;
        affolerHorloge();
        reveil(callback, longue);
    }

    // ==========================================
    // 3. ECRAN TITRE -> MENU
    // ==========================================
    const menu = document.getElementById('menu');
    const items = [...menu.querySelectorAll('li')];

    // lettres découpées : chaque lettre devient un <span> avec un petit
    // décalage au hasard (le texte complet reste lu par les lecteurs d'écran)
    items.forEach(li => {
        const cible = li.firstElementChild;
        const texte = cible.textContent.trim();
        cible.setAttribute('aria-label', texte);
        cible.textContent = '';
        [...texte].forEach((lettre, i) => {
            const span = document.createElement('span');
            span.setAttribute('aria-hidden', 'true');
            if (lettre === ' ') {
                span.className = 'sp';
            } else {
                span.className = 'l';
                span.textContent = lettre;
                span.style.setProperty('--i', i);
                span.style.setProperty('--ty', `${(Math.random() * 0.1 - 0.05).toFixed(3)}em`);
                span.style.setProperty('--ry', `${(Math.random() * 9 - 4.5).toFixed(1)}deg`);
                span.style.setProperty('--s', (0.9 + Math.random() * 0.2).toFixed(2));
            }
            cible.appendChild(span);
        });
        // copie rouge du mot (mêmes lettres, mêmes décalages) : le CSS ne la
        // laisse voir que sur le triangle blanc de la rubrique sélectionnée
        const rouge = document.createElement('span');
        rouge.className = 'red';
        rouge.setAttribute('aria-hidden', 'true');
        [...cible.childNodes].forEach(n => rouge.appendChild(n.cloneNode(true)));
        cible.appendChild(rouge);
    });
    let actif = 0;

    function commencer() {
        if (!body.classList.contains('is-title')) return;
        vague(() => {
            body.classList.remove('is-title');
            arreterVideoTitre();
            body.classList.add('menu-enter');
            selectionner(0, true);
            setTimeout(() => body.classList.remove('menu-enter'), 1300);
        }, true); // version longue pour l'entrée
    }

    document.getElementById('title-start').addEventListener('click', commencer);
    document.getElementById('title-screen').addEventListener('click', commencer);

    // ==========================================
    // 4. MENU : sélection à la souris et au clavier
    // ==========================================
    // validation : le mot flashe, puis on lance la suite
    function valider(li, suite) {
        if (reduceMotion) { suite(); return; }
        li.classList.add('is-chosen');
        setTimeout(() => {
            suite();
            setTimeout(() => li.classList.remove('is-chosen'), 400);
        }, 170);
    }

    function selectionner(index, focus) {
        const nouveau = (index + items.length) % items.length;
        if (nouveau === actif && items[actif].classList.contains('is-active')) {
            if (focus) items[actif].firstElementChild.focus({ preventScroll: true });
            return;
        }
        actif = nouveau;
        items.forEach((li, i) => li.classList.toggle('is-active', i === actif));
        if (!enTransition) jouer('curseur');
        if (focus) items[actif].firstElementChild.focus({ preventScroll: true });
    }

    // les lignes se chevauchent : on prend celle dont une lettre est la plus proche
    function ligneSousLaSouris(e) {
        if (!e.target.closest('.menu li')) return -1;
        let choix = -1, min = Infinity;
        items.forEach((li, i) => li.querySelectorAll('.l').forEach(lettre => {
            if (lettre.closest('.red')) return; // copie rouge, seulement décorative
            const b = lettre.getBoundingClientRect();
            const d = Math.hypot(e.clientX - b.x - b.width / 2, e.clientY - b.y - b.height / 2);
            if (d < min) { min = d; choix = i; }
        }));
        return choix;
    }

    // clic sur une zone recouverte par la ligne voisine : on ouvre la bonne
    menu.addEventListener('click', e => {
        if (!e.isTrusted || !e.detail) return; // clavier ou clic relancé ci-dessous
        const i = ligneSousLaSouris(e);
        if (i < 0 || items[i].contains(e.target)) return;
        e.preventDefault();
        e.stopPropagation();
        items[i].firstElementChild.click();
    }, true);

    // la souris ne choisit une ligne que si elle a vraiment bougé : quand le menu
    // revient sous un curseur immobile, la ligne choisie au clavier est gardée
    let souris = '';
    document.addEventListener('mousemove', e => {
        const position = e.screenX + ',' + e.screenY;
        const bouge = souris !== '' && position !== souris;
        souris = position;
        if (!bouge || panneauOuvert || enTransition || body.classList.contains('is-title')) return;
        const i = ligneSousLaSouris(e);
        if (i >= 0 && i !== actif) selectionner(i, true); // Entrée ouvre toujours la ligne en rouge
    });

    items.forEach((li, i) => {
        const cible = li.firstElementChild;
        cible.addEventListener('focus', () => selectionner(i, false));
        if (cible.dataset.target) {
            cible.addEventListener('click', () => valider(li, () => ouvrir(cible.dataset.target)));
        }
    });

    // ==========================================
    // 5. PANNEAUX
    // ==========================================
    let panneauOuvert = null;

    function ouvrir(id) {
        const panel = document.getElementById(id);
        if (!panel) return;
        vague(() => afficherPanneau(panel));
    }

    function afficherPanneau(panel) {
        panneauOuvert = panel;
        body.classList.add('has-panel');
        panel.classList.add('is-open');
        const corps = panel.querySelector('.panel-body');
        if (corps) corps.scrollTop = 0;
        setTimeout(() => {
            const h2 = panel.querySelector('h2');
            h2.setAttribute('tabindex', '-1');
            h2.focus({ preventScroll: true });
        }, 60);
    }

    function fermer() {
        if (!panneauOuvert) return;
        // une vidéo lancée dans le panneau ne doit pas continuer derrière le menu
        panneauOuvert.querySelectorAll('video').forEach(v => v.pause());
        panneauOuvert.classList.remove('is-open');
        panneauOuvert = null;
        body.classList.remove('has-panel');
        jouer('retour');
        selectionner(actif, true);
    }

    document.getElementById('back').addEventListener('click', fermer);

    // Chrome garde les touches quand un bouton du lecteur a le focus : on le
    // redonne à la vidéo elle-même, sinon Échap ne ferme plus le panneau
    document.querySelectorAll('.project-video').forEach(video => {
        video.tabIndex = 0;
        ['play', 'pause', 'seeked', 'volumechange'].forEach(type => {
            video.addEventListener(type, () => {
                if (document.activeElement !== video) return;
                video.blur();
                video.focus({ preventScroll: true });
            });
        });
    });

    // onglets Année 1 / Année 2 (Stage et AP)
    document.querySelectorAll('.panel').forEach(panel => {
        const onglets = panel.querySelectorAll('.years button');
        onglets.forEach(btn => {
            btn.addEventListener('click', () => {
                const annee = btn.dataset.year;
                jouer('onglet');
                onglets.forEach(b => b.setAttribute('aria-selected', String(b === btn)));
                panel.querySelectorAll('.year-content').forEach(c => {
                    c.hidden = c.dataset.year !== annee;
                });
                panel.querySelector('.panel-body').scrollTop = 0;
            });
        });
    });

    // ==========================================
    // 5 bis. COTE FAIT MAIN
    // ==========================================
    const auHasard = (a, b) => a + Math.random() * (b - a);

    // petites inclinaisons et ombres différentes pour chaque élément
    document.querySelectorAll('.years button, .big-link, .contact-list a, .tags li, .panel h4, .note').forEach(el => {
        el.style.setProperty('--hr', `${auHasard(-1.8, 1.8).toFixed(2)}deg`);
        el.style.setProperty('--hdx', `${Math.round(auHasard(5, 9))}px`);
        el.style.setProperty('--hdy', `${Math.round(auHasard(4, 8))}px`);
    });

    // souligné tracé à la main sous chaque grand titre : un trait qui tremble
    // un peu, puis un second plus fin qui repasse dessus
    function traitTremble(y, amplitude) {
        let d = `M 2 ${y + auHasard(-amplitude, amplitude)}`;
        for (let x = 20; x <= 300; x += 20) {
            d += ` L ${x} ${(y + auHasard(-amplitude, amplitude)).toFixed(1)}`;
        }
        return d;
    }

    document.querySelectorAll('.panel h2').forEach(h2 => {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', 'scribble');
        svg.setAttribute('viewBox', '0 0 300 20');
        svg.setAttribute('preserveAspectRatio', 'none');
        svg.setAttribute('aria-hidden', 'true');
        [traitTremble(9, 2.5), traitTremble(14, 2)].forEach(d => {
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('d', d);
            path.setAttribute('pathLength', '1');
            svg.appendChild(path);
        });
        h2.appendChild(svg);
    });

    // ==========================================
    // 6. CLAVIER
    // ==========================================
    document.addEventListener('keydown', e => {
        if (body.classList.contains('is-title')) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                commencer();
            }
            return;
        }

        if (panneauOuvert) {
            if (e.key === 'Escape' || e.key === 'Backspace' && e.target === document.body) {
                e.preventDefault();
                fermer();
            }
            return;
        }

        if (e.key === 'ArrowDown') { e.preventDefault(); selectionner(actif + 1, true); }
        if (e.key === 'ArrowUp')   { e.preventDefault(); selectionner(actif - 1, true); }
    });
});
