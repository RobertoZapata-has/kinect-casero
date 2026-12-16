# Kinect casero

Tu cuerpo es el joystick. El celu te mira con la cámara de adelante, detecta 33 puntos de tu cuerpo
(MediaPipe Pose, adentro del celu) y manda solo esos puntos a la tele. La tele muestra un muñeco que te copia.

## Cómo se usa
- **Tele:** abrí `https://robertozapata-has.github.io/kinect-casero/#tv`, aparece un QR.
- **Celu:** escanealo, tocá **Activar cámara** y apoyá el celu a 2 o 3 metros, que se te vea entero.
- **Segundo jugador:** el QR chiquito de la esquina de la tele.
- **Sin tele:** `#solo` hace todo en un mismo aparato (cámara + juego), para probar.
- **Instalar:** botón "Instalar en el celu" en la portada (queda como app, con ícono propio).

## Gestos
- **Manos arriba 1 segundo:** empieza el desafío (y la revancha).
- **Sentadilla con las manos juntas:** cargás energía.
- **Te parás con las manos juntas a la altura del pecho:** sale la onda. Con carga alta rompe las rocas grandes.
- **Saltás:** esquivás las rocas que vienen rodando.
- Cada sentadilla completa suma 10 puntos.

## Archivos
`index.html` · `css/app.css` · `js/` (`main.js` portada, `tv.js` tele, `cel.js` celu, `solo.js`, `pose.js` cámara y detector,
`gestos.js`, `juego.js`, `dibujo.js`, `sonido.js`, `net.js` conexión) · `vendor/` (MediaPipe Tasks Vision Apache-2.0,
PeerJS MIT, qrcode-generator MIT) · `models/pose_landmarker_lite.task` (Google, Apache-2.0).
