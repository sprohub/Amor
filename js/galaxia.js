(function () {
  "use strict";

  // ================= AJUSTES (puedes cambiarlos) =================
  const CONFIG = {
    estrellas: 60000,        // cantidad de estrellas (baja a 30000 si va lento)
    radio: 12,               // tamaño de la galaxia
    brazos: 3,               // número de brazos espirales
    giro: 1.6,               // cuánto se curvan los brazos
    dispersion: 0.35,        // qué tan "abiertos" son los brazos
    colorCentro: "#ffb3d1",  // color del núcleo
    colorBorde: "#6a7dff",   // color de los bordes
    rotacionAutomatica: 0.25,// velocidad de giro suave (0 = quieta)
    corazones: 110,          // cuántos corazones
    flores: 120,             // cuántas flores
    rosas: 80                // cuántas rosas
  };
  // ================================================================

  const canvas = document.getElementById("galaxia");
  const escena = new THREE.Scene();
  escena.fog = new THREE.FogExp2(0x05030c, 0.012);

  const camara = new THREE.PerspectiveCamera(60, 1, 0.1, 500);
  camara.position.set(0, 10, 20);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x05030c, 1);

  // ---------- Controles: rotar, zoom y mover ----------
  const controles = new THREE.OrbitControls(camara, renderer.domElement);
  controles.enableDamping = true;
  controles.dampingFactor = 0.06;
  controles.minDistance = 3;
  controles.maxDistance = 60;
  controles.autoRotate = CONFIG.rotacionAutomatica > 0;
  controles.autoRotateSpeed = CONFIG.rotacionAutomatica;

  // ================= TEXTURAS (dibujadas con código) =================
  function nuevoLienzo() {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d");
    x.translate(64, 64);
    return { c, x };
  }

  function brillo(x, blur) {
    x.shadowColor = "rgba(255,255,255,1)";
    x.shadowBlur = blur;
  }

  // Punto redondo y suave (estrellas)
  function texturaPunto() {
    const { c, x } = nuevoLienzo();
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 64);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, "rgba(255,255,255,0.7)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(-64, -64, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  // Corazón brillante
  function texturaCorazon() {
    const { c, x } = nuevoLienzo();
    brillo(x, 14);
    x.fillStyle = "rgba(255,255,255,0.9)";
    x.beginPath();
    x.moveTo(0, 34);
    x.bezierCurveTo(-52, 0, -34, -38, 0, -14);
    x.bezierCurveTo(34, -38, 52, 0, 0, 34);
    x.fill();
    return new THREE.CanvasTexture(c);
  }

  // Flor de 6 pétalos
  function texturaFlor() {
    const { c, x } = nuevoLienzo();
    brillo(x, 10);
    x.fillStyle = "rgba(255,255,255,0.55)";
    for (let i = 0; i < 6; i++) {
      x.save();
      x.rotate((i * Math.PI * 2) / 6);
      x.beginPath();
      x.ellipse(0, -22, 12, 24, 0, 0, Math.PI * 2);
      x.fill();
      x.restore();
    }
    x.fillStyle = "rgba(255,255,255,1)";
    x.beginPath();
    x.arc(0, 0, 7, 0, Math.PI * 2);
    x.fill();
    return new THREE.CanvasTexture(c);
  }

  // Rosa vista desde arriba (espiral de pétalos)
  function texturaRosa() {
    const { c, x } = nuevoLienzo();
    brillo(x, 10);
    // pétalos exteriores
    x.fillStyle = "rgba(255,255,255,0.35)";
    for (let i = 0; i < 5; i++) {
      x.save();
      x.rotate((i * Math.PI * 2) / 5);
      x.beginPath();
      x.arc(0, -26, 22, 0, Math.PI * 2);
      x.fill();
      x.restore();
    }
    // espiral central
    x.strokeStyle = "rgba(255,255,255,0.95)";
    x.lineWidth = 4;
    x.lineCap = "round";
    x.beginPath();
    for (let t = 0; t <= Math.PI * 5; t += 0.1) {
      const r = 2 + t * 3.3;
      const px = Math.cos(t) * r, py = Math.sin(t) * r;
      if (t === 0) x.moveTo(px, py); else x.lineTo(px, py);
    }
    x.stroke();
    return new THREE.CanvasTexture(c);
  }

  // ================= GALAXIA =================
  function posicionEnBrazo(r, indice, dispersion) {
    const brazo = ((indice % CONFIG.brazos) / CONFIG.brazos) * Math.PI * 2;
    const angulo = brazo + (r / CONFIG.radio) * CONFIG.giro * Math.PI * 2;
    const d = dispersion * (0.4 + r * 0.25);
    return {
      x: Math.cos(angulo) * r + (Math.random() - 0.5) * 2 * Math.pow(Math.random(), 2) * d * 3,
      y: (Math.random() - 0.5) * 2 * Math.pow(Math.random(), 3) * d * 1.4,
      z: Math.sin(angulo) * r + (Math.random() - 0.5) * 2 * Math.pow(Math.random(), 2) * d * 3
    };
  }

  function crearGalaxia() {
    const n = CONFIG.estrellas;
    const posiciones = new Float32Array(n * 3);
    const colores = new Float32Array(n * 3);
    const centro = new THREE.Color(CONFIG.colorCentro);
    const borde = new THREE.Color(CONFIG.colorBorde);
    const mezcla = new THREE.Color();

    for (let i = 0; i < n; i++) {
      const r = Math.pow(Math.random(), 1.6) * CONFIG.radio;
      const p = posicionEnBrazo(r, i, CONFIG.dispersion);
      posiciones[i * 3] = p.x;
      posiciones[i * 3 + 1] = p.y;
      posiciones[i * 3 + 2] = p.z;

      mezcla.copy(centro).lerp(borde, Math.min(r / CONFIG.radio, 1));
      const b = 0.55 + Math.random() * 0.45;
      colores[i * 3] = mezcla.r * b;
      colores[i * 3 + 1] = mezcla.g * b;
      colores[i * 3 + 2] = mezcla.b * b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(posiciones, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colores, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.16,
      map: texturaPunto(),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true
    });
    return new THREE.Points(geo, mat);
  }

  // Grupo de formas (corazones, flores o rosas) repartidas por los brazos
  function crearFormas(cantidad, textura, tamano, paleta) {
    const posiciones = new Float32Array(cantidad * 3);
    const colores = new Float32Array(cantidad * 3);
    const colorTmp = new THREE.Color();

    for (let i = 0; i < cantidad; i++) {
      const r = (0.12 + Math.random() * 0.88) * CONFIG.radio;
      const p = posicionEnBrazo(r, i, CONFIG.dispersion * 1.3);
      posiciones[i * 3] = p.x;
      posiciones[i * 3 + 1] = p.y * 1.8;
      posiciones[i * 3 + 2] = p.z;

      colorTmp.set(paleta[Math.floor(Math.random() * paleta.length)]);
      const b = 0.7 + Math.random() * 0.3;
      colores[i * 3] = colorTmp.r * b;
      colores[i * 3 + 1] = colorTmp.g * b;
      colores[i * 3 + 2] = colorTmp.b * b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(posiciones, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colores, 3));
    const mat = new THREE.PointsMaterial({
      size: tamano,
      map: textura,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true
    });
    const puntos = new THREE.Points(geo, mat);
    puntos.userData.tamano = tamano;
    puntos.userData.fase = Math.random() * Math.PI * 2;
    // datos para que cada flor/corazón flote a su aire
    puntos.userData.base = posiciones.slice();
    puntos.userData.fases = new Float32Array(cantidad * 3).map(function () {
      return Math.random() * Math.PI * 2;
    });
    return puntos;
  }

  // Estrellas lejanas de fondo
  function crearFondo() {
    const n = 2500;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3(
        Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5
      ).normalize().multiplyScalar(120 + Math.random() * 80);
      pos.set([v.x, v.y, v.z], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.9, map: texturaPunto(), color: 0xffffff,
      transparent: true, opacity: 0.55, depthWrite: false, fog: false
    });
    return new THREE.Points(geo, mat);
  }

  const galaxia = new THREE.Group();
  galaxia.add(crearGalaxia());

  const formas = [
    crearFormas(CONFIG.corazones, texturaCorazon(), 0.85,
      ["#ff6b9d", "#ff8fb8", "#ffc2d9", "#ff5a8a"]),
    crearFormas(CONFIG.flores, texturaFlor(), 0.9,
      ["#ffd1e3", "#ffb3d1", "#d9b8ff", "#ffffff"]),
    crearFormas(CONFIG.rosas, texturaRosa(), 1.0,
      ["#ff4d7a", "#ff7a9c", "#e0407a", "#ff9ec7"])
  ];
  formas.forEach(function (f) { galaxia.add(f); });

  escena.add(galaxia);
  escena.add(crearFondo());

  // ================= ESTRELLAS QUE CAEN AL HACER CLIC =================
  const MAX_ESTRELLAS = 140;   // máximo a la vez
  const COLA = 8;              // puntos de la estela de cada estrella
  const TOTAL = MAX_ESTRELLAS * COLA;
  const estrellas = [];
  for (let i = 0; i < MAX_ESTRELLAS; i++) {
    estrellas.push({ viva: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(),
                     vida: 0, duracion: 1, color: new THREE.Color() });
  }
  const posCaida = new Float32Array(TOTAL * 3);
  const colCaida = new Float32Array(TOTAL * 3);
  const geoCaida = new THREE.BufferGeometry();
  geoCaida.setAttribute("position", new THREE.BufferAttribute(posCaida, 3));
  geoCaida.setAttribute("color", new THREE.BufferAttribute(colCaida, 3));
  const matCaida = new THREE.PointsMaterial({
    size: 0.2, map: texturaPunto(), vertexColors: true, transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false
  });
  const puntosCaida = new THREE.Points(geoCaida, matCaida);
  puntosCaida.frustumCulled = false;
  escena.add(puntosCaida);

  // Resplandor en el centro: crece cuando llegan las estrellas
  const geoCentro = new THREE.BufferGeometry();
  geoCentro.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, 0, 0]), 3));
  const matCentro = new THREE.PointsMaterial({
    size: 4, map: texturaPunto(), color: 0xff9ec7, transparent: true, opacity: 0,
    depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false
  });
  const puntoCentro = new THREE.Points(geoCentro, matCentro);
  puntoCentro.frustumCulled = false;
  escena.add(puntoCentro);
  let brilloCentro = 0;

  // Texto "Te amo" que aparece sobre el centro de la galaxia
  const textoAmo = document.getElementById("teamo");
  let timerMostrar = null, timerOcultar = null;
  function mostrarTeAmo() {
    const v = new THREE.Vector3(0, 0, 0).project(camara);
    let x = window.innerWidth / 2, y = window.innerHeight / 2;
    if (v.z < 1) {
      x = Math.min(Math.max((v.x + 1) / 2 * window.innerWidth, 70), window.innerWidth - 70);
      y = Math.min(Math.max((1 - v.y) / 2 * window.innerHeight, 50), window.innerHeight - 50);
    }
    textoAmo.style.left = x + "px";
    textoAmo.style.top = y + "px";
    clearTimeout(timerMostrar);
    clearTimeout(timerOcultar);
    timerMostrar = setTimeout(function () { textoAmo.classList.add("visible"); }, 900);
    timerOcultar = setTimeout(function () { textoAmo.classList.remove("visible"); }, 4200);
  }

  const coloresEstrella = ["#ffffff", "#ffe4ef", "#ffc2d9", "#fff1c9", "#d9c8ff"];
  const _dir = new THREE.Vector3(), _arriba = new THREE.Vector3(), _der = new THREE.Vector3();

  function lanzarEstrellas(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((clientY - rect.top) / rect.height) * 2 + 1;

    // punto en el espacio, a la misma profundidad que el centro de la galaxia
    _dir.set(nx, ny, 0.5).unproject(camara).sub(camara.position).normalize();
    const d = camara.position.distanceTo(controles.target);
    const origen = camara.position.clone().addScaledVector(_dir, d);

    // ejes de la pantalla para que caigan "hacia abajo" vista desde la cámara
    _arriba.set(0, 1, 0).applyQuaternion(camara.quaternion);
    _der.set(1, 0, 0).applyQuaternion(camara.quaternion);

    let lanzadas = 0;
    for (let i = 0; i < MAX_ESTRELLAS && lanzadas < 28; i++) {
      const e = estrellas[i];
      if (e.viva) continue;
      e.viva = true;
      e.vida = 0;
      e.duracion = 1.3 + Math.random() * 0.9;
      e.pos.copy(origen)
        .addScaledVector(_der, (Math.random() - 0.5) * d * 0.55)
        .addScaledVector(_arriba, (Math.random() * 0.45 - 0.05) * d);
      // destino: el centro de la galaxia (con un poquito de variación)
      const destino = new THREE.Vector3(
        (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 1.2);
      e.vel.copy(destino).sub(e.pos).divideScalar(e.duracion);
      e.color.set(coloresEstrella[Math.floor(Math.random() * coloresEstrella.length)]);
      lanzadas++;
    }
    mostrarTeAmo();
  }

  function actualizarEstrellas(dt) {
    const d = camara.position.distanceTo(controles.target);
    matCaida.size = Math.max(0.1, d * 0.012); // se ven igual de grandes con cualquier zoom

    for (let i = 0; i < MAX_ESTRELLAS; i++) {
      const e = estrellas[i];
      if (e.viva) {
        e.vida += dt;
        if (e.vida >= e.duracion) { e.viva = false; brilloCentro = Math.min(1, brilloCentro + 0.05); }
        else e.pos.addScaledVector(e.vel, dt);
      }
      const k = e.vida / e.duracion;
      // aparece rápido y se desvanece al final
      const fin = Math.min(1, Math.max(0, (k - 0.78) / 0.22));
      const alfa = e.viva ? Math.min(1, e.vida * 6) * (1 - fin) : 0;

      for (let j = 0; j < COLA; j++) {
        const idx = (i * COLA + j) * 3;
        const rastro = Math.pow(1 - j / COLA, 1.6) * alfa;
        // cada punto de la estela queda un poco atrás de la estrella
        posCaida[idx]     = e.pos.x - e.vel.x * j * 0.022;
        posCaida[idx + 1] = e.pos.y - e.vel.y * j * 0.022;
        posCaida[idx + 2] = e.pos.z - e.vel.z * j * 0.022;
        colCaida[idx]     = e.color.r * rastro;
        colCaida[idx + 1] = e.color.g * rastro;
        colCaida[idx + 2] = e.color.b * rastro;
      }
    }
    geoCaida.attributes.position.needsUpdate = true;
    geoCaida.attributes.color.needsUpdate = true;

    brilloCentro *= Math.exp(-dt * 1.4);
    matCentro.opacity = brilloCentro * 0.9;
    matCentro.size = 3 + brilloCentro * 5;
  }

  // Detectar un clic/toque "limpio" (sin arrastrar ni hacer zoom)
  let inicioToque = null, variosDedos = false;
  const activos = new Set();
  renderer.domElement.addEventListener("pointerdown", function (e) {
    activos.add(e.pointerId);
    if (activos.size > 1) variosDedos = true;
    inicioToque = { x: e.clientX, y: e.clientY, t: performance.now() };
  });
  renderer.domElement.addEventListener("pointerup", function (e) {
    activos.delete(e.pointerId);
    const ok = inicioToque && !variosDedos &&
      Math.hypot(e.clientX - inicioToque.x, e.clientY - inicioToque.y) < 8 &&
      performance.now() - inicioToque.t < 450;
    if (ok) lanzarEstrellas(e.clientX, e.clientY);
    if (activos.size === 0) { variosDedos = false; inicioToque = null; }
  });
  renderer.domElement.addEventListener("pointercancel", function (e) {
    activos.delete(e.pointerId);
    if (activos.size === 0) { variosDedos = false; inicioToque = null; }
  });

  // ---------- Tamaño de pantalla ----------
  function ajustar() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camara.aspect = w / h;
    camara.updateProjectionMatrix();
  }
  window.addEventListener("resize", ajustar);
  ajustar();

  // ---------- Animación ----------
  const reloj = new THREE.Clock();
  function animar() {
    requestAnimationFrame(animar);
    const dt = reloj.getDelta();
    const t = reloj.elapsedTime;
    galaxia.rotation.y += dt * 0.02;

    formas.forEach(function (f) {
      // "respiran" muy suavemente
      f.material.size = f.userData.tamano * (1 + 0.1 * Math.sin(t * 1.2 + f.userData.fase));

      // flotan: cada una sube, baja y se desplaza un poquito a su ritmo
      const pos = f.geometry.attributes.position.array;
      const base = f.userData.base, ph = f.userData.fases;
      for (let i = 0; i < pos.length; i += 3) {
        pos[i]     = base[i]     + Math.sin(t * 0.45 + ph[i])     * 0.22;
        pos[i + 1] = base[i + 1] + Math.sin(t * 0.8  + ph[i + 1]) * 0.35;
        pos[i + 2] = base[i + 2] + Math.cos(t * 0.4  + ph[i + 2]) * 0.22;
      }
      f.geometry.attributes.position.needsUpdate = true;
    });

    actualizarEstrellas(dt);

    controles.update();
    renderer.render(escena, camara);
  }
  animar();

  // ================= INICIO, MÚSICA Y CARTA =================
  const inicio = document.getElementById("inicio");
  const botonEntrar = document.getElementById("entrar");
  const mensaje = document.getElementById("mensaje");
  const botonMusica = document.getElementById("musica");
  const botonCarta = document.getElementById("abrirCarta");
  const carta = document.getElementById("carta");
  const cerrarCarta = document.getElementById("cerrarCarta");
  const audio = document.getElementById("audio");

  audio.volume = 0.7;

  function marcarMusica(sonando) {
    botonMusica.classList.toggle("pausada", !sonando);
    botonMusica.setAttribute("aria-pressed", String(sonando));
    botonMusica.setAttribute("aria-label", sonando ? "Silenciar música" : "Activar música");
  }

  botonEntrar.addEventListener("click", function () {
    inicio.classList.add("oculto");
    botonMusica.hidden = false;
    botonCarta.hidden = false;
    mensaje.classList.add("visible");
    audio.play().then(function () { marcarMusica(true); })
               .catch(function () { marcarMusica(false); });
  });

  // Activar / desactivar música
  botonMusica.addEventListener("click", function () {
    if (audio.paused) {
      audio.play();
      marcarMusica(true);
    } else {
      audio.pause();
      marcarMusica(false);
    }
    botonMusica.blur(); // evita que quede resaltado después de tocarlo
  });

  // Abrir / cerrar carta
  function abrir() {
    carta.classList.add("abierta");
    carta.setAttribute("aria-hidden", "false");
    carta.scrollTop = 0;
  }
  function cerrar() {
    carta.classList.remove("abierta");
    carta.setAttribute("aria-hidden", "true");
    cerrarCarta.blur();
  }
  botonCarta.addEventListener("click", function () { abrir(); botonCarta.blur(); });
  cerrarCarta.addEventListener("click", cerrar);
  carta.addEventListener("click", function (e) { if (e.target === carta) cerrar(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") cerrar(); });
})();
